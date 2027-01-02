import { Check, Dices, Layers } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import {
  categories,
  categoryNames,
  describeStyle,
  presetFor,
  surpriseKind,
  type Category,
} from './catalogue'
import type { Editor } from '../editor/useEditor'
import { withGradient, type Kind } from '../editor/design'
import { outputScene } from '../editor/renderer'
import { GradientCanvas } from '../editor/GradientCanvas'

const images = import.meta.glob<string>('../assets/{fields,patterns,materials,scenes}/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
const thumbs = Object.fromEntries(
  Object.entries(images).map(([key, url]) => [key.split('/').at(-1)!.slice(0, -5), url]),
)

let supportsGL: boolean | undefined
function available() {
  if (supportsGL === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2')
    supportsGL = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return supportsGL
}
function load(editor: Editor, type: Kind) {
  const next = presetFor(editor.doc, type)
  if (next.field || next.pattern || next.material) editor.chooseField(next)
  else editor.edit(next)
}
type Props = {
  editor: Editor
  category: Category
  filter: (category: Category) => void
  samples: () => void
}
export function StylePicker({ editor, category, filter, samples }: Props) {
  const { doc } = editor
  const kind = doc.gradient.kind
  const info = describeStyle(kind)
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = grid.current
    if (!el) return
    const active = el.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    el.scrollTop = 0
    if (active && active.offsetTop + active.offsetHeight > el.clientHeight)
      el.scrollTop = active.offsetTop - el.clientHeight / 2 + active.offsetHeight / 2
  }, [category, kind])
  function surprise() {
    const type = surpriseKind(
      kind,
      crypto.getRandomValues(new Uint32Array(1))[0]! / 4294967296,
      available(),
    )
    filter(describeStyle(type).category)
    load(editor, type)
  }
  return (
    <>
      <div className="group-heading style-heading">
        <h2>Gradient style</h2>
        <div>
          <button
            className="inline-tool random-style"
            type="button"
            onClick={surprise}
            title="Surprise me"
            aria-label="Surprise me"
          >
            <Dices size={16} />
            <span>Surprise</span>
          </button>
          <button
            type="button"
            className="inline-tool"
            onClick={samples}
            aria-label="Samples"
            title="Samples"
          >
            <Layers size={14} />
            <span>Samples</span>
          </button>
        </div>
      </div>
      <div
        role="group"
        aria-label="Style categories"
        className="pattern-categories catalogue-filters"
      >
        {categoryNames.map((group) => (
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
        ref={grid}
        className="style-grid catalogue-grid"
        data-category={category}
        role="group"
        aria-label="Gradient types"
      >
        {categories[category].map((type) => {
          const entry = describeStyle(type)
          const basic = entry.category === 'Basic'
          const sample = basic ? withGradient(doc, { kind: type }) : null
          const active = kind === type
          const description =
            entry.title + ' · ' + (entry.motion ? 'Animated' : 'Still') + ' · ' + entry.engine
          return (
            <button
              key={type}
              type="button"
              className={'sample' + (basic ? '' : ' field-button')}
              aria-pressed={active}
              aria-description={description}
              title={type + ' · ' + description}
              onClick={() => {
                if (type === kind) return
                const next = withGradient(doc, { kind: type })
                if (basic) editor.edit(next)
                else editor.chooseField(next)
              }}
            >
              <span
                className="sample-frame"
                style={{
                  backgroundImage: sample ? outputScene(sample).image : 'url(' + thumbs[type] + ')',
                }}
              >
                {type === 'Mesh' && sample && (
                  <span aria-hidden="true">
                    <GradientCanvas doc={sample} dragging />
                  </span>
                )}
                {active && (
                  <span className="sample-check">
                    <Check size={12} />
                  </span>
                )}
              </span>
              {type}
            </button>
          )
        })}
      </div>
      <div className="catalogue-summary" aria-live="polite" title={info.formats.join(' · ')}>
        <strong>{kind}</strong>
        <span>
          {info.motion ? '8 s loop' : 'Still'} · {info.engine}
        </span>
      </div>
      <div className="field-recipe">
        <span>Preset</span>
        <button
          type="button"
          className="inline-tool"
          title={'Load ' + info.title + ' colours and settings'}
          aria-label={'Apply ' + info.title}
          onClick={() => load(editor, kind)}
        >
          <span className="recipe-colours">
            {info.palette.map((c) => (
              <span key={c} style={{ backgroundColor: c }} />
            ))}
          </span>
          {info.title}
        </button>
      </div>
    </>
  )
}
