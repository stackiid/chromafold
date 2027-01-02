import { Handles } from '../materials/Handles'
import { hasOrigin } from '../patterns/settings'
import { Live } from '../fields/Live'
import { Scan, ChevronDown } from 'lucide-react'
import { type ReactNode } from 'react'
import { frames, frameFor, moveNode, divide, type FrameMode } from './geometry'
import { percent, withGradient } from './design'
import type { Editor } from './useEditor'
import { GradientCanvas } from './GradientCanvas'
import { Origin } from './Guides'
import { useDrag } from './useDrag'

export function FrameChoice({ editor }: { editor: Editor }) {
  const { doc, edit } = editor
  return (
    <label className="glass-btn frame-choice">
      <Scan size={15} />
      {doc.frame.mode}
      <ChevronDown size={13} />
      <select
        aria-label="Frame ratio"
        value={doc.frame.mode}
        onChange={(e) => edit({ ...doc, frame: frameFor(e.target.value as FrameMode) })}
      >
        {Object.keys(frames).map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Frame({
  editor,
  children,
  guides = false,
  obscured = false,
}: {
  editor: Editor
  children: ReactNode
  guides?: boolean
  obscured?: boolean
}) {
  const { doc } = editor
  const { width, height, mode } = doc.frame
  return (
    <div
      className={'art-frame' + (mode === 'Fit' ? ' fit' : ' locked')}
      style={
        mode === 'Fit'
          ? undefined
          : {
              width: 'min(100cqw, ' + (100 * width) / height + 'cqh)',
              height: 'min(100cqh, ' + (100 * height) / width + 'cqw)',
            }
      }
    >
      {doc.material || doc.field || doc.pattern ? (
        <Live
          key={doc.material ? 'material' : doc.pattern ? 'geometry' : 'field'}
          editor={editor}
          hidden={obscured}
        />
      ) : (
        <GradientCanvas doc={doc} dragging={editor.pending} />
      )}
      {children}
      {guides && editor.layer && <Handles editor={editor} layer={editor.layer} />}
      {guides &&
        !doc.material &&
        !doc.field &&
        (!doc.pattern || hasOrigin(doc.gradient.kind)) &&
        (doc.gradient.kind === 'Mesh' ? (
          <Anchors editor={editor} />
        ) : doc.gradient.kind !== 'Linear' ? (
          <Origin editor={editor} />
        ) : null)}
    </div>
  )
}

function Anchors({ editor }: { editor: Editor }) {
  const { doc, selected, select, edit } = editor
  const { mesh, stops } = doc.gradient
  const drag = useDrag(editor, (e) => {
    const frame = e.currentTarget.parentElement!.getBoundingClientRect()
    edit(
      moveNode(
        doc,
        Number(e.currentTarget.dataset.node),
        (100 * (e.clientX - frame.left)) / frame.width,
        (100 * (e.clientY - frame.top)) / frame.height,
      ),
    )
  })
  return (
    <>
      {mesh.map((node, i) => {
        const stop = stops[i]!
        const x = percent(node.x),
          y = percent(node.y)
        return (
          <button
            type="button"
            key={stop.id}
            data-node={i}
            className="mesh-anchor"
            style={{
              left: 'clamp(min(16px, 20cqw), ' + x + '%, 100% - min(16px, 20cqw))',
              top: 'clamp(min(16px, 20cqh), ' + y + '%, 100% - min(16px, 20cqh))',
            }}
            aria-pressed={selected === stop.id}
            aria-label={'Mesh anchor ' + (i + 1)}
            aria-description={'Position ' + x + '%, ' + y + '%. Use arrows to move.'}
            {...drag}
            onFocus={() => select(stop.id)}
            onClick={() => select(stop.id)}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 10 : 1
              const map: Record<string, [number, number]> = {
                ArrowLeft: [-step, 0],
                ArrowRight: [step, 0],
                ArrowUp: [0, -step],
                ArrowDown: [0, step],
              }
              const delta = map[e.key]
              if (delta) {
                e.preventDefault()
                edit(moveNode(doc, i, x + delta[0], y + delta[1]))
              }
            }}
          >
            <span className="anchor-ring" style={{ background: stop.colour }} />
            <span
              className={
                'node-label' +
                (y > 65 ? ' above' : '') +
                (x < 23 ? ' near-left' : x > 77 ? ' near-right' : '')
              }
            >
              {stop.colour}
            </span>
          </button>
        )
      })}
    </>
  )
}

export function Balance({ editor }: { editor: Editor }) {
  const { doc, edit } = editor
  const { mesh, stops } = doc.gradient
  function adjust(i: number, to: number) {
    const at = mesh.slice(0, i + 1).reduce((a, p) => a + p.weight, 0)
    edit(withGradient(doc, { mesh: divide(mesh, i, to - at) }))
  }
  const drag = useDrag(editor, (e) => {
    const rect = e.currentTarget.closest('.bands')!.getBoundingClientRect()
    adjust(Number(e.currentTarget.dataset.cut), (100 * (e.clientX - rect.left)) / rect.width)
  })

  return (
    <div className="bands" role="group" aria-label="Mesh colour balance">
      {mesh.map((node, i) => {
        const left = mesh.slice(0, i).reduce((total, p) => total + p.weight, 0)
        const at = left + node.weight
        const stop = stops[i]!,
          next = mesh[i + 1]
        return (
          <div
            className="band"
            key={stop.id}
            style={{ width: node.weight + '%', backgroundColor: stop.colour }}
          >
            {node.weight >= 14 && <span>{node.weight}%</span>}
            {next && (
              <button
                type="button"
                className="divider"
                role="slider"
                data-cut={i}
                aria-valuemin={left + 1}
                aria-valuemax={at + next.weight - 1}
                aria-valuenow={at}
                aria-valuetext={node.weight + '% and ' + next.weight + '%'}
                aria-label={'Balance divider ' + (i + 1)}
                style={{ left: at + '%' }}
                {...drag}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 10 : 1
                  const keys: Record<string, number> = {
                    ArrowLeft: at - step,
                    ArrowRight: at + step,
                    ArrowDown: at - step,
                    ArrowUp: at + step,
                    Home: left + 1,
                    End: at + next.weight - 1,
                  }
                  const value = keys[e.key]
                  if (value !== undefined) {
                    e.preventDefault()
                    adjust(i, value)
                  }
                }}
              >
                <span />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
