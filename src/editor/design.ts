import { colourways, type Study } from '../studio/samples'

export const kinds = ['Linear', 'Radial', 'Conic'] as const
export type Kind = (typeof kinds)[number]
export type Stop = { id: string; colour: string; position: number }
export type Point = { x: number; y: number }
type LayerRef = { type: 'gradient'; ref: string }
export type Design = {
  version: 1
  id: string
  name: string
  seed: number
  frame: { width: 1080; height: 1080 }
  layers: [LayerRef]
  gradient: {
    id: string
    kind: Kind
    angle: number
    origin: Point
    stops: Stop[]
  }
}
export const maxStops = 8
export const maxBytes = 32 * 1024
export const percent = (n: number) => Math.round(n * 100)
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

export function createDesign(id: string, seed: number): Design {
  const study = colourways[0]
  return {
    version: 1,
    id,
    name: study.name,
    seed,
    frame: { width: 1080, height: 1080 },
    layers: [{ type: 'gradient', ref: 'paint' }],
    gradient: {
      id: 'paint',
      kind: 'Linear',
      angle: 137,
      origin: { x: 0.48, y: 0.46 },
      stops: study.swatches.map(([, colour], i) => ({
        id: 'stop-' + (i + 1),
        colour,
        position: [0, 0.34, 0.68, 1][i]!,
      })),
    },
  }
}

export function newDesign() {
  const numbers = crypto.getRandomValues(new Uint32Array(3))
  return createDesign(
    'cf-' + numbers[0]!.toString(36) + '-' + numbers[1]!.toString(36),
    numbers[2]!,
  )
}

export function withGradient(doc: Design, patch: Partial<Omit<Design['gradient'], 'id'>>): Design {
  return { ...doc, gradient: { ...doc.gradient, ...patch } }
}

export function applyPalette(doc: Design, study: Study): Design {
  const old = doc.gradient.stops
  const fallback = createDesign(doc.id, doc.seed).gradient.stops
  const used = new Set(old.map((s) => s.id))
  const stops = study.swatches.map(([, colour], i) => {
    const id = old[i]?.id ?? unusedId(used)
    used.add(id)
    return { id, colour, position: (old.length === 4 ? old : fallback)[i]!.position }
  })
  return { ...withGradient(doc, { stops }), name: study.name }
}

export function selectedPalette(doc: Design) {
  const stops = doc.gradient.stops
  return colourways.find(
    (study) => stops.length === 4 && study.swatches.every(([, hex], i) => hex === stops[i]?.colour),
  )
}

export function limits(stops: Stop[], index: number) {
  const before = stops[index - 1],
    after = stops[index + 1]
  return {
    min: before ? percent(before.position) + 1 : 0,
    max: after ? percent(after.position) - 1 : 100,
  }
}

export function changeStop(
  doc: Design,
  id: string,
  patch: Partial<Pick<Stop, 'position' | 'colour'>>,
) {
  const stops = doc.gradient.stops.map((stop, i, list) => {
    if (stop.id !== id) return stop
    const { min, max } = limits(list, i)
    return {
      ...stop,
      ...patch,
      position: clamp(percent(patch.position ?? stop.position), min, max) / 100,
    }
  })
  return withGradient(doc, { stops })
}

export function removeStop(doc: Design, id: string) {
  if (doc.gradient.stops.length <= 2) return doc
  return withGradient(doc, { stops: doc.gradient.stops.filter((stop) => stop.id !== id) })
}

function unusedId(ids: Set<string>) {
  let n = 1
  while (ids.has('stop-' + n)) n++
  return 'stop-' + n
}

function mix(a: string, b: string, fraction: number) {
  const channel = (colour: string, i: number) => Number.parseInt(colour.slice(i, i + 2), 16)
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(channel(a, i) * (1 - fraction) + channel(b, i) * fraction)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
      .toUpperCase()
  )
}

