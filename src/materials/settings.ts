import type { Design } from '../editor/design'
import { loopMs } from '../fields/settings'

export const materials = ['Silk', 'Watercolors', 'Prism', 'Lines', 'Glow', 'Glassy'] as const
export type Material = (typeof materials)[number]
export const scenes = ['Forms', 'Glint', 'Mist', 'Skyline'] as const
export const originals = ['Beacon', 'Slipstream', 'Impasto'] as const
export const landscapes = [...scenes, ...originals] as const
export type SceneKind = (typeof landscapes)[number]
export type SurfaceKind = Material | SceneKind
export function isScene(k: string): k is SceneKind {
  return landscapes.some((s) => s === k)
}
export function isSurface(k: string): k is SurfaceKind {
  return isScene(k) || materials.some((s) => s === k)
}
export function usesGPU(doc: Design) {
  return !!doc.field || (!!doc.material && doc.gradient.kind !== 'Prism')
}
export type Knot = { x: number; y: number }
type Base = { id: number; tone: number; size: number }
export type Stroke = Base & { type: 'path'; text: string; points: Knot[] }
export type Shape = Base & { type: 'shape'; shape: number; rotation: number; x: number; y: number }
export type Layer = Stroke | Shape
export type Surface = {
  frameMs: number
  speed: number
  values: Record<string, number>
  layers: Layer[]
}
export const pointNames = ['Start', 'Handle 1', 'Handle 2', 'End']
export const shapeNames = ['Circle', 'Capsule', 'Diamond', 'Box'] as const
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
  seed: number
  palette: [string, string, string, string]
  moving: boolean
  controls: Control[]
}
const knob = (
  key: string,
  label: string,
  value: number,
  min = 0,
  max = 100,
  unit = '%',
): Control => ({ key, label, min, max, unit, value })
const angle = (key: string, label: string, n: number) => knob(key, label, n, 0, 360, '°')
const choice = (key: string, label: string, n: number, options: string[]): Control => ({
  ...knob(key, label, n, 0, options.length - 1, ''),
  options,
})
export const recipes: Record<SurfaceKind, Recipe> = {
  Forms: {
    title: 'Petal press',
    seed: 5147,
    moving: false,
    palette: ['#231047', '#8B34D9', '#FD604D', '#FFE2A0'],
    controls: [
      choice('form', 'Silhouette', 0, ['Petals', 'Star', 'Clover', 'Orbit']),
      knob('scale', 'Scale', 62),
      angle('rotation', 'Rotation', 22),
      knob('twist', 'Distortion', 53),
      knob('blur', 'Object blur', 8),
      knob('paper', 'Backdrop', 83),
      knob('offset', 'Offset', 50),
      knob('copies', 'Layers', 5, 1, 8, ''),
    ],
  },
  Glint: {
    title: 'Wish dust',
    seed: 817,
    moving: true,
    palette: ['#060922', '#2934AE', '#C371FF', '#FFE7B6'],
    controls: [
      knob('density', 'Density', 48),
      knob('size', 'Star size', 52),
      knob('bloom', 'Bloom', 58),
      knob('pulse', 'Twinkle', 74),
      angle('tilt', 'Ray angle', 15),
      knob('veil', 'Nebula', 63),
      choice('rays', 'Star shape', 0, ['Cross', 'Diamond', 'Flare']),
    ],
  },
  Mist: {
    title: 'Peach valley',
    seed: 2941,
    moving: true,
    palette: ['#141A43', '#57599E', '#F48279', '#FFE2A1'],
    controls: [
      knob('peaks', 'Peak height', 56),
      knob('fog', 'Fog', 60),
      knob('sun', 'Sun size', 58),
      knob('sunX', 'Sun position', 64, 8, 92),
      knob('layers', 'Ranges', 6, 2, 8, ''),
      knob('sky', 'Sky light', 69),
      knob('drift', 'Drift', 48),
      knob('rugged', 'Roughness', 62),
    ],
  },
  Skyline: {
    title: 'Blue hour city',
    seed: 3549,
    moving: false,
    palette: ['#090E31', '#4F46AD', '#FC6194', '#FFCB74'],
    controls: [
      knob('height', 'Tower height', 56),
      knob('count', 'Buildings', 17, 6, 34, ''),
      knob('lights', 'Windows', 56),
      knob('horizon', 'Horizon', 70, 55, 85),
      knob('sun', 'Sun size', 49),
      knob('water', 'Reflection', 78),
      choice('roofs', 'Roofs', 0, ['Mixed', 'Flat', 'Spire']),
      knob('haze', 'Haze', 51),
    ],
  },
  Beacon: {
    title: 'Threshold',
    seed: 5103,
    moving: true,
    palette: ['#0E071C', '#5514BE', '#FD5369', '#FFF3B6'],
    controls: [
      choice('mask', 'Aperture', 0, ['Arch', 'Diamond', 'Circle', 'Door']),
      knob('size', 'Scale', 57),
      knob('tip', 'Taper', 67),
      knob('soft', 'Feather', 34),
      knob('power', 'Radiance', 71),
      knob('background', 'Backdrop', 42),
      knob('grain', 'Dust', 37),
      angle('angle', 'Rotation', 0),
    ],
  },
  Slipstream: {
    title: 'Tidal silk',
    seed: 1188,
    moving: true,
    palette: ['#0B1653', '#116DE9', '#00D5BA', '#FFF0B0'],
    controls: [
      knob('count', 'Bands', 9, 3, 24, ''),
      knob('curl', 'Bend', 61),
      knob('seam', 'Seam', 44),
      knob('flow', 'Flow', 53),
      angle('tilt', 'Angle', 329),
      choice('direction', 'Direction', 0, ['Forward', 'Reverse']),
      knob('contrast', 'Contrast', 62),
    ],
  },
  Impasto: {
    title: 'Citrus grove',
    seed: 681,
    moving: false,
    palette: ['#042B37', '#058472', '#FF593E', '#FFCD53'],
    controls: [
      knob('layers', 'Strokes', 11, 3, 18, ''),
      angle('tilt', 'Tilt', 318),
      knob('rough', 'Bristles', 68),
      knob('glow', 'Glow', 48),
      knob('vivid', 'Vividness', 79),
      knob('tooth', 'Canvas grain', 55),
      knob('spread', 'Width', 56),
      knob('opacity', 'Pigment', 79),
    ],
  },

  Silk: {
    title: 'Mulberry',
    seed: 907,
    palette: ['#110921', '#511760', '#D04682', '#FFE2B8'],
    moving: true,
    controls: [
      knob('folds', 'Folds', 6, 2, 18, ''),
      knob('depth', 'Depth', 67),
      knob('gather', 'Gather', 53),
      angle('light', 'Light angle', 318),
      angle('direction', 'Direction', 31),
      knob('weave', 'Weave', 41),
    ],
  },
  Watercolors: {
    title: 'Salt garden',
    seed: 4831,
    palette: ['#174D75', '#0AA19C', '#ED6163', '#FFBD49'],
    moving: false,
    controls: [
      knob('wet', 'Wetness', 54),
      knob('ink', 'Pigment', 77),
      knob('edge', 'Dry edges', 56),
      knob('paper', 'Paper', 46),
      knob('layers', 'Washes', 6, 2, 9, ''),
      knob('spread', 'Spread', 56),
    ],
  },
  Prism: {
    title: 'Spectrum',
    seed: 464,
    palette: ['#190D52', '#504BE0', '#FC548B', '#FFE794'],
    moving: true,
    controls: [
      knob('count', 'Strips', 12, 3, 38, ''),
      angle('angle', 'Angle', 336),
      knob('height', 'Height', 61),
      knob('width', 'Facet width', 72, 5, 100),
      knob('blend', 'Blend', 64),
      choice('shape', 'Facet', 0, ['Diamond', 'Sawtooth', 'Kite']),
    ],
  },
  Lines: {
    title: 'Loop studio',
    seed: 363,
    palette: ['#120827', '#5C36E6', '#FF476C', '#FFE9A5'],
    moving: false,
    controls: [
      knob('thickness', 'Thickness', 57, 5, 100),
      knob('taper', 'Taper', 58),
      knob('curl', 'Curl', 24),
      knob('shading', 'Shading', 77),
      angle('light', 'Light angle', 320),
    ],
  },
  Glow: {
    title: 'After hours',
    seed: 151,
    palette: ['#0B0A32', '#433CFC', '#FF388B', '#FFB742'],
    moving: false,
    controls: [
      knob('edge', 'Edge glow', 84),
      knob('halo', 'Halo', 63),
      knob('body', 'Fill', 54),
      angle('light', 'Light angle', 326),
      knob('blur', 'Diffusion', 23),
    ],
  },
  Glassy: {
    title: 'Polar lens',
    seed: 355,
    palette: ['#121544', '#1872E1', '#21E1BC', '#FFDFB9'],
    moving: true,
    controls: [
      knob('count', 'Tiles across', 7, 2, 23, ''),
      knob('frost', 'Frost', 37),
      knob('refract', 'Refraction', 67),
      knob('lens', 'Lens', 53),
      knob('rim', 'Edge light', 72),
      choice('shape', 'Tile shape', 0, ['Squircle', 'Circle', 'Square']),
      angle('direction', 'Direction', 16),
    ],
  },
}

