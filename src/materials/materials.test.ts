import { describe, expect, it } from 'vitest'
import {
  createDesign,
  artworkKey,
  designJSON,
  parseDesign,
  materialPreset,
  withGradient,
} from '../editor/design'
import { frameFor } from '../editor/geometry'
import { canPlay, timing, setTiming } from '../patterns/settings'
import { patternSVG } from '../patterns/render'
import {
  materials,
  recipes,
  usesGPU,
  validSurface,
  withLayers,
  extraLayer,
  reorder,
  updateLayer,
  surfaceDefaults,
} from './settings'
import { segments } from './curves'
import { lettering } from './lettering'

const base = createDesign('material', 1234)

describe.each(materials)('%s', (kind) => {
  const doc = materialPreset(base, kind)
  const spec = recipes[kind]
  const surface = doc.material!
  it('preserves the palette and all material parameters in version 5', () => {
    expect(doc.version).toBe(5)
    expect(doc.gradient.stops.map((s) => s.colour)).toEqual(spec.palette)
    expect(doc.seed).toBe(spec.seed)
    expect(parseDesign(designJSON(doc))).toEqual(doc)
    expect(usesGPU(doc)).toBe(kind !== 'Prism')
    for (const c of spec.controls) {
      const changed = (n: number) => ({
        ...doc,
        material: { ...surface, values: { ...surface.values, [c.key]: n } },
      })
      for (const n of [c.max + 1, c.min - 1, c.min + 0.1, Infinity])
        expect(() => parseDesign(designJSON(changed(n)))).toThrow()
      for (const n of [c.min, c.max]) {
        const next = changed(n)
        expect(parseDesign(designJSON(next))).toEqual(next)
        if (c.value !== n) expect(artworkKey(next)).not.toEqual(artworkKey(doc))
      }
    }
  })
  it('isolates incompatible settings and refuses unknown properties', () => {
    for (const target of ['Mesh', 'Linear', 'Sky', 'Rings'] as const) {
      const previous = withGradient(doc, { kind: target })
      expect(previous.material).toBeUndefined()
      expect(parseDesign(designJSON(previous))).toEqual(previous)
      const next = withGradient(previous, { kind })
      expect(next.gradient.stops).toEqual(doc.gradient.stops)
      expect(next.pattern).toBeUndefined()
      expect(next.field).toBeUndefined()
      expect(parseDesign(designJSON(next))).toEqual(next)
    }
    for (const patch of [
      { field: {} },
      { pattern: {} },
      { version: 4 },
      { seed: -1 },
      { seed: 2 ** 32 },
      { material: { ...surface, unknown: 1 } },
      { material: { ...surface, values: { ...surface.values, bonus: 0 } } },
    ])
      expect(() => parseDesign(JSON.stringify({ ...doc, ...patch }))).toThrow()
  })
  it('distinguishes fixed and moving frames and checks the playhead', () => {
    expect(canPlay(doc)).toBe(spec.moving)
    expect(timing(doc)).toEqual(surface)
    const frozen = setTiming(doc, { speed: 125, frameMs: 7999 })
    if (spec.moving) expect(parseDesign(designJSON(frozen))).toEqual(frozen)
    else expect(() => parseDesign(designJSON(frozen))).toThrow()
    for (const patch of [{ frameMs: -1 }, { frameMs: 8000 }, { speed: 9 }, { speed: 301 }]) {
      expect(() => parseDesign(designJSON(setTiming(doc, patch)))).toThrow()
    }
  })
})

describe.each(['Lines', 'Glow'] as const)('%s stack', (kind) => {
  const doc = materialPreset(base, kind)
  const layers = doc.material!.layers
  it('adds one distinct layer and places it in front without changing the original', () => {
    const added = extraLayer(kind, layers)!
    const full = withLayers(doc, [...layers, added])
    expect(extraLayer(kind, full.material!.layers)).toBeUndefined()
    expect(parseDesign(designJSON(full))).toEqual(full)
    expect(reorder(full, added.id, 1)).toBe(full)
    expect(reorder(full, 0, 1)).toBe(full)
    const moved = reorder(full, added.id, -1)
    expect(artworkKey(moved)).not.toEqual(artworkKey(full))
    expect(reorder(moved, added.id, 1)).toEqual(full)
    expect(layers.map((l) => l.id)).toEqual([1, 2, 3])
    const adjusted = updateLayer(doc, { ...layers[0]!, tone: 91 })
    expect(artworkKey(adjusted)).not.toEqual(artworkKey(doc))
  })
  it('rejects empty, duplicate, out of range and mixed layer records', () => {
    const valid = (items: unknown[]) => validSurface(kind, { ...doc.material, layers: items })
    const first = layers[0]!
    expect(valid([])).toBe(false)
    expect(valid([...layers, first])).toBe(false)
    expect(valid(surfaceDefaults(kind === 'Lines' ? 'Glow' : 'Lines').layers)).toBe(false)
    for (const bad of [
      { id: 5 },
      { size: 0 },
      { tone: 101 },
      { rotation: -1 },
      { shape: 4 },
      { points: [{ x: 3, y: 2 }] },
      { text: 'a'.repeat(17) },
      { text: '<svg>' },
      { x: NaN },
    ]) {
      expect(valid([{ ...first, ...bad }])).toBe(false)
    }
  })
})

it('samples cubic endpoints at the same coordinates at both quality levels', () => {
  const m = surfaceDefaults('Lines')
  for (const count of [12, 28]) {
    const data = segments(m, 1200, 600, count)
    expect(data[0]).toBeCloseTo(-0.86)
    expect(data[1]).toBeCloseTo(0.14)
    expect(data[4 * count - 2]).toBeCloseTo(0.84)
    expect(data[4 * count - 1]).toBeCloseTo(-0.33)
    expect(data.every(Number.isFinite)).toBe(true)
  }
})
it('stores short uppercase tube labels separately on each path', () => {
  const doc = materialPreset(base, 'Lines')
  const l = doc.material!.layers[0]!
  if (l.type !== 'path') throw Error('Expected path')
  const changed = updateLayer(doc, { ...l, text: 'AB 8.' })
  expect(artworkKey(changed)).not.toEqual(artworkKey(doc))
  const data = lettering(parseDesign(designJSON(changed)).material!.layers)
  expect(data[0]).not.toBe(0)
  expect(data[0]).not.toBe(data[4])
  expect(data[1]).toBe(0)
  expect(data[8]).toBe(0)
})
it('keeps Prism vectors editable for all facets and aspect ratios', () => {
  const doc = materialPreset(base, 'Prism')
  for (const mode of ['1:1', '9:16', '16:9'] as const) {
    const variants = [0, 1, 2].map((shape) => {
      const next = {
        ...doc,
        frame: frameFor(mode),
        material: {
          ...doc.material!,
          values: { ...doc.material!.values, shape, count: 38, angle: 90 },
        },
      }
      const xml = patternSVG(next)
      expect(xml).toContain('<linearGradient')
      expect(xml).not.toMatch(/NaN|Infinity|undefined|<image|<script/)
      expect(patternSVG(setTiming(next, { frameMs: 4221 }))).not.toEqual(xml)
      return xml
    })
    expect(new Set(variants).size).toBe(3)
  }
})
