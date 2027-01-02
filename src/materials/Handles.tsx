import type { Editor } from '../editor/useEditor'
import { clamp } from '../editor/design'
import { useDrag } from '../editor/useDrag'
import { pointNames, updateLayer, type Layer } from './settings'

const position = (n: number) => clamp(Math.round(n), 0, 100)
export function Handles({ editor, layer }: { editor: Editor; layer: Layer }) {
  const points = layer.type === 'path' ? layer.points : [layer]
  function move(i: number, x: number, y: number) {
    const next = { x: position(x), y: position(y) }
    editor.edit(
      updateLayer(
        editor.doc,
        layer.type === 'shape'
          ? { ...layer, ...next }
          : { ...layer, points: points.map((p, j) => (j === i ? next : p)) },
      ),
    )
  }
  const drag = useDrag(editor, (e) => {
    const r = e.currentTarget.parentElement!.getBoundingClientRect()
    move(
      Number(e.currentTarget.dataset.index),
      ((e.clientX - r.left) * 100) / r.width,
      ((e.clientY - r.top) * 100) / r.height,
    )
  })
  return (
    <>
      {layer.type === 'path' && (
        <svg
          className="path-arms"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[0, 2].map((i) => (
            <line
              key={i}
              vectorEffect="non-scaling-stroke"
              x1={points[i]!.x}
              y1={points[i]!.y}
              x2={points[i + 1]!.x}
              y2={points[i + 1]!.y}
            />
          ))}
        </svg>
      )}
      {points.map(({ x, y }, i) => (
        <button
          type="button"
          key={layer.id + '-' + i}
          className={'material-grip' + (i === 1 || i === 2 ? ' tangent' : '')}
          data-index={i}
          aria-label={
            layer.type === 'path'
              ? 'Path ' + layer.id + ' ' + pointNames[i]
              : 'Shape ' + layer.id + ' centre'
          }
          aria-description={'Position ' + x + '%, ' + y + '%. Use arrows to move.'}
          style={{
            left: 'clamp(12px, ' + x + '%, 100% - 12px)',
            top: 'clamp(12px, ' + y + '%, 100% - 12px)',
          }}
          {...drag}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 1
            const delta: Record<string, [number, number]> = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowDown: [0, step],
              ArrowUp: [0, -step],
            }
            const d = delta[e.key]
            if (d) {
              e.preventDefault()
              move(i, x + d[0], y + d[1])
            }
          }}
        >
          <span />
        </button>
      ))}
    </>
  )
}
