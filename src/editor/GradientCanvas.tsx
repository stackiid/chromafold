import { useLayoutEffect, useRef } from 'react'
import type { Design } from './design'
import { renderScene, outputScene } from './renderer'

export function GradientCanvas({ doc, exact = false }: { doc: Design; exact?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    function draw(target: HTMLCanvasElement) {
      try {
        const box = target.getBoundingClientRect()
        const scale = Math.min(
          window.devicePixelRatio,
          2,
          4096 / Math.max(box.width, box.height, 1),
        )
        const scene = exact
          ? outputScene(doc)
          : renderScene({
              design: doc,
              width: Math.max(1, Math.round(box.width * scale)),
              height: Math.max(1, Math.round(box.height * scale)),
              time: 0,
            })
        scene.draw(target)
        target.style.visibility = 'visible'
      } catch {
        // Keep the matching CSS background visible without Canvas 2D.
        target.style.visibility = 'hidden'
      }
    }
    draw(canvas)
    if (exact) return
    const observer = new ResizeObserver(() => draw(canvas))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [doc, exact])
  return (
    <div
      className="gradient-surface"
      style={{ backgroundImage: outputScene(doc).image }}
      role="img"
      aria-label={doc.name + ' ' + doc.gradient.kind + ' gradient'}
    >
      <canvas ref={ref} aria-hidden="true" />
    </div>
  )
}
