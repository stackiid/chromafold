import { describe, it, expect } from 'vitest'
import {
  artworkKey,
  createDesign,
  designJSON,
  fieldPreset,
  parseDesign,
  patternPreset,
  withGradient,
  type Design,
} from '../editor/design'
import { frameFor } from '../editor/geometry'
import { layout } from './geometry'
import { patternSVG } from './render'
import { patterns, patternsByName, canPlay, hasOrigin, setTiming } from './settings'
const base = createDesign('shape-study', 9)
const change = (doc: Design, key: string, n: number) => ({
  ...doc,
  pattern: { ...doc.pattern!, values: { ...doc.pattern!.values, [key]: n } },
})
const ratios = [
  [1080, 1080],
  [1920, 1080],
  [1080, 1920],
] as const
describe.each(patterns)('%s', (kind) => {
  const doc = patternPreset(base, kind)
  const spec = patternsByName[kind]
  it('keeps earlier formats separate and validates each parameter', () => {
    expect(parseDesign(designJSON(doc))).toEqual(doc)
    expect(doc.gradient.stops.map((s) => s.colour)).toEqual(spec.palette)
    const switched = withGradient(fieldPreset(base, 'Sky'), { kind })
    expect(switched.field).toBeUndefined()
    expect(switched.gradient.stops).toEqual(fieldPreset(base, 'Sky').gradient.stops)
    expect(parseDesign(designJSON(switched))).toEqual(switched)
    for (const next of ['Flow', 'Linear', 'Mesh'] as const) {
      const other = withGradient(doc, { kind: next })
      expect(other.pattern).toBeUndefined()
      expect(parseDesign(designJSON(other))).toEqual(other)
    }
    for (const ctrl of spec.controls) {
      for (const n of [ctrl.min - 1, ctrl.max + 1, ctrl.min + 0.1])
        expect(() => parseDesign(designJSON(change(doc, ctrl.key, n)))).toThrow()
      const adjusted = change(doc, ctrl.key, ctrl.value === ctrl.max ? ctrl.min : ctrl.max)
      expect(artworkKey(adjusted)).not.toBe(artworkKey(doc))
      // Forward and reverse travel meet at the loop boundary. Compare inside the cycle.
      const sample = (d: Design) => patternSVG(spec.moving ? setTiming(d, { frameMs: 1650 }) : d)
      expect(sample(adjusted) === sample(doc), ctrl.label).toBe(false)
    }
    for (const invalid of [
      change(doc, 'unsupported', 0),
      { ...doc, version: 3 },
      { ...doc, field: {} },
      setTiming(doc, { speed: 301 }),
      setTiming(doc, { frameMs: 8000 }),
    ]) {
      expect(() => parseDesign(JSON.stringify(invalid))).toThrow()
    }
  })
  it('shares geometry across resolutions and keeps finite shapes at both limits', () => {
    for (const [w, h] of ratios) {
      for (const edge of ['min', 'max'] as const) {
        const limited = spec.controls.reduce((d, ctrl) => change(d, ctrl.key, ctrl[edge]), doc)
        const design = hasOrigin(kind)
          ? withGradient(limited, {
              origin: { x: edge === 'min' ? 0 : 1, y: edge === 'min' ? 1 : 0 },
            })
          : limited
        expect(parseDesign(designJSON(design))).toEqual(design)
        const drawing = layout(design, w, h, 959)
        expect(drawing.shapes.length).toBeGreaterThan(1)
        expect(JSON.stringify(drawing)).not.toMatch(/NaN|Infinity|undefined|null/)
        expect(JSON.stringify(layout(design, w / 4, h / 4, 959)) === JSON.stringify(drawing)).toBe(
          true,
        )
        for (const shape of drawing.shapes) {
          if (shape.type === 'circle') {
            expect(shape.r).toBeGreaterThan(0)
            if (kind === 'Balls') {
              expect(shape.x - shape.r).toBeGreaterThanOrEqual(-0.0001)
              expect(shape.y - shape.r).toBeGreaterThanOrEqual(-0.0001)
              expect(shape.x + shape.r).toBeLessThanOrEqual(drawing.width + 0.0001)
              expect(shape.y + shape.r).toBeLessThanOrEqual(drawing.height + 0.0001)
            }
          }
        }
      }
    }
  })
  it('only enables live time for looping layouts', () => {
    const snap = (t: number) => JSON.stringify(layout(doc, 640, 360, t))
    expect(canPlay(doc)).toBe(spec.moving)
    expect(snap(0) === snap(8000)).toBe(true)
    expect(snap(0) !== snap(2300)).toBe(spec.moving)
    const frozen = setTiming(doc, { frameMs: 1517, speed: 125 })
    if (spec.moving) expect(parseDesign(designJSON(frozen))).toEqual(frozen)
    else expect(() => parseDesign(designJSON(frozen))).toThrow()
  })
  it('exports only local shape and gradient data, independent of user-supplied names', () => {
    const vector = patternSVG({
      ...doc,
      name: '</title><script>bad()</script>',
      frame: frameFor('9:16'),
    })
    expect(vector).toContain('viewBox="0 0 1000 1777.7778"')
    expect(vector).not.toMatch(/<script|image|href=|foreignObject|NaN|Infinity|undefined/)
    expect(vector).toContain('<g id="artwork">')
    const adjusted = patternSVG(withGradient(doc, { softness: 30, grain: 10 }))
    expect(adjusted).toContain('<feTurbulence')
    expect(adjusted).toContain('<feGaussianBlur')
  })
})
