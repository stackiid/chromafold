import { useEffect, useReducer, useState } from 'react'
import { historyOf, reduceHistory } from './history'
import { newDesign, type Design } from './design'

export function useEditor(active: boolean) {
  const [history, dispatch] = useReducer(reduceHistory, undefined, () => historyOf(newDesign()))
  const [selection, select] = useState('')
  const doc = history.present
  const selected =
    doc.gradient.stops.find((s) => s.id === selection)?.id ?? doc.gradient.stops[1]!.id
  useEffect(() => {
    if (!active) return
    function keys(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || document.querySelector('dialog[open]')) return
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input:not([type=range]), textarea, [contenteditable=true]')
      )
        return
      const key = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) {
        e.preventDefault()
        dispatch({ type: key === 'y' || e.shiftKey ? 'redo' : 'undo' })
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [active])
  return {
    doc,
    selected,
    select,
    edit: (next: Design) => dispatch({ type: 'edit', next }),
    begin: () => dispatch({ type: 'begin' }),
    finish: () => dispatch({ type: 'finish' }),
    cancel: () => dispatch({ type: 'cancel' }),
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    pending: history.start !== null,
  }
}
export type Editor = ReturnType<typeof useEditor>
