import { useRef, type PointerEvent } from 'react'
import type { Editor } from './useEditor'
type DragEvent = PointerEvent<HTMLButtonElement>
export function useDrag(editor: Editor, move: (event: DragEvent) => void) {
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
