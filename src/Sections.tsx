import { ArrowRight, ArrowUpRight, Bookmark, Check } from 'lucide-react'
import { Artwork } from './studio/Artwork'
import { colourways, samples, type Appearance, type Swatch } from './studio/samples'
import type { Section } from './ui/Header'
import { Dialog } from './ui/Dialog'
import original from './assets/afterglow.svg'

const summaries = {
  Gallery:
    'Try one of six sample compositions in Studio. Editable templates are planned for Phase 11.',
  Palette:
    'Choose a colour preset to preview in Studio. The full colour library is planned for Phase 4.',
  Saved: 'Your collection',
  'What’s new': 'The latest changes to Chromafold.',
}
type Props = {
  section: Exclude<Section, 'Studio'>
  value: Appearance
  open: (patch: Partial<Appearance>) => void
  notes: () => void
}

export function Sections({ section, value, open, notes }: Props) {
  return (
    <main tabIndex={-1} id="main" className="sections-page">
      <div className="section-wrap">
        <h1>{section}</h1>
        <p className="section-intro">{summaries[section]}</p>
        {section === 'Gallery' && (
          <div className="gallery-grid">
            {samples.map((style) => (
              <button
                type="button"
                className="gallery-item glass"
                key={style.key}
                onClick={() => open({ style, study: style.sample })}
              >
                <span className="gallery-thumb">
                  <Artwork style={style} study={style.sample} />
                </span>
                <span className="gallery-name">
                  {style.sample.name}
                  <span> · {style.name}</span>
                  <ArrowUpRight size={18} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        )}
        {section === 'Palette' && (
          <div className="palette-grid">
            {colourways.map((study) => (
              <button
                type="button"
                key={study.name}
                aria-label={study.name}
                aria-current={study === value.study ? 'true' : undefined}
                aria-description={study.swatches.map(([name, hex]) => name + ' ' + hex).join(', ')}
                className="gallery-item glass"
                onClick={() => open({ study })}
              >
                <span className="swatches" aria-hidden="true">
                  {study.swatches.map(([name, hex]) => (
                    <span key={hex} title={name + ' ' + hex} style={{ backgroundColor: hex }} />
                  ))}
                </span>
                <span className="gallery-name">
                  {study.name}
                  {study === value.study ? (
                    <Check size={18} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={18} aria-hidden="true" />
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
        {section === 'Saved' && (
          <div className="empty glass">
            <Bookmark size={30} aria-hidden="true" />
            <h2>Nothing saved yet</h2>
            <p>Saving designs in this browser is planned for Phase 5.</p>
            <button type="button" className="btn btn-dark" onClick={() => open({})}>
              Return to Studio <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        {section === 'What’s new' && (
          <div className="news">
            <article className="glass">
              <span className="eyebrow">Phase 02 · Studio preview</span>
              <h2>Explore the workspace</h2>
              <p>
                Combine six sample styles with eight fixed colour presets. Switch themes, hide tags
                and use fullscreen to see a study on its own.
              </p>
              <button type="button" className="btn" onClick={() => open({})}>
                Open Studio <ArrowRight size={16} aria-hidden="true" />
              </button>
            </article>
            <article className="glass">
              <span className="eyebrow">Phase 01 · Foundation</span>
              <h2>The first colour study</h2>
              <p>
                Afterglow introduced the original artwork, Chromafold mark and locally hosted type.
              </p>
              <button type="button" className="btn" onClick={notes}>
                Project notes
              </button>
            </article>
          </div>
        )}
      </div>
    </main>
  )
}

export function ProjectNotes({ close }: { close: () => void }) {
  return (
    <Dialog title="Project notes" close={close}>
      <div className="dialog-copy">
        <span className="eyebrow">Phase 02 of 15</span>
        <h3>Studio preview</h3>
        <p>
          Choose a style and a colour preset, then try a title treatment in Text. Select a colour
          tag to see its value. Use Escape to dismiss a dialog or collapse the controls.
        </p>
        <p>
          These are fixed sample studies. Editable gradients, undo and the first exports are planned
          for Phase 3. Only the theme is remembered after a refresh.
        </p>
        <dl>
          <div>
            <dt>Project</dt>
            <dd>Chromafold</dd>
          </div>
          <div>
            <dt>Licence</dt>
            <dd>MIT</dd>
          </div>
          <div>
            <dt>Base path</dt>
            <dd className="font-mono">{import.meta.env.BASE_URL}</dd>
          </div>
        </dl>
        <a
          className="btn"
          aria-label="Open original artwork in a new tab"
          href={original}
          target="_blank"
          rel="noreferrer"
        >
          Open original artwork <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>
    </Dialog>
  )
}

export function SwatchDetails({
  swatch: [name, hex],
  close,
}: {
  swatch: Swatch
  close: () => void
}) {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(', ')
  return (
    <Dialog title={name} close={close}>
      <div className="dialog-copy">
        <div className="chip-large" style={{ backgroundColor: hex }} />
        <dl>
          <div>
            <dt>HEX</dt>
            <dd className="font-mono select-all">{hex}</dd>
          </div>
          <div>
            <dt>RGB</dt>
            <dd className="font-mono select-all">{rgb}</dd>
          </div>
          <div>
            <dt>Balance</dt>
            <dd>25%</dd>
          </div>
        </dl>
      </div>
    </Dialog>
  )
}
