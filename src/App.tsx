import { useLayoutEffect, useSyncExternalStore, useState, type CSSProperties } from 'react'
import { Header, type Section } from './ui/Header'
import { Studio, Viewer } from './studio/Studio'
import { initial, paletteVars, type Appearance, type Swatch } from './studio/samples'
import type { Tab } from './studio/Inspector'
import { ProjectNotes, Sections, SwatchDetails } from './Sections'
import { useEditor } from './editor/useEditor'
import { applyPalette, selectedPalette, changeStop } from './editor/design'
import { ExportDialog, ImportDialog } from './editor/Transfer'
import type { Transfer } from './editor/Actions'

import { SaveDialog, ShareDialog, BackupDialog, RestoreDialog } from './projects/Dialogs'
import type { Workspace } from './projects/workspace'
import { Saved } from './projects/Saved'
import { Notices } from './projects/Notices'
type Modal = 'notes' | 'fullscreen' | Transfer | Swatch | null
type Props = { book: Workspace }
export function App({ book }: Props) {
  const state = useSyncExternalStore(book.subscribe, book.snapshot)
  return <Session book={book} key={state.session} />
}
function Session({ book }: Props) {
  const [section, setSection] = useState<Section>('Studio')
  const [tab, selectTab] = useState<Tab>('Design')
  const [samples, setSamples] = useState(false)
  const [sample, changeSample] = useState(initial)
  const [view, changeView] = useState<Appearance>({ ...initial, title: false })
  const [panel, setPanel] = useState(true)
  const [modal, setModal] = useState<Modal>(null)
  const state = book.snapshot()
  const status = state.shared
    ? 'Shared copy'
    : state.problem
      ? 'Autosave paused'
      : state.pending
        ? 'Saving draft…'
        : state.restored
          ? 'Draft restored'
          : state.changed
            ? 'Draft saved'
            : 'Local draft'
  const editor = useEditor(
    !samples && section === 'Studio' && !modal,
    state.work.design,
    status,
    !samples && section === 'Studio' && (!modal || modal === 'fullscreen'),
  )
  const { doc, pending } = editor
  useLayoutEffect(() => {
    if (!pending) book.observe(doc)
  }, [book, doc, pending])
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
        <Header {...{ section, goTo, notes }} count={state.cards.length} />
        <Notices book={book} backup={() => setModal('backup')} />
        {section === 'Studio' ? (
          <Studio
            {...{ value, update, tab, selectTab, notes, toggleSamples }}
            editor={samples ? null : editor}
            transfer={(mode) => {
              editor.freeze()
              setModal(mode)
            }}
            obscured={modal === 'fullscreen'}
            inspect={setModal}
            expanded={panel}
            togglePanel={() => setPanel((current) => !current)}
            fullscreen={() => setModal('fullscreen')}
          />
        ) : section === 'Saved' ? (
          <Saved book={book} restore={() => setModal('restore')} back={() => goTo('Studio')} />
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
      {state.message && (
        <div className="project-toast glass" role="status">
          {state.message}
        </div>
      )}
      {modal === 'save' && (
        <SaveDialog book={book} close={close} openFiles={() => setModal('backup')} />
      )}
      {modal === 'share' && <ShareDialog book={book} close={close} />}
      {modal === 'backup' && (
        <BackupDialog book={book} close={close} restore={() => setModal('restore')} />
      )}
      {modal === 'restore' && <RestoreDialog book={book} close={close} />}
      {modal === 'notes' && <ProjectNotes close={close} />}
      {modal === 'fullscreen' && (
        <Viewer {...{ value, update, close }} editor={samples ? null : editor} />
      )}
      {(modal === 'export' || modal === 'manual') && (
        <ExportDialog
          backup={() => setModal('backup')}
          doc={doc}
          close={close}
          manual={modal === 'manual'}
        />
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
