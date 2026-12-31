import { useRef, type PointerEvent } from 'react'
import { Focus } from 'lucide-react'
import type { Editor } from './useEditor'
import { changeStop, clamp, limits, percent, withGradient } from './design'

type DragEvent = PointerEvent<HTMLButtonElement>
function useDrag(editor: Editor, move: (event: DragEvent) => void) {
  const active = useRef<number | null>(null)
  return {
    onPointerDown(e: DragEvent) {
      if (e.button !== 0 || !e.isPrimary) return
      e.currentTarget.focus({ preventScroll: true })
      e.currentTarget.setPointerCapture(e.pointerId)
      active.current = e.pointerId
      editor.begin()
    },
    onPointerMove(e: DragEvent) {
      if (active.current === e.pointerId && e.currentTarget.hasPointerCapture(e.pointerId)) move(e)
    },
    onPointerCancel() {
      active.current = null
      editor.cancel()
    },
    onLostPointerCapture() {
      if (active.current !== null) editor.finish()
      active.current = null
    },
  }
}

export function Rail({ editor }: { editor: Editor }) {
  const { doc, edit, selected, select } = editor
  const { stops } = doc.gradient
  const drag = useDrag(editor, (e) => {
    const rail = e.currentTarget.parentElement!.getBoundingClientRect()
    const position = (e.clientX - rail.left) / rail.width
    edit(changeStop(doc, e.currentTarget.dataset.stop!, { position }))
  })
  return (
    <div className="stop-rail" role="group" aria-label="Drag colour stops">
      <div
        className="track"
        style={{
          backgroundImage:
            'linear-gradient(to right,' +
            stops.map((s) => s.colour + ' ' + percent(s.position) + '%').join(',') +
            ')',
        }}
      >
        {stops.map((s, i) => {
          const { min, max } = limits(stops, i)
          const at = percent(s.position)
          return (
            <button
              type="button"
              role="slider"
              aria-label={'Stop ' + (i + 1) + ' handle'}
              aria-valuenow={at}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuetext={at + '% ' + s.colour}
              key={s.id}
              data-stop={s.id}
              data-active={selected === s.id}
              onFocus={() => select(s.id)}
              className="pin"
              style={{ left: at + '%' }}
              {...drag}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 10 : 1
                const keys: Record<string, number> = {
                  Home: min,
                  End: max,
                  ArrowLeft: at - step,
                  ArrowDown: at - step,
                  ArrowRight: at + step,
                  ArrowUp: at + step,
                }
                const n = keys[e.key]
                if (n !== undefined) {
                  e.preventDefault()
                  edit(changeStop(doc, s.id, { position: n / 100 }))
                }
              }}
            >
              <span className="pin-tip" aria-hidden="true">
                {at}%
              </span>
              <span className="pin-knob" style={{ backgroundColor: s.colour }} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Origin({ editor }: { editor: Editor }) {
  const { doc, edit } = editor
  const { origin } = doc.gradient
  function move(x: number, y: number) {
    edit(
      withGradient(doc, {
        origin: { x: clamp(Math.round(x), 0, 100) / 100, y: clamp(Math.round(y), 0, 100) / 100 },
      }),
    )
  }
  const drag = useDrag(editor, (e) => {
    const r = e.currentTarget.parentElement!.getBoundingClientRect()
    move(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100)
  })
  const x = percent(origin.x),
    y = percent(origin.y)
  return (
    <button
      className="origin-handle"
      type="button"
      aria-label={'Gradient origin ' + x + '%, ' + y + '%. Drag or use arrow keys.'}
      title="Drag the origin or use arrow keys"
      style={{
        left: 'clamp(18px, ' + x + '%, 100% - 18px)',
        top: 'clamp(18px, ' + y + '%, 100% - 18px)',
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
          move(x + d[0], y + d[1])
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          move(50, 50)
        }
      }}
    >
      <Focus size={21} />
    </button>
  )
}

export function StopTags({ editor, choose }: { editor: Editor; choose: (index: number) => void }) {
  return (
    <div className="edit-tags" role="group" aria-label="Colour tags">
      {editor.doc.gradient.stops.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className="tag-choice"
          aria-label={'Edit stop ' + (i + 1) + ' ' + s.colour}
          title={'Edit ' + s.colour}
          onClick={() => {
            editor.select(s.id)
            choose(i)
          }}
        >
          <span className="glass-btn">
            <span className="colour-dot" style={{ backgroundColor: s.colour }} />
            <span className="hex">{s.colour}</span>
            <span className="at">{percent(s.position)}%</span>
          </span>
        </button>
      ))}
    </div>
  )
}
