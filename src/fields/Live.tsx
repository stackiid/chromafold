import { usesGPU } from '../materials/settings'
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { renderScene, outputScene } from '../editor/renderer'
import type { Editor } from '../editor/useEditor'
import { dimensions } from './clock'
import { withGradient } from '../editor/design'

export function Live({ editor, hidden = false }: { editor: Editor; hidden?: boolean }) {
  const { doc, clock, pending } = editor
  // Keep at most one canvas of each kind across material changes.
  const ref = useRef<HTMLDivElement>(null)
  const pool = useRef<Partial<Record<'webgl2' | '2d', HTMLCanvasElement>>>({})

  useLayoutEffect(() => {
    const host = ref.current
    if (!host || hidden) return
    const api = usesGPU(doc) ? 'webgl2' : '2d'
    const target = (pool.current[api] ??= document.createElement('canvas'))
    target.setAttribute('aria-hidden', 'true')
    if (host.firstChild !== target) host.replaceChildren(target)
    const cores = navigator.hardwareConcurrency
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
    const limited = (cores > 0 && cores <= 4) || (memory !== undefined && memory <= 4)

    let lost = false
    let box = target.getBoundingClientRect()
    function draw() {
      const state = clock.snapshot()
      if (lost || state.issue || document.hidden) return
      const moving = state.playing || pending
      const quality =
        doc.material && moving && state.quality === 'Auto'
          ? {
              ...state,
              limit: Math.min(
                state.limit,
                limited
                  ? 460
                  : doc.gradient.kind === 'Lines' || doc.gradient.kind === 'Watercolors'
                    ? 720
                    : 1050,
              ),
            }
          : state
      const bounds =
        !moving && doc.frame.mode !== 'Fit'
          ? doc.frame
          : dimensions(box.width, box.height, window.devicePixelRatio, quality, moving)
      try {
        renderScene({
          design: doc,
          width: bounds.width,
          height: bounds.height,
          time: state.ms,
          draft:
            !!doc.material && moving && (limited || state.quality === '50%' || state.limit < 760),
        }).draw(target, true)
        target.dataset.ms = String(state.ms)
        target.dataset.style = doc.gradient.kind
        target.style.visibility = 'visible'
      } catch {
        target.style.visibility = 'hidden'
        clock.fault(
          !usesGPU(doc)
            ? 'Canvas 2D unavailable. Choose a basic gradient to keep editing.'
            : 'WebGL2 unavailable. Choose a basic gradient to keep editing.',
        )
      }
    }
    function onLoss(e: Event) {
      e.preventDefault()
      lost = true
      target.style.visibility = 'hidden'
      clock.fault('Graphics interrupted. Waiting for WebGL2 to recover.')
    }
    function onRestore() {
      lost = false
      clock.fault('')
      draw()
    }
    target.addEventListener('webglcontextlost', onLoss)
    target.addEventListener('webglcontextrestored', onRestore)
    // A fresh canvas can take over while an older surface is unavailable.
    if (clock.snapshot().issue) clock.fault('')
    const off = clock.subscribe(draw)
    const observer = new ResizeObserver(() => {
      box = target.getBoundingClientRect()
      draw()
    })
    observer.observe(target)
    document.addEventListener('visibilitychange', draw)
    draw()
    return () => {
      off()
      observer.disconnect()
      document.removeEventListener('visibilitychange', draw)
      target.removeEventListener('webglcontextlost', onLoss)
      target.removeEventListener('webglcontextrestored', onRestore)
    }
  }, [clock, doc, pending, hidden])
  return (
    <div
      className="gradient-surface"
      role="img"
      aria-label={doc.name + ' ' + doc.gradient.kind + ' gradient'}
      style={{ backgroundImage: outputScene(doc).image }}
    >
      <div ref={ref} className="live-canvas" />
    </div>
  )
}

export function Capability({ editor }: { editor: Editor }) {
  const { clock, doc } = editor
  const problem = useSyncExternalStore(clock.subscribe, () => clock.snapshot().issue)
  if (!problem) return null
  return (
    <div role="alert" className="gl-problem">
      <span>{problem}</span>
      <button type="button" onClick={() => editor.edit(withGradient(doc, { kind: 'Linear' }))}>
        Use Linear
      </button>
    </div>
  )
}
