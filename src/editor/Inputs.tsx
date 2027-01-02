import { useState } from 'react'
import { clamp } from './design'
import type { Editor } from './useEditor'
type NumberProps = {
  label: string
  value: number
  unit: string
  min: number
  max: number
  set: (n: number) => void
}
export function NumberField({ label, value, unit, min, max, set }: NumberProps) {
  const [draft, write] = useState<string | null>(null)
  return (
    <label className="numeric">
      <input
        type="number"
        aria-label={label}
        inputMode="numeric"
        value={draft ?? value}
        min={min}
        max={max}
        onFocus={(e) => e.target.select()}
        onChange={(e) => write(e.currentTarget.value)}
        onBlur={(e) => {
          const n = e.currentTarget.valueAsNumber
          if (Number.isFinite(n) && draft !== null) set(clamp(Math.round(n), min, max))
          write(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            e.stopPropagation()
            write(null)
            e.currentTarget.select()
          }
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            write(null)
            set(clamp(value + (e.key === 'ArrowUp' ? 1 : -1), min, max))
          }
        }}
      />
      <span>{unit}</span>
    </label>
  )
}

export function Slider({ editor, ...props }: NumberProps & { editor: Editor }) {
  const { label, value, min, max, set } = props
  return (
    <div className="slider-line">
      <span>{label}</span>
      <input
        type="range"
        aria-label={label + ' slider'}
        min={min}
        max={max}
        step={1}
        value={value}
        style={{ backgroundSize: ((value - min) / (max - min)) * 100 + '% 100%' }}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return
          e.currentTarget.setPointerCapture(e.pointerId)
          editor.begin()
        }}
        onPointerCancel={editor.cancel}
        onLostPointerCapture={editor.finish}
        onBlur={editor.finish}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
      <NumberField {...props} />
    </div>
  )
}
