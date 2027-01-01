import { useRef, useState } from 'react'
import { Dialog } from '../ui/Dialog'
import { contrast, hsv, toHex, type HSV } from './colour'
import { clamp } from './design'

type Props = {
  hex: string
  label: string
  change: (colour: string) => void
  close: (apply: boolean) => void
}
export function Picker({ hex, label, change, close }: Props) {
  const [value, update] = useState(() => hsv(hex))
  const [draft, write] = useState<string | null>(null)
  const [start] = useState(hex)
  const { h, s, v } = value
  const rating = contrast(hex)
  const capture = useRef<HTMLDivElement>(null)
  function set(patch: Partial<HSV>) {
    const next = { ...value, ...patch }
    write(null)
    update(next)
    change(toHex(next))
  }
  function pick(x: number, y: number) {
    const rect = capture.current!.getBoundingClientRect()
    set({
      s: clamp(((x - rect.left) / rect.width) * 100, 0, 100),
      v: clamp(((rect.bottom - y) / rect.height) * 100, 0, 100),
    })
  }
  function enter(next: string) {
    update(hsv(next))
    change(next.toUpperCase())
    write(null)
  }
  const valid = draft === null || /^#?[a-f0-9]{6}$/i.test(draft)
  return (
    <Dialog title={'Edit colour · ' + label} close={() => close(false)}>
      <div className="picker">
        <div
          className="sv-plane"
          ref={capture}
          style={{ backgroundColor: 'hsl(' + h + ' 100% 50%)' }}
          aria-hidden="true"
          onPointerDown={(e) => {
            if (e.button === 0) {
              e.currentTarget.setPointerCapture(e.pointerId)
              pick(e.clientX, e.clientY)
            }
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e.clientX, e.clientY)
          }}
        >
          <span style={{ left: s + '%', top: 100 - v + '%', backgroundColor: hex }} />
        </div>
        {(['h', 's', 'v'] as const).map((axis) => (
          <label className="picker-channel" key={axis}>
            <span>{{ h: 'Hue', s: 'Saturation', v: 'Brightness' }[axis]}</span>
            <input
              aria-label={{ h: 'Hue', s: 'Saturation', v: 'Brightness' }[axis]}
              type="range"
              min="0"
              max={axis === 'h' ? 360 : 100}
              value={Math.round(value[axis])}
              onChange={(e) => set({ [axis]: e.target.valueAsNumber })}
              className={'picker-' + axis}
            />
            <span>
              {Math.round(value[axis])}
              {axis === 'h' ? '°' : '%'}
            </span>
          </label>
        ))}
        <div className="picker-code">
          <label
            className="native-chip"
            style={{ backgroundColor: hex }}
            title="System colour picker"
          >
            <input
              type="color"
              aria-label={label + ' colour'}
              value={hex}
              onChange={(e) => enter(e.currentTarget.value)}
            />
          </label>
          <input
            aria-label="Picker hex"
            aria-invalid={!valid}
            className="hex"
            maxLength={7}
            value={draft ?? hex}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const text = e.currentTarget.value
              write(text)
              if (/^#?[a-f0-9]{6}$/i.test(text)) enter('#' + text.replace(/^#/, ''))
            }}
          />
          <button type="button" className="inline-tool" onClick={() => enter(start)}>
            Original
            <span style={{ backgroundColor: start }} />
          </button>
        </div>
        {valid ? (
          <p style={{ color: rating.ink, backgroundColor: hex }} className="ink-sample">
            {rating.ink} text · {rating.best.toFixed(2)}:1 · {rating.rating}
          </p>
        ) : (
          <p role="alert">Enter six hex digits.</p>
        )}
        <div className="picker-actions">
          <button className="btn" type="button" onClick={() => close(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-dark"
            disabled={!valid}
            onClick={() => close(true)}
          >
            Apply colour
          </button>
        </div>
      </div>
    </Dialog>
  )
}
