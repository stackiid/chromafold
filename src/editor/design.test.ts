import { describe, expect, it } from 'vitest'
import { colourways } from '../studio/samples'
import {
  addStop,
  applyPalette,
  changeStop,
  createDesign,
  designJSON,
  kinds,
  maxStops,
  parseDesign,
  removeStop,
  withGradient,
  type Design,
} from './design'
import { historyOf, reduceHistory } from './history'
import { renderScene, outputScene } from './renderer'

const start = createDesign('unit', 123)
const base = removeStop(start, 'stop-2')
const move = (value: number) => changeStop(base, 'stop-3', { position: value })
describe('Document v2', () => {
  it.each(kinds)('keeps IDs, reference, geometry, seed and stops for %s', (kind) => {
    const doc = withGradient(base, { kind, angle: 180, origin: { x: 0.24, y: 0.69 } })
    const json = designJSON(doc)
    expect(parseDesign(json)).toEqual(doc)
    expect(json).not.toMatch(/selected|time|history|title|theme|fullscreen/i)
  })
  it('respects two to eight stops and preserves unaffected IDs', () => {
    const two = removeStop(base, 'stop-3')
    expect(removeStop(two, 'stop-1')).toBe(two)
    let doc = two
    for (let i = 3; i <= maxStops; i++) {
      doc = addStop(doc)
      expect(doc.gradient.stops).toHaveLength(i)
      expect(parseDesign(designJSON(doc))).toEqual(doc)
    }
    expect(addStop(doc)).toBe(doc)
    expect(doc.gradient.stops).toContainEqual(two.gradient.stops[1])
    expect(doc.gradient.stops).toContainEqual(two.gradient.stops[0])
  })
  it('interpolates the new stop and also supports clustered colours', () => {
    const pair = removeStop(base, 'stop-3')
    const grey = changeStop(changeStop(pair, 'stop-1', { colour: '#000000' }), 'stop-4', {
      colour: '#FFFFFF',
    })
    expect(addStop(grey).gradient.stops[1]).toMatchObject({ position: 0.5, colour: '#808080' })
    const edge = changeStop(grey, 'stop-4', { position: 0.01 })
    expect(addStop(edge).gradient.stops[2]?.colour).toBe('#FFFFFF')
  })
  it('clamps moves between neighbours and preserves the same stops on a type switch', () => {
    expect(move(-1).gradient.stops[1]?.position).toBe(0.01)
    expect(move(2).gradient.stops[1]?.position).toBe(0.99)
    expect(withGradient(base, { kind: 'Conic' }).gradient.stops).toEqual(base.gradient.stops)
  })
  it('preserves four-stop positions across preset changes', () => {
    const original = changeStop(start, 'stop-2', { position: 0.23 })
    const next = applyPalette(original, colourways[5])
    expect(next.gradient.stops[1]).toMatchObject({
      id: 'stop-2',
      position: 0.23,
      colour: '#C1E383',
    })
    expect(parseDesign(designJSON(applyPalette(base, colourways[1]))).gradient.stops).toHaveLength(
      4,
    )
  })
  it.each([
    ['unsupported version', { ...base, version: 8 }],
    ['missing document ID', { ...base, id: '' }],
    ['invalid reference', { ...base, layers: [{ type: 'gradient', ref: 'absent' }] }],
    ['oversized image', { ...base, frame: { width: 99999, height: 1080 } }],
    ['unexpected fields', { ...base, theme: true }],
    ['unknown style', { ...base, gradient: { ...base.gradient, kind: 'Unrecognised' } }],
    ['out-of-range origin', withGradient(base, { origin: { x: 0, y: 2 } })],
    ['fractional angle', withGradient(base, { angle: 13.4 })],
    [
      'duplicate IDs',
      withGradient(base, { stops: base.gradient.stops.map((s) => ({ ...s, id: 'repeat' })) }),
    ],
    ['empty stops', withGradient(base, { stops: [] })],
    ['unsorted stops', withGradient(base, { stops: base.gradient.stops.toReversed() })],
    ['invalid colour', changeStop(base, 'stop-3', { colour: 'red); color: blue' })],
  ])('rejects %s', (_, value) => {
    expect(() => parseDesign(JSON.stringify(value))).toThrow()
  })
  it('rejects truncated and oversized input', () => {
    expect(() => parseDesign('{')).toThrow(/Invalid JSON/)
    expect(() => parseDesign(' '.repeat(32769))).toThrow(/32 KB/)
  })
})

describe('History', () => {
  type State = ReturnType<typeof historyOf>
  const edit = (state: State, next: Design) => reduceHistory(state, { type: 'edit', next })
  it('treats one continuous drag as one edit and restores all three stops', () => {
    let state = reduceHistory(historyOf(base), { type: 'begin' })
    for (let n = 50; n <= 75; n++) state = edit(state, move(n / 100))
    state = reduceHistory(state, { type: 'finish' })
    expect(state.past).toEqual([base])
    const previous = reduceHistory(state, { type: 'undo' })
    expect(previous.present).toEqual(base)
    expect(reduceHistory(previous, { type: 'redo' }).present).toEqual(move(0.75))
  })
  it('retains redo on cancelled and unchanged gestures, clears it after a new edit', () => {
    const previous = reduceHistory(edit(historyOf(base), move(0.25)), { type: 'undo' })
    const drag = reduceHistory(previous, { type: 'begin' })
    expect(reduceHistory(edit(drag, move(0.5)), { type: 'cancel' })).toEqual(previous)
    expect(reduceHistory(edit(drag, structuredClone(base)), { type: 'finish' })).toEqual(previous)
    expect(edit(previous, move(0.6)).future).toEqual([])
  })
  it('bounds history at one hundred completed changes', () => {
    let state = historyOf(base)
    for (let angle = 1; angle <= 150; angle++) state = edit(state, withGradient(base, { angle }))
    expect(state.past).toHaveLength(100)
  })
})

describe('Rendering', () => {
  it.each([
    ['Linear', 'linear-gradient(90deg, '],
    ['Radial', 'radial-gradient(circle farthest-corner at 30% 40%, '],
    ['Conic', 'conic-gradient(from 90deg at 30% 40%, '],
  ] as const)('generates an exact CSS declaration for %s', (kind, prefix) => {
    const design = withGradient(base, { kind, angle: 90, origin: { x: 0.3, y: 0.4 } })
    expect(outputScene(design).css).toBe(
      'background-image: ' + prefix + '#FFDEAC 0%, #5539DD 68%, #21115E 100%);',
    )
    expect(renderScene({ design, width: 400, height: 280, time: 700 }).css).toBe(
      outputScene(design).css,
    )
  })
})
