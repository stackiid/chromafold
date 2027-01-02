import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  artworkKey,
  createDesign,
  designJSON,
  fieldPreset,
  parseDesign,
  setField,
  withGradient,
} from '../editor/design'
import { Clock, advance, dimensions } from './clock'
import { defaults, fields, recipes } from './settings'

const base = createDesign('unit', 123)
const flow = fieldPreset(base, 'Flow')
describe('Field documents', () => {
  it.each(fields)('%s preserves user stops on switch and loads the preset on request', (kind) => {
    const switched = withGradient(base, { kind })
    expect(switched.gradient.stops).toEqual(base.gradient.stops)
    expect(switched.field).toEqual(defaults(kind))
    const preset = fieldPreset(switched, kind)
    expect(preset.seed).toBe(recipes[kind].seed)
    expect(preset.gradient.stops.map((s) => s.colour)).toEqual(recipes[kind].palette)
    expect(preset.frame).toEqual(base.frame)
    const saved = kind === 'Still' ? preset : setField(preset, { frameMs: 7999, speed: 210 })
    expect(parseDesign(designJSON(saved))).toEqual(saved)
    const linear = withGradient(switched, { kind: 'Linear' })
    expect(parseDesign(designJSON(linear))).toEqual(base)
  })
  it('rejects incompatible versions, out-of-range values and motion on Still', () => {
    const still = fieldPreset(base, 'Still')
    for (const invalid of [
      { ...base, version: 3 },
      { ...flow, version: 2 },
      { ...flow, field: undefined },
      { ...flow, gradient: base.gradient },
      ...[
        { speed: 9 },
        { speed: 301 },
        { frameMs: 8000 },
        { frameMs: -1 },
        { frameMs: 2.2 },
        { scale: -1 },
        { detail: 101 },
        { bend: 1.5 },
        { direction: 361 },
      ].map((patch) => setField(flow, patch)),
      setField(still, { speed: 101 }),
      setField(still, { frameMs: 1 }),
    ])
      expect(() => parseDesign(JSON.stringify(invalid))).toThrow()
  })
  it('distinguishes seed, speed, position and shader settings from metadata', () => {
    const key = artworkKey(flow)
    expect(artworkKey({ ...flow, id: 'copy', name: 'Other' })).toBe(key)
    for (const change of [
      { ...flow, seed: 0 },
      setField(flow, { scale: 32 }),
      setField(flow, { speed: 300 }),
      setField(flow, { frameMs: 1 }),
    ])
      expect(artworkKey(change)).not.toBe(key)
  })
})

function playback() {
  let frame: FrameRequestCallback | undefined
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    expect(frame).toBeUndefined()
    frame = cb
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    frame = undefined
  })
  const tick = (ms: number) => {
    const cb = frame
    frame = undefined
    if (!cb) throw Error('No pending frame')
    cb(ms)
  }
  const clock = new Clock()
  clock.sync(flow)
  clock.visible(true)
  clock.play()
  return { clock, tick, queued: () => !!frame }
}
afterEach(() => vi.unstubAllGlobals())
describe('Playhead', () => {
  it('wraps exactly at eight seconds and applies speed to elapsed time', () => {
    expect(advance(7900, 50, 200)).toBe(0)
    expect(advance(15, 12000, 300)).toBe(4015)
    expect(advance(10, -495, 100)).toBe(10)
  })
  it('rebases elapsed time after pause, hidden tabs and context loss', () => {
    const { clock, tick, queued } = playback()
    tick(0)
    tick(150)
    expect(clock.pause()).toBe(150)
    expect(queued()).toBe(false)
    clock.play()
    tick(5000)
    expect(clock.snapshot().ms).toBe(150)
    tick(5100)
    clock.visible(false)
    expect(queued()).toBe(false)
    clock.visible(true)
    tick(55000)
    expect(clock.snapshot().ms).toBe(250)
    clock.fault('offline')
    expect(queued()).toBe(false)
    clock.fault('')
    tick(70000)
    expect(clock.snapshot().ms).toBe(250)
    tick(70017)
    expect(clock.snapshot().ms).toBe(267)
  })
  it('retains fractional intervals and keeps document edits independent of ticks', () => {
    const { clock, tick, queued } = playback()
    tick(0)
    clock.sync(setField(flow, { speed: 25 }))
    for (let i = 1; i <= 8; i++) tick(i)
    expect(clock.snapshot().ms).toBe(2)
    expect(flow.field?.frameMs).toBe(0)
    clock.sync(setField(flow, { frameMs: 655 }))
    expect(clock.snapshot().ms).toBe(655)
    expect(queued()).toBe(false)
    for (const doc of [fieldPreset(base, 'Still'), base]) {
      clock.sync(doc)
      clock.play()
      expect(queued()).toBe(false)
    }
  })
  it('adapts to slow and fast frames and scales moving previews only', () => {
    const { clock, tick } = playback()
    for (let i = 0; i <= 18; i++) tick(50 * i)
    const reduced = clock.snapshot().limit
    expect(reduced).toBeLessThan(1200)
    for (let i = 1; i <= 18; i++) tick(900 + 16 * i)
    expect(clock.snapshot().limit).toBeGreaterThan(reduced)
    clock.quality('50%')
    expect(dimensions(800, 400, 1, clock.snapshot(), true)).toEqual({ width: 400, height: 200 })
    expect(dimensions(800, 400, 1, clock.snapshot(), false)).toEqual({ width: 800, height: 400 })
  })
})
