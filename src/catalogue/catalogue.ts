import {
  createDesign,
  fieldPreset,
  patternPreset,
  materialPreset,
  withGradient,
  kinds,
  type Design,
  type Kind,
} from '../editor/design'
import { fields, isField, recipes as skies } from '../fields/settings'
import { patterns, patternsByName, isPattern } from '../patterns/settings'
import { materials, scenes, originals, recipes, isSurface } from '../materials/settings'

export const groups = {
  Basic: kinds,
  Fields: fields,
  Patterns: patterns,
  Materials: materials,
  Scenes: scenes,
  Originals: originals,
}
export const families = Object.keys(groups) as (keyof typeof groups)[]
export const allStyles: readonly Kind[] = families.flatMap((k) => [...groups[k]])
export const popular = [
  'Mesh',
  'Aurora',
  'Mist',
  'Silk',
  'Glassy',
  'Waves',
  'Glow',
  'Slipstream',
  'Skyline',
] as const satisfies readonly Kind[]
export const categories = { All: allStyles, Popular: popular, ...groups }
export type Category = keyof typeof categories
export const categoryNames = Object.keys(categories) as Category[]

type Basic = (typeof kinds)[number]
type BasicPreset = { title: string; palette: string[]; controls: string[] }
const basics: Record<Basic, BasicPreset> = {
  Linear: {
    title: 'Afterglow',
    palette: ['#FFDEAC', '#FF687E', '#5539DD', '#21115E'],
    controls: ['Angle'],
  },
  Radial: {
    title: 'Poolside',
    palette: ['#FBFFAF', '#70EDC6', '#3079F0', '#19134A'],
    controls: ['Origin X', 'Origin Y'],
  },
  Conic: {
    title: 'Pinwheel',
    palette: ['#FFC766', '#FF4288', '#4F3DC5', '#61E5F6'],
    controls: ['Angle', 'Origin X', 'Origin Y'],
  },
  Mesh: {
    title: 'Wild plum',
    palette: ['#FF8A6B', '#FBCAE9', '#7627DD', '#0A2D61'],
    controls: ['Anchor X', 'Anchor Y', 'Anchor weight', 'Layout'],
  },
}
export function describeStyle(kind: Kind) {
  const category = families.find((f) => groups[f].some((k) => k === kind))!
  const style = isField(kind)
    ? skies[kind]
    : isPattern(kind)
      ? patternsByName[kind]
      : isSurface(kind)
        ? recipes[kind]
        : basics[kind]
  const motion = 'moving' in style ? style.moving : isField(kind) && kind !== 'Still'
  const vector = isPattern(kind) || kind === 'Prism'
  const gpu = isField(kind) || (isSurface(kind) && !vector)
  const engine = gpu ? 'WebGL2' : 'Canvas 2D'
  const controls = isField(kind)
    ? [...skies[kind].labels, 'Seed']
    : isPattern(kind)
      ? [
          ...patternsByName[kind].controls.map((c) => c.label),
          ...(patternsByName[kind].origin ? ['Origin X', 'Origin Y'] : []),
        ]
      : isSurface(kind)
        ? [
            ...recipes[kind].controls.map((c) => c.label),
            ...(kind === 'Watercolors' || category === 'Scenes' || category === 'Originals'
              ? ['Seed']
              : []),
            ...(kind === 'Lines'
              ? ['Path knots', 'Tube text', 'Stack order', 'Layer size', 'Colour mix']
              : kind === 'Glow'
                ? ['Shape type', 'Centre', 'Rotation', 'Stack order', 'Layer size', 'Colour mix']
                : []),
          ]
        : basics[kind].controls
  const css =
    category === 'Basic' && kind !== 'Mesh' ? 'Native CSS without texture' : 'Embedded PNG in CSS'
  return {
    kind,
    category,
    title: style.title,
    palette: style.palette,
    controls,
    engine,
    motion,
    formats: ['PNG', css, 'JSON', ...(vector ? ['SVG'] : [])],
    popular: popular.some((k) => k === kind),
  }
}
export const catalogue = allStyles.map(describeStyle)
export function presetFor(doc: Design, kind: Kind): Design {
  if (isField(kind)) return fieldPreset(doc, kind)
  if (isPattern(kind)) return patternPreset(doc, kind)
  if (isSurface(kind)) return materialPreset(doc, kind)
  const base = createDesign(doc.id, doc.seed)
  const spec = basics[kind]
  const stops = base.gradient.stops.map((s, i) => ({ ...s, colour: spec.palette[i]! }))
  return withGradient({ ...base, name: spec.title, frame: doc.frame }, { kind, stops })
}
export function surpriseKind(current: Kind, draw: number, webgl: boolean) {
  const choices = catalogue.filter((c) => c.kind !== current && (webgl || c.engine !== 'WebGL2'))
  return choices[Math.floor(draw * choices.length)]!.kind
}
