import { AlertCircle, ArrowLeft, Download, Link2, X } from 'lucide-react'
import type { Workspace } from './workspace'

export function Notices({ book, backup }: { book: Workspace; backup: () => void }) {
  const { badLink, shared, problem } = book.snapshot()
  if (!badLink && !shared && !problem) return null
  return (
    <div className="project-notices">
      {badLink && (
        <div role="alert" className="project-bar">
          <AlertCircle size={16} />
          <span>This link is invalid, too large or unsupported. Your draft is safe.</span>
          <button type="button" aria-label="Dismiss link error" onClick={() => book.dismiss()}>
            <X size={16} />
          </button>
        </div>
      )}
      {shared && (
        <div role="status" className="project-bar shared-bar">
          <Link2 size={16} />
          <span>Shared copy · Autosave off. Save a copy to keep edits.</span>
          <button type="button" onClick={() => book.back()}>
            <ArrowLeft size={14} />
            Back to draft
          </button>
        </div>
      )}
      {problem && (
        <div role="alert" className="project-bar">
          <AlertCircle size={16} />
          <span>{problem}</span>
          {book.available && (
            <button type="button" onClick={() => book.retry()}>
              Retry
            </button>
          )}
          <button type="button" onClick={backup}>
            <Download size={15} />
            Backup
          </button>
        </div>
      )}
    </div>
  )
}
