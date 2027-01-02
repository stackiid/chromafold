import { timing, canPlay } from '../patterns/settings'
import { loopMs } from './settings'
import type { Design } from '../editor/design'

export type Quality = 'Auto' | '50%' | '75%' | '100%'
export type ClockState = {
  ms: number
  playing: boolean
  quality: Quality
  issue: string
  limit: number
}
export function advance(ms: number, delta: number, speed: number) {
  return (ms + (Math.max(0, delta) * speed) / 100) % loopMs
}

// One playhead per Studio session. Ticks never enter React document history or IndexedDB.
export class Clock {
  private state: ClockState = { ms: 0, playing: false, quality: 'Auto', issue: '', limit: 1200 }
  private listeners = new Set<() => void>()
  private speed = 100
  private enabled = false
  private previous: number | null = null
  private raf: number | null = null
  private position = 0
  private elapsed = 0
  private samples = 0
  private lastDesign: Design | undefined
  snapshot = () => this.state
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  private publish(update: Partial<ClockState>) {
    this.state = { ...this.state, ...update }
    this.listeners.forEach((listener) => listener())
  }
  private schedule() {
    if (this.raf === null && this.enabled && this.state.playing && !this.state.issue)
      this.raf = requestAnimationFrame(this.tick)
  }
  private cancel() {
    if (this.raf !== null) cancelAnimationFrame(this.raf)
    this.raf = null
    this.previous = null
    this.samples = 0
    this.elapsed = 0
  }
  private tick = (stamp: number) => {
    this.raf = null
    if (this.previous !== null) {
      const dt = stamp - this.previous
      this.position = advance(this.position, dt, this.speed)
      let limit = this.state.limit
      if (this.state.quality === 'Auto') {
        this.elapsed += dt
        this.samples++
        if (this.samples === 18) {
          const mean = this.elapsed / this.samples
          if (mean > 36) limit = Math.max(360, Math.round(limit * 0.76))
          if (mean < 20) limit = Math.min(1600, Math.round(limit * 1.12))
          this.elapsed = 0
          this.samples = 0
        }
      }
      this.publish({ ms: Math.floor(this.position), limit })
    }
    this.previous = stamp
    this.schedule()
  }
  visible(enabled: boolean) {
    this.enabled = enabled
    if (!enabled) this.cancel()
    else this.schedule()
  }
  sync(doc: Design) {
    const old = this.lastDesign
    this.lastDesign = doc
    const t = timing(doc)
    this.speed = t?.speed ?? 100
    if (old?.gradient.kind !== doc.gradient.kind || old?.id !== doc.id) {
      this.cancel()
      this.position = t?.frameMs ?? 0
      this.publish({ ms: this.position, playing: false, limit: 1200 })
    } else if (t && t.frameMs !== timing(old)?.frameMs) this.seek(t.frameMs)
    if (!doc.field && this.state.issue) this.publish({ issue: '' })
  }
  play() {
    if (this.state.issue || !this.lastDesign || !canPlay(this.lastDesign)) return
    this.cancel()
    this.publish({ playing: true })
    this.schedule()
  }
  seek(ms: number) {
    this.cancel()
    this.position = ms
    this.publish({ ms, playing: false })
  }
  pause() {
    const ms = this.state.ms
    if (this.state.playing) this.seek(ms)
    return ms
  }
  quality(q: Quality) {
    this.publish({ quality: q })
  }
  fault(issue: string) {
    this.cancel()
    if (this.state.issue !== issue) this.publish({ issue })
    if (!issue) this.schedule()
  }
}

export function dimensions(
  width: number,
  height: number,
  ratio: number,
  state: ClockState,
  interactive: boolean,
) {
  const limit = state.quality === 'Auto' ? state.limit : Infinity
  const quality = state.quality === 'Auto' ? 1 : parseInt(state.quality) / 100
  const scale = Math.min(
    Math.min(2, ratio) * (interactive ? quality : 1),
    (interactive ? Math.min(limit, 2560) : 4096) / Math.max(1, width, height),
  )
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}
