import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Download,
  FileUp,
  ImagePlus,
  Paperclip,
  X,
} from 'lucide-react'
import { Dialog } from '../ui/Dialog'
import { GradientCanvas } from '../editor/GradientCanvas'
import { save, reason, downloadWork } from './download'
import { attach, readBackup, shareURL, type Work } from './portable'
import type { Workspace } from './workspace'
import type { Card } from './database'

export type ProjectAction = 'save' | 'share' | 'backup' | 'restore'
type Common = { book: Workspace; close: () => void }

function Summary({ work }: { work: Work }) {
  const { design, assets } = work
  return (
    <div className="file-summary">
      <div className="file-preview">
        <GradientCanvas doc={design} dragging />
      </div>
      <div>
        <strong>{design.name}</strong>
        <p>
          {design.gradient.kind} · {design.frame.mode} · {design.gradient.stops.length} colours
        </p>
        {assets.length > 0 && (
          <p>
            {assets.length} attached {assets.length === 1 ? 'image' : 'images'}
          </p>
        )}
      </div>
    </div>
  )
}

function Status({ children }: { children: ReactNode }) {
  return children ? (
    <p className="project-error" role="alert">
      {children}
    </p>
  ) : null
}

export function SaveDialog({ book, close, openFiles }: Common & { openFiles: () => void }) {
  const { work, problem } = book.snapshot()
  const [name, rename] = useState(work.design.name)
  const [busy, start] = useState(false)
  const [error, fail] = useState('')
  async function submit() {
    start(true)
    try {
      await book.save(work, name)
      close()
    } catch (e) {
      fail(reason(e))
      start(false)
    }
  }
  return (
    <Dialog title="Save project" close={close}>
      <form
        className="file-stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (!busy && book.available && name.trim()) void submit()
        }}
      >
        <Summary work={work} />
        <label className="file-label">
          Project name
          <input
            value={name}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => rename(e.target.value)}
            required
            maxLength={48}
            placeholder="Name your project"
          />
        </label>
        <p>
          Add a new copy to Saved in this browser. Further edits will leave that copy unchanged.
        </p>
        <Status>{error || problem}</Status>
        <button
          type="submit"
          className="btn btn-dark"
          disabled={!book.available || busy || !name.trim()}
        >
          <Bookmark size={16} />
          {busy ? 'Saving…' : 'Save to collection'}
        </button>
        <button type="button" className="btn" onClick={openFiles} disabled={busy}>
          <Paperclip size={16} />
          Backup & attachments
        </button>
      </form>
    </Dialog>
  )
}

export function ShareDialog({ book, close }: Common) {
  const { design, assets } = book.snapshot().work
  const [url, setURL] = useState('')
  const [problem, fail] = useState('')
  const [copied, show] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    let current = true
    shareURL(design, location.href)
      .then((link) => {
        if (current) setURL(link)
      })
      .catch(() => {
        if (current) fail('Could not create a link. Download a project backup instead.')
      })
    return () => {
      current = false
    }
  }, [design])
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      fail('')
      show(true)
    } catch {
      field.current?.focus()
      field.current?.select()
      fail('Copy the selected link with Ctrl+C, ⌘C or your device’s Copy action.')
    }
  }
  return (
    <Dialog title="Share design" close={close}>
      <div className="file-stack">
        <div className="share-preview">
          <GradientCanvas doc={design} dragging />
        </div>
        <p>
          Anyone with the link can edit a copy. It includes the design name, colours, geometry,
          frame, texture and random seed.
        </p>
        <p>
          Images{assets.length ? ' (' + assets.length + ' attached)' : ''}, history, preferences and
          saved projects stay on this device. The link contains the design and can appear in browser
          history.
        </p>
        <label className="file-label">
          Design link
          <input
            ref={field}
            value={url}
            placeholder={problem ? 'Link unavailable' : 'Preparing link…'}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </label>
        <Status>{problem}</Status>
        <button type="button" className="btn btn-dark" onClick={() => void copy()} disabled={!url}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </div>
    </Dialog>
  )
}

