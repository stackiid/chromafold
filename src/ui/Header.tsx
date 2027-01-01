import { useEffect, useState } from 'react'
import { Check, CircleHelp, Menu, Moon, Sun } from 'lucide-react'
import { Dialog } from './Dialog'
import { useTheme } from './theme'

const sections = ['Studio', 'Gallery', 'Palette', 'Saved', 'What’s new'] as const
export type Section = (typeof sections)[number]

type Props = {
  count: number
  section: Section
  goTo: (section: Section) => void
  notes: () => void
}

export function Header({ section, goTo, notes, count }: Props) {
  const { theme, toggle } = useTheme()
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    const wide = window.matchMedia(
      '(min-width: 760px) and (min-height: 561px), (min-width: 760px) and (orientation: portrait)',
    )
    function change() {
      if (wide.matches) setMenu(false)
    }
    wide.addEventListener('change', change)
    return () => wide.removeEventListener('change', change)
  }, [])
  function links(compact: boolean) {
    return (
      <nav className={compact ? 'section-menu' : 'section-bar glass'} aria-label="Sections">
        {sections.map((name) => (
          <button
            key={name}
            type="button"
            aria-current={section === name ? 'page' : undefined}
            onClick={() => {
              setMenu(false)
              goTo(name)
            }}
          >
            {name}
            {name === 'Saved' && count > 0 && (
              <span className="saved-count" aria-hidden="true">
                {count > 99 ? '99+' : count}
              </span>
            )}
            {compact && section === name && <Check size={17} aria-hidden="true" />}
          </button>
        ))}
      </nav>
    )
  }
  return (
    <header className="app-header">
      <button
        className="brand"
        type="button"
        aria-label="Chromafold home"
        onClick={() => goTo('Studio')}
      >
        <img
          alt=""
          className="mark"
          src={import.meta.env.BASE_URL + 'mark.svg'}
          width={37}
          height={37}
        />
        <span>Chromafold</span>
      </button>
      {links(false)}
      <div className="header-tools flex items-center">
        <button
          type="button"
          className="icon-btn help"
          aria-haspopup="dialog"
          title="Project notes"
          aria-label="Project notes"
          onClick={notes}
        >
          <CircleHelp size={21} aria-hidden="true" />
        </button>
        <button
          type="button"
          role="switch"
          aria-label="Dark theme"
          aria-checked={theme === 'dark'}
          title={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme'}
          className="theme-toggle"
          onClick={toggle}
        >
          <span className="switch-track">
            <Sun size={16} aria-hidden="true" />
            <Moon size={15} aria-hidden="true" />
          </span>
        </button>
        <button
          className="icon-btn mobile-menu"
          type="button"
          aria-label="Open navigation"
          aria-haspopup="dialog"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          <Menu size={22} aria-hidden="true" />
        </button>
      </div>
      {menu && (
        <Dialog title="Navigation" variant="menu" close={() => setMenu(false)}>
          {links(true)}
        </Dialog>
      )}
    </header>
  )
}
