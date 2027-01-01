import type { Design } from './design'

// Smooth inverse-distance interpolation with a shared curved coordinate field.
// Transform both sample points and anchors so a handle follows its colour peak.
function bendX(x: number, y: number) {
  return x + 0.13 * Math.sin(5.6 * y + 1.8 * x) + 0.036 * Math.sin(9 * x + 6 * y)
}
function bendY(x: number, y: number) {
  return y + 0.13 * Math.sin(5 * x - 1.7 * y + 0.7) + 0.035 * Math.cos(7 * y + 7 * x)
}

export function drawMesh(
  ctx: CanvasRenderingContext2D,
  doc: Design,
  width: number,
  height: number,
) {
  const { mesh, stops, softness } = doc.gradient
  const scale = Math.min(1, 480 / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale)),
    h = Math.max(1, Math.round(height * scale))
  const samples = new Float32Array(w * h * 3)
  const nodes = mesh.map(({ x, y, weight }, i) => {
    const rgb = parseInt(stops[i]!.colour.slice(1), 16)
    return {
      x: bendX(x, y),
      y: bendY(x, y),
      strength: weight * weight,
      r: rgb >> 16,
      g: (rgb >> 8) & 255,
      b: rgb & 255,
    }
  })
  const soft = softness / 100
  const spread = 0.014 + 0.23 * soft * soft
  let offset = 0
  for (let j = 0; j < h; j++) {
    const y = (j + 0.5) / h
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / w
      const u = bendX(x, y),
        v = bendY(x, y)
      let r = 0,
        g = 0,
        b = 0,
        total = 0
      for (const node of nodes) {
        const dx = u - node.x,
          dy = v - node.y
        const d = spread + dx * dx + dy * dy
        const influence = node.strength / (d * d * (d + 0.075 + soft))
        total += influence
        r += node.r * influence
        g += node.g * influence
        b += node.b * influence
      }
      samples[offset++] = r / total
      samples[offset++] = g / total
      samples[offset++] = b / total
    }
  }
  // Interpolate before quantization, in a single path for onscreen and offscreen
  // canvases. Browser resampling may round the same tile differently on the GPU.
  const image = ctx.createImageData(width, height)
  const data = image.data
  const xs = Array.from({ length: width }, (_, i) => {
    const x = Math.min(w - 1, Math.max(0, ((i + 0.5) * w) / width - 0.5))
    const ix = Math.floor(x)
    return { a: 3 * ix, b: 3 * Math.min(w - 1, ix + 1), t: x - ix }
  })
  let dest = 0
  for (let j = 0; j < height; j++) {
    const y = Math.min(h - 1, Math.max(0, ((j + 0.5) * h) / height - 0.5))
    const iy = Math.floor(y),
      lo = 3 * iy * w,
      hi = 3 * Math.min(h - 1, iy + 1) * w,
      t = y - iy
    for (let i = 0; i < width; i++) {
      const { a, b, t: u } = xs[i]!
      for (let k = 0; k < 3; k++) {
        const top = samples[lo + a + k]! * (1 - u) + samples[lo + b + k]! * u
        const bottom = samples[hi + a + k]! * (1 - u) + samples[hi + b + k]! * u
        data[dest++] = top * (1 - t) + bottom * t
      }
      data[dest++] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

// Box filter with clamped edges. All channels stay opaque, even at corners.
function average(
  input: Uint8ClampedArray,
  output: Uint8ClampedArray,
  lines: number,
  length: number,
  step: number,
  stride: number,
  radius: number,
) {
  const size = 2 * radius + 1
  for (let i = 0; i < lines; i++) {
    for (let channel = 0; channel < 3; channel++) {
      const start = i * stride + channel
      let sum = input[start]! * (radius + 1)
      for (let n = 1; n <= radius; n++) sum += input[start + Math.min(n, length - 1) * step]!
      for (let n = 0; n < length; n++) {
        output[start + n * step] = sum / size
        sum +=
          input[start + Math.min(length - 1, n + radius + 1) * step]! -
          input[start + Math.max(0, n - radius) * step]!
      }
    }
  }
}

export function texture(ctx: CanvasRenderingContext2D, doc: Design, w: number, h: number) {
  const { kind, softness, grain } = doc.gradient
  const blur = kind !== 'Mesh' && softness > 0
  if (!blur && !grain) return
  const image = ctx.getImageData(0, 0, w, h)
  const data = image.data
  if (blur) {
    const tmp = new Uint8ClampedArray(data.length)
    const radius = Math.max(1, Math.round((softness * Math.min(w, h)) / 570))
    for (let i = 0; i < 2; i++) {
      average(data, tmp, h, w, 4, w * 4, radius)
      average(tmp, data, w, h, w * 4, 4, radius)
    }
  }
  if (grain) {
    let seed = doc.seed
    for (let i = 0; i < data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = (seed / 4294967296 - 0.5) * grain * 0.9
      data[i] = data[i]! + noise
      data[i + 1] = data[i + 1]! + noise
      data[i + 2] = data[i + 2]! + noise
    }
  }
  ctx.putImageData(image, 0, 0)
}
