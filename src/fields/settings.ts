export const fields = ['Flow', 'Sky', 'Sunrise', 'Aurora', 'Still', 'Retro', 'iOS'] as const
export type Field = (typeof fields)[number]
export function isField(value: string): value is Field {
  return fields.some((name) => name === value)
}
export const loopMs = 8000
export type FieldSettings = {
  frameMs: number
  speed: number
  scale: number
  bend: number
  detail: number
  direction: number
}
type Recipe = {
  title: string
  palette: [string, string, string, string]
  seed: number
  labels: [string, string, string, string]
  values: [number, number, number, number]
  grain: number
}
export const recipes: Record<Field, Recipe> = {
  Flow: {
    title: 'Electric tide',
    palette: ['#120640', '#4921C8', '#FF4385', '#FFE1A6'],
    seed: 2319,
    labels: ['Scale', 'Distortion', 'Swirl', 'Angle'],
    values: [43, 67, 46, 325],
    grain: 2,
  },
  Sky: {
    title: 'Drift',
    palette: ['#243579', '#5C9FEE', '#FFC4BA', '#FFF8DF'],
    seed: 432,
    labels: ['Cloud size', 'Warp', 'Wind', 'Direction'],
    values: [55, 38, 54, 15],
    grain: 1,
  },
  Sunrise: {
    title: 'First light',
    palette: ['#281858', '#D4446D', '#FF935B', '#FFF0AC'],
    seed: 719,
    labels: ['Sun size', 'Curvature', 'Brush', 'Angle'],
    values: [53, 32, 60, 352],
    grain: 10,
  },
  Aurora: {
    title: 'North star',
    palette: ['#080E2C', '#392296', '#00CFAD', '#CEFFAB'],
    seed: 651,
    labels: ['Light scale', 'Folds', 'Drift', 'Direction'],
    values: [51, 58, 49, 341],
    grain: 3,
  },
  Still: {
    title: 'Porcelain',
    palette: ['#3E2744', '#BC726F', '#F3B084', '#FFF5DB'],
    seed: 293,
    labels: ['Composition', 'Mixing', 'Waves', 'Rotation'],
    values: [41, 46, 63, 19],
    grain: 9,
  },
  Retro: {
    title: 'Cassette',
    palette: ['#312046', '#DA3655', '#FF9F3D', '#FFEB9E'],
    seed: 860,
    labels: ['Bands', 'Bend', 'Feather', 'Angle'],
    values: [44, 63, 15, 14],
    grain: 12,
  },
  iOS: {
    title: 'Lagoon glass',
    palette: ['#131267', '#276DF0', '#0CD5CD', '#E6FFBE'],
    seed: 526,
    labels: ['Radius', 'Overlap', 'Light', 'Rotation'],
    values: [52, 47, 72, 33],
    grain: 1,
  },
}
export function defaults(kind: Field): FieldSettings {
  const [scale, bend, detail, direction] = recipes[kind].values
  return { scale, bend, detail, direction, speed: 100, frameMs: 0 }
}
