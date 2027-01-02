import { canPlay } from '../patterns/settings'
import { Timeline } from '../fields/Timeline'
import { Capability } from '../fields/Live'
import { Frame, FrameChoice, Balance } from '../editor/Frame'
import { Actions, type Transfer } from '../editor/Actions'
import { Rail, StopTags } from '../editor/Guides'

import type { Editor } from '../editor/useEditor'
import { useRef, type RefObject } from 'react'
import {
  Eye,
  EyeOff,
  Maximize2,
  PanelLeftOpen,
  PanelLeftClose,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Type,
} from 'lucide-react'
import { Artwork } from './Artwork'
import { Inspector, type Tab } from './Inspector'
import { initial, nextStudy, type Appearance, type Swatch } from './samples'
import { Dialog } from '../ui/Dialog'

type Props = {
  editor: Editor | null
  obscured: boolean
  toggleSamples: () => void
  transfer: (mode: Transfer) => void
  value: Appearance
  update: (patch: Partial<Appearance>) => void
  inspect: (swatch: Swatch) => void
  notes: () => void
  tab: Tab
  selectTab: (tab: Tab) => void
  expanded: boolean
  togglePanel: () => void
  fullscreen: () => void
}

function Title({ value, editor }: Pick<Props, 'value' | 'editor'>) {
  return value.title ? (
    <span className={'art-title font-' + value.type + ' ink-' + value.style.ink} aria-hidden="true">
      {editor?.doc.name ?? value.study.name}
    </span>
  ) : null
}

