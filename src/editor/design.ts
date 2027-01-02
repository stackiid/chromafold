import {
  isSurface,
  recipes as materialRecipes,
  materialKey,
  surfaceDefaults,
  validSurface,
  type Surface,
  type SurfaceKind,
} from '../materials/settings'
import {
  hasOrigin,
  isPattern,
  isValidPattern,
  patternDefaults,
  patternsByName,
  type Pattern,
  type PatternSettings,
} from '../patterns/settings'
import {
  isField,
  defaults,
  loopMs,
  recipes,
  type Field,
  type FieldSettings,
} from '../fields/settings'
import { frameFor, frames, nodesFor, type Node, type FrameMode } from './geometry'
import { colourways, type Study } from '../studio/samples'

export const kinds = ['Linear', 'Radial', 'Conic', 'Mesh'] as const
export type Kind = (typeof kinds)[number] | Field | Pattern | SurfaceKind
export type Stop = { id: string; colour: string; position: number }
export type Point = { x: number; y: number }
type LayerRef = { type: 'gradient'; ref: string }
export type Design = {
  version: 2 | 3 | 4 | 5
  material?: Surface
  pattern?: PatternSettings
  field?: FieldSettings
  id: string
  name: string
  seed: number
  frame: ReturnType<typeof frameFor>
  layers: [LayerRef]
  gradient: {
    id: string
    kind: Kind
    angle: number
    origin: Point
    stops: Stop[]
    mesh: Node[]
    softness: number
    grain: number
  }
}
export const maxStops = 8
export const maxBytes = 32 * 1024
export const percent = (n: number) => Math.round(n * 100)
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

