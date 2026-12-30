import { describe, it, expect } from 'vitest'
import { colourways, flowImages, nextStudy, paletteVars, samples } from './samples'
describe('Static Studio studies', () => {
  it('keeps every preview style and colourway distinct', () => {
    expect(new Set(samples.map((s) => s.key)).size).toBe(6)
    expect(new Set(colourways.map((s) => s.name)).size).toBe(8)
    expect(new Set(flowImages.values()).size).toBe(8)
  })
  it('matches four display colours to the four swatches', () => {
    for (const study of colourways) {
      const values = study.swatches.map((s) => s[1])
      expect(values).toHaveLength(4)
      expect(new Set(values).size).toBe(4)
      expect(Object.values(paletteVars(study))).toEqual(values)
      for (const value of values) expect(value).toMatch(/^#[0-9A-F]{6}$/)
    }
  })
  it('uses only palette colours in recoloured SVGs', () => {
    for (const study of colourways.slice(1)) {
      const sample = decodeURIComponent(flowImages.get(study) ?? '')
      expect(new Set(sample.match(/#[0-9a-f]{6}\b/gi))).toEqual(
        new Set(study.swatches.map((s) => s[1])),
      )
    }
  })
  it('shuffles to every other preset without repeating the current one', () => {
    for (const current of colourways) {
      const choices = colourways
        .slice(1)
        .map((_, i) => nextStudy(current, (i + 0.5) / (colourways.length - 1)))
      expect(choices).toEqual(colourways.filter((entry) => entry !== current))
    }
  })
})
