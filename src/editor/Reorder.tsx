import { GripVertical } from 'lucide-react'
import { useRef } from 'react'
import { reorder } from './geometry'
import type { Editor } from './useEditor'

export function Reorder({ editor, index }: { editor: Editor; index: number }) {
  const target = useRef<HTMLElement | null>(null)
  const { doc, edit } = editor
  const stops = doc.gradient.stops
  function move(to: number) {
    if (to === index || to < 0 || to >= stops.length) return
    editor.select(stops[index]!.id)
    edit(reorder(doc, index, to))
    requestAnimationFrame(() => {
      const grip = document.querySelectorAll<HTMLElement>('.reorder')[to]
      grip?.focus()
      grip?.scrollIntoView({ block: 'nearest' })
    })
  }
  function reset() {
    target.current?.classList.remove('drop-target')
    target.current = null
  }
  return (
    <button
      type="button"
      className="reorder"
      title="Drag to reorder or use arrow keys"
      aria-label={'Reorder stop ' + (index + 1)}
      aria-description="Drag or use Up, Down, Home or End to move this colour."
      onKeyDown={(e) => {
        const steps: Record<string, number> = {
          ArrowUp: index - 1,
          ArrowLeft: index - 1,
          ArrowRight: index + 1,
          ArrowDown: index + 1,
          Home: 0,
          End: stops.length - 1,
        }
        const to = steps[e.key]
        if (to !== undefined) {
          e.preventDefault()
          move(to)
        }
      }}
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) {
          e.currentTarget.focus()
          e.currentTarget.setPointerCapture(e.pointerId)
        }
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        const area = e.currentTarget.closest('.inspector-scroll')!
        const r = area.getBoundingClientRect()
        if (e.clientY < r.top + 24) area.scrollTop -= 14
        if (e.clientY > r.bottom - 32) area.scrollTop += 14
        const row = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>('.stop-row')
        reset()
        if (row) {
          target.current = row
          row.classList.add('drop-target')
        }
      }}
      onPointerUp={() => {
        if (target.current) move(Number(target.current.dataset.index))
        reset()
      }}
      onPointerCancel={reset}
      onLostPointerCapture={reset}
    >
      <GripVertical size={15} />
    </button>
  )
}
