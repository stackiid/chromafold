import type { Design } from '../editor/design'
import { layout, type Drawing } from './geometry'

export function drawPattern(
  ctx: CanvasRenderingContext2D,
  drawing: Drawing,
  width: number,
  height: number,
) {
  ctx.save()
  ctx.scale(width / drawing.width, height / drawing.height)
  try {
    for (const shape of drawing.shapes) {
      const f = shape.fill
      if (typeof f === 'string') ctx.fillStyle = f
      else {
        const brush =
          f.kind === 'linear'
            ? ctx.createLinearGradient(f.x, f.y, f.endX, f.endY)
            : ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r)
        for (const [offset, colour] of f.tones) brush.addColorStop(offset, colour)
        ctx.fillStyle = brush
      }
      if (shape.type === 'path') ctx.fill(new Path2D(shape.d))
      else if (shape.type === 'circle') {
        ctx.beginPath()
        ctx.arc(shape.x, shape.y, shape.r, 0, Math.PI * 2)
        ctx.fill()
      } else if (shape.round > 0) {
        ctx.beginPath()
        ctx.roundRect(shape.x, shape.y, shape.w, shape.h, shape.round)
        ctx.fill()
      } else ctx.fillRect(shape.x, shape.y, shape.w, shape.h)
    }
  } finally {
    ctx.restore()
  }
}

const dec = (x: number) => Number(x.toFixed(6))
function tone(offset: number, colour: string) {
  const opacity =
    colour.length === 9 ? ' stop-opacity="' + dec(parseInt(colour.slice(7), 16) / 255) + '"' : ''
  return (
    '<stop offset="' + dec(offset) + '" stop-color="' + colour.slice(0, 7) + '"' + opacity + '/>'
  )
}
// SVG contains only known shape names, numeric attributes and validated colours.
// Never interpolate document names, imported markup or external references.
export function patternSVG(doc: Design) {
  const settings = doc.pattern ?? (doc.gradient.kind === 'Prism' ? doc.material : undefined)
  if (!settings) throw Error('Choose a geometric pattern.')
  const { width, height } = doc.frame
  const { shapes, width: w, height: h } = layout(doc, width, height, settings.frameMs)
  const definitions: string[] = []
  const elements = shapes.map((s, i) => {
    const f = s.fill
    let attrs: string
    if (typeof f === 'string') {
      attrs = 'fill="' + f.slice(0, 7) + '"'
      if (f.length === 9) attrs += ' fill-opacity="' + dec(parseInt(f.slice(7), 16) / 255) + '"'
    } else {
      const coords =
        f.kind === 'linear'
          ? 'x1="' +
            dec(f.x) +
            '" y1="' +
            dec(f.y) +
            '" x2="' +
            dec(f.endX) +
            '" y2="' +
            dec(f.endY) +
            '"'
          : 'cx="' + dec(f.x) + '" cy="' + dec(f.y) + '" r="' + dec(f.r) + '"'
      const tag = f.kind + 'Gradient'
      const stops = f.tones.map(([p, c]) => tone(p, c)).join('')
      definitions.push(
        '<' +
          tag +
          ' id="paint' +
          i +
          '" gradientUnits="userSpaceOnUse" ' +
          coords +
          '>' +
          stops +
          '</' +
          tag +
          '>',
      )
      attrs = 'fill="url(#paint' + i + ')"'
    }
    if (s.type === 'circle')
      return (
        '<circle cx="' + dec(s.x) + '" cy="' + dec(s.y) + '" r="' + dec(s.r) + '" ' + attrs + '/>'
      )
    if (s.type === 'rect')
      return (
        '<rect x="' +
        dec(s.x) +
        '" y="' +
        dec(s.y) +
        '" width="' +
        dec(s.w) +
        '" height="' +
        dec(s.h) +
        '" rx="' +
        dec(s.round) +
        '" ' +
        attrs +
        '/>'
      )
    return '<path d="' + s.d + '" ' + attrs + '/>'
  })
  const { softness, grain } = doc.gradient
  if (softness || grain) {
    const blur = softness
      ? '<feGaussianBlur in="SourceGraphic" edgeMode="duplicate" stdDeviation="' +
        dec((softness * Math.min(w, h)) / 695) +
        '" result="base"/>'
      : ''
    const alpha = dec(grain * 0.0035)
    const noise = grain
      ? '<feTurbulence type="fractalNoise" baseFrequency="0.83" numOctaves="2" seed="' +
        (doc.seed % 65536) +
        '" result="noise"/><feColorMatrix in="noise" type="saturate" values="0" result="mono"/><feComposite in="mono" in2="' +
        (blur ? 'base' : 'SourceGraphic') +
        '" operator="arithmetic" k1="0" k2="' +
        alpha +
        '" k3="1" k4="' +
        -alpha / 2 +
        '"/>'
      : ''
    definitions.push(
      '<filter id="texture" color-interpolation-filters="sRGB">' + blur + noise + '</filter>',
    )
  }
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '">',
    '<title>Chromafold · ' + doc.gradient.kind + '</title>',
    '<defs>',
    ...definitions,
    '</defs>',
    '<g id="artwork"' + (softness || grain ? ' filter="url(#texture)"' : '') + '>',
    ...elements,
    '</g>',
    '</svg>',
    '',
  ].join('\n')
}
