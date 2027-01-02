import { useLayoutEffect, useEffect, useReducer, useState } from 'react'
import { historyOf, reduceHistory } from './history'
import { timing, setTiming } from '../patterns/settings'
import { type Design } from './design'
import { Clock } from '../fields/clock'

export function useEditor(active: boolean, initial: Design, draftStatus: string, motion = active) {
  const [history, dispatch] = useReducer(reduceHistory, initial, historyOf)
  const [layerId, selectLayer] = useState(0)
  const [selection, select] = useState('')
  const doc = history.present
  const [clock] = useState(() => new Clock())
  useLayoutEffect(() => clock.sync(doc), [clock, doc])
  useLayoutEffect(() => {
    const notify = () => clock.visible(motion && !document.hidden)
    notify()
    document.addEventListener('visibilitychange', notify)
    return () => {
      clock.visible(false)
      document.removeEventListener('visibilitychange', notify)
    }
  }, [clock, motion])
  function freeze() {
    const t = timing(doc)
    if (!t) return doc
    const frameMs = clock.pause()
    if (frameMs === t.frameMs) return doc
    const next = setTiming(doc, { frameMs })
    dispatch({ type: 'edit', next })
    return next
  }
  function chooseField(next: Design) {
    dispatch({ type: 'edit', next })
    selectLayer(0)
    clock.sync(next)
    clock.seek(timing(next)!.frameMs)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) clock.play()
  }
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
    draftStatus,
    clock,
    freeze,
    chooseField,
    layer: doc.material?.layers.find((l) => l.id === layerId) ?? doc.material?.layers.at(-1),
    selectLayer,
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
