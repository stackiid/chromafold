import { Controls } from '../editor/Controls'
import type { Editor } from '../editor/useEditor'
import { useRef, type KeyboardEvent } from 'react'
import {
  ChevronRight,
  Check,
  Image as ImageIcon,
  SlidersHorizontal,
  Type,
  Info,
  ChevronsUpDown,
} from 'lucide-react'
import { Artwork } from './Artwork'
import { samples, colourways, paletteVars, type Appearance, type Swatch } from './samples'

const tabs = [
  { name: 'Design', Icon: SlidersHorizontal },
  { name: 'Text', Icon: Type },
  { name: 'Image', Icon: ImageIcon },
] as const
export type Tab = (typeof tabs)[number]['name']
type Props = {
  editor: Editor | null
  toggleSamples: () => void
  value: Appearance
  update: (patch: Partial<Appearance>) => void
  tab: Tab
  selectTab: (tab: Tab) => void
  inspect: (swatch: Swatch) => void
  notes: () => void
  open: boolean
  collapse: () => void
}

export function Inspector({
  editor,
  toggleSamples,
  value,
  update,
  tab,
  selectTab,
  inspect,
  notes,
  open,
  collapse,
}: Props) {
  const { study, style } = value
  const strip = useRef<HTMLDivElement>(null)
  function tabKeys(event: KeyboardEvent<HTMLDivElement>) {
    const current = tabs.findIndex((t) => t.name === tab)
    const keys: Record<string, number> = {
      ArrowLeft: (current + tabs.length - 1) % tabs.length,
      ArrowRight: (current + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }
    const ix = keys[event.key]
    if (ix === undefined || !tabs[ix]) return
    event.preventDefault()
    selectTab(tabs[ix].name)
    strip.current?.querySelectorAll('button')[ix]?.focus()
  }

  return (
    <aside
      aria-label="Editor controls"
      className="inspector glass"
      id="inspector"
      hidden={!open}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if ((e.target as HTMLElement).closest('dialog')) return
          if (editor?.pending) {
            e.preventDefault()
            editor.cancel()
            return
          }
          e.preventDefault()
          collapse()
        }
      }}
    >
      <div className="inspector-top">
        <div role="tablist" aria-label="Editor panel" onKeyDown={tabKeys} ref={strip}>
          {tabs.map(({ name, Icon }) => (
            <button
              type="button"
              key={name}
              role="tab"
              id={'tab-' + name}
              aria-selected={name === tab}
              aria-controls={'panel-' + name}
              tabIndex={name === tab ? 0 : -1}
              onClick={() => selectTab(name)}
            >
              <Icon aria-hidden="true" size={16} />
              {name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="icon-btn dock-close"
          aria-label="Collapse controls"
          onClick={collapse}
        >
          <ChevronsUpDown size={17} aria-hidden="true" />
        </button>
      </div>
      {tabs.map(({ name }) => (
        <div
          key={name}
          hidden={tab !== name}
          tabIndex={0}
          role="tabpanel"
          id={'panel-' + name}
          aria-labelledby={'tab-' + name}
          className="inspector-scroll"
        >
          {name === 'Design' && editor && <Controls editor={editor} samples={toggleSamples} />}
          {name === 'Design' && !editor && (
            <>
              <section>
                <div className="group-heading">
                  <h2>Sample styles</h2>
                  <button type="button" className="inline-tool" onClick={toggleSamples}>
                    Back to editor
                  </button>
                  <button
                    type="button"
                    aria-label="About sample styles"
                    className="hint"
                    title="About sample styles"
                    onClick={notes}
                  >
                    <Info size={16} aria-hidden="true" />
                  </button>
                </div>
                <div role="group" aria-label="Sample styles" className="style-grid">
                  {samples.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={style === item}
                      className="sample"
                      onClick={() => update({ style: item })}
                    >
                      <span className="sample-frame">
                        <Artwork style={item} study={item.sample} />
                        {style === item && (
                          <span className="sample-check">
                            <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                          </span>
                        )}
                      </span>
                      {item.name}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <div className="group-heading">
                  <h2>Colour presets</h2>
                  <span className="count">{colourways.length}</span>
                </div>
                <div role="group" aria-label="Colour presets" className="preset-grid">
                  {colourways.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      className="preset"
                      aria-pressed={item === study}
                      onClick={() => update({ study: item })}
                    >
                      <span className="wheel" aria-hidden="true" style={paletteVars(item)} />
                      {item.name}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <div className="group-heading">
                  <h2>Colours</h2>
                  <span className="count">{study.swatches.length}</span>
                </div>
                <div className="colour-list">
                  {study.swatches.map(([colour, hex], i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => inspect([colour, hex])}
                      aria-haspopup="dialog"
                    >
                      <span className="colour-dot" style={{ backgroundColor: hex }} />
                      <span>{colour}</span>
                      <span className="hex">{hex}</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </section>
              <p className="muted-caption">
                Fixed studies · Return to the editor to create a gradient
              </p>
            </>
          )}
          {name === 'Text' && (
            <>
              <section>
                <h2>Sample title</h2>
                <button
                  className="check-line"
                  type="button"
                  role="switch"
                  aria-checked={value.title}
                  onClick={() => update({ title: !value.title })}
                >
                  Show title
                  <span className="mini-toggle" />
                </button>
              </section>
              <section>
                <h2>Title style</h2>
                <div className="title-options">
                  {(['Serif', 'Italic', 'Sans'] as const).map((type) => (
                    <button
                      className="title-option"
                      key={type}
                      aria-pressed={value.type === type}
                      type="button"
                      onClick={() => update({ type, title: true })}
                    >
                      <span className={'sample-type font-' + type} aria-hidden="true">
                        Aa
                      </span>
                      {type}
                      {value.type === type && <Check aria-hidden="true" size={16} />}
                    </button>
                  ))}
                </div>
                <p className="aside-copy">
                  The title is a preview only and is excluded from exports. Custom text layers are
                  planned for Phase 10.
                </p>
              </section>
            </>
          )}
          {name === 'Image' && (
            <section className="image-empty">
              <ImageIcon aria-hidden="true" size={28} />
              <h2>No image layers</h2>
              <p>Local image and logo uploads are planned for Phase 10.</p>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  selectTab('Design')
                  strip.current?.querySelector('button')?.focus()
                }}
              >
                Back to Design
              </button>
            </section>
          )}
        </div>
      ))}
    </aside>
  )
}
