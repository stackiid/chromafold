import { newDesign, parseDesign, type Design } from '../editor/design'
import {
  ChangedDraft,
  database,
  insert,
  load,
  openCard,
  remove,
  writeDraft,
  type Card,
} from './database'
import { readFragment, type Work, type Attachment } from './portable'

type State = {
  work: Work
  cards: Card[]
  session: number
  shared: boolean
  changed: boolean
  pending: boolean
  restored: boolean
  problem: string
  badLink: boolean
  message: string
}

function failure(e: unknown) {
  if (e instanceof ChangedDraft)
    return 'Another tab changed the draft. Back up this copy before reloading.'
  if (e instanceof DOMException && e.name === 'QuotaExceededError')
    return 'Storage is full. Download a backup before leaving.'
  return 'Local storage unavailable. Download a backup before leaving.'
}
function setFragment(hash = '') {
  history.replaceState(history.state, '', location.pathname + location.search + hash)
}

// Shared links run in a separate editing session. Only local edits enter the draft queue.
export class Workspace {
  private db: IDBDatabase | undefined
  private listeners = new Set<() => void>()
  private revision: string | undefined
  private persisted: Work | null = null
  private local: Work = { design: newDesign(), assets: [] }
  private timer: number | undefined
  private sharedHash = ''
  private linkRequest = 0
  private state: State = {
    work: this.local,
    cards: [],
    session: 0,
    shared: false,
    changed: false,
    pending: false,
    restored: false,
    problem: '',
    badLink: false,
    message: '',
  }
  snapshot = () => this.state
  subscribe = (notify: () => void) => {
    this.listeners.add(notify)
    return () => {
      this.listeners.delete(notify)
    }
  }
  private set(partial: Partial<State>) {
    this.state = { ...this.state, ...partial }
    this.listeners.forEach((fn) => fn())
  }
  private announce(message: string) {
    window.clearTimeout(this.timer)
    this.set({ message })
    this.timer = window.setTimeout(() => this.set({ message: '' }), 3200)
  }
  async start() {
    try {
      const db = await database(new URL(import.meta.env.BASE_URL, location.href).pathname)
      const { cards, draft, revision } = await load(db)
      this.db = db
      this.revision = revision
      this.persisted = draft
      if (draft) this.local = draft
      this.set({ cards, work: this.local, restored: !!draft })
      db.onclose = () => this.set({ problem: failure(null) })
    } catch (e) {
      this.set({ problem: failure(e) })
    }
    await this.visit()
    window.addEventListener('hashchange', () => {
      void this.visit()
    })
    window.addEventListener('beforeunload', (e) => {
      if (
        this.state.pending ||
        (this.state.changed && (this.state.shared || !!this.state.problem))
      ) {
        e.preventDefault()
        e.returnValue = true
      }
    })
  }
  private async visit() {
    const token = ++this.linkRequest
    const hash = location.hash
    if (!hash) {
      if (this.state.shared) this.back()
      return
    }
    try {
      const design = await readFragment(hash)
      if (token !== this.linkRequest) return
      if (
        this.state.shared &&
        this.state.changed &&
        !window.confirm('Discard edits to this shared design and open another link?')
      ) {
        setFragment(this.sharedHash)
        return
      }
      this.sharedHash = hash
      this.set({
        session: this.state.session + 1,
        work: { design, assets: [] },
        shared: true,
        changed: false,
        badLink: false,
        message: '',
      })
    } catch {
      if (token !== this.linkRequest) return
      setFragment(this.sharedHash)
      this.set({ badLink: true })
    }
  }
  dismiss() {
    this.set({ badLink: false })
  }
  back() {
    if (
      this.state.shared &&
      this.state.changed &&
      !window.confirm('Discard changes to the shared copy and return to your draft?')
    ) {
      setFragment(this.sharedHash)
      return
    }
    ++this.linkRequest
    this.sharedHash = ''
    setFragment()
    this.set({
      work: this.local,
      session: this.state.session + 1,
      shared: false,
      changed: this.persisted !== null || !!this.state.problem,
      restored: this.persisted !== null,
      badLink: false,
      message: '',
    })
  }
  get available() {
    return !!this.db
  }
  observe(design: Design) {
    if (design !== this.state.work.design) this.change({ ...this.state.work, design })
  }
  attachments(assets: Attachment[], forWork: Work) {
    if (this.state.work !== forWork)
      throw new Error('The active project changed. Attach the files again.')
    this.change({ ...this.state.work, assets })
  }
  private change(work: Work) {
    this.set({ work, changed: true, restored: false })
    if (!this.state.shared) {
      this.local = work
      void this.persist()
    }
  }
  private async persist() {
    if (!this.db || this.state.pending || this.state.problem) return
    this.set({ pending: true })
    try {
      while (this.persisted !== this.local) {
        const target = this.local
        const next = newDesign().id
        await writeDraft(
          this.db,
          target,
          this.revision,
          next,
          this.persisted?.assets !== target.assets,
        )
        this.revision = next
        this.persisted = target
      }
      this.set({ pending: false })
    } catch (e) {
      this.set({ pending: false, problem: failure(e) })
    }
  }
  retry() {
    if (!this.db) return
    this.set({ problem: '' })
    void this.persist()
  }
  async open(work: Work) {
    if (this.state.shared) throw new Error('Return to your draft first.')
    if (this.state.pending) throw new Error('Wait for the current draft to finish saving.')
    // Keep the previous editor mounted until the replacement transaction has committed.
    // An immediate refresh from the new Studio must see the newly opened design.
    this.local = work
    await this.persist()
    if (this.state.shared) return
    this.set({
      session: this.state.session + 1,
      work,
      changed: true,
      restored: false,
      badLink: false,
      message: '',
    })
  }
  async retrieve(card: Card) {
    if (!this.db) throw new Error('Local storage unavailable.')
    return openCard(this.db, card)
  }
  async save(work: Work, name: string) {
    const design = parseDesign(JSON.stringify({ ...work.design, name: name.trim() }))
    if (!this.db) throw new Error('Use a project backup to keep this design.')
    try {
      const card = await insert(this.db, { design, assets: work.assets }, newDesign().id)
      this.set({
        cards: [card, ...this.state.cards],
        changed: this.state.shared && this.state.work === work ? false : this.state.changed,
      })
      this.announce('Saved “' + design.name + '”')
    } catch (e) {
      this.set({ problem: failure(e) })
      throw new Error('Project was not saved. ' + failure(e), { cause: e })
    }
  }
  async duplicate(card: Card) {
    const work = await this.retrieve(card)
    const name = Array.from(work.design.name).reduce(
      (s, c) => (s.length + c.length <= 41 ? s + c : s),
      '',
    )
    await this.save(
      { ...work, design: { ...work.design, id: newDesign().id } },
      name.trimEnd() + ' copy',
    )
  }
  async delete(card: Card) {
    if (!this.db) throw new Error('Local storage unavailable.')
    try {
      await remove(this.db, card.key)
      this.set({ cards: this.state.cards.filter((c) => c.key !== card.key) })
      this.announce('Removed “' + card.design.name + '”')
    } catch (e) {
      this.set({ problem: failure(e) })
      throw new Error('Could not remove this project. Your saved copy is unchanged.', { cause: e })
    }
  }
}