// Insert in the widest free interval, including solid areas outside the end stops.
export function addStop(doc: Design): Design {
  const stops = doc.gradient.stops
  if (stops.length >= maxStops) return doc
  let index = 0,
    gap = -1
  for (let i = 0; i <= stops.length; i++) {
    const width = percent(stops[i]?.position ?? 1) - percent(stops[i - 1]?.position ?? 0)
    if (width > gap) {
      index = i
      gap = width
    }
  }
  const left = stops[index - 1],
    right = stops[index]
  const offset = Math.round(gap / 2)
  const position = (percent(left?.position ?? 0) + offset) / 100
  const colour =
    left && right ? mix(left.colour, right.colour, offset / gap) : (left ?? right)!.colour
  const id = unusedId(new Set(stops.map((s) => s.id)))
  return withGradient(doc, { stops: stops.toSpliced(index, 0, { id, position, colour }) })
}

function record(value: unknown, keys: string): asserts value is Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).sort().join(' ') !== keys.split(' ').sort().join(' ')
  ) {
    throw new Error('Missing or unexpected fields in the design.')
  }
}
function isId(n: unknown): n is string {
  return typeof n === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(n)
}
function isUnit(n: unknown): n is number {
  return typeof n === 'number' && n >= 0 && n <= 1 && percent(n) / 100 === n
}

export function parseDesign(text: string): Design {
  if (new TextEncoder().encode(text).length > maxBytes)
    throw new Error('Choose a JSON file of 32 KB or less.')
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON. Choose a Chromafold design file.')
  }
  record(data, 'version id name seed frame layers gradient')
  if (data.version !== 1) throw new Error('Unsupported version. Choose a version 1 design.')
  if (
    !isId(data.id) ||
    typeof data.name !== 'string' ||
    !data.name.trim() ||
    data.name.length > 48 ||
    /[\p{Cc}\p{Cf}]/u.test(data.name) ||
    typeof data.seed !== 'number' ||
    !Number.isInteger(data.seed) ||
    data.seed < 0 ||
    data.seed > 0xffffffff
  )
    throw new Error('Invalid design name, ID or seed.')
  record(data.frame, 'width height')
  if (data.frame.width !== 1080 || data.frame.height !== 1080)
    throw new Error('This version supports 1080 × 1080 PNG frames.')
  const g = data.gradient
  record(g, 'id kind angle origin stops')
  if (!Array.isArray(data.layers) || data.layers.length !== 1)
    throw new Error('Expected one gradient layer.')
  const ref: unknown = data.layers[0]
  record(ref, 'type ref')
  if (!isId(g.id) || ref.type !== 'gradient' || ref.ref !== g.id)
    throw new Error('Invalid gradient reference.')
  record(g.origin, 'x y')
  if (
    !kinds.some((k) => k === g.kind) ||
    typeof g.angle !== 'number' ||
    !Number.isInteger(g.angle) ||
    g.angle < 0 ||
    g.angle > 360 ||
    !isUnit(g.origin.x) ||
    !isUnit(g.origin.y)
  )
    throw new Error('Invalid gradient type, angle or origin.')
  if (!Array.isArray(g.stops) || g.stops.length < 2 || g.stops.length > maxStops)
    throw new Error('Use 2 to 8 colour stops.')
  const seen = new Set<string>()
  let prev = -1
  for (const stop of g.stops as unknown[]) {
    record(stop, 'id colour position')
    if (
      !isId(stop.id) ||
      seen.has(stop.id) ||
      typeof stop.colour !== 'string' ||
      !/^#[0-9a-fA-F]{6}$/.test(stop.colour) ||
      !isUnit(stop.position) ||
      stop.position <= prev
    )
      throw new Error(
        'Check stop IDs, six-digit hex colours and ascending whole-percent positions.',
      )
    prev = stop.position
    seen.add(stop.id)
  }
  return data as Design
}

export function designJSON(doc: Design) {
  return JSON.stringify(doc, null, 2) + '\n'
}
