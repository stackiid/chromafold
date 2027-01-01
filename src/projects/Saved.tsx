import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Copy,
  Download,
  FileUp,
  Paperclip,
  Trash2,
} from 'lucide-react'
import { Dialog } from '../ui/Dialog'
import { RestoreDialog } from './Dialogs'
import { downloadWork, reason } from './download'
import type { Card } from './database'
import type { Workspace } from './workspace'

function Thumbnail({ blob }: { blob: Blob }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const next = URL.createObjectURL(blob)
    if (ref.current) ref.current.src = next
    return () => URL.revokeObjectURL(next)
  }, [blob])
  return <img ref={ref} alt="" loading="lazy" />
}
export function Saved({
  book,
  back,
  restore,
}: {
  book: Workspace
  back: () => void
  restore: () => void
}) {
  const { cards, shared, problem } = book.snapshot()
  const [deleting, ask] = useState<Card | null>(null)
  const [opening, open] = useState<Card | null>(null)
  const [error, fail] = useState('')
  const [busy, lock] = useState(false)
  async function act(action: () => Promise<void>) {
    lock(true)
    fail('')
    try {
      await action()
      ask(null)
    } catch (e) {
      fail(reason(e))
    } finally {
      lock(false)
    }
  }
  const total = cards.length
  return (
    <main className="sections-page" id="main" tabIndex={-1}>
      <div className="section-wrap saved-wrap">
        <div className="saved-heading">
          <div>
            <h1>Saved</h1>
            <p className="section-intro">
              {book.available
                ? total + ' ' + (total === 1 ? 'project' : 'projects') + ' in this browser'
                : 'Local projects unavailable'}
            </p>
          </div>
          {!shared && (
            <button type="button" className="btn btn-dark" onClick={restore}>
              <FileUp size={16} />
              Open backup
            </button>
          )}
        </div>
        {shared && <p className="section-intro">Return to your draft to open another project.</p>}
        {error && !deleting && (
          <p className="project-error" role="alert">
            {error}
          </p>
        )}
        {total === 0 ? (
          <div className="empty glass">
            <Bookmark size={30} aria-hidden="true" />
            <h2>{book.available ? 'Nothing saved yet' : 'Storage unavailable'}</h2>
            <p>{problem || 'Use Save in Studio to keep a named copy of your gradient here.'}</p>
            <button type="button" className="btn btn-dark" onClick={back}>
              Return to Studio <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div className="saved-grid">
            {cards.map((card) => {
              const d = card.design
              return (
                <article className="saved-card glass" key={card.key}>
                  <button
                    type="button"
                    disabled={shared || busy}
                    className="saved-open"
                    aria-label={'Open ' + d.name}
                    onClick={() => {
                      fail('')
                      open(card)
                    }}
                  >
                    <span className="saved-cover">
                      <Thumbnail blob={card.thumbnail} />
                      <span className="type-chip">
                        {d.gradient.kind} <span>·</span> {d.frame.mode}
                      </span>
                      <span className="open-chip">
                        <ArrowUpRight size={17} />
                      </span>
                    </span>
                    <span className="saved-meta">
                      <strong title={d.name}>{d.name}</strong>
                      {card.count > 0 && (
                        <span className="clip-count">
                          <Paperclip size={13} />
                          {card.count}
                        </span>
                      )}
                    </span>
                  </button>
                  <div className="card-base">
                    <span
                      className="project-chips"
                      aria-label={d.gradient.stops.map((s) => s.colour).join(', ')}
                    >
                      {d.gradient.stops.map((s) => (
                        <span key={s.id} title={s.colour} style={{ background: s.colour }} />
                      ))}
                    </span>
                    <button
                      type="button"
                      aria-label={'Duplicate ' + d.name}
                      title="Duplicate"
                      disabled={busy}
                      onClick={() => void act(() => book.duplicate(card))}
                    >
                      <Copy size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label={'Download backup of ' + d.name}
                      title="Download backup"
                      disabled={busy}
                      onClick={() => void act(async () => downloadWork(await book.retrieve(card)))}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={'Remove ' + d.name}
                      title="Remove"
                      disabled={busy}
                      onClick={() => {
                        fail('')
                        ask(card)
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
      {opening && <RestoreDialog book={book} card={opening} close={() => open(null)} />}
      {deleting && (
        <Dialog
          title="Remove project?"
          close={() => {
            if (!busy) ask(null)
          }}
        >
          <div className="file-stack">
            <p>
              This removes “{deleting.design.name}” and its attachments from Saved in this browser.
              Your draft and other copies will stay intact.
            </p>
            {error && (
              <p className="project-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              className="btn btn-dark"
              disabled={busy}
              onClick={() => void act(() => book.delete(deleting))}
            >
              Remove project
            </button>
            <button type="button" disabled={busy} className="btn" onClick={() => ask(null)}>
              Cancel
            </button>
          </div>
        </Dialog>
      )}
    </main>
  )
}
