import { useState, type CSSProperties } from 'react'
import { Header, type Section } from './ui/Header'
import { Studio, Viewer } from './studio/Studio'
import { initial, paletteVars, type Appearance, type Swatch } from './studio/samples'
import type { Tab } from './studio/Inspector'
import { ProjectNotes, Sections, SwatchDetails } from './Sections'
import { useEditor } from './editor/useEditor'
import { applyPalette, selectedPalette, changeStop } from './editor/design'
import { ExportDialog, ImportDialog } from './editor/Transfer'
import type { Transfer } from './editor/Actions'

type Modal = 'notes' | 'fullscreen' | Transfer | Swatch | null
export function App() {
  const [section, setSection] = useState<Section>('Studio')
  const [tab, selectTab] = useState<Tab>('Design')
  const [samples, setSamples] = useState(false)
  const [sample, changeSample] = useState(initial)
  const [view, changeView] = useState<Appearance>({ ...initial, title: false })
  const [panel, setPanel] = useState(true)
  const [modal, setModal] = useState<Modal>(null)
  const editor = useEditor(!samples && section === 'Studio' && !modal)
  const { doc } = editor
  const choice = selectedPalette(doc)
  const value = samples ? sample : view
  const stops = doc.gradient.stops
  const surface = samples
    ? paletteVars(value.study)
    : ({
        '--a': stops[0]!.colour,
        '--b': stops[1]!.colour,
        '--c': stops[Math.max(1, stops.length - 2)]!.colour,
        '--d': stops.at(-1)!.colour,
      } as CSSProperties)
  function update(patch: Partial<Appearance>) {
    const change = samples ? changeSample : changeView
    change((current) => ({ ...current, ...patch }))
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
  function toggleSamples() {
    setSamples(!samples)
    selectTab('Design')
    requestAnimationFrame(() => document.querySelector<HTMLElement>('#tab-Design')?.focus())
  }
  function open(patch: Partial<Appearance>) {
    if (patch.style) {
      changeSample((current) => ({ ...current, ...patch }))
      setSamples(true)
    } else if (patch.study && !samples) {
      editor.edit(applyPalette(doc, patch.study))
    } else update(patch)
    if (patch.style || patch.study) {
      selectTab('Design')
      setPanel(true)
    }
    goTo('Studio')
  }
  return (
    <div className="app" style={surface}>
      <div className="backdrop" aria-hidden="true" />
      <div className="shell">
        <Header {...{ section, goTo, notes }} />
        {section === 'Studio' ? (
          <Studio
            {...{ value, update, tab, selectTab, notes, toggleSamples }}
            editor={samples ? null : editor}
            transfer={setModal}
            inspect={setModal}
            expanded={panel}
            togglePanel={() => setPanel((current) => !current)}
            fullscreen={() => setModal('fullscreen')}
          />
        ) : (
          <Sections
            key={section}
            editor={editor}
            samplesOpen={samples}
            apply={(hex) => {
              editor.edit(changeStop(doc, editor.selected, { colour: hex }))
              setSamples(false)
              selectTab('Design')
              setPanel(true)
              goTo('Studio')
            }}
            {...{ section, open, notes }}
            choice={samples ? sample.study : choice}
          />
        )}
      </div>
      {modal === 'notes' && <ProjectNotes close={close} />}
      {modal === 'fullscreen' && (
        <Viewer {...{ value, update, close }} editor={samples ? null : editor} />
      )}
      {(modal === 'export' || modal === 'manual') && (
        <ExportDialog doc={doc} close={close} manual={modal === 'manual'} />
      )}
      {modal === 'import' && (
        <ImportDialog
          close={close}
          load={(next) => {
            editor.edit(next)
            selectTab('Design')
            setPanel(true)
          }}
        />
      )}
      {modal && typeof modal === 'object' && <SwatchDetails swatch={modal} close={close} />}
    </div>
  )
}
