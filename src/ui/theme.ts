import { useState } from 'react'

export type Theme = 'light' | 'dark'
const key = 'chromafold.theme'

function preference(): Theme {
  try {
    const stored = localStorage.getItem(key)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* Private browsing can disable storage. */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#f6f6fa' : '#131219')
}

const initialTheme = preference()
apply(initialTheme)

export function useTheme() {
  const [theme, setTheme] = useState(initialTheme)
  function toggle() {
    const next = theme === 'light' ? 'dark' : 'light'
    apply(next)
    setTheme(next)
    try {
      localStorage.setItem(key, next)
    } catch {
      /* The in-memory choice still works. */
    }
  }
  return { theme, toggle }
}
