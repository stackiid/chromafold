import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react'
import { NumberField, Slider } from '../editor/Inputs'
import type { Editor } from '../editor/useEditor'
import {
  extraLayer,
  withLayers,
  updateLayer,
  shapeNames,
  reorder,
  pointNames,
  type Layer,
} from './settings'

export function LayerControls({ editor, layer }: { editor: Editor; layer: Layer }) {
  const { doc, edit, selectLayer } = editor
  const stack = doc.material!.layers
  const index = stack.indexOf(layer)
  const extra = extraLayer(doc.gradient.kind, stack)
  const title = layer.type === 'path' ? 'Path' : 'Shape'
  const set = (l: Layer) => edit(updateLayer(doc, l))
  const move = (delta: 1 | -1) => {
    selectLayer(layer.id)
    edit(reorder(doc, layer.id, delta))
  }
  return (
    <div className="material-stack">
      <div className="group-heading">
        <h2>{title}s</h2>
        <button
          type="button"
          className="inline-tool"
          disabled={!extra}
          onClick={() => {
            if (extra) {
              edit(withLayers(doc, [...stack, extra]))
              selectLayer(extra.id)
            }
          }}
        >
          <Plus size={14} />
          Add {layer.type}
        </button>
      </div>
      <div className="layer-order" role="group" aria-label={title + 's from back to front'}>
        {stack.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={l.id === layer.id}
            onClick={() => selectLayer(l.id)}
          >
            {title} {l.id}
          </button>
        ))}
      </div>
      <div className="layer-actions">
        <span>Back to front</span>
        <button
          type="button"
          title="Move backward"
          aria-label="Move backward"
          disabled={index === 0}
          onClick={() => move(-1)}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          type="button"
          title="Move forward"
          aria-label="Move forward"
          disabled={index === stack.length - 1}
          onClick={() => move(1)}
        >
          <ArrowRight size={16} />
        </button>
        <button
          type="button"
          title={'Remove ' + layer.type}
          aria-label={'Remove ' + layer.type}
          disabled={stack.length === 1}
          onClick={() => {
            const remaining = stack.filter((l) => l.id !== layer.id)
            selectLayer(remaining[Math.min(index, remaining.length - 1)]!.id)
            edit(withLayers(doc, remaining))
          }}
        >
          <Trash2 size={15} />
        </button>
      </div>
      <Slider
        label="Layer size"
        editor={editor}
        min={5}
        max={100}
        unit="%"
        value={layer.size}
        set={(size) => set({ ...layer, size })}
      />
      <Slider
        label="Colour mix"
        editor={editor}
        min={0}
        max={100}
        unit="%"
        value={layer.tone}
        set={(tone) => set({ ...layer, tone })}
      />
      {layer.type === 'shape' ? (
        <>
          <label className="pattern-choice">
            <span>Shape type</span>
            <select
              aria-label="Shape type"
              value={layer.shape}
              onChange={(e) => set({ ...layer, shape: Number(e.target.value) })}
            >
              {shapeNames.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <Slider
            editor={editor}
            label="Rotation"
            value={layer.rotation}
            set={(rotation) => set({ ...layer, rotation })}
            min={0}
            max={360}
            unit="°"
          />
          {(['x', 'y'] as const).map((axis) => (
            <Slider
              key={axis}
              editor={editor}
              label={'Centre ' + axis.toUpperCase()}
              value={layer[axis]}
              unit="%"
              min={0}
              max={100}
              set={(n) => set({ ...layer, [axis]: n })}
            />
          ))}
        </>
      ) : (
        <>
          <label className="tube-letters">
            <span>Tube text</span>
            <input
              value={layer.text}
              aria-label="Tube text"
              placeholder="A–Z, 0–9, . –"
              maxLength={16}
              onFocus={editor.begin}
              onBlur={editor.finish}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') {
                  editor.cancel()
                  e.currentTarget.blur()
                }
              }}
              onChange={(e) =>
                set({
                  ...layer,
                  text: e.currentTarget.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9. -]/g, '')
                    .slice(0, 16),
                })
              }
            />
          </label>
          {layer.points.map((p, i) => (
            <div className="path-point" key={i}>
              <span>{pointNames[i]}</span>
              {(['x', 'y'] as const).map((axis) => (
                <div key={axis}>
                  {axis.toUpperCase()}
                  <NumberField
                    label={pointNames[i] + ' ' + axis.toUpperCase()}
                    value={p[axis]}
                    min={0}
                    max={100}
                    unit="%"
                    set={(n) =>
                      set({
                        ...layer,
                        points: layer.points.map((q, j) => (i === j ? { ...q, [axis]: n } : q)),
                      })
                    }
                  />
                </div>
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  )
}
