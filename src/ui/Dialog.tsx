import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

type DialogProps = {
  title: string
  close: () => void
  children: ReactNode
  variant?: 'standard' | 'viewer' | 'menu'
}

export function Dialog({ title, close, children, variant = 'standard' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  const viewer = variant === 'viewer'
  return (
    <dialog
      ref={ref}
      className={'dialog dialog--' + variant}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="dialog-inside">
        <div className="dialog-header">
          {viewer ? <span className="sr-only">{title}</span> : <h2>{title}</h2>}
          <button
            type="button"
            className="icon-btn close"
            aria-label={viewer ? 'Exit fullscreen' : 'Close ' + title.toLowerCase()}
            onClick={close}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
