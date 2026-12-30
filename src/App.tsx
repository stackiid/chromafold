import { useState } from 'react'
import { Header, type Section } from './ui/Header'
import { Studio, Viewer } from './studio/Studio'
import { initial, paletteVars, type Appearance, type Swatch } from './studio/samples'
import type { Tab } from './studio/Inspector'
import { ProjectNotes, Sections, SwatchDetails } from './Sections'

type Modal = 'notes' | 'fullscreen' | Swatch | null

export function App() {
  const [section, setSection] = useState<Section>('Studio')
  const [tab, selectTab] = useState<Tab>('Design')
  const [value, setValue] = useState<Appearance>(initial)
  const [panel, setPanel] = useState(true)
  const [modal, setModal] = useState<Modal>(null)
  function update(patch: Partial<Appearance>) {
    setValue((current) => ({ ...current, ...patch }))
  }
  function notes() {
    setModal('notes')
  }
  function close() {
    setModal(null)
  }
  function goTo(next: Section) {
    setSection(next)
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }))
  }
  function open(patch: Partial<Appearance>) {
    update(patch)
    if (patch.style || patch.study) {
      selectTab('Design')
      setPanel(true)
    }
    goTo('Studio')
  }
  return (
    <div className="app" style={paletteVars(value.study)}>
      <div className="backdrop" aria-hidden="true" />
      <div className="shell">
        <Header {...{ section, goTo, notes }} />
        {section === 'Studio' ? (
          <Studio
            {...{ value, update, tab, selectTab, notes }}
            inspect={setModal}
            expanded={panel}
            togglePanel={() => setPanel((current) => !current)}
            fullscreen={() => setModal('fullscreen')}
          />
        ) : (
          <Sections key={section} {...{ section, value, open, notes }} />
        )}
      </div>
      {modal === 'notes' && <ProjectNotes close={close} />}
      {modal === 'fullscreen' && <Viewer {...{ value, update, close }} />}
      {modal && typeof modal === 'object' && <SwatchDetails swatch={modal} close={close} />}
    </div>
  )
}
