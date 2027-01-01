import { describe, expect, it } from 'vitest'
import {
  addStop,
  artworkKey,
  createDesign,
  designJSON,
  parseDesign,
  removeStop,
  withGradient,
} from './design'
import { catalogue, contrast, familyNames, findSwatches, hsv, toHex } from './colour'
import {
  divide,
  frameFor,
  layoutNames,
  moveNode,
  nodesFor,
  reorder,
  shuffleDesign,
} from './geometry'
import { rasterCSS } from './renderer'

const original = withGradient(createDesign('proof', 123), { kind: 'Mesh' })
describe('Library and picker', () => {
  it('provides 126 unique named swatches, fourteen per family', () => {
    expect(catalogue).toHaveLength(126)
    expect(new Set(catalogue.map((c) => c.hex)).size).toBe(126)
    expect(new Set(catalogue.map((c) => c.name)).size).toBe(126)
    for (const family of familyNames.slice(1))
      expect(findSwatches('', family, 'Curated')).toHaveLength(14)
  })
  it('combines name or hex search with family and ordering', () => {
    expect(findSwatches(' CoBaLt ', 'Blue', 'Hue').map((c) => c.hex)).toEqual(['#2557DA'])
    expect(findSwatches('cobalt', 'Teal', 'Hue')).toEqual([])
    expect(findSwatches('2557da', 'All', 'Lightness').map((c) => c.name)).toEqual(['Cobalt'])
    const hues = findSwatches('', 'All', 'Hue').map((c) => c.hue)
    const levels = findSwatches('', 'All', 'Lightness').map((c) => c.lightness)
    expect(hues).toEqual(hues.toSorted((a, b) => a - b))
    expect(levels).toEqual(levels.toSorted((a, b) => b - a))
  })
  it('round trips HSV including greys, white and black', () => {
    for (const { hex } of catalogue) expect(toHex(hsv(hex))).toBe(hex)
    expect(toHex({ h: 360, s: 100, v: 100 })).toBe('#FF0000')
  })
  it('uses linearized sRGB for black and white contrast', () => {
    expect(contrast('#000000')).toMatchObject({ ink: 'White', rating: 'AAA', best: 21 })
    expect(contrast('#FFFFFF')).toMatchObject({ ink: 'Black', rating: 'AAA', best: 21 })
    expect(contrast('#777777').white).toBeCloseTo(4.478, 2)
    for (const c of catalogue) expect(c.contrast.best).toBeGreaterThanOrEqual(4.5)
  })
})
describe('Mesh geometry and document validation', () => {
  it('allocates complete bands for each anchor count, even after splits', () => {
    for (let n = 2; n <= 8; n++)
      for (const layout of layoutNames) {
        const nodes = nodesFor(n, layout)
        expect(nodes.reduce((sum, p) => sum + p.weight, 0)).toBe(100)
        expect(new Set(nodes.map((p) => p.x + '-' + p.y)).size).toBe(n)
      }
    let doc = original
    for (let i = 0; i < 4; i++) {
      doc = addStop(doc)
      expect(parseDesign(designJSON(doc))).toEqual(doc)
    }
    for (let i = 0; i < 6; i++) {
      doc = removeStop(doc, doc.gradient.stops[1]!.id)
      expect(parseDesign(designJSON(doc))).toEqual(doc)
    }
  })
  it('clamps coordinates and preserves the adjacent weight sum and all other colours', () => {
    const moved = moveNode(original, 1, -100, 125)
    expect(moved.gradient.mesh[1]).toEqual({ x: 0, y: 1, weight: 25 })
    const next = divide(moved.gradient.mesh, 1, 1000)
    expect(next.map((n) => n.weight)).toEqual([25, 49, 1, 25])
    expect(next[1]).toMatchObject({ x: 0, y: 1 })
    expect(moved.gradient.stops).toEqual(original.gradient.stops)
  })
  it('moves colours with stable IDs and leaves stop positions and mesh slots fixed', () => {
    const reordered = reorder(original, 0, 3)
    expect(reordered.gradient.stops[3]?.id).toBe('stop-1')
    expect(reordered.gradient.stops.map((s) => s.position)).toEqual(
      original.gradient.stops.map((s) => s.position),
    )
    expect(reordered.gradient.mesh).toEqual(original.gradient.mesh)
    expect(reorder(reordered, 3, 0)).toEqual(original)
  })
  it('replays the next shuffle after loading, preserving design identity', () => {
    const next = shuffleDesign(original)
    expect(next).toEqual(shuffleDesign(parseDesign(designJSON(original))))
    expect(next.id).toBe(original.id)
    expect(next.seed).not.toBe(original.seed)
    expect(artworkKey(next)).not.toBe(artworkKey(original))
    expect(artworkKey(original)).toBe(
      artworkKey({ ...original, name: 'Copy', id: 'other', seed: 129 }),
    )
    expect(artworkKey(withGradient(original, { grain: 4 }))).not.toBe(
      artworkKey(withGradient({ ...original, seed: 129 }, { grain: 4 })),
    )
  })
  it('validates frame sizes, textures and separate anchor weights', () => {
    for (const mode of ['Fit', '1:1', '4:5', '9:16', '16:9'] as const) {
      const doc = { ...original, frame: frameFor(mode) }
      expect(parseDesign(designJSON(doc))).toEqual(doc)
    }
    const g = original.gradient
    for (const gradient of [
      { ...g, mesh: [] },
      { ...g, grain: 101 },
      { ...g, softness: 2.1 },
      { ...g, mesh: g.mesh.map((p) => ({ ...p, weight: 30 })) },
      { ...g, mesh: g.mesh.map((p) => ({ ...p, x: 1.01 })) },
    ]) {
      expect(() => parseDesign(JSON.stringify({ ...original, gradient }))).toThrow()
    }
    expect(() =>
      parseDesign(
        JSON.stringify({ ...original, frame: { mode: '9:16', width: 1080, height: 1080 } }),
      ),
    ).toThrow()
  })
  it('uses embedded PNG for effects and native CSS for unmodified basic gradients', () => {
    expect(rasterCSS(original)).toBe(true)
    const plain = withGradient(original, { kind: 'Linear' })
    expect(rasterCSS(plain)).toBe(false)
    expect(rasterCSS(withGradient(plain, { softness: 1 }))).toBe(true)
    expect(rasterCSS(withGradient(plain, { grain: 1 }))).toBe(true)
  })
})
