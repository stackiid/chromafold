import { Check, Code2, Download, FileUp, Redo2, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Editor } from './useEditor'
import { outputScene } from './renderer'

export type Transfer = 'export' | 'manual' | 'import'
export function Actions({
  editor,
  transfer,
}: {
  editor: Editor
  transfer: (mode: Transfer) => void
}) {
  const { doc, canUndo, canRedo, undo, redo } = editor
  const [copied, setCopied] = useState('')
  const css = outputScene(doc).css
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(''), 1900)
    return () => clearTimeout(timer)
  }, [copied])
  async function copy() {
    try {
      await navigator.clipboard.writeText(css)
      setCopied(css)
    } catch {
      transfer('manual')
    }
  }
  return (
    <div className="actions edit-actions">
      <div className="action-group history">
        <button
          className="btn btn-round"
          type="button"
          title="Undo (Ctrl / ⌘ Z)"
          aria-label="Undo"
          disabled={!canUndo || editor.pending}
          onClick={undo}
        >
          <Undo2 size={17} />
        </button>
        <button
          className="btn btn-round"
          type="button"
          title="Redo (Ctrl / ⌘ Shift Z)"
          aria-label="Redo"
          disabled={!canRedo || editor.pending}
          onClick={redo}
        >
          <Redo2 size={17} />
        </button>
        <h1 title={doc.name + ' · ' + doc.gradient.kind}>
          {doc.name}
          <span> · {doc.gradient.kind}</span>
        </h1>
      </div>
      <div className="action-group">
        <button
          className="btn btn-round"
          type="button"
          title="Import JSON"
          aria-label="Import JSON"
          aria-haspopup="dialog"
          onClick={() => transfer('import')}
        >
          <FileUp size={17} />
        </button>
        <button
          className="btn quick-css"
          type="button"
          aria-label={copied === css ? 'CSS copied' : 'Copy CSS'}
          title="Copy CSS"
          onClick={() => void copy()}
        >
          {copied === css ? <Check size={17} /> : <Code2 size={17} />}
          <span>{copied === css ? 'Copied' : 'Copy CSS'}</span>
        </button>
        <button
          className="btn btn-dark export"
          type="button"
          aria-label="Export"
          aria-haspopup="dialog"
          onClick={() => transfer('export')}
        >
          <Download size={17} />
          <span>Export</span>
        </button>
        <span role="status" className="sr-only">
          {copied === css ? 'CSS copied' : ''}
        </span>
      </div>
    </div>
  )
}
