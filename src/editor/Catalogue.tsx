import { useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { familyNames, findSwatches } from './colour'
import type { Editor } from './useEditor'

export function Catalogue({ editor, apply }: { editor: Editor; apply: (colour: string) => void }) {
  const [search, query] = useState('')
  const [family, filter] = useState('All')
  const [order, sort] = useState('Curated')
  const list = findSwatches(search, family, order)
  const {
    selected,
    select,
    doc: {
      gradient: { stops },
    },
  } = editor
  const current = stops.find((s) => s.id === selected)!
  return (
    <div className="catalogue">
      <div className="library-tools">
        <div className="find-colour">
          <Search size={17} />
          <input
            type="text"
            autoComplete="off"
            aria-label="Search colours"
            value={search}
            onChange={(e) => query(e.target.value)}
            placeholder="Search name or hex"
          />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => query('')}>
              <X size={16} />
            </button>
          )}
        </div>
        <label>
          Sort
          <select aria-label="Sort colours" value={order} onChange={(e) => sort(e.target.value)}>
            {['Curated', 'Hue', 'Lightness'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Apply to
          <span className="destination" style={{ backgroundColor: current.colour }} />
          <select
            value={selected}
            aria-label="Target colour stop"
            onChange={(e) => select(e.target.value)}
          >
            {stops.map((s, i) => (
              <option value={s.id} key={s.id}>
                Stop {i + 1} · {s.colour}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div role="group" className="family-row" aria-label="Colour families">
        {familyNames.map((f) => (
          <button type="button" aria-pressed={family === f} key={f} onClick={() => filter(f)}>
            {f}
          </button>
        ))}
      </div>
      <p className="catalogue-count" role="status">
        {list.length} {list.length === 1 ? 'colour' : 'colours'} · Ratings show contrast with black
        or white text.
      </p>
      {list.length === 0 ? (
        <div className="empty glass">
          <h2>No matching colours</h2>
          <p>Try a different family, name or hex value.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              query('')
              filter('All')
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="swatch-grid">
          {list.map(({ hex, name, contrast: c }) => (
            <button
              className="swatch-card"
              type="button"
              key={hex}
              aria-label={'Apply ' + name + ' ' + hex}
              title={'Black ' + c.black.toFixed(2) + ':1 · White ' + c.white.toFixed(2) + ':1'}
              aria-description={c.ink + ' text ' + c.best.toFixed(2) + ':1 ' + c.rating}
              onClick={() => apply(hex)}
            >
              <span className="swatch-paint" style={{ backgroundColor: hex, color: c.ink }}>
                <span className="swatch-aa">Aa</span>
                <span>
                  {c.ink} · {c.best.toFixed(1)}:1 · {c.rating}
                </span>
                {current.colour === hex && <Check size={18} />}
              </span>
              <span className="swatch-caption">
                <strong>{name}</strong>
                <span className="hex">{hex}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