export function BackupDialog({ book, close, restore }: Common & { restore: () => void }) {
  const { work, shared } = book.snapshot()
  const [busy, start] = useState(false)
  const [error, fail] = useState('')
  const add = useRef<HTMLInputElement>(null)
  async function run(action: () => Promise<void>) {
    start(true)
    fail('')
    try {
      await action()
    } catch (e) {
      fail(reason(e))
    } finally {
      start(false)
    }
  }
  return (
    <Dialog title="Project backup" close={close}>
      <div className="file-stack">
        <Summary work={work} />
        <p>
          A .chromafold file keeps this design and its attached images together. You can open it in
          another browser.
        </p>
        <button
          type="button"
          className="btn btn-dark"
          disabled={busy}
          onClick={() => void run(() => downloadWork(work))}
        >
          <Download size={16} />
          Download backup
        </button>
        {!shared && (
          <button type="button" className="btn" disabled={busy} onClick={restore}>
            <FileUp size={16} />
            Open backup
          </button>
        )}
        <div className="attachment-title">
          <strong>Reference images</strong>
          <span>{work.assets.length} / 8</span>
        </div>
        <p>
          Attachments travel with project files and saved copies. They stay off the canvas and out
          of links and design JSON.
        </p>
        {work.assets.map(({ name, blob }, i) => (
          <div className="attachment" key={i}>
            <Paperclip size={16} />
            <span title={name}>{name}</span>
            <button
              type="button"
              className="icon-btn"
              aria-label={'Download ' + name}
              title="Download image"
              onClick={() => save(blob, name)}
            >
              <Download size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={busy}
              aria-label={'Detach ' + name}
              title="Detach image"
              onClick={() =>
                book.attachments(
                  work.assets.filter((_, j) => i !== j),
                  work,
                )
              }
            >
              <X size={16} />
            </button>
          </div>
        ))}
        <input
          type="file"
          hidden
          ref={add}
          aria-label="Reference image files"
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? [])
            e.currentTarget.value = ''
            if (files.length)
              void run(async () => book.attachments(await attach(work.assets, files), work))
          }}
        />
        <button
          type="button"
          className="btn"
          onClick={() => add.current?.click()}
          disabled={busy || work.assets.length >= 8}
        >
          <ImagePlus size={16} />
          Attach images
        </button>
        <p className="file-hint">PNG, JPEG or WebP · 4 MiB each · 8 MiB total</p>
        <Status>{error}</Status>
      </div>
    </Dialog>
  )
}

export function RestoreDialog({ book, close, card }: Common & { card?: Card }) {
  const [work, choose] = useState<Work | null>(null)
  const [busy, start] = useState(false)
  const [error, fail] = useState('')
  const local = book.snapshot().work
  useEffect(() => {
    if (!card) return
    let current = true
    book
      .retrieve(card)
      .then((data) => {
        if (current) choose(data)
      })
      .catch((e) => {
        if (current) fail(reason(e))
      })
    return () => {
      current = false
    }
  }, [book, card])
  async function read(file: File) {
    fail('')
    choose(null)
    start(true)
    try {
      choose(await readBackup(file))
    } catch (e) {
      fail(reason(e))
    } finally {
      start(false)
    }
  }
  return (
    <Dialog
      title={card ? 'Open project' : 'Open backup'}
      close={() => {
        if (!busy) close()
      }}
    >
      <div className="file-stack">
        {!card && (
          <>
            <p>
              Choose a .chromafold project file, up to 12 MiB. For a gradient JSON file, use Import
              JSON in Studio.
            </p>
            <input
              type="file"
              aria-label="Choose project backup"
              className="file-field"
              accept=".chromafold,application/json"
              disabled={busy}
              onChange={(e) => {
                const file = e.currentTarget.files?.[0]
                if (file) void read(file)
                e.currentTarget.value = ''
              }}
            />
          </>
        )}
        {work && (
          <>
            <Summary work={work} />
            <p>
              Opening this design replaces the current draft and clears undo history. Your saved
              copies stay unchanged.
            </p>
            <button
              type="button"
              className="btn btn-dark"
              disabled={busy || book.snapshot().pending}
              onClick={() => {
                start(true)
                book
                  .open(work)
                  .then(close)
                  .catch((e) => {
                    fail(reason(e))
                    start(false)
                  })
              }}
            >
              {busy ? 'Opening…' : 'Open in Studio'}
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => void downloadWork(local).catch((e) => fail(reason(e)))}
            >
              <Download size={16} />
              Back up current draft
            </button>
          </>
        )}
        <Status>{error}</Status>
      </div>
    </Dialog>
  )
}
