import type { Design } from './design'

type History = {
  past: Design[]
  present: Design
  future: Design[]
  start: Design | null
}
type Action =
  { type: 'edit'; next: Design } | { type: 'begin' | 'finish' | 'cancel' | 'undo' | 'redo' }
export function historyOf(present: Design): History {
  return { past: [], present, future: [], start: null }
}

function commit(state: History, before: Design, after: Design): History {
  if (before === after || JSON.stringify(before) === JSON.stringify(after)) {
    return { ...state, start: null, present: before }
  }
  return { past: [...state.past.slice(-99), before], present: after, future: [], start: null }
}

// A gesture previews many documents but only commits its final state.
export function reduceHistory(state: History, action: Action): History {
  const { past, present, future, start } = state
  switch (action.type) {
    case 'begin':
      return start ? state : { ...state, start: present }
    case 'edit':
      return start ? { ...state, present: action.next } : commit(state, present, action.next)
    case 'finish':
      return start ? commit(state, start, present) : state
    case 'cancel':
      return start ? { ...state, present: start, start: null } : state
    case 'undo': {
      if (start) return { ...state, present: start, start: null }
      const back = past.at(-1)
      return back
        ? { past: past.slice(0, -1), present: back, future: [present, ...future], start: null }
        : state
    }
    case 'redo': {
      const next = future[0]
      return !start && next
        ? { past: [...past, present], present: next, future: future.slice(1), start: null }
        : state
    }
  }
}
