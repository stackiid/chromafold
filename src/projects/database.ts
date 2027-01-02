import { timing } from '../patterns/settings'
import { parseDesign, type Design } from '../editor/design'
import { renderScene } from '../editor/renderer'
import type { Attachment, Work } from './portable'

type Entry = { key: string; design: Design; saved: number; count: number }
export type Card = Entry & { thumbnail: Blob }
type Draft = { revision: string; design: Design; count: number }
const stores = ['projects', 'thumbnails', 'assets', 'drafts']
const current = 'current'

export class ChangedDraft extends Error {}

export function database(path: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('chromafold:' + path, 1)
    let expired = false
    const fail = () => {
      expired = true
      window.clearTimeout(timer)
      reject(new Error('Local storage unavailable.'))
    }
    const timer = window.setTimeout(fail, 4000)
    req.onblocked = fail
    req.onerror = fail
    req.onupgradeneeded = () => {
      for (const store of stores) req.result.createObjectStore(store)
    }
    req.onsuccess = () => {
      clearTimeout(timer)
      const db = req.result
      if (expired) {
        db.close()
        return
      }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted.'))
  })
}
function result<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Read failed.'))
  })
}
function readWork(row: Draft | Entry, assets: Attachment[] | undefined): Work {
  if (
    !Array.isArray(assets) ||
    row.count !== assets.length ||
    assets.some((item) => !(item.blob instanceof Blob) || typeof item.name !== 'string')
  )
    throw new Error('Project files are incomplete.')
  return { design: parseDesign(JSON.stringify(row.design)), assets }
}
export async function load(db: IDBDatabase) {
  const tx = db.transaction(stores)
  const [rows, keys, thumbs, draft, assets] = await Promise.all([
    result(tx.objectStore('projects').getAll() as IDBRequest<Entry[]>),
    result(tx.objectStore('thumbnails').getAllKeys()),
    result(tx.objectStore('thumbnails').getAll() as IDBRequest<Blob[]>),
    result(tx.objectStore('drafts').get(current) as IDBRequest<Draft | undefined>),
    result(tx.objectStore('assets').get(current) as IDBRequest<Attachment[] | undefined>),
    done(tx),
  ])
  const index = new Map(keys.map((k, i) => [k, thumbs[i]]))
  const cards = rows
    .map((row) => {
      const thumbnail = index.get(row.key)
      if (!(thumbnail instanceof Blob) || thumbnail.type !== 'image/png')
        throw new Error('Could not load preview.')
      return { ...row, design: parseDesign(JSON.stringify(row.design)), thumbnail }
    })
    .sort((a, b) => b.saved - a.saved)
  return { cards, draft: draft ? readWork(draft, assets) : null, revision: draft?.revision }
}
export async function openCard(db: IDBDatabase, card: Card) {
  const tx = db.transaction(['projects', 'assets'])
  const [row, assets] = await Promise.all([
    result(tx.objectStore('projects').get(card.key) as IDBRequest<Entry | undefined>),
    result(tx.objectStore('assets').get(card.key) as IDBRequest<Attachment[] | undefined>),
    done(tx),
  ])
  if (!row) throw new Error('This copy was removed in another tab.')
  return readWork(row, assets)
}

// Compare and write in the same transaction so a stale tab cannot replace a newer draft.
export async function writeDraft(
  db: IDBDatabase,
  work: Work,
  expected: string | undefined,
  revision: string,
  writeAssets: boolean,
) {
  const tx = db.transaction(['drafts', 'assets'], 'readwrite')
  const drafts = tx.objectStore('drafts')
  const read = drafts.get(current) as IDBRequest<Draft | undefined>
  let stale = false
  let error: unknown
  read.onsuccess = () => {
    if (read.result?.revision !== expected) {
      stale = true
      tx.abort()
      return
    }
    try {
      drafts.put(
        { revision, design: work.design, count: work.assets.length } satisfies Draft,
        current,
      )
      if (writeAssets) tx.objectStore('assets').put(work.assets, current)
    } catch (e) {
      error = e
      tx.abort()
    }
  }
  try {
    await done(tx)
  } catch (e) {
    if (stale) throw new ChangedDraft()
    throw error ?? e
  }
}

function thumbnail(design: Design) {
  const canvas = document.createElement('canvas')
  const scale = 400 / Math.max(design.frame.width, design.frame.height)
  renderScene({
    design,
    time: timing(design)?.frameMs ?? 0,
    width: Math.round(design.frame.width * scale),
    height: Math.round(design.frame.height * scale),
  }).draw(canvas)
  // Only the 400px thumbnail is encoded here. Waiting on idle-time toBlob callbacks
  // can stall a project save when other canvases are busy. Large exports stay async.
  const prefix = 'data:image/png;base64,'
  const url = canvas.toDataURL('image/png')
  if (!url.startsWith(prefix)) throw new Error('Thumbnail unavailable.')
  const binary = atob(url.slice(prefix.length))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: 'image/png' })
}

// Never report success until all three stores have committed together.
async function change(db: IDBDatabase, apply: (tx: IDBTransaction) => void) {
  const tx = db.transaction(['projects', 'thumbnails', 'assets'], 'readwrite')
  const ready = done(tx)
  try {
    apply(tx)
  } catch (error) {
    tx.abort()
    await ready.catch(() => undefined)
    throw error
  }
  await ready
}
export async function insert(db: IDBDatabase, work: Work, key: string) {
  const blob = thumbnail(work.design)
  const card: Entry = { key, design: work.design, saved: Date.now(), count: work.assets.length }
  await change(db, (tx) => {
    tx.objectStore('projects').add(card, key)
    tx.objectStore('thumbnails').add(blob, key)
    tx.objectStore('assets').add(work.assets, key)
  })
  return { ...card, thumbnail: blob }
}
export async function remove(db: IDBDatabase, key: string) {
  if (key === current) throw new Error('Invalid project.')
  await change(db, (tx) => {
    for (const store of ['projects', 'thumbnails', 'assets']) tx.objectStore(store).delete(key)
  })
}
