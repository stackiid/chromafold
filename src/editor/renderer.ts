import { usesGPU, isMaterial } from '../materials/settings'
import { isPattern, timing } from '../patterns/settings'
import { layout } from '../patterns/geometry'
import { drawPattern } from '../patterns/render'
import { fieldStill, paintField } from '../fields/gpu'
import { isField } from '../fields/settings'
import { drawMesh, texture } from './mesh'
import { percent, type Design } from './design'

type Scene = { design: Design; width: number; height: number; time: number; draft?: boolean }
type Paint = { css: string; fill: (ctx: CanvasRenderingContext2D) => CanvasGradient }
type Renderer = (scene: Scene) => Paint

// CSS measures clockwise from 12 o'clock. Canvas measures from 3 o'clock.
function radians(angle: number) {
  return ((angle - 90) * Math.PI) / 180
}
function centre({
  design: {
    gradient: { origin },
  },
  width,
  height,
}: Scene) {
  return {
    x: origin.x * width,
    y: origin.y * height,
    css: percent(origin.x) + '% ' + percent(origin.y) + '%',
  }
}

const linear: Renderer = ({ design, width, height }) => {
  const { angle } = design.gradient
  const dx = Math.cos(radians(angle)),
    dy = Math.sin(radians(angle))
  const span = (Math.abs(width * dx) + Math.abs(height * dy)) / 2
  return {
    css: angle + 'deg',
    fill: (ctx) =>
      ctx.createLinearGradient(
        width / 2 - span * dx,
        height / 2 - span * dy,
        width / 2 + span * dx,
        height / 2 + span * dy,
      ),
  }
}
const radial: Renderer = (scene) => {
  const { x, y, css } = centre(scene)
  const radius = Math.hypot(Math.max(x, scene.width - x), Math.max(y, scene.height - y))
  return {
    css: 'circle farthest-corner at ' + css,
    fill: (ctx) => ctx.createRadialGradient(x, y, 0, x, y, radius),
  }
}
const conic: Renderer = (scene) => {
  const { x, y, css } = centre(scene)
  const { angle } = scene.design.gradient
  return {
    css: 'from ' + angle + 'deg at ' + css,
    fill: (ctx) => ctx.createConicGradient(radians(angle), x, y),
  }
}
const renderers = { Linear: linear, Radial: radial, Conic: conic }

export function renderScene(scene: Scene) {
  const {
    design: {
      gradient: { kind, stops },
    },
    width,
    height,
  } = scene
  const paint =
    kind === 'Mesh' || isField(kind) || isPattern(kind) || isMaterial(kind)
      ? null
      : renderers[kind](scene)
  const list = stops.map((s) => s.colour + ' ' + percent(s.position) + '%')
  const image = paint
    ? kind.toLowerCase() + '-gradient(' + [paint.css, ...list].join(', ') + ')'
    : scene.design.gradient.mesh
        .map(
          (n, i) =>
            'radial-gradient(ellipse at ' +
            percent(n.x) +
            '% ' +
            percent(n.y) +
            '%, ' +
            stops[i]!.colour +
            ', transparent 70%)',
        )
        .join(', ') +
      ', linear-gradient(' +
      list.join(', ') +
      ')'
  return {
    image,
    css: rasterCSS(scene.design) ? '' : 'background-image: ' + image + ';',
    draw(canvas: HTMLCanvasElement, live = false) {
      if (usesGPU(scene.design) && live) {
        paintField(canvas, scene)
        return
      }
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      if (usesGPU(scene.design)) {
        fieldStill(canvas, scene)
        return
      }
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.')
      if (scene.design.pattern || kind === 'Prism')
        drawPattern(ctx, layout(scene.design, width, height, scene.time), width, height)
      else if (paint) {
        const brush = paint.fill(ctx)
        for (const stop of stops) brush.addColorStop(stop.position, stop.colour)
        ctx.fillStyle = brush
        ctx.fillRect(0, 0, width, height)
      } else drawMesh(ctx, scene.design, width, height)
      texture(ctx, scene.design, width, height)
    },
  }
}

export function outputScene(design: Design) {
  return renderScene({ design, ...design.frame, time: timing(design)?.frameMs ?? 0 })
}

export async function pngBlob(design: Design) {
  const canvas = document.createElement('canvas')
  outputScene(design).draw(canvas)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed.'))),
      'image/png',
    )
  })
}

// Preserve the exact artwork for effects with no native CSS gradient equivalent.
export function rasterCSS(design: Design) {
  const { kind, softness, grain } = design.gradient
  return (
    !!design.material ||
    !!design.pattern ||
    !!design.field ||
    kind === 'Mesh' ||
    softness > 0 ||
    grain > 0
  )
}
export function exportCSS(design: Design) {
  const scene = outputScene(design)
  if (!rasterCSS(design)) return scene.css
  const canvas = document.createElement('canvas')
  scene.draw(canvas)
  const url = canvas.toDataURL('image/png')
  if (!url.startsWith('data:image/png;')) throw new Error('PNG encoding failed.')
  return 'background: url("' + url + '") center / 100% 100% no-repeat;'
}
