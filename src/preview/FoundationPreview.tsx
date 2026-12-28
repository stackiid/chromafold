import artwork from '../assets/afterglow.svg'
import { ProjectNotes } from './ProjectNotes'

const swatches = ['#21115E', '#5539DD', '#AFA1FF', '#FF687E', '#FFAC73', '#FFDEAC']

export function FoundationPreview() {
  return (
    <div className="page-shell mx-auto flex min-h-svh flex-col">
      <header className="masthead flex items-center justify-between">
        <div className="brand flex items-center">
          <img
            className="brand-mark"
            src={import.meta.env.BASE_URL + 'mark.svg'}
            width="42"
            height="42"
            alt=""
          />
          <span>Chromafold</span>
        </div>
        <div className="flex items-center gap-8">
          <div className="hidden items-center gap-3 md:flex">
            <span className="phase-track" aria-hidden="true"></span>
            <span className="text-sm tracking-tight">
              Phase 01 <span className="text-stone-500">/ 15</span>
            </span>
          </div>
          <ProjectNotes />
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <figure className="flex flex-1 flex-col">
          <div className="study relative isolate flex flex-1 flex-col justify-end overflow-hidden text-white">
            <img
              className="absolute inset-0 -z-10 size-full object-cover"
              src={artwork}
              alt="An apricot ridge of light curling through indigo folds against a rose sky"
            />
            <div className="eyebrow mono-label flex items-center gap-3">
              <span className="h-px w-8 bg-current" aria-hidden="true"></span>Colour study 01
            </div>
            <h1 className="study-title">Afterglow</h1>
            <a
              className="open-artwork absolute grid place-items-center rounded-full"
              href={artwork}
              target="_blank"
              rel="noreferrer"
              aria-label="Open original artwork in a new tab"
              title="Open original artwork"
            >
              <svg
                aria-hidden="true"
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 4h6v6m0-6-6.5 6.5M10 20H4v-6m0 6 6.5-6.5" />
              </svg>
            </a>
          </div>
          <figcaption className="legend flex items-center justify-between">
            <ul className="swatches flex" aria-label="Study colours">
              {swatches.map((hex) => (
                <li key={hex} className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="swatch rounded-full"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="hex">{hex}</span>
                </li>
              ))}
            </ul>
            <span className="dimensions hidden items-center gap-3 lg:flex">
              <span>1920 × 1080</span>
              <span className="h-3 w-px bg-black/20" aria-hidden="true"></span>
              <span>SVG</span>
            </span>
          </figcaption>
        </figure>
      </main>
    </div>
  )
}