export function Studio({
  editor,
  obscured,
  toggleSamples,
  transfer,
  value,
  update,
  inspect,
  notes,
  tab,
  selectTab,
  expanded,
  togglePanel,
  fullscreen,
}: Props) {
  const { style, study, tags } = value
  function choose(i: number) {
    selectTab('Design')
    if (!expanded) togglePanel()
    requestAnimationFrame(() => {
      const target = document.querySelectorAll<HTMLInputElement>('.hex-edit input')[i]
      target?.focus()
      target?.select()
    })
  }
  const toggler = useRef<HTMLButtonElement>(null)
  const restore = useRef<HTMLButtonElement>(null)
  function focusToggle(ref: RefObject<HTMLButtonElement | null>) {
    requestAnimationFrame(() => {
      const button = ref.current?.getClientRects().length ? ref.current : toggler.current
      button?.focus()
    })
  }
  function collapse() {
    togglePanel()
    focusToggle(restore)
  }
  function changePanel() {
    togglePanel()
    if (!expanded)
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('#inspector [aria-selected=true]')?.focus(),
      )
  }
  return (
    <main
      id="main"
      aria-label="Studio"
      tabIndex={-1}
      className={'studio' + (expanded ? '' : ' closed')}
    >
      <Inspector
        {...{ editor, toggleSamples, value, update, inspect, notes, tab, selectTab, collapse }}
        open={expanded}
      />
      <div className={'workspace' + (editor ? ' editable' : '')}>
        <div
          className={
            'canvas' +
            (editor?.layer || editor?.doc.gradient.kind === 'Mesh' ? ' mesh-preview' : '')
          }
          role="region"
          aria-label={editor ? 'Gradient preview' : study.name + ' ' + style.name + ' sample'}
        >
          {editor ? (
            <div className="stage">
              <Frame editor={editor} guides={tags} obscured={obscured}>
                <Title value={value} editor={editor} />
              </Frame>
            </div>
          ) : (
            <>
              <Artwork style={style} study={study} />
              <Title value={value} editor={editor} />
            </>
          )}
          <div className="canvas-tools">
            <button
              className="glass-btn pane-toggle"
              ref={toggler}
              type="button"
              aria-controls="inspector"
              aria-expanded={expanded}
              aria-label={expanded ? 'Hide controls' : 'Show controls'}
              title={expanded ? 'Hide controls' : 'Show controls'}
              onClick={changePanel}
            >
              {expanded ? (
                <PanelLeftClose aria-hidden="true" size={17} />
              ) : (
                <PanelLeftOpen aria-hidden="true" size={17} />
              )}
            </button>
            <button
              type="button"
              className="glass-btn tag-toggle"
              onClick={() => update({ tags: !tags })}
            >
              {tags ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
              {tags ? 'Hide tags' : 'Show tags'}
            </button>
          </div>
          {editor && (
            <button
              type="button"
              className="glass-btn preview-expand"
              title="Fullscreen"
              aria-label="Fullscreen"
              aria-haspopup="dialog"
              onClick={fullscreen}
            >
              <Maximize2 size={17} />
            </button>
          )}
          {editor && <FrameChoice editor={editor} />}
          {editor && tags && !editor.layer && editor.doc.gradient.kind !== 'Mesh' && (
            <StopTags editor={editor} choose={choose} />
          )}

          {tags && !editor && (
            <div className="colour-tags" role="group" aria-label="Colour tags">
              {study.swatches.map(([colour, hex], i) => (
                <button
                  key={i}
                  type="button"
                  className="colour-tag"
                  aria-label={'Inspect ' + colour + ' ' + hex}
                  aria-haspopup="dialog"
                  onClick={() => inspect([colour, hex])}
                >
                  <span className="glass-btn">
                    <span className="colour-dot" style={{ backgroundColor: hex }} />
                    <span className="tag-name">{colour}</span>
                    <span className="hex">{hex}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {editor ? (
          <>
            {editor.doc.gradient.kind === 'Mesh' ? (
              <Balance editor={editor} />
            ) : (
              <Rail editor={editor} />
            )}
            {(editor.doc.material || editor.doc.field || editor.doc.pattern) && (
              <Capability editor={editor} />
            )}
            {canPlay(editor.doc) && <Timeline editor={editor} />}
            <Actions {...{ editor, transfer }} />
          </>
        ) : (
          <>
            <div
              className="balance"
              role="group"
              aria-label="Colour balance preview"
              style={{
                backgroundImage:
                  'linear-gradient(to right,' + study.swatches.map((c) => c[1]).join(',') + ')',
              }}
            >
              {study.swatches.map(([name, hex], index) => (
                <button
                  key={index}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => inspect([name, hex])}
                  aria-label={name + ' · 25%'}
                  title={name + ' · 25%'}
                />
              ))}
            </div>
            <div className="actions">
              <h1 aria-live="polite" aria-atomic="true">
                {study.name} <span>· &nbsp;{style.name}</span>
              </h1>
              <div className="action-group">
                <button
                  type="button"
                  className="btn btn-round"
                  title="Reset view"
                  aria-label="Reset view"
                  disabled={Object.entries(initial).every(
                    ([key, v]) => value[key as keyof Appearance] === v,
                  )}
                  onClick={() => update(initial)}
                >
                  <RotateCcw size={17} aria-hidden="true" />
                </button>
                <button
                  className="btn shuffle"
                  type="button"
                  aria-label="Shuffle preset"
                  title="Shuffle preset"
                  onClick={() => update({ study: nextStudy(study, Math.random()) })}
                >
                  <Shuffle aria-hidden="true" size={16} />
                  <span>Shuffle</span>
                </button>
                <button
                  type="button"
                  className="btn btn-dark expand"
                  aria-label="Fullscreen"
                  aria-haspopup="dialog"
                  title="Fullscreen"
                  onClick={fullscreen}
                >
                  <Maximize2 size={16} aria-hidden="true" />
                  <span>Fullscreen</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {!expanded && (
        <button
          ref={restore}
          type="button"
          aria-controls="inspector"
          aria-expanded="false"
          className="btn mobile-restore"
          onClick={changePanel}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          Show controls
        </button>
      )}
    </main>
  )
}

export function Viewer({
  editor,
  value,
  update,
  close,
}: Pick<Props, 'value' | 'update' | 'editor'> & { close: () => void }) {
  return (
    <Dialog variant="viewer" title="Fullscreen preview" close={close}>
      <div className="full-art">
        {editor ? (
          <Frame editor={editor}>
            <Title value={value} editor={editor} />
          </Frame>
        ) : (
          <>
            <Artwork style={value.style} study={value.study} />
            <Title value={value} editor={editor} />
          </>
        )}
        <span className="sr-only">
          {editor?.doc.name ?? value.study.name} · {editor?.doc.gradient.kind ?? value.style.name}
        </span>
      </div>
      {editor && (editor.doc.material || editor.doc.field || canPlay(editor.doc)) && (
        <div className="full-timeline glass">
          {(editor.doc.material || editor.doc.field) && <Capability editor={editor} />}
          {canPlay(editor.doc) && <Timeline editor={editor} />}
        </div>
      )}
      <button
        type="button"
        className="glass-btn title-toggle"
        onClick={() => update({ title: !value.title })}
      >
        <Type aria-hidden="true" size={17} />
        {value.title ? 'Hide title' : 'Show title'}
      </button>
    </Dialog>
  )
}