export function createDesign(id: string, seed: number): Design {
  const study = colourways[0]
  return {
    version: 2,
    id,
    name: study.name,
    seed,
    frame: frameFor('Fit'),
    layers: [{ type: 'gradient', ref: 'paint' }],
    gradient: {
      id: 'paint',
      kind: 'Linear',
      angle: 137,
      mesh: nodesFor(4),
      softness: 0,
      grain: 0,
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
  const gradient = { ...doc.gradient, ...patch }
  if (gradient.mesh.length !== gradient.stops.length)
    gradient.mesh = nodesFor(gradient.stops.length)
  const result: Design = { ...doc, gradient, version: 2 }
  delete result.material
  delete result.field
  delete result.pattern
  if (isSurface(gradient.kind)) {
    const material =
      doc.material && doc.gradient.kind === gradient.kind
        ? doc.material
        : surfaceDefaults(gradient.kind)
    return { ...result, version: 5, material }
  }
  if (isPattern(gradient.kind)) {
    const pattern =
      doc.pattern && doc.gradient.kind === gradient.kind
        ? doc.pattern
        : patternDefaults(gradient.kind)
    if (doc.gradient.kind !== gradient.kind && hasOrigin(gradient.kind)) {
      const [x, y] = patternsByName[gradient.kind].origin!
      gradient.origin = { x, y }
    }
    return { ...result, version: 4, pattern }
  }
  if (isField(gradient.kind)) {
    const field =
      doc.field && doc.gradient.kind === gradient.kind ? doc.field : defaults(gradient.kind)
    return { ...result, version: 3, field }
  }
  return result
}

export function materialPreset(doc: Design, kind: SurfaceKind): Design {
  const spec = materialRecipes[kind]
  const base = createDesign(doc.id, spec.seed)
  const stops = base.gradient.stops.map((s, i) => ({ ...s, colour: spec.palette[i]! }))
  return withGradient({ ...base, name: spec.title, frame: doc.frame }, { kind, stops })
}
export function patternPreset(doc: Design, kind: Pattern): Design {
  const recipe = patternsByName[kind]
  const base = createDesign(doc.id, doc.seed)
  const stops = base.gradient.stops.map((s, i) => ({ ...s, colour: recipe.palette[i]! }))
  return withGradient({ ...base, name: recipe.title, frame: doc.frame }, { kind, stops })
}
export function fieldPreset(doc: Design, kind: Field): Design {
  const recipe = recipes[kind]
  const base = createDesign(doc.id, recipe.seed)
  const stops = base.gradient.stops.map((s, i) => ({ ...s, colour: recipe.palette[i]! }))
  return withGradient(
    { ...base, name: recipe.title, frame: doc.frame },
    { kind, stops, grain: recipe.grain },
  )
}
export function setField(doc: Design, patch: Partial<FieldSettings>): Design {
  if (!doc.field) throw new Error('No active field.')
  return { ...doc, field: { ...doc.field, ...patch } }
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
  const { stops, mesh } = doc.gradient
  const index = stops.findIndex((s) => s.id === id)
  if (index < 0) return doc
  const next = mesh.toSpliced(index, 1)
  const target = Math.min(index, next.length - 1)
  next[target] = { ...next[target]!, weight: next[target]!.weight + mesh[index]!.weight }
  return withGradient(doc, { stops: stops.toSpliced(index, 1), mesh: next })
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
  const mesh = [...doc.gradient.mesh]
  const heavy = mesh.reduce((a, n, i) => (n.weight > mesh[a]!.weight ? i : a), 0)
  const weight = Math.floor(mesh[heavy]!.weight / 2)
  mesh[heavy] = { ...mesh[heavy]!, weight: mesh[heavy]!.weight - weight }
  const candidates = [...nodesFor(8), { x: 0.5, y: 0.5 }]
  const distance = (p: Point) => Math.min(...mesh.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))
  const { x, y } = candidates.sort((a, b) => distance(b) - distance(a))[0]!
  mesh.splice(index, 0, { x, y, weight })
  return withGradient(doc, { stops: stops.toSpliced(index, 0, { id, position, colour }), mesh })
}

function record(value: unknown, keys: string): asserts value is Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.split(' ').length ||
    keys.split(' ').some((k) => !Object.hasOwn(value, k))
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
  const animated =
    typeof data === 'object' && data !== null && 'version' in data && data.version === 3
  const surface =
    typeof data === 'object' && data !== null && 'version' in data && data.version === 5
  const patterned =
    typeof data === 'object' && data !== null && 'version' in data && data.version === 4
  record(
    data,
    'version id name seed frame layers gradient' +
      (surface ? ' material' : patterned ? ' pattern' : animated ? ' field' : ''),
  )
  if (
    data.version !== 1 &&
    data.version !== 2 &&
    data.version !== 3 &&
    data.version !== 4 &&
    data.version !== 5
  )
    throw new Error('Choose a Chromafold version 1, 2, 3, 4 or 5 design.')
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
  const legacy = data.version === 1
  record(data.frame, legacy ? 'width height' : 'mode width height')
  const mode = legacy ? 'Fit' : data.frame.mode
  if (typeof mode !== 'string' || !Object.hasOwn(frames, mode))
    throw new Error('Unsupported frame.')
  const frame = frameFor(mode as FrameMode)
  if (data.frame.width !== frame.width || data.frame.height !== frame.height)
    throw new Error('Invalid frame dimensions.')
  const g = data.gradient
  record(
    g,
    legacy ? 'id kind angle origin stops' : 'id kind angle origin stops mesh softness grain',
  )
  if (legacy && g.kind === 'Mesh') throw new Error('Mesh requires document version 2.')
  if (!Array.isArray(data.layers) || data.layers.length !== 1)
    throw new Error('Expected one gradient layer.')
  const ref: unknown = data.layers[0]
  record(ref, 'type ref')
  if (!isId(g.id) || ref.type !== 'gradient' || ref.ref !== g.id)
    throw new Error('Invalid gradient reference.')
  record(g.origin, 'x y')
  if (
    (surface
      ? typeof g.kind !== 'string' || !isSurface(g.kind)
      : patterned
        ? typeof g.kind !== 'string' || !isPattern(g.kind)
        : animated
          ? typeof g.kind !== 'string' || !isField(g.kind)
          : !kinds.some((k) => k === g.kind)) ||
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
  if (legacy) {
    data.version = 2
    data.frame = frame
    g.mesh = nodesFor(g.stops.length)
    g.softness = 0
    g.grain = 0
  }
  const level = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100
  if (!level(g.softness) || !level(g.grain)) throw new Error('Invalid texture amount.')
  if (!Array.isArray(g.mesh) || g.mesh.length !== g.stops.length)
    throw new Error('Each colour needs an anchor.')
  let total = 0
  for (const node of g.mesh as unknown[]) {
    record(node, 'x y weight')
    if (
      !isUnit(node.x) ||
      !isUnit(node.y) ||
      typeof node.weight !== 'number' ||
      !level(node.weight) ||
      node.weight < 1
    )
      throw new Error('Invalid anchor or weight.')
    total += node.weight
  }
  if (total !== 100) throw new Error('Mesh weights must total 100%.')
  if (surface && (typeof g.kind !== 'string' || !validSurface(g.kind, data.material)))
    throw Error('Invalid material settings or layers.')
  if (patterned && (typeof g.kind !== 'string' || !isValidPattern(g.kind, data.pattern)))
    throw Error('Invalid pattern settings or timeline.')
  if (animated) {
    const f = data.field
    record(f, 'frameMs speed scale bend detail direction')
    const bounded = (v: unknown, min: number, max: number) =>
      typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
    if (
      !level(f.scale) ||
      !level(f.bend) ||
      !level(f.detail) ||
      !bounded(f.direction, 0, 360) ||
      !bounded(f.speed, 10, 300) ||
      !bounded(f.frameMs, 0, loopMs - 1) ||
      (g.kind === 'Still' && (f.frameMs !== 0 || f.speed !== 100))
    )
      throw new Error('Invalid field controls or timeline.')
  }
  return data as Design
}

export function designJSON(doc: Design) {
  return JSON.stringify(doc, null, 2) + '\n'
}

// A content key for identifying the same artwork across independently named
// documents. Storage and favourite collections are outside the editor state.
export function artworkKey(doc: Design) {
  const { kind, origin, angle, stops, mesh, grain, softness } = doc.gradient
  return JSON.stringify([
    doc.material
      ? 'chromafold-v5'
      : doc.pattern
        ? 'chromafold-v4'
        : doc.field
          ? 'chromafold-v3'
          : 'chromafold-v2',
    doc.material
      ? materialKey(doc)
      : doc.pattern && isPattern(kind)
        ? [
            doc.pattern.speed,
            doc.pattern.frameMs,
            ...patternsByName[kind].controls.map((c) => doc.pattern!.values[c.key]),
          ]
        : doc.field
          ? [
              doc.field.scale,
              doc.field.bend,
              doc.field.detail,
              doc.field.direction,
              doc.field.frameMs,
              doc.field.speed,
            ]
          : null,
    doc.frame.mode,
    kind,
    softness,
    grain,
    grain || doc.field || (doc.material && kind !== 'Prism') ? doc.seed : null,
    hasOrigin(kind) || kind === 'Radial' || kind === 'Conic' ? [origin.x, origin.y] : null,
    kind === 'Linear' || kind === 'Conic' ? angle % 360 : null,
    stops.map((s, i) => {
      const n = mesh[i]!
      return kind === 'Mesh'
        ? [s.colour.toUpperCase(), n.x, n.y, n.weight]
        : [s.colour.toUpperCase(), s.position]
    }),
  ])
}
