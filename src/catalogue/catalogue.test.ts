import { describe, expect, it } from 'vitest'
import {
  categories,
  catalogue,
  popular,
  allStyles,
  families,
  surpriseKind,
  presetFor,
  describeStyle,
} from './catalogue'
import { artworkKey, createDesign, parseDesign, designJSON, withGradient } from '../editor/design'
import { canPlay, setTiming } from '../patterns/settings'
import { frameFor } from '../editor/geometry'
import { usesGPU, landscapes, recipes } from '../materials/settings'
import { rasterCSS } from '../editor/renderer'
import { patternSVG } from '../patterns/render'

const base = { ...createDesign('review', 21), frame: frameFor('9:16') }
it('counts distinct style entries exactly once', () => {
  expect(new Set(allStyles).size).toBe(33)
  expect(families.flatMap((f) => [...categories[f]])).toEqual(allStyles)
  expect(
    catalogue
      .filter((c) => c.popular)
      .map((c) => c.kind)
      .sort(),
  ).toEqual([...popular].sort())
  expect(catalogue.filter((c) => c.motion)).toHaveLength(19)
  expect(catalogue.filter((c) => c.engine === 'WebGL2')).toHaveLength(19)
  expect(new Set(catalogue.map((c) => artworkKey(presetFor(base, c.kind)))).size).toBe(33)
})
it('maps every WebGL2 entry to a different local shader', () => {
  const shaders = import.meta.glob<string>('../{fields,materials,scenes}/*.glsl', {
    query: '?raw',
    import: 'default',
    eager: true,
  })
  const files = catalogue
    .filter((c) => c.engine === 'WebGL2')
    .map((c) => Object.entries(shaders).find(([p]) => p.endsWith('/' + c.kind + '.glsl'))?.[1])
  expect(files.every((f) => f?.includes('vec3 field('))).toBe(true)
  expect(new Set(files).size).toBe(files.length)
})
it.each(allStyles)(
  '%s has a working preset, control inventory, motion policy and export metadata',
  (kind) => {
    const info = describeStyle(kind)
    const doc = presetFor(base, kind)
    expect(info.controls.length).toBeGreaterThan(0)
    expect(doc.gradient.kind).toBe(kind)
    expect(doc.gradient.stops.map((s) => s.colour)).toEqual(info.palette)
    expect(doc.frame).toEqual(base.frame)
    expect(doc.id).toBe(base.id)
    expect(doc.name).toBe(info.title)
    expect(parseDesign(designJSON(doc))).toEqual(doc)
    expect(canPlay(doc)).toBe(info.motion)
    expect(usesGPU(doc)).toBe(info.engine === 'WebGL2')
    expect(rasterCSS(doc)).toBe(info.formats.includes('Embedded PNG in CSS'))
    if (info.formats.includes('SVG')) expect(patternSVG(doc)).toContain('<g id="artwork">')
    for (const webgl of [true, false]) {
      const valid = allStyles.filter(
        (k) => k !== kind && (webgl || describeStyle(k).engine !== 'WebGL2'),
      )
      const draws = valid.map((_, i) => surpriseKind(kind, (i + 0.5) / valid.length, webgl))
      expect(draws).toEqual(valid)
    }
  },
)
describe.each(landscapes)('%s', (kind) => {
  const doc = presetFor(base, kind)
  it('rejects foreign controls and invalid limits, keeps the seed in artwork identity', () => {
    expect(artworkKey({ ...doc, seed: 9 })).not.toEqual(artworkKey(doc))
    const settings = doc.material!
    const change = (key: string, value: number) => ({
      ...doc,
      material: { ...settings, values: { ...settings.values, [key]: value } },
    })
    for (const c of recipes[kind].controls) {
      for (const n of [c.min, c.max]) {
        const next = change(c.key, n)
        expect(parseDesign(designJSON(next))).toEqual(next)
        if (n !== c.value) expect(artworkKey(next)).not.toEqual(artworkKey(doc))
      }
      for (const n of [c.min - 1, c.max + 1, c.min + 0.1])
        expect(() => parseDesign(designJSON(change(c.key, n)))).toThrow()
    }
    expect(() => parseDesign(designJSON(change('extra', 1)))).toThrow()
    const frozen = setTiming(doc, { frameMs: 6980, speed: 200 })
    if (canPlay(doc)) expect(parseDesign(designJSON(frozen))).toEqual(frozen)
    else expect(() => parseDesign(designJSON(frozen))).toThrow()
  })
  it('preserves the current colours and drops other settings on type change', () => {
    for (const k of ['Mesh', 'Flow', 'Rings', 'Glow'] as const) {
      const next = withGradient(presetFor(base, k), { kind })
      expect(next.material!.layers).toEqual([])
      expect(next.field).toBeUndefined()
      expect(next.pattern).toBeUndefined()
      expect(next.gradient.stops).toEqual(presetFor(base, k).gradient.stops)
      expect(parseDesign(designJSON(next))).toEqual(next)
    }
  })
})
