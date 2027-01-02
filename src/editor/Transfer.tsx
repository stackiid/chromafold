import { usesGPU } from '../materials/settings'
import { timing, canPlay } from '../patterns/settings'
import { patternSVG } from '../patterns/render'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, FileJson, FileUp } from 'lucide-react'
import { Dialog } from '../ui/Dialog'
import { designJSON, maxBytes, parseDesign, type Design } from './design'
import { GradientCanvas } from './GradientCanvas'
import { exportCSS, rasterCSS, pngBlob } from './renderer'

import { save } from '../projects/download'
type Common = { close: () => void }
export function ExportDialog({
  doc,
  close,
  manual = false,
  backup,
}: { doc: Design; manual?: boolean; backup: () => void } & Common) {
  const field = useRef<HTMLTextAreaElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copyState, setCopyState] = useState<'ready' | 'manual' | 'copied'>(
    manual ? 'manual' : 'ready',
  )
  useEffect(() => {
    if (manual) {
      field.current?.focus()
      field.current?.select()
    }
  }, [manual])
  const embedded = rasterCSS(doc)
  const [css] = useState(() => {
    try {
      return exportCSS(doc)
    } catch {
      return ''
    }
  })
  const { width, height } = doc.frame
  const name = 'chromafold-' + doc.gradient.kind.toLowerCase()
  async function png() {
    setError('')
    setBusy(true)
    try {
      save(await pngBlob(doc), name + '.png')
    } catch {
      setError('Could not create a PNG. Check Canvas 2D support or use the CSS below.')
    } finally {
      setBusy(false)
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(css)
      setCopyState('copied')
    } catch {
      setCopyState('manual')
      field.current?.focus()
      field.current?.select()
    }
  }
  return (
    <Dialog title="Export gradient" close={close}>
      <div className="transfer">
        <div className="export-frame">
          <div className="square-preview" style={{ aspectRatio: width + '/' + height }}>
            <GradientCanvas doc={doc} exact />
          </div>
          <div>
            <h3>{doc.gradient.kind} gradient</h3>
            {(doc.field || canPlay(doc)) && (
              <p>Still frame · {(timing(doc)!.frameMs / 1000).toFixed(3)} s</p>
            )}
            <p>
              {width} × {height} px · PNG
            </p>
            <p>
              {doc.frame.mode === 'Fit' ? 'Fit exports a square.' : 'Frame ' + doc.frame.mode + '.'}{' '}
              No guides or sample text.
            </p>
          </div>
        </div>
        <button
          className="btn btn-dark"
          type="button"
          onClick={() => void png()}
          disabled={busy || (usesGPU(doc) && !css)}
        >
          <Download size={17} />
          {busy ? 'Preparing PNG…' : 'Download PNG'}
        </button>
        {(doc.pattern || doc.gradient.kind === 'Prism') && (
          <>
            <button
              className="btn"
              type="button"
              onClick={() => {
                try {
                  save(new Blob([patternSVG(doc)], { type: 'image/svg+xml' }), name + '.svg')
                } catch {
                  setError('Could not download SVG. Try the PNG or JSON instead.')
                }
              }}
            >
              <Download size={17} />
              Download SVG
            </button>
            <p>
              Editable vector shapes at this frame.{' '}
              {doc.gradient.grain || doc.gradient.softness
                ? 'SVG filters approximate the texture. For exact pixels, use PNG.'
                : 'Scale freely in a vector editor.'}
            </p>
          </>
        )}
        {css ? (
          <>
            <div className="code-heading">
              <label htmlFor="css-output">CSS</label>
              <button className="btn" type="button" onClick={() => void copy()}>
                {copyState === 'copied' ? <Check size={15} /> : <Copy size={15} />}
                {copyState === 'copied' ? 'Copied' : 'Copy CSS'}
              </button>
            </div>
            {embedded && (
              <p>
                CSS embeds the full PNG ({(css.length / 1048576).toFixed(2)} MB). Match the frame
                ratio to avoid stretching.
              </p>
            )}
            <textarea
              wrap={embedded ? 'off' : 'soft'}
              spellCheck={false}
              ref={field}
              readOnly
              rows={4}
              id="css-output"
              value={css}
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => e.currentTarget.select()}
            />
            {copyState === 'manual' && (
              <p role="status">
                Select the CSS and press Ctrl+C or ⌘C. On mobile, press and hold to copy.
              </p>
            )}
          </>
        ) : (
          <p role="alert">
            {usesGPU(doc)
              ? 'WebGL2 is unavailable. Keep this design as JSON or a project backup.'
              : 'Could not generate CSS. Try downloading the PNG.'}
          </p>
        )}
        <button
          type="button"
          className="btn"
          onClick={() => {
            try {
              save(new Blob([designJSON(doc)], { type: 'application/json' }), name + '.json')
            } catch {
              setError('Could not download JSON. Check your browser’s download settings.')
            }
          }}
        >
          <FileJson size={17} />
          Download JSON
        </button>
        <p>Use JSON for the gradient alone. A backup also includes reference images.</p>
        <button className="btn" type="button" onClick={backup}>
          <Download size={16} />
          Project backup
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    </Dialog>
  )
}

export function ImportDialog({ load, close }: Common & { load: (doc: Design) => void }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  async function read(file: File) {
    setReading(true)
    setError('')
    setText('')
    try {
      if (file.size > maxBytes) {
        setError('Choose a JSON file of 32 KB or less.')
        return
      }
      setText(await file.text())
    } catch {
      setError('Could not read the file. Paste its JSON below.')
    } finally {
      setReading(false)
    }
  }
  return (
    <Dialog title="Import JSON" close={close}>
      <div className="transfer">
        <p>
          Choose a Chromafold design or paste its JSON. Importing replaces the current gradient. You
          can undo it. Existing reference attachments stay with this draft.
        </p>
        <input
          className="file-field"
          aria-label="Choose JSON file"
          type="file"
          accept="application/json,.json"
          disabled={reading}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0]
            if (file) void read(file)
            e.currentTarget.value = ''
          }}
        />
        <label htmlFor="json-text">Design JSON</label>
        <textarea
          id="json-text"
          spellCheck={false}
          placeholder="Paste JSON here"
          value={text}
          disabled={reading}
          rows={7}
          onChange={(e) => {
            setText(e.currentTarget.value)
            setError('')
          }}
        />
        {error && <p role="alert">{error}</p>}
        <button
          className="btn btn-dark"
          type="button"
          disabled={reading || !text.trim()}
          onClick={() => {
            try {
              load(parseDesign(text))
              close()
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Could not import design.')
            }
          }}
        >
          <FileUp size={17} />
          {reading ? 'Reading…' : 'Import design'}
        </button>
      </div>
    </Dialog>
  )
}
