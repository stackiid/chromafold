import { useRef } from 'react'

export function ProjectNotes() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button
        type="button"
        className="notes-trigger flex shrink-0 items-center gap-2.5 rounded-full"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        Project notes
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M3 13 13 3M4 3h9v9" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="notes-title"
        className="notes-dialog m-auto rounded-3xl bg-white text-inherit"
      >
        <div className="flex items-center justify-between">
          <span className="mono-label text-stone-500">Phase 01 / 15</span>
          <form method="dialog">
            <button
              aria-label="Close notes"
              className="grid size-10 place-items-center rounded-full bg-stone-100 hover:bg-stone-200"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 18 18"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="m4 4 10 10M14 4 4 14" />
              </svg>
            </button>
          </form>
        </div>
        <h2 id="notes-title" className="mt-6 text-3xl font-medium tracking-tight">
          Project foundation
        </h2>
        <p className="mt-4 text-stone-600">
          Chromafold is a free, open-source gradient editor in development for people who build
          websites.
        </p>
        <p className="mt-3 text-stone-600">
          Afterglow is a static colour study. It lets us check the artwork, type and local assets
          before building the editor. The next phase covers the Studio layout.
        </p>
        <dl className="mt-7 text-sm">
          <div className="flex justify-between gap-3 border-t border-stone-200 py-3">
            <dt>Working name</dt>
            <dd>Chromafold</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-stone-200 py-3">
            <dt>Proposed licence</dt>
            <dd>MIT</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-stone-200 py-3">
            <dt>Base path</dt>
            <dd className="max-w-2/3 font-mono break-all">{import.meta.env.BASE_URL}</dd>
          </div>
        </dl>
      </dialog>
    </>
  )
}
