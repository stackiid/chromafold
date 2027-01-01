import type { Design, Point } from './design'

export const frames = {
  Fit: [1080, 1080],
  '1:1': [1080, 1080],
  '4:5': [1080, 1350],
  '9:16': [1080, 1920],
  '16:9': [1920, 1080],
} as const
export type FrameMode = keyof typeof frames
export function frameFor(mode: FrameMode) {
  const [width, height] = frames[mode]
  return { mode, width, height }
}
export type Node = Point & { weight: number }
const layouts = {
  Ribbon: [
    [0.2, 0.22],
    [0.8, 0.24],
    [0.33, 0.63],
    [0.72, 0.81],
  ],
  Orbit: [
    [0.48, 0.21],
    [0.78, 0.56],
    [0.4, 0.8],
    [0.2, 0.44],
  ],
  Tide: [
    [0.16, 0.66],
    [0.43, 0.4],
    [0.66, 0.68],
    [0.85, 0.31],
  ],
} as const
export type Layout = keyof typeof layouts
export const layoutNames = Object.keys(layouts) as Layout[]
export function nodesFor(n: number, layout: Layout = 'Ribbon'): Node[] {
  const unit = Math.floor(100 / n)
  return Array.from({ length: n }, (_, i) => {
    const angle = (2 * Math.PI * i) / n + { Ribbon: -2.45, Orbit: -1.57, Tide: 2.9 }[layout]
    const [x, y] =
      n === 4
        ? layouts[layout][i]!
        : layout === 'Tide'
          ? [Math.round(13 + (74 * i) / (n - 1)) / 100, i % 2 ? 0.31 : 0.69]
          : [
              Math.round(50 + 34 * Math.cos(angle)) / 100,
              Math.round(50 + 30 * Math.sin(angle)) / 100,
            ]
    return { x, y, weight: unit + (i < 100 - unit * n ? 1 : 0) }
  })
}

export function divide(nodes: Node[], index: number, amount: number): Node[] {
  const a = nodes[index],
    b = nodes[index + 1]
  if (!a || !b) return nodes
  const delta = Math.max(1 - a.weight, Math.min(b.weight - 1, Math.round(amount)))
  return nodes.map((p, i) =>
    i === index
      ? { ...p, weight: p.weight + delta }
      : i === index + 1
        ? { ...p, weight: p.weight - delta }
        : p,
  )
}
export function moveNode(doc: Design, index: number, x: number, y: number): Design {
  const unit = (n: number) => Math.max(0, Math.min(100, Math.round(n))) / 100
  const mesh = doc.gradient.mesh.map((p, i) => (i === index ? { ...p, x: unit(x), y: unit(y) } : p))
  return { ...doc, gradient: { ...doc.gradient, mesh } }
}

// Locations and weights belong to slots. Colours and IDs travel together.
export function reorder(doc: Design, from: number, to: number): Design {
  const g = doc.gradient
  if (from === to || !g.stops[from] || !g.stops[to]) return doc
  const order = [...g.stops]
  order.splice(to, 0, order.splice(from, 1)[0]!)
  const stops = order.map((stop, i) => ({ ...stop, position: g.stops[i]!.position }))
  return { ...doc, gradient: { ...g, stops } }
}

// A stored seed controls the next permutation and the grain. Undo + Shuffle is repeatable.
export function shuffleDesign(doc: Design): Design {
  let seed = doc.seed
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const g = doc.gradient
  const order = [...g.stops]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const entry = order[i]!
    order[i] = order[j]!
    order[j] = entry
  }
  if (order.every((s, i) => s.colour === g.stops[i]!.colour)) {
    const different = order.findIndex((s) => s.colour !== order[0]!.colour)
    if (different > 0) order.unshift(order.splice(different, 1)[0]!)
  }
  const stops = order.map((s, i) => ({ ...s, position: g.stops[i]!.position }))
  const mesh =
    g.kind !== 'Mesh'
      ? g.mesh
      : g.mesh.map((node) => ({
          ...node,
          x: Math.min(88, Math.max(12, Math.round(node.x * 100 + random() * 32 - 16))) / 100,
          y: Math.min(86, Math.max(14, Math.round(node.y * 100 + random() * 32 - 16))) / 100,
        }))
  return { ...doc, seed, gradient: { ...g, stops, mesh } }
}
