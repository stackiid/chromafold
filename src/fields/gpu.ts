import { lettering } from '../materials/lettering'
import { segments } from '../materials/curves'
import { isScene, isSurface, recipes, type SurfaceKind } from '../materials/settings'
import { canPlay } from '../patterns/settings'
import common from './common.glsl?raw'
import { fields, loopMs, type Field } from './settings'
import type { Design } from '../editor/design'

const sources = import.meta.glob<string>('./[A-Za-z]*.glsl', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const materials = import.meta.glob<string>(['../materials/*.glsl', '../scenes/*.glsl'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
type Effect = Field | SurfaceKind
const vertex = `#version 300 es
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(2.*p-1.,0.,1.);
}`
type GL = WebGL2RenderingContext
type Program = { handle: WebGLProgram; loc: Record<string, WebGLUniformLocation | null> }
type Surface = { gl: GL; programs: Map<Effect, Program> }
const surfaces = new WeakMap<HTMLCanvasElement, Surface>()
let scratch: HTMLCanvasElement | undefined
const options: WebGLContextAttributes = {
  antialias: false,
  alpha: false,
  preserveDrawingBuffer: true,
  depth: false,
  stencil: false,
}
function compile(gl: GL, type: number, code: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Unable to allocate shader.')
  gl.shaderSource(shader, code)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(message ?? 'Shader compilation failed.')
  }
  return shader
}
function link(gl: GL, kind: Effect): Program {
  const material = isSurface(kind)
  const body = material
    ? materials[(isScene(kind) ? '../scenes/' : '../materials/') + kind + '.glsl']
    : sources['./' + kind + '.glsl']
  if (!body) throw new Error('Missing renderer for ' + kind)
  const program = gl.createProgram()
  if (!program) throw new Error('Unable to allocate a program.')
  try {
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vertex],
      [
        gl.FRAGMENT_SHADER,
        common +
          '\n' +
          (material
            ? 'uniform float ctrl[8]; uniform vec4 stackData[12]; uniform int layerCount; uniform bool draft;\n'
            : '') +
          body,
      ],
    ] as const) {
      const shader = compile(gl, type, code)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) ?? 'Field program unavailable.')
    const loc = Object.fromEntries(
      [
        'size',
        'seed',
        'phase',
        'zoom',
        'bend',
        'detail',
        'angle',
        'softness',
        'grain',
        'count',
        'stops[0]',
        'ctrl[0]',
        'segments[0]',
        'letters[0]',
        'steps',
        'stackData[0]',
        'layerCount',
        'draft',
      ].map((n) => [n, gl.getUniformLocation(program, n)]),
    )
    return { handle: program, loc }
  } catch (e) {
    gl.deleteProgram(program)
    throw e
  }
}
function surface(canvas: HTMLCanvasElement): Surface {
  let s = surfaces.get(canvas)
  if (s) return s
  const gl = canvas.getContext('webgl2', options)
  if (!gl) throw new Error('WebGL2 is unavailable.')
  s = { gl, programs: new Map() }
  surfaces.set(canvas, s)
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    surfaces.get(canvas)?.programs.clear()
  })
  return s
}
export type FieldScene = {
  design: Design
  width: number
  height: number
  time: number
  draft?: boolean
}
export function paintField(
  canvas: HTMLCanvasElement,
  { design, width, height, time, draft = false }: FieldScene,
) {
  const { gradient: g, field: f } = design
  const kind = g.kind as Effect
  if (!design.material && (!f || !fields.includes(kind as Field)))
    throw new Error('Expected a GPU design.')
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const { gl, programs } = surface(canvas)
  if (gl.isContextLost()) throw new Error('Lost graphics context.')
  let program = programs.get(kind)
  if (!program) {
    program = link(gl, kind)
    programs.set(kind, program)
  }
  const { handle, loc } = program
  gl.viewport(0, 0, width, height)
  gl.disable(gl.DITHER)
  gl.useProgram(handle)
  gl.uniform2f(loc.size!, width, height)
  gl.uniform1ui(loc.seed!, design.seed)
  gl.uniform1f(loc.phase!, !canPlay(design) ? 0 : Math.PI * 2 * ((time % loopMs) / loopMs))
  if (design.material && isSurface(kind)) {
    const m = design.material
    const u = new Float32Array(8)
    recipes[kind].controls.forEach((axis, i) => {
      u[i] = m.values[axis.key]!
    })
    gl.uniform1fv(loc['ctrl[0]']!, u)
    gl.uniform1i(loc.draft!, draft ? 1 : 0)
    gl.uniform1i(loc.layerCount!, m.layers.length)
    if (kind === 'Lines') {
      const steps = draft ? 12 : 28
      gl.uniform1i(loc.steps!, steps)
      gl.uniform4uiv(loc['letters[0]']!, lettering(m.layers))
      gl.uniform4fv(loc['segments[0]']!, segments(m, width, height, steps))
    }
    if (m.layers.length) {
      const rows = new Float32Array(48)
      m.layers.forEach((l, i) => {
        const at = i * 12
        rows.set(
          [
            l.size / 100,
            l.tone / 100,
            l.type === 'shape' ? l.shape : l.text.length,
            l.type === 'shape' ? (l.rotation * Math.PI) / 180 : 0,
          ],
          at,
        )
        if (l.type === 'shape') rows.set([l.x / 100, l.y / 100], at + 4)
        else l.points.forEach(({ x, y }, j) => rows.set([x / 100, y / 100], at + 4 + 2 * j))
      })
      gl.uniform4fv(loc['stackData[0]']!, rows)
    }
  }
  if (f) {
    gl.uniform1f(loc.zoom!, f.scale / 100)
    gl.uniform1f(loc.bend!, f.bend / 100)
    gl.uniform1f(loc.detail!, f.detail / 100)
    gl.uniform1f(loc.angle!, (f.direction * Math.PI) / 180)
  }
  gl.uniform1f(loc.softness!, g.softness / 100)
  gl.uniform1f(loc.grain!, g.grain / 100)
  gl.uniform1i(loc.count!, g.stops.length)
  const stops = new Float32Array(32)
  g.stops.forEach(({ colour, position }, i) => {
    const hex = Number.parseInt(colour.slice(1), 16)
    stops.set([(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, position], i * 4)
  })
  gl.uniform4fv(loc['stops[0]']!, stops)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}
export function fieldStill(destination: HTMLCanvasElement, scene: FieldScene) {
  scratch ??= document.createElement('canvas')
  paintField(scratch, scene)
  const ctx = destination.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is unavailable.')
  ctx.drawImage(scratch, 0, 0)
}
