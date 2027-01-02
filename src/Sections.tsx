import { useState } from 'react'
import type { Editor } from './editor/useEditor'
import { Catalogue } from './editor/Catalogue'
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { Artwork } from './studio/Artwork'
import { colourways, samples, type Appearance, type Study, type Swatch } from './studio/samples'
import type { Section } from './ui/Header'
import { Dialog } from './ui/Dialog'
import original from './assets/afterglow.svg'

const summaries = {
  Gallery: 'Explore six fixed studies. Choose Back to editor to return to your gradient.',
  Palette: 'Apply a four-colour preset to your current gradient or sample study.',
  'What’s new': 'The latest changes to Chromafold.',
}
type Props = {
  editor: Editor
  apply: (hex: string) => void
  samplesOpen: boolean
  section: Exclude<Section, 'Studio' | 'Saved'>
  choice: Study | undefined
  open: (patch: Partial<Appearance>) => void
  notes: () => void
}

export function Sections({ section, choice, open, notes, editor, apply, samplesOpen }: Props) {
  const [library, showLibrary] = useState(!samplesOpen)
  return (
    <main tabIndex={-1} id="main" className="sections-page">
      <div className="section-wrap">
        <h1>{section}</h1>
        {section === 'Palette' ? (
          <>
            <div className="palette-mode">
              <button type="button" aria-pressed={library} onClick={() => showLibrary(true)}>
                Swatches
              </button>
              <button type="button" aria-pressed={!library} onClick={() => showLibrary(false)}>
                Presets
              </button>
            </div>
            {library ? (
              <Catalogue editor={editor} apply={apply} />
            ) : (
              <p className="section-intro">{summaries.Palette}</p>
            )}
          </>
        ) : (
          <p className="section-intro">{summaries[section]}</p>
        )}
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
        {section === 'Palette' && !library && (
          <div className="palette-grid">
            {colourways.map((study) => (
              <button
                type="button"
                key={study.name}
                aria-label={study.name}
                aria-current={study === choice ? 'true' : undefined}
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
                  {study === choice ? (
                    <Check size={18} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={18} aria-hidden="true" />
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
        {section === 'What’s new' && (
          <div className="news">
            <article className="glass">
              <span className="eyebrow">Phase 09 · Scenes and originals</span>
              <h2>Explore 33 styles</h2>
              <p>
                Build a mountain sunrise or a city at dusk in Scenes. Try Beacon, Slipstream and
                Impasto in Originals. Popular offers nine shortcuts. Surprise loads a new preset in
                one step.
              </p>
              <button className="btn" type="button" onClick={() => open({})}>
                Open Studio <ArrowRight size={16} />
              </button>
            </article>
            <article className="glass">
              <span className="eyebrow">Phase 08 · Materials and light</span>
              <h2>Paint with light</h2>
              <p>
                Fold silk, bleed pigments into paper or refract colour through glass. Draw curved
                paths and stack glowing shapes in Materials.
              </p>
              <button className="btn" type="button" onClick={() => open({})}>
                Open Studio <ArrowRight size={16} />
              </button>
            </article>
            <article className="glass">
              <span className="eyebrow">Phase 07 · Geometric patterns</span>
              <h2>Shape a pattern</h2>
              <p>
                Try nine patterns, from ribbons of colour to shaded spheres. Drag the centre of
                Rings or Blocks and export your frame as editable SVG.
              </p>
              <button className="btn" type="button" onClick={() => open({})}>
                Open Studio <ArrowRight size={16} />
              </button>
            </article>
            <article className="glass">
              <span className="eyebrow">Phase 06 · Atmospheric fields</span>
              <h2>Find a frame</h2>
              <p>
                Explore six loops and a still composition. Choose a field and apply its named
                preset. Pause or scrub to pick a frame before saving, sharing or exporting.
              </p>
              <button className="btn" type="button" onClick={() => open({})}>
                Open Studio
                <ArrowRight size={16} />
              </button>
            </article>
            <article className="glass">
              <span className="eyebrow">Phase 05 · Local projects</span>
              <h2>Pick up where you left off</h2>
              <p>
                Your draft now reopens automatically. Keep named copies in Saved, download a project
                backup with images or share an editable gradient link.
              </p>
              <button type="button" className="btn" onClick={() => open({})}>
                Open Studio
                <ArrowRight size={16} />
              </button>
            </article>
            <article className="glass">
              <span className="eyebrow">Phase 04 · Mesh and colour</span>
              <h2>Shape a mesh</h2>
              <p>
                Drag an anchor to place its colour. Move a divider underneath to change its
                influence. Pick a frame, add texture or explore 126 named colours in Palette.
              </p>
              <button type="button" className="btn" onClick={() => open({})}>
                Open Studio <ArrowRight size={16} aria-hidden="true" />
              </button>
            </article>
            <article className="glass">
              <span className="eyebrow">Phase 03 · Gradient editor</span>
              <h2>Create a gradient</h2>
              <p>
                Move colour stops, adjust the angle or origin and undo changes. Copy CSS, download a
                square PNG or export JSON to reopen your work.
              </p>
              <button type="button" className="btn" onClick={() => open({})}>
                Open Studio <ArrowRight size={16} aria-hidden="true" />
              </button>
            </article>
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
        <span className="eyebrow">Phase 09 of 15</span>
        <h3>Gradient editor</h3>
        <p>
          Browse 33 free styles in All. Popular links to nine favourites. Surprise loads a different
          style and preset while keeping the frame. Undo returns to the previous design. Scenes and
          Originals use WebGL2. Enter a seed to repeat a scene.
        </p>
        <p>
          Choose Materials and apply a preset. Drag the points in Lines or the centre in Glow.
          Select layers from back to front and use the arrows to reorder. Prism supports SVG. Other
          materials need WebGL2.
        </p>
        <p>
          Choose Patterns for nine geometric styles. Apply the named preset to load its palette and
          settings. Use the origin handle on Rings or Blocks. Export SVG for editable shapes and
          gradients.
        </p>
        <p>
          Field styles keep your colours. Apply the named preset to load its palette, seed and
          settings. The timeline spans eight seconds. Auto scales the live preview. Pause for full
          detail. WebGL2 is required for fields.
        </p>
        <p>
          For Mesh, drag rings to place colours and dividers to set weights. For all types, use the
          grip to reorder colours. Focus a control and use arrow keys. Hold Shift for 10% steps.
          Press Enter to apply a typed value.
        </p>
        <p>
          Use Ctrl or ⌘ with Z to undo and Shift+Z to redo. Choose a ratio to preview the exact PNG
          frame. Fit fills the workspace and exports a square. Guides and sample text stay out of
          the file.
        </p>
        <p>
          Your draft stays in this browser. Save creates an independent copy. Use Export → Project
          backup to include attachments. Share creates an editable link without images. Samples
          opens the original studies.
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
