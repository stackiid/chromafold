import type { Surface } from './settings'

// Four slots of 28 line segments, expressed in units of the shorter canvas side.
export function segments(m: Surface, w: number, h: number, steps: number) {
  const data = new Float32Array(4 * 28 * 4)
  const size = Math.min(w, h)
  for (const [i, l] of m.layers.entries()) {
    if (l.type !== 'path') continue
    const knots = l.points
    let x = 0,
      y = 0
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        u = 1 - t,
        a = u * u * u,
        b = 3 * u * u * t,
        c = 3 * u * t * t,
        d = t * t * t
      const curve = (key: 'x' | 'y') =>
        a * knots[0]![key] + b * knots[1]![key] + c * knots[2]![key] + d * knots[3]![key]
      const curl = m.values.curl! * 0.0023 * Math.sin(t * Math.PI) ** 2
      const phase = t * 2 * Math.PI + l.id * 1.9
      const nextX = ((curve('x') * 0.01 - 0.5) * w) / size + Math.cos(phase) * curl
      const nextY = ((curve('y') * 0.01 - 0.5) * h) / size + Math.sin(phase) * curl
      if (j) data.set([x, y, nextX, nextY], 4 * (28 * i + j - 1))
      x = nextX
      y = nextY
    }
  }
  return data
}
