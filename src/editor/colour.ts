export type HSV = { h: number; s: number; v: number }
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
export function hsv(hex: string): HSV {
  const [r, g, b] = channels(hex) as [number, number, number]
  const max = Math.max(r, g, b),
    d = max - Math.min(r, g, b)
  const h = d === 0 ? 0 : max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : (d / max) * 100, v: max * 100 }
}
export function toHex({ h, s, v }: HSV) {
  return (
    '#' +
    [5, 3, 1]
      .map((n) => {
        const k = (h / 60 + n) % 6
        const unit = 1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))
        return Math.round((v / 100) * unit * 255)
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
      .toUpperCase()
  )
}
export function contrast(hex: string) {
  const [r, g, b] = channels(hex).map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  ) as [number, number, number]
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const black = (luminance + 0.05) / 0.05,
    white = 1.05 / (luminance + 0.05)
  const best = Math.max(black, white)
  return {
    white,
    black,
    ink: black >= white ? 'Black' : 'White',
    best,
    rating: best >= 7 ? 'AAA' : best >= 4.5 ? 'AA' : 'Low',
  }
}

// Fourteen hand-picked colours per family, ordered light to dark.
const families = {
  Red: 'Rosewater FFF2F1|Petal FFD8D6|Sorbet FFADB2|Guava FF8994|Coral FF687E|Flare FF4549|Poppy F93533|Vermilion F54B32|Tomato DD321F|Ruby D91C48|Carmine B31736|Cranberry 971736|Garnet 6A1E42|Oxblood 421325',
  Orange:
    'Cloud peach FFF2E7|Cream FFE7D6|Nectar FFDEAC|Peach FFE1CA|Cantaloupe FFB578|Salmon FF9875|Papaya FF8A43|Tangerine F57320|Sunset E9552B|Copper C4521A|Sienna AA3D18|Cinnamon 853513|Brick 692B20|Cocoa 391D15',
  Yellow:
    'Buttercream FFFBE4|Custard FFF4BD|Banana FFEF83|Lemon FFE838|Canary FFDE38|Honey FFC42C|Mango FFB844|Saffron F4AC05|Wheat E2BC58|Gold D59B16|Ochre B27919|Caramel 995E09|Olive 695616|Espresso 442F12',
  Green:
    'Dew F5FFE4|Mist EAFCCA|Sprout D1F3AD|Lime C1E383|Citrus B6E243|Leaf 87CA4A|Meadow 65C977|Mint 65E7AD|Jade 45A886|Emerald 13A76F|Moss 4B7838|Fern 226843|Pine 155339|Spruce 0C4945',
  Teal: 'Ice mint E4FFFA|Sea foam C4FFEF|Breeze A9F8F7|Pool 75ECEB|Aqua 45F5DB|Turquoise 47D9CD|Reef 12CABC|Cyan 06CDE0|Lagoon 03AEBB|Patina 0D9692|Tide 087F7E|Harbour 075C68|Fjord 094754|Kelp 08272C',
  Blue: 'Ice E4FAFF|Air D8EDFF|Powder B0D6FF|Sky 7DC8FF|Glacier 62ABF5|Azure 358DEB|Cerulean 007EA8|Cornflower 5468E4|Cobalt 2557DA|Ocean 1345BA|Denim 12318F|Marine 07285C|Midnight blue 112458|Abyss 071A36',
  Violet:
    'Haze F4EEFF|Lilac E6D8FF|Iris mist D6C4FC|Wisteria B693F3|Lavender AA7FFF|Amethyst 9250E6|Electric violet 7C42FF|Iris 5539DD|Royal 5036CA|Violet 6D37D5|Grape 58239C|Ultraviolet 3C267A|Indigo 21115E|Midnight 1C173C',
  Pink: 'Blossom FFF0FB|Blush FFE2EB|Cotton candy FFC8E8|Peony FFAFCF|Orchid F69ECF|Flamingo FF73BC|Bubblegum E95ABB|Magenta DD3AA4|Azalea D32982|Berry B255B9|Mulberry 9E397B|Crimson CF4263|Merlot 451E49|Plum 521967',
  Neutral:
    'White FFFFFF|Porcelain FAF9F6|Fog EBEAF0|Stone DDDAD6|Silver C5C7D1|Ash A4A6AE|Slate 777D91|Graphite 575A66|Shadow 414353|Charcoal 30303A|Ink 222233|Night 141422|Obsidian 090A10|Black 000000',
}
export const catalogue = Object.entries(families).flatMap(([family, items]) =>
  items.split('|').map((row) => {
    const name = row.slice(0, -7),
      hex = '#' + row.slice(-6)
    const rgb = channels(hex)
    return {
      name,
      hex,
      family,
      hue: hsv(hex).h,
      lightness: (Math.max(...rgb) + Math.min(...rgb)) / 2,
      contrast: contrast(hex),
    }
  }),
)
export const familyNames = ['All', ...Object.keys(families)]
export function findSwatches(search: string, family: string, order: string) {
  const query = search.toLowerCase().trim()
  const list = catalogue.filter(
    (item) =>
      (family === 'All' || item.family === family) &&
      (item.name.toLowerCase().includes(query) || item.hex.toLowerCase().includes(query)),
  )
  if (order === 'Hue') list.sort((a, b) => a.hue - b.hue)
  if (order === 'Lightness') list.sort((a, b) => b.lightness - a.lightness)
  return list
}
