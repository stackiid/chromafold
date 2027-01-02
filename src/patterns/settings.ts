import { isMaterial, recipes as materialRecipes } from '../materials/settings'
import type { Design } from '../editor/design'
import { loopMs } from '../fields/settings'

export const patterns = [
  'Stripes',
  'Bars',
  'Columns',
  'Waves',
  'Rings',
  'Pixel',
  'Blocks',
  'Beehive',
  'Balls',
] as const
export type Pattern = (typeof patterns)[number]
export function isPattern(value: string): value is Pattern {
  return patterns.some((k) => k === value)
}
export type PatternSettings = { frameMs: number; speed: number; values: Record<string, number> }
type Control = {
  key: string
  label: string
  min: number
  max: number
  value: number
  unit: string
  options?: string[]
}
type Recipe = {
  title: string
  palette: [string, string, string, string]
  moving: boolean
  controls: Control[]
  origin?: [number, number]
}
const axis = (
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
): Control => ({ key, label, min, max, value, unit })
const percent = (key: string, label: string, value: number) => axis(key, label, 0, 100, value, '%')
const angle = (value: number) => axis('angle', 'Angle', 0, 360, value, '°')
const space = (value: number) => axis('spacing', 'Spacing', 0, 85, value, '%')
const choice = (label: string, options: string[], value = 0): Control => ({
  ...axis('mode', label, 0, options.length - 1, value),
  options,
})
export const patternsByName: Record<Pattern, Recipe> = {
  Stripes: {
    title: 'Candy twist',
    palette: ['#241055', '#9733CE', '#FF557D', '#FFE695'],
    moving: true,
    controls: [
      axis('count', 'Stripes', 2, 42, 16),
      angle(326),
      space(5),
      percent('wave', 'Waves', 46),
      percent('fade', 'Softness', 62),
    ],
  },
  Bars: {
    title: 'Signal',
    palette: ['#1D1037', '#8F2ADB', '#F97098', '#FFF0AA'],
    moving: true,
    controls: [
      axis('count', 'Bar count', 2, 64, 28),
      space(19),
      percent('envelope', 'Envelope', 76),
      percent('round', 'Roundness', 100),
      choice('Alignment', ['Left', 'Centre', 'Right'], 1),
    ],
  },
  Columns: {
    title: 'Prism',
    palette: ['#111044', '#4857DE', '#E093FF', '#FFF3CE'],
    moving: true,
    controls: [
      axis('count', 'Columns', 2, 56, 14),
      space(0),
      percent('envelope', 'Envelope', 75),
      percent('depth', 'Refraction', 83),
      choice('Direction', ['Left', 'Right']),
    ],
  },
  Waves: {
    title: 'Blue hour',
    palette: ['#100E46', '#384CBE', '#00BBBF', '#C5FFCC'],
    moving: true,
    controls: [
      axis('count', 'Layers', 2, 26, 9),
      percent('height', 'Height', 63),
      axis('frequency', 'Frequency', 1, 9, 2),
      angle(347),
      choice('shape', ['Swell', 'Crest', 'Ripple']),
    ],
  },
  Rings: {
    title: 'Solar echo',
    palette: ['#280F52', '#D0327B', '#FF7540', '#FFF3AE'],
    moving: true,
    origin: [0.38, 0.55],
    controls: [
      axis('count', 'Ripples', 2, 40, 12),
      percent('melt', 'Melt', 35),
      percent('glow', 'Glow', 67),
      axis('sweep', 'Sweep', 0, 360, 236, '°'),
    ],
  },
  Pixel: {
    title: 'Daybreak',
    palette: ['#1B1051', '#535BE0', '#FF7664', '#FFEDA3'],
    moving: true,
    controls: [
      axis('count', 'Blocks across', 3, 48, 26),
      axis('steps', 'Steps', 2, 20, 10),
      percent('weave', 'Weave', 48),
      choice('style', ['Mosaic', 'Weave', 'Dither']),
    ],
  },
  Blocks: {
    title: 'Paper stack',
    palette: ['#041C3F', '#007F91', '#68DEC1', '#FFF4BC'],
    moving: false,
    origin: [0.66, 0.37],
    controls: [
      axis('count', 'Steps', 2, 48, 17),
      axis('width', 'Width', 20, 180, 100, '%'),
      axis('height', 'Height', 20, 180, 100, '%'),
      axis('zoom', 'Zoom', 1, 200, 96, '%'),
      angle(28),
      percent('focus', 'Focus', 62),
    ],
  },
  Beehive: {
    title: 'Amber',
    palette: ['#271838', '#993151', '#F27736', '#FFE99C'],
    moving: false,
    controls: [
      axis('size', 'Cell size', 4, 40, 12, '%'),
      space(6),
      choice('style', ['Faceted', 'Flat', 'Inset']),
      percent('contrast', 'Contrast', 58),
    ],
  },
  Balls: {
    title: 'Bubblegum',
    palette: ['#201452', '#6439DE', '#FF618F', '#FFF4AF'],
    moving: false,
    controls: [
      axis('count', 'Balls across', 1, 28, 7),
      space(8),
      choice('style', ['Gloss', 'Satin', 'Glass']),
      angle(319),
    ],
  },
}
export function patternDefaults(kind: Pattern): PatternSettings {
  return {
    frameMs: 0,
    speed: 100,
    values: Object.fromEntries(patternsByName[kind].controls.map((c) => [c.key, c.value])),
  }
}
export function hasOrigin(kind: string) {
  return kind === 'Rings' || kind === 'Blocks'
}
export function canPlay(doc: Design) {
  const k = doc.gradient.kind
  return isMaterial(k)
    ? materialRecipes[k].moving
    : isPattern(k)
      ? patternsByName[k].moving
      : !!doc.field && k !== 'Still'
}
export function timing(doc: Design) {
  return doc.material ?? doc.pattern ?? doc.field
}
export function setTiming(doc: Design, patch: { speed?: number; frameMs?: number }): Design {
  if (doc.material) return { ...doc, material: { ...doc.material, ...patch } }
  if (doc.pattern) return { ...doc, pattern: { ...doc.pattern, ...patch } }
  if (doc.field) return { ...doc, field: { ...doc.field, ...patch } }
  throw Error('No active timeline.')
}
export function isValidPattern(kind: string, input: unknown): input is PatternSettings {
  if (
    !isPattern(kind) ||
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).length !== 3 ||
    !('values' in input) ||
    !('frameMs' in input) ||
    !('speed' in input)
  )
    return false
  const { values, frameMs, speed } = input
  const { controls, moving } = patternsByName[kind]
  const bounded = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
  if (
    !values ||
    typeof values !== 'object' ||
    Array.isArray(values) ||
    Object.keys(values).length !== controls.length
  )
    return false
  return (
    bounded(frameMs, 0, loopMs - 1) &&
    bounded(speed, 10, 300) &&
    (moving || (speed === 100 && frameMs === 0)) &&
    controls.every(
      (c) =>
        Object.hasOwn(values, c.key) &&
        bounded((values as Record<string, unknown>)[c.key], c.min, c.max),
    )
  )
}
