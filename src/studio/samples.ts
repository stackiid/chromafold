// Fixed colour studies for reviewing the interface. No editable document lives here.
import afterglow from '../assets/afterglow.svg'
import source from '../assets/afterglow.svg?raw'
import type { CSSProperties } from 'react'

export type Swatch = readonly [name: string, hex: string]
type Colourway = {
  name: string
  swatches: readonly [Swatch, Swatch, Swatch, Swatch]
}

export const colourways = [
  {
    name: 'Afterglow',
    swatches: [
      ['Apricot', '#FFDEAC'],
      ['Coral', '#FF687E'],
      ['Iris', '#5539DD'],
      ['Indigo', '#21115E'],
    ],
  },
  {
    name: 'Lagoon',
    swatches: [
      ['Sea foam', '#C4FFEF'],
      ['Turquoise', '#47D9CD'],
      ['Cerulean', '#007EA8'],
      ['Marine', '#07285C'],
    ],
  },
  {
    name: 'Bloom',
    swatches: [
      ['Blush', '#FFE2EB'],
      ['Orchid', '#F69ECF'],
      ['Berry', '#B255B9'],
      ['Plum', '#521967'],
    ],
  },
  {
    name: 'Daybreak',
    swatches: [
      ['Custard', '#FFF4BD'],
      ['Mango', '#FFB844'],
      ['Vermilion', '#F54B32'],
      ['Garnet', '#861E42'],
    ],
  },
  {
    name: 'Glacier',
    swatches: [
      ['Ice', '#E4FAFF'],
      ['Sky', '#7DC8FF'],
      ['Cornflower', '#5468E4'],
      ['Navy', '#112458'],
    ],
  },
  {
    name: 'Matcha',
    swatches: [
      ['Mist', '#F4FCCA'],
      ['Lime', '#C1E383'],
      ['Jade', '#45A886'],
      ['Spruce', '#0C4945'],
    ],
  },
  {
    name: 'Velvet',
    swatches: [
      ['Lilac', '#E6D8FF'],
      ['Wisteria', '#B693F3'],
      ['Violet', '#6D37D5'],
      ['Midnight', '#1C173C'],
    ],
  },
  {
    name: 'Ember',
    swatches: [
      ['Peach', '#FFE1CA'],
      ['Salmon', '#FF9875'],
      ['Crimson', '#CF4263'],
      ['Merlot', '#451E49'],
    ],
  },
] as const satisfies readonly Colourway[]

export type Study = (typeof colourways)[number]

export const samples = [
  { name: 'Flow', key: 'flow', sample: colourways[0], ink: 'dark' },
  { name: 'Mesh', key: 'mesh', sample: colourways[1], ink: 'dark' },
  { name: 'Silk', key: 'silk', sample: colourways[6], ink: 'light' },
  { name: 'Aurora', key: 'aurora', sample: colourways[4], ink: 'light' },
  { name: 'Prism', key: 'prism', sample: colourways[3], ink: 'dark' },
  { name: 'Waves', key: 'waves', sample: colourways[2], ink: 'light' },
] as const

export type Style = (typeof samples)[number]
export type TitleStyle = 'Serif' | 'Italic' | 'Sans'
export type Appearance = {
  study: Study
  style: Style
  tags: boolean
  title: boolean
  type: TitleStyle
}

export const initial: Appearance = {
  study: colourways[0],
  style: samples[0],
  tags: true,
  title: true,
  type: 'Serif',
}

// The supplied SVG has a fixed composition. This table assigns its existing
// paint stops to one of the four printed inks in each alternative study.
const inks = [
  ['ffdeac', 'fff9e2', 'ffe4c5', 'fff1dc', 'ffe6df', 'ffb779', 'ffac73'],
  [
    'ffc0cd',
    'ff8678',
    'fc5382',
    'ffb4aa',
    'ff687e',
    'ff587f',
    'fe745e',
    'ffad8e',
    'fd366e',
    'ff765e',
    'f7adff',
  ],
  [
    'afa1ff',
    '5539dd',
    'bd6bdd',
    '6861ff',
    'df91ff',
    '8367f8',
    '4f36e6',
    '4c35d4',
    '8063ff',
    '5220b6',
    'cc479a',
    '4935fa',
    '5c3de5',
    '6445ee',
  ],
  ['21115e', '241e9d', '331387', '1e1153', '110731', '231052', '26217c'],
]
function flowSample(study: Study) {
  if (study === colourways[0]) return afterglow
  const graphic = source.replace(/#([0-9a-f]{6})\b/gi, (hex: string, ink: string) => {
    const i = inks.findIndex((group) => group.includes(ink.toLowerCase()))
    return study.swatches[i]?.[1] ?? hex
  })
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(graphic)
}
export const flowImages = new Map(colourways.map((study) => [study, flowSample(study)]))

export function paletteVars(study: Study): CSSProperties {
  const [a, b, c, d] = study.swatches
  return { '--a': a[1], '--b': b[1], '--c': c[1], '--d': d[1] } as CSSProperties
}

export function nextStudy(current: Study, random: number): Study {
  const choices = colourways.filter((study) => study !== current)
  return choices[Math.floor(random * choices.length)] ?? colourways[0]
}
