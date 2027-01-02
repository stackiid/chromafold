// All dimensions are in a fixed design space. The same shapes feed Canvas and SVG.
import type { Design, Stop } from '../editor/design'
import { loopMs } from '../fields/settings'
import { isPattern } from './settings'

type Tone = [number, string]
type Fill =
  | string
  | { kind: 'linear'; x: number; y: number; endX: number; endY: number; tones: Tone[] }
  | { kind: 'radial'; x: number; y: number; r: number; tones: Tone[] }
type Shape = (
  | { type: 'path'; d: string }
  | { type: 'circle'; x: number; y: number; r: number }
  | { type: 'rect'; x: number; y: number; w: number; h: number; round: number }
) & { fill: Fill }
export type Drawing = { width: number; height: number; shapes: Shape[] }
const tau = 2 * Math.PI
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const num = (v: number) => Number(v.toFixed(4))
function mix(a: string, b: string, k: number) {
  const x = parseInt(a.slice(1), 16),
    y = parseInt(b.slice(1), 16)
  const u = clamp(k)
  const channel = (shift: number) =>
    Math.round(((x >> shift) & 255) * (1 - u) + ((y >> shift) & 255) * u)
  return '#' + ((channel(16) << 16) + (channel(8) << 8) + channel(0)).toString(16).padStart(6, '0')
}
function ramp(stops: Stop[], x: number) {
  const i = stops.findIndex((s) => x <= s.position)
  if (i < 0) return stops[stops.length - 1]!.colour
  if (i === 0) return stops[0]!.colour
  const a = stops[i - 1]!,
    b = stops[i]!
  return mix(a.colour, b.colour, (x - a.position) / (b.position - a.position))
}
const shade = (colour: string, v: number) => mix(colour, '#08071c', v)
const tint = (colour: string, v: number) => mix(colour, '#ffffff', v)
function line(x: number, y: number, endX: number, endY: number, tones: Tone[]): Fill {
  return { kind: 'linear', x, y, endX, endY, tones }
}
function radial(x: number, y: number, r: number, tones: Tone[]): Fill {
  return { kind: 'radial', x, y, r, tones }
}
export function layout(design: Design, width: number, height: number, time: number): Drawing {
  const { gradient: g } = design
  const pattern = design.pattern ?? design.material
  const kind = g.kind
  if (!pattern || (!isPattern(kind) && kind !== 'Prism') || !(width > 0 && height > 0))
    throw Error('Invalid pattern frame.')
  const w = 1000,
    h = num((1000 * height) / width),
    short = Math.min(w, h)
  const shapes: Shape[] = []
  const rect = (x: number, y: number, rw: number, rh: number, fill: Fill, round = 0) =>
    shapes.push({ type: 'rect', x, y, w: rw, h: rh, round, fill })
  const circle = (x: number, y: number, r: number, fill: Fill) =>
    shapes.push({ type: 'circle', x, y, r, fill })
  const path = (d: string, fill: Fill) => shapes.push({ type: 'path', d, fill })
  const value = (key: string) => pattern.values[key] ?? 0
  const t = (tau * (time % loopMs)) / loopMs
  const n = value('count'),
    gap = value('spacing') / 100,
    mode = value('mode')
  const a = (value('angle') * tau) / 360,
    cos = Math.cos(a),
    sin = Math.sin(a)
  const ox = g.origin.x * w,
    oy = g.origin.y * h
  const c = (u: number) => ramp(g.stops, clamp(u))
  const dark = shade(c(0), 0.37)
  rect(
    0,
    0,
    w,
    h,
    line(0, 0, w, h, [
      [0, dark],
      [0.55, shade(c(0.2), 0.68)],
      [1, dark],
    ]),
  )

  switch (kind) {
    case 'Prism': {
      // Cover the frame in rotated strips, with independently lit triangular facets.
      const span = Math.abs(w * cos) + Math.abs(h * sin) + 6
      const depth = Math.abs(h * cos) + Math.abs(w * sin) + 6
      const pitch = span / n,
        blend = value('blend') / 100
      const point = (x: number, y: number): [number, number] => [
        num(w / 2 + x * cos - y * sin),
        num(h / 2 + x * sin + y * cos),
      ]
      const vertex = (x: number, y: number) => point(x, y).join(' ')
      const paint = (x: number, y: number, endX: number, endY: number, tones: Tone[]) =>
        line(...point(x, y), ...point(endX, endY), tones)
      const facet = value('shape')
      for (let i = 0; i < n; i++) {
        const l = i * pitch - span / 2,
          r = l + pitch + 1
        const q = i / n,
          shift = t + q * 5.7
        const hue = 0.47 + 0.34 * Math.sin(shift - 0.9) + 0.1 * Math.cos(i * 4.3 - t)
        const base = c(hue),
          top = c(0.52 + 0.47 * Math.cos(shift)),
          foot = c(0.52 + 0.42 * Math.sin(shift + 1.4))
        const centre = depth * 0.26 * Math.sin(shift)
        const reach = depth * (0.08 + 0.0055 * value('height'))
        const mid = l + pitch * (0.5 + Math.cos(i * 3.8 + t) * 0.31)
        const x = l + (pitch * value('width')) / 100
        const hi = -depth / 2,
          lo = depth / 2
        const tip = facet === 1 ? r : facet === 2 ? l : mid
        const vertexY = centre + reach * (facet === 1 ? 0.24 : -0.2)
        path(
          'M' +
            vertex(l, hi) +
            'L' +
            vertex(r, hi) +
            'L' +
            vertex(r, lo) +
            'L' +
            vertex(l, lo) +
            'Z',
          paint(l, hi, l, lo, [
            [0, shade(top, 0.52)],
            [0.46, base],
            [1, shade(foot, 0.42)],
          ]),
        )
        const peak = tint(c(0.74 + 0.21 * Math.sin(q * 7 + t)), 0.2)
        path(
          'M' + vertex(l, hi) + 'L' + vertex(r, hi) + 'L' + vertex(tip, vertexY) + 'Z',
          paint(l, hi, r, vertexY, [
            [0, shade(top, 0.44)],
            [0.6, mix(top, base, blend)],
            [1, peak],
          ]),
        )
        path(
          'M' +
            vertex(l, centre - reach) +
            'L' +
            vertex(x, vertexY) +
            'L' +
            vertex(l, centre + reach) +
            'Z',
          paint(l, centre - reach, x, centre + reach, [
            [0, tint(top, 0.35)],
            [0.45, mix(peak, base, blend)],
            [1, foot],
          ]),
        )
        path(
          'M' +
            vertex(l, centre + reach) +
            'L' +
            vertex(tip, vertexY) +
            'L' +
            vertex(r, lo) +
            'L' +
            vertex(l, lo) +
            'Z',
          paint(l, vertexY, r, lo, [
            [0, mix(peak, foot, blend * 0.72)],
            [0.63, mix(base, foot, blend)],
            [1, shade(base, 0.7)],
          ]),
        )
        path(
          'M' +
            vertex(l, hi) +
            'L' +
            vertex(l + pitch * 0.45, hi) +
            'L' +
            vertex(l + pitch * 0.45, lo) +
            'L' +
            vertex(l, lo) +
            'Z',
          paint(l, 0, l + pitch * 0.45, 0, [
            [0, '#FFFFFF52'],
            [1, '#FFFFFF00'],
          ]),
        )
      }
      break
    }
    case 'Stripes':
    case 'Waves': {
      // Rotate an overscanned set of cubic paths, closing each band below its neighbour.
      const waves = kind === 'Waves'
      const span = Math.abs(w * cos) + Math.abs(h * sin) + 6
      const range = Math.abs(w * sin) + Math.abs(h * cos) + 6
      const pitch = range / n
      const amp = waves ? value('height') * 0.00162 * range : value('wave') * 0.00114 * short
      const length = span / (waves ? value('frequency') : 1.38)
      const count = Math.ceil((2 * span) / length) + 2
      const shape = value('mode')
      const point = (x: number, y: number) =>
        num(w / 2 + x * cos - y * sin) + ' ' + num(h / 2 + x * sin + y * cos)
      const edge = (row: number, offset: number, reverse: boolean) => {
        const y = row * pitch - range / 2 + offset
        const phase = t + (waves ? row * 0.45 : 0)
        const heightAt = (x: number) => {
          const u = (tau * x) / length + phase
          return (
            y +
            amp *
              (waves
                ? shape === 1
                  ? 0.66 * Math.sin(u) + 0.27 * Math.sin(2 * u + 0.6)
                  : shape === 2
                    ? 0.43 * Math.sin(u) + 0.26 * Math.cos(3 * u - row * 0.15)
                    : 0.68 * Math.sin(u) + 0.24 * Math.sin(u * 0.5 + row * 0.26 + t * 0.5)
                : 0.72 * Math.sin(u) + 0.24 * Math.sin(2 * u - t))
          )
        }
        const segments = count * 6
        const d = ((reverse ? -1 : 1) * length) / 12
        let x = reverse ? -span / 2 + (segments * length) / 12 : -span / 2
        const slope = (px: number) => (heightAt(px + 0.01) - heightAt(px - 0.01)) / 0.02
        let out = point(x, heightAt(x))
        for (let i = 0; i < segments; i++) {
          const next = x + d
          out +=
            ' C' +
            point(x + d / 3, heightAt(x) + (slope(x) * d) / 3) +
            ' ' +
            point(next - d / 3, heightAt(next) - (slope(next) * d) / 3) +
            ' ' +
            point(next, heightAt(next))
          x = next
        }
        return out
      }
      const extra = Math.ceil(amp / pitch) + 1
      for (let i = -extra; i < n + extra; i++) {
        const y = i * pitch - range / 2
        if (waves) {
          const u = (i + 0.7) / n
          const fill = line(
            w / 2 - y * sin,
            h / 2 + y * cos,
            w / 2 - (y + pitch * 1.7) * sin,
            h / 2 + (y + pitch * 1.7) * cos,
            [
              [0, tint(c(1 - u), 0.15)],
              [0.5, c(1 - u - 0.06)],
              [1, shade(c(1 - u - 0.09), 0.19)],
            ],
          )
          const b = range / 2 + amp + pitch
          path(
            'M' + edge(i, 0, false) + ' L' + point(span, b) + ' L' + point(-span, b) + ' Z',
            fill,
          )
        } else {
          const u = 0.5 + 0.48 * Math.cos(i * 0.94 + t + 0.2)
          const base = c(u),
            edgeTone = c(0.5 + 0.48 * Math.cos(i * 0.94 + t + 1.63))
          const f = value('fade') / 100
          const end = y + pitch
          const fill = line(
            w / 2 - y * sin,
            h / 2 + y * cos,
            w / 2 - end * sin,
            h / 2 + end * cos,
            [
              [0, mix(base, edgeTone, f)],
              [0.65, base],
              [1, shade(base, f * 0.25)],
            ],
          )
          path(
            'M' + edge(i, 0, false) + ' L' + edge(i + 1, gap ? -pitch * gap : 1.4, true) + ' Z',
            fill,
          )
        }
      }
      break
    }
    case 'Bars': {
      const step = h / n,
        bh = step * (1 - gap)
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          y = step * i + (step - bh) / 2
        const wave = 0.52 + 0.29 * Math.sin(t + 5.5 * u) + 0.17 * Math.cos(17 * u - 2 * t)
        const bw = w * (1 - value('envelope') * 0.009 * (1 - wave))
        const x = (w - bw) * mode * 0.5
        const fill = line(x, y, x + bw, y, [
          [0, c(0.09 + 0.17 * Math.sin(u * 4 + t))],
          [0.48, c(0.54 + 0.2 * Math.cos(t + 5 * u))],
          [0.83, c(0.85 + 0.13 * Math.sin(9 * u - t))],
          [1, c(0.47 + 0.24 * Math.cos(t + u * 8))],
        ])
        rect(x, y, bw, bh + (gap ? 0 : 0.8), fill, (Math.min(bh, bw) * value('round')) / 200)
      }
      break
    }
    case 'Columns': {
      const step = w / n,
        bw = step * (1 - gap),
        power = value('depth') / 100
      const motion = mode ? -t : t
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          x = step * i + (step - bw) / 2
        const centre = h * (0.5 + value('envelope') * 0.0038 * Math.sin(6 * u + motion))
        const base = c(0.48 + 0.29 * Math.sin(u * 4 + motion))
        const fill = line(x, 0, x, h, [
          [0, shade(c(0), 0.23)],
          [(centre / h) * 0.76, base],
          [centre / h, c(0.94 + 0.06 * Math.sin(motion + u * 9))],
          [centre / h + 0.17 * (1 - centre / h), c(0.69)],
          [1, c(0.02 + 0.27 * u)],
        ])
        rect(x, 0, bw + (gap ? 0 : 1), h, fill)
        if (power > 0) {
          const rgba = (hex: string, alpha: number) =>
            hex +
            Math.round(alpha * power * 255)
              .toString(16)
              .padStart(2, '0')
          rect(
            x,
            0,
            bw,
            h,
            line(x, 0, x + bw, 0, [
              [0, rgba('#FFFFFF', 0.53)],
              [0.18, rgba('#FFFFFF', 0.04)],
              [0.64, rgba('#15112F', 0.2)],
              [1, rgba('#03041A', 0.77)],
            ]),
          )
        }
      }
      break
    }
    case 'Rings': {
      const max = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy))
      const step = max / (n - 0.5),
        glow = value('glow') / 100
      for (let i = n + 1; i >= 1; i--) {
        const phase = t + i * 0.63 + (value('sweep') * tau) / 360
        const drift = (step * 0.53 * value('melt')) / 100
        const x = ox + Math.cos(phase) * drift,
          y = oy + Math.sin(phase) * drift
        const radius = step * (i + 0.16 * Math.sin(i * 0.58 + t))
        const u = 0.5 + 0.46 * Math.sin(i * 0.83 - t)
        const inner = Math.max(0, 1 - (0.97 * step) / radius)
        const base = c(u),
          rim = tint(c(0.74 + 0.24 * Math.sin(i * 1.12 + t)), glow * 0.58)
        circle(
          x,
          y,
          radius,
          radial(x, y, radius, [
            [0, base],
            [inner, shade(base, 0.26)],
            [inner + (1 - inner) * 0.73, base],
            [1, mix(base, rim, glow)],
          ]),
        )
        const dx = Math.cos(phase) * radius,
          dy = Math.sin(phase) * radius
        circle(
          x,
          y,
          radius,
          line(x - dx, y - dy, x + dx, y + dy, [
            [0, '#12092788'],
            [0.56, '#12092700'],
            [1, '#FFF6C63D'],
          ]),
        )
      }
      break
    }
    case 'Pixel': {
      const step = w / n,
        levels = value('steps') - 1,
        weave = value('weave') / 100
      const rows = Math.ceil(h / step)
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) / n,
            y = (j + 0.5) / rows
          const hatch =
            mode === 1
              ? ((i + j) % 2 ? 1 : -1) * Math.cos(x * 5 - y * 7 + t)
              : mode === 2
                ? ((i % 2) * 0.5 + (j % 2) * 0.25 - 0.375) * 2
                : Math.sin(i * 51 + j * 17)
          const z =
            0.51 +
            0.28 * Math.sin(4 * x + 5 * y + t) +
            0.2 * Math.cos(x * 6 - y * 4 - t) +
            hatch * weave * 0.32
          const colour = c(Math.round(clamp(z) * levels) / levels)
          rect(i * step, j * step, step + 0.75, step + 0.75, colour)
        }
      break
    }
    case 'Blocks': {
      const zoom = value('zoom') * 0.01,
        focus = value('focus') * 0.01
      const aw = w * value('width') * 0.01 * zoom,
        ah = h * value('height') * 0.01 * zoom
      for (let i = 0; i < n; i++) {
        const u = i / n
        const size = Math.pow(1 - u, 0.6 + focus * 0.87)
        const shift = short * 0.28 * focus * Math.sin(u * Math.PI)
        const x = w / 2 + (ox - w / 2) * u + cos * shift,
          y = h / 2 + (oy - h / 2) * u + sin * shift
        const rw = aw * size,
          rh = ah * size
        const tone = c(0.51 + 0.47 * Math.cos(8 * u + 2.8))
        const fill = line(x - rw / 2, y - rh / 2, x + rw / 2, y + rh / 2, [
          [0, tint(tone, 0.28)],
          [0.49, tone],
          [1, shade(tone, 0.53)],
        ])
        rect(x - rw / 2, y - rh / 2, rw, rh, fill)
      }
      break
    }
    case 'Beehive': {
      const dx = w * value('size') * 0.01,
        r = dx / Math.sqrt(3),
        dy = r * 1.5
      const radius = r * (1 - gap) + (gap ? 0 : 0.7)
      for (let j = 0; j <= Math.ceil(h / dy); j++)
        for (let i = 0; i <= Math.ceil(w / dx); i++) {
          const x = (i - (j % 2) * 0.5) * dx,
            y = j * dy
          const z =
            0.51 +
            0.28 * Math.sin((x / w) * 4 - (y / h) * 3) +
            0.18 * Math.cos((y / h) * 7) +
            0.0026 * value('contrast') * Math.cos(i * 72 + j * 37)
          const tone = c(z)
          const hex = (size: number) =>
            Array.from({ length: 6 }, (_, k) => {
              const angle = (k * tau) / 6
              return (
                (k ? 'L' : 'M') +
                num(x + size * Math.sin(angle)) +
                ' ' +
                num(y - size * Math.cos(angle))
              )
            }).join(' ') + 'Z'
          const fill = line(x - radius * 0.7, y - radius, x + radius * 0.7, y + radius, [
            [0, tint(tone, 0.35)],
            [0.53, tone],
            [1, shade(tone, 0.39)],
          ])
          path(hex(radius), mode === 1 ? tone : fill)
          if (mode === 0) {
            const side = (radius * Math.sqrt(3)) / 2
            path(
              'M' +
                num(x) +
                ' ' +
                num(y) +
                'l' +
                num(side) +
                ' ' +
                num(-radius / 2) +
                'v' +
                num(radius) +
                'l' +
                num(-side) +
                ' ' +
                num(radius / 2) +
                'Z',
              '#260F373C',
            )
            path(
              'M' +
                num(x) +
                ' ' +
                num(y) +
                'l' +
                num(-side) +
                ' ' +
                num(-radius / 2) +
                'l' +
                num(side) +
                ' ' +
                num(-radius / 2) +
                'l' +
                num(side) +
                ' ' +
                num(radius / 2) +
                'Z',
              '#FFFEDD32',
            )
          } else if (mode === 2) path(hex(radius * 0.78), shade(tone, 0.26))
        }
      break
    }
    case 'Balls': {
      const step = w / n,
        rows = Math.max(1, Math.round(h / step)),
        r = (Math.min(step, h / rows) * (1 - gap)) / 2
      const dx = sin * r * 0.42,
        dy = -cos * r * 0.42
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const x = step * (i + 0.5),
            y = ((j + 0.5) * h) / rows
          const u =
            0.49 +
            0.29 * Math.sin((4 * x) / w + (3 * y) / h) +
            0.18 * Math.cos((6 * y) / h - (2 * x) / w)
          const base = c(u)
          const tones: Tone[] =
            mode === 2
              ? [
                  [0, tint(base, 0.83)],
                  [0.18, base],
                  [0.44, shade(base, 0.56)],
                  [0.68, c(0.82)],
                  [0.8, tint(base, 0.85)],
                  [1, base],
                ]
              : [
                  [0, tint(base, mode === 1 ? 0.38 : 0.85)],
                  [0.18, tint(base, 0.25)],
                  [0.41, base],
                  [0.68, shade(base, 0.73)],
                  [0.88, mix(base, c(0.7), 0.43)],
                  [1, tint(base, 0.42)],
                ]
          circle(x, y, r, radial(x + dx, y + dy, r * 1.48, tones))
          if (mode !== 1)
            circle(
              x + dx * 1.16,
              y + dy * 1.16,
              r * 0.1,
              radial(x + dx * 1.16, y + dy * 1.16, r * 0.1, [
                [0, '#FFFFFFD9'],
                [1, '#FFFFFF00'],
              ]),
            )
        }
      break
    }
  }
  return { width: w, height: h, shapes }
}
