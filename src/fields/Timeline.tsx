import { useSyncExternalStore } from 'react'
import { Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react'
import type { Editor } from '../editor/useEditor'
import { timing, setTiming } from '../patterns/settings'
import type { Quality } from './clock'
import { loopMs } from './settings'

export function Timeline({ editor }: { editor: Editor }) {
  const { doc, clock, edit } = editor
  const state = useSyncExternalStore(clock.subscribe, clock.snapshot)
  const f = timing(doc)!
  function seek(ms: number) {
    clock.seek(ms)
    edit(setTiming(doc, { frameMs: ms }))
  }
  return (
    <div className="timeline" role="group" aria-label="Animation timeline">
      <button
        type="button"
        className="play-motion"
        aria-label={state.playing ? 'Pause animation' : 'Play animation'}
        title={state.playing ? 'Pause' : 'Play'}
        disabled={!!state.issue}
        onClick={() => (state.playing ? editor.freeze() : clock.play())}
      >
        {state.playing ? (
          <Pause size={14} fill="currentColor" />
        ) : (
          <Play size={14} fill="currentColor" />
        )}
      </button>
      <button
        type="button"
        className="rewind-motion"
        aria-label="Go to start"
        title="Go to start"
        onClick={() => seek(0)}
      >
        <RotateCcw size={15} />
      </button>
      <span className="clock-time" aria-hidden="true">
        {(state.ms / 1000).toFixed(2)}
        <span> / 8.00</span>
      </span>
      <input
        aria-label="Timeline"
        aria-valuetext={(state.ms / 1000).toFixed(3) + ' seconds'}
        type="range"
        min={0}
        max={loopMs - 1}
        step={1}
        value={state.ms}
        style={{ backgroundSize: (state.ms / loopMs) * 100 + '% 100%' }}
        onPointerDown={(e) => {
          if (e.isPrimary && e.button === 0) {
            e.currentTarget.setPointerCapture(e.pointerId)
            editor.begin()
            clock.pause()
          }
        }}
        onLostPointerCapture={editor.finish}
        onBlur={editor.finish}
        onPointerCancel={editor.cancel}
        onChange={(e) => seek(e.currentTarget.valueAsNumber)}
      />
      <label title="Playback speed">
        <span>{f.speed / 100}×</span>
        <select
          aria-label="Playback speed"
          value={f.speed}
          onChange={(e) => edit(setTiming(doc, { speed: Number(e.target.value) }))}
        >
          {[...new Set([10, 25, 50, 75, 100, 125, 150, 200, 250, 300, f.speed])]
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {n / 100}×
              </option>
            ))}
        </select>
      </label>
      <label title="Preview resolution">
        <SlidersHorizontal size={13} />
        <span>{state.quality}</span>
        <select
          aria-label="Preview resolution"
          value={state.quality}
          onChange={(e) => clock.quality(e.target.value as Quality)}
        >
          {['Auto', '50%', '75%', '100%'].map((q) => (
            <option key={q}>{q}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