function path(id: number, tone: number, size: number, coords: number[]): Stroke {
  return {
    type: 'path',
    text: '',
    id,
    tone,
    size,
    points: [0, 2, 4, 6].map((i) => ({ x: coords[i]!, y: coords[i + 1]! })),
  }
}
function shape(
  id: number,
  tone: number,
  size: number,
  x: number,
  y: number,
  rotation: number,
  style: number,
): Shape {
  return { type: 'shape', id, tone, size, x, y, rotation, shape: style }
}
const paths = [
  path(1, 36, 74, [7, 64, 33, 0, 64, 88, 92, 17]),
  path(2, 94, 54, [10, 18, 67, 96, 49, 9, 86, 82]),
  path(3, 67, 82, [5, 89, 29, 11, 76, 8, 94, 64]),
  path(4, 80, 49, [10, 35, 72, 2, 33, 88, 91, 80]),
]
const shapes = [
  shape(1, 34, 72, 34, 43, 0, 0),
  shape(2, 97, 52, 64, 38, 27, 3),
  shape(3, 67, 70, 54, 62, 333, 1),
  shape(4, 50, 51, 43, 51, 12, 2),
]
export function extraLayer(k: string, layers: Layer[]) {
  const source = k === 'Lines' ? paths : shapes
  return source.find((item) => layers.every((row) => row.id !== item.id))
}
export function surfaceDefaults(k: SurfaceKind): Surface {
  return {
    frameMs: 0,
    speed: 100,
    values: Object.fromEntries(recipes[k].controls.map((c) => [c.key, c.value])),
    layers: k === 'Glow' ? shapes.slice(0, 3) : k === 'Lines' ? paths.slice(0, 3) : [],
  }
}
export function withLayers(doc: Design, layers: Layer[]): Design {
  if (!doc.material) throw new Error('No material selected.')
  return { ...doc, material: { ...doc.material, layers } }
}
export function updateLayer(doc: Design, layer: Layer) {
  return withLayers(
    doc,
    doc.material!.layers.map((l) => (l.id === layer.id ? layer : l)),
  )
}
export function reorder(doc: Design, id: number, delta: -1 | 1) {
  const stack = [...doc.material!.layers]
  const index = stack.findIndex((l) => l.id === id)
  if (index < 0 || index + delta < 0 || index + delta >= stack.length) return doc
  const [layer] = stack.splice(index, 1)
  stack.splice(index + delta, 0, layer!)
  return withLayers(doc, stack)
}
function exact(value: unknown, keys: string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((k) => Object.hasOwn(value, k))
  )
}
function whole(n: unknown, min = 0, max = 100): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
}
function validLayer(kind: SurfaceKind, row: unknown): row is Layer {
  const stroke = kind === 'Lines'
  if (
    !exact(row, [
      'id',
      'type',
      'tone',
      'size',
      ...(stroke ? ['points', 'text'] : ['shape', 'x', 'y', 'rotation']),
    ]) ||
    !whole(row.id, 1, 4) ||
    !whole(row.tone) ||
    !whole(row.size, 5, 100)
  )
    return false
  if (stroke)
    return (
      row.type === 'path' &&
      typeof row.text === 'string' &&
      /^[A-Z0-9. -]{0,16}$/.test(row.text) &&
      Array.isArray(row.points) &&
      row.points.length === 4 &&
      row.points.every((p: unknown) => exact(p, ['x', 'y']) && whole(p.x) && whole(p.y))
    )
  return (
    row.type === 'shape' &&
    whole(row.x) &&
    whole(row.y) &&
    whole(row.rotation, 0, 360) &&
    whole(row.shape, 0, shapeNames.length - 1)
  )
}
export function validSurface(kind: string, data: unknown): data is Surface {
  if (!isSurface(kind) || !exact(data, ['frameMs', 'speed', 'values', 'layers'])) return false
  const { values, frameMs, speed, layers } = data
  const { controls, moving } = recipes[kind]
  if (
    !whole(frameMs, 0, loopMs - 1) ||
    !whole(speed, 10, 300) ||
    (!moving && (frameMs !== 0 || speed !== 100))
  )
    return false
  if (
    !exact(
      values,
      controls.map((c) => c.key),
    ) ||
    !controls.every((c) => whole(values[c.key], c.min, c.max))
  )
    return false
  if (!Array.isArray(layers)) return false
  if (kind !== 'Lines' && kind !== 'Glow') return layers.length === 0
  const seen = new Set<number>()
  for (const row of layers as unknown[]) {
    if (!validLayer(kind, row) || seen.has(row.id)) return false
    seen.add(row.id)
  }
  return layers.length > 0 && layers.length <= 4
}
export function materialKey(doc: Design) {
  const k = doc.gradient.kind,
    m = doc.material
  if (!m || !isSurface(k)) return null
  return [
    m.frameMs,
    m.speed,
    ...recipes[k].controls.map((c) => m.values[c.key]),
    m.layers.map((l) => [
      l.id,
      l.tone,
      l.size,
      ...(l.type === 'path'
        ? [l.text, ...l.points.flatMap((p) => [p.x, p.y])]
        : [l.x, l.y, l.rotation, l.shape]),
    ]),
  ]
}
