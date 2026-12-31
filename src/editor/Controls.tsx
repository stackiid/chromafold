import { useEffect, useRef, useState } from 'react'
import { Check, Layers, Minus, Plus, RotateCcw, Shuffle } from 'lucide-react'
import { colourways, nextStudy, paletteVars } from '../studio/samples'
import {
  addStop,
  applyPalette,
  changeStop,
  clamp,
  createDesign,
  kinds,
  limits,
  maxStops,
  percent,
  removeStop,
  selectedPalette,
  withGradient,
  type Stop,
} from './design'
import { outputScene } from './renderer'
import type { Editor } from './useEditor'

type NumberProps = {
  label: string
  value: number
  unit: string
  min: number
  max: number
  set: (n: number) => void
}
function NumberField({ label, value, unit, min, max, set }: NumberProps) {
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

function Slider({ editor, ...props }: NumberProps & { editor: Editor }) {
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

function ColourField({ editor, stop, index }: { editor: Editor; stop: Stop; index: number }) {
  const [draft, write] = useState<string | null>(null)
  const [invalid, error] = useState(false)
  const native = useRef<HTMLInputElement>(null)
  const label = 'Stop ' + (index + 1)
  const { edit, doc } = editor
  const update = (hex: string) => edit(changeStop(doc, stop.id, { colour: hex.toUpperCase() }))
  // Native colour panels stream input events and commit with a change event.
  const { finish } = editor
  useEffect(() => {
    const el = native.current
    el?.addEventListener('change', finish)
    return () => el?.removeEventListener('change', finish)
  }, [finish])
  return (
    <>
      <label
        className="colour-field"
        style={{ backgroundColor: stop.colour }}
        title={'Choose ' + stop.colour}
      >
        <input
          ref={native}
          aria-label={label + ' colour'}
          type="color"
          value={stop.colour}
          onChange={(e) => {
            if (e.nativeEvent.type === 'input') editor.begin()
            update(e.currentTarget.value)
            error(false)
          }}
          onBlur={finish}
        />
      </label>
      <div className="hex-edit">
        <input
          aria-label={label + ' hex'}
          className="hex"
          spellCheck={false}
          autoComplete="off"
          maxLength={7}
          value={draft ?? stop.colour}
          aria-invalid={invalid}
          aria-describedby={invalid ? 'hex-error-' + stop.id : undefined}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            write(e.target.value)
            error(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              e.stopPropagation()
              write(null)
              error(false)
            }
          }}
          onBlur={() => {
            if (draft === null) return
            const hex = draft.trim().replace(/^#/, '')
            if (/^(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(hex)) {
              update('#' + (hex.length === 3 ? [...hex].map((s) => s + s).join('') : hex))
            } else error(true)
            write(null)
          }}
        />
        {invalid && (
          <small id={'hex-error-' + stop.id} role="alert">
            Invalid hex
          </small>
        )}
      </div>
    </>
  )
}

export function Controls({ editor, samples }: { editor: Editor; samples: () => void }) {
  const { doc, edit, selected, select } = editor
  const { kind, origin, angle, stops } = doc.gradient
  const preset = selectedPalette(doc)
  const original = createDesign(doc.id, doc.seed)
  function insert() {
    const next = addStop(doc)
    const added = next.gradient.stops.find((s) => !stops.some((old) => old.id === s.id))
    edit(next)
    if (added) select(added.id)
  }
  return (
    <>
      <section className="editor-kind">
        <div className="group-heading">
          <h2>Gradient style</h2>
          <button type="button" className="inline-tool" onClick={samples}>
            <Layers size={14} />
            Samples
          </button>
        </div>
        <div className="style-grid" role="group" aria-label="Gradient types">
          {kinds.map((type) => (
            <button
              key={type}
              type="button"
              className="sample"
              aria-pressed={type === kind}
              onClick={() => edit(withGradient(doc, { kind: type }))}
            >
              <span
                className="sample-frame"
                style={{ backgroundImage: outputScene(withGradient(doc, { kind: type })).image }}
              >
                {type === kind && (
                  <span className="sample-check">
                    <Check size={12} />
                  </span>
                )}
              </span>
              {type}
            </button>
          ))}
        </div>
        <div className="geometry">
          {kind !== 'Radial' && (
            <Slider
              editor={editor}
              label="Angle"
              unit="°"
              value={angle}
              min={0}
              max={360}
              set={(n) => edit(withGradient(doc, { angle: n }))}
            />
          )}
          {kind !== 'Linear' &&
            (['x', 'y'] as const).map((axis) => (
              <Slider
                key={axis}
                editor={editor}
                label={'Origin ' + axis.toUpperCase()}
                unit="%"
                value={percent(origin[axis])}
                min={0}
                max={100}
                set={(n) => edit(withGradient(doc, { origin: { ...origin, [axis]: n / 100 } }))}
              />
            ))}
        </div>
      </section>
      <section className="stop-controls">
        <div className="group-heading">
          <h2>Colour stops</h2>
          <button
            type="button"
            className="inline-tool"
            disabled={stops.length === maxStops}
            onClick={insert}
          >
            <Plus size={15} />
            {stops.length === maxStops ? '8 max' : 'Add stop'}
          </button>
        </div>
        <div className="stop-list">
          {stops.map((stop, i) => (
            <div
              key={stop.id}
              className={'stop-row' + (selected === stop.id ? ' selected' : '')}
              onFocus={() => select(stop.id)}
              onPointerDown={() => select(stop.id)}
            >
              <ColourField editor={editor} stop={stop} index={i} />
              <NumberField
                label={'Stop ' + (i + 1) + ' position'}
                value={percent(stop.position)}
                unit="%"
                {...limits(stops, i)}
                set={(n) => edit(changeStop(doc, stop.id, { position: n / 100 }))}
              />
              <button
                type="button"
                className="remove-stop"
                disabled={stops.length === 2}
                aria-label={'Remove stop ' + (i + 1)}
                title={stops.length === 2 ? 'At least two stops are required' : 'Remove stop'}
                onClick={() => {
                  const next = removeStop(doc, stop.id)
                  edit(next)
                  select(next.gradient.stops[Math.min(i, stops.length - 2)]!.id)
                }}
              >
                <Minus size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>
      <section>
        <div className="group-heading">
          <h2>Colour presets</h2>
          <div className="preset-tools">
            <button
              type="button"
              className="hint"
              title="Reset gradient"
              aria-label="Reset gradient"
              disabled={JSON.stringify(doc) === JSON.stringify(original)}
              onClick={() => edit(original)}
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className="hint"
              title="Shuffle preset"
              aria-label="Shuffle preset"
              onClick={() =>
                edit(applyPalette(doc, nextStudy(preset ?? colourways[0], Math.random())))
              }
            >
              <Shuffle size={16} />
            </button>
          </div>
        </div>
        <div className="preset-grid" role="group" aria-label="Colour presets">
          {colourways.map((item) => (
            <button
              type="button"
              className="preset"
              key={item.name}
              aria-pressed={item === preset}
              onClick={() => edit(applyPalette(doc, item))}
            >
              <span className="wheel" aria-hidden="true" style={paletteVars(item)} />
              {item.name}
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
