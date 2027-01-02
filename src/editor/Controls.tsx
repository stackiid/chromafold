import { hasOrigin, isPattern, patterns, patternsByName } from '../patterns/settings'
import { patternPreset } from './design'
import { fields, recipes, isField } from '../fields/settings'
import { fieldPreset, setField } from './design'
import { GradientCanvas } from './GradientCanvas'
import { Picker } from './Picker'
import { Reorder } from './Reorder'
import { layoutNames, moveNode, nodesFor, shuffleDesign } from './geometry'
import { useState } from 'react'
import { Check, Layers, Minus, Plus, RotateCcw, Shuffle } from 'lucide-react'
import { colourways, paletteVars } from '../studio/samples'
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

const thumbs = import.meta.glob<string>('../assets/fields/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
const tiles = import.meta.glob<string>('../assets/patterns/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
const axes = ['scale', 'bend', 'detail', 'direction'] as const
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
  const [picking, show] = useState(false)
  const label = 'Stop ' + (index + 1)
  const { edit, doc } = editor
  const update = (hex: string) => edit(changeStop(doc, stop.id, { colour: hex.toUpperCase() }))
  return (
    <>
      <button
        type="button"
        className="colour-field"
        style={{ backgroundColor: stop.colour }}
        aria-haspopup="dialog"
        aria-label={'Edit colour ' + (index + 1)}
        title={'Choose ' + stop.colour}
        onClick={() => {
          error(false)
          editor.begin()
          show(true)
        }}
      />
      {picking && (
        <Picker
          hex={stop.colour}
          label={label}
          change={update}
          close={(apply) => {
            if (apply) editor.finish()
            else editor.cancel()
            show(false)
          }}
        />
      )}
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

function PatternControls({ editor }: { editor: Editor }) {
  const { doc, edit } = editor
  const kind = doc.gradient.kind
  const p = doc.pattern
  if (!p || !isPattern(kind)) return null
  const spec = patternsByName[kind]
  function change(key: string, n: number) {
    if (!p) return
    edit({ ...doc, pattern: { ...p, values: { ...p.values, [key]: n } } })
  }
  return (
    <>
      <div className="field-recipe">
        <span>Preset</span>
        <button
          type="button"
          className="inline-tool"
          title={'Load ' + spec.title + ' colours and settings'}
          aria-label={'Apply ' + spec.title}
          onClick={() => editor.chooseField(patternPreset(doc, kind))}
        >
          <span className="recipe-colours">
            {spec.palette.map((c) => (
              <span key={c} style={{ backgroundColor: c }} />
            ))}
          </span>
          {spec.title}
        </button>
      </div>
      {spec.controls.map(({ key, label, options, min, max, unit }) =>
        options ? (
          <label key={kind + key} className="pattern-choice">
            <span>{label}</span>
            <select
              aria-label={label}
              value={p.values[key]}
              onChange={(e) => change(key, Number(e.target.value))}
            >
              {options.map((o, i) => (
                <option key={o} value={i}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <Slider
            key={kind + key}
            editor={editor}
            label={label}
            min={min}
            max={max}
            value={p.values[key]!}
            unit={unit}
            set={(n) => change(key, n)}
          />
        ),
      )}
    </>
  )
}

function FieldControls({ editor }: { editor: Editor }) {
  const { doc, edit } = editor
  const kind = doc.gradient.kind
  if (!doc.field || !isField(kind)) return null
  const f = doc.field
  const preset = recipes[kind]
  return (
    <>
      <div className="field-recipe">
        <span>Preset</span>
        <button
          type="button"
          className="inline-tool"
          title={'Load ' + preset.title + ' colours and settings'}
          aria-label={'Apply ' + preset.title}
          onClick={() => editor.chooseField(fieldPreset(doc, kind))}
        >
          <span className="recipe-colours">
            {preset.palette.map((c) => (
              <span key={c} style={{ backgroundColor: c }} />
            ))}
          </span>
          {preset.title}
        </button>
      </div>
      {axes.map((k, i) => (
        <Slider
          key={kind + k}
          label={preset.labels[i]!}
          value={f[k]}
          unit={k === 'direction' ? '°' : '%'}
          editor={editor}
          min={0}
          max={k === 'direction' ? 360 : 100}
          set={(value) => edit(setField(doc, { [k]: value }))}
        />
      ))}
      <div className="field-seed">
        <span>Seed</span>
        <NumberField
          label="Field seed"
          min={0}
          max={4294967295}
          value={doc.seed}
          unit=""
          set={(seed) => edit({ ...doc, seed })}
        />
        <button
          type="button"
          title="New seed"
          aria-label="New seed"
          onClick={() => edit({ ...doc, seed: crypto.getRandomValues(new Uint32Array(1))[0]! })}
        >
          <Shuffle size={15} />
        </button>
      </div>
    </>
  )
}
export function Controls({ editor, samples }: { editor: Editor; samples: () => void }) {
  const { doc, edit, selected, select } = editor
  const { kind, origin, angle, stops, mesh, softness, grain } = doc.gradient
  const active = stops.findIndex((s) => s.id === selected)
  const point = mesh[active]!
  const [category, filter] = useState('All')
  const show = (group: string) => category === 'All' || category === group
  const [effectOpen, setEffectOpen] = useState(false)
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
        <div role="group" aria-label="Style categories" className="pattern-categories">
          {['All', 'Basic', 'Fields', 'Patterns'].map((group) => (
            <button
              type="button"
              key={group}
              aria-pressed={category === group}
              onClick={() => filter(group)}
            >
              {group}
            </button>
          ))}
        </div>
        <div
          className="style-grid"
          data-category={category}
          role="group"
          aria-label="Gradient types"
        >
          {show('Basic') &&
            kinds.map((type) => (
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
                  {type === 'Mesh' && (
                    <span aria-hidden="true">
                      <GradientCanvas doc={withGradient(doc, { kind: type })} dragging />
                    </span>
                  )}
                  {type === kind && (
                    <span className="sample-check">
                      <Check size={12} />
                    </span>
                  )}
                </span>
                {type}
              </button>
            ))}
          {show('Fields') &&
            fields.map((type) => (
              <button
                type="button"
                key={type}
                aria-pressed={type === kind}
                title={type + ' · ' + (type === 'Still' ? 'Static field' : 'Animated field')}
                className="sample field-button"
                onClick={() => {
                  if (type !== kind) editor.chooseField(withGradient(doc, { kind: type }))
                }}
              >
                <span
                  className="sample-frame"
                  style={{
                    backgroundImage: 'url(' + thumbs['../assets/fields/' + type + '.webp'] + ')',
                  }}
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
          {show('Patterns') &&
            patterns.map((type) => (
              <button
                type="button"
                key={type}
                aria-pressed={type === kind}
                title={type + ' · ' + patternsByName[type].title}
                className="sample field-button"
                onClick={() => {
                  if (type !== kind) editor.chooseField(withGradient(doc, { kind: type }))
                }}
              >
                <span
                  className="sample-frame"
                  style={{
                    backgroundImage: 'url(' + tiles['../assets/patterns/' + type + '.webp'] + ')',
                  }}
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
          {doc.pattern && <PatternControls editor={editor} />}
          {doc.field && <FieldControls editor={editor} />}
          {kind === 'Mesh' && (
            <>
              <div className="mesh-setup">
                <span>Anchor {active + 1}</span>
                {(['x', 'y'] as const).map((axis) => (
                  <div key={axis}>
                    {axis.toUpperCase()}
                    <NumberField
                      label={'Anchor ' + axis.toUpperCase()}
                      value={percent(point[axis])}
                      min={0}
                      max={100}
                      unit="%"
                      set={(n) =>
                        edit(
                          moveNode(
                            doc,
                            active,
                            axis === 'x' ? n : percent(point.x),
                            axis === 'y' ? n : percent(point.y),
                          ),
                        )
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="mesh-layouts">
                {layoutNames.map((name) => (
                  <button
                    type="button"
                    key={name}
                    onClick={() =>
                      edit(
                        withGradient(doc, {
                          mesh: nodesFor(stops.length, name).map((n, i) => ({
                            ...n,
                            weight: mesh[i]!.weight,
                          })),
                        }),
                      )
                    }
                  >
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  title="Reset anchors and balance"
                  aria-label="Reset mesh"
                  onClick={() => edit(withGradient(doc, { mesh: nodesFor(stops.length) }))}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </>
          )}

          {!doc.pattern && !doc.field && kind !== 'Mesh' && kind !== 'Radial' && (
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
          {(!doc.pattern || hasOrigin(kind)) &&
            !doc.field &&
            kind !== 'Mesh' &&
            kind !== 'Linear' &&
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
              data-index={i}
              className={'stop-row' + (selected === stop.id ? ' selected' : '')}
              onFocus={() => select(stop.id)}
              onPointerDown={() => select(stop.id)}
            >
              <Reorder editor={editor} index={i} />
              <ColourField editor={editor} stop={stop} index={i} />
              {kind === 'Mesh' ? (
                <span className="weight-readout" aria-label={'Weight ' + (i + 1)}>
                  {mesh[i]!.weight}%
                </span>
              ) : (
                <NumberField
                  label={'Stop ' + (i + 1) + ' position'}
                  value={percent(stop.position)}
                  unit="%"
                  {...limits(stops, i)}
                  set={(n) => edit(changeStop(doc, stop.id, { position: n / 100 }))}
                />
              )}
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
      <section className="texture">
        <button
          className="effects-head"
          type="button"
          aria-expanded={effectOpen}
          onClick={() => setEffectOpen(!effectOpen)}
        >
          <span>Texture</span>
          <span>
            Soften {softness}% · Grain {grain}%
          </span>
          <span>{effectOpen ? '−' : '+'}</span>
        </button>
        {effectOpen && (
          <div className="geometry">
            <Slider
              label="Soften"
              min={0}
              max={100}
              value={softness}
              unit="%"
              editor={editor}
              set={(n) => edit(withGradient(doc, { softness: n }))}
            />
            <Slider
              label="Grain"
              min={0}
              max={100}
              value={grain}
              unit="%"
              editor={editor}
              set={(n) => edit(withGradient(doc, { grain: n }))}
            />
          </div>
        )}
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
              onClick={() => {
                filter('All')
                edit(original)
              }}
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className="hint"
              title="Shuffle colours"
              aria-label="Shuffle colours"
              onClick={() => edit(shuffleDesign(doc))}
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
