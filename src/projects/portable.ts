import { maxBytes, parseDesign, type Design } from '../editor/design'

export type Attachment = { name: string; blob: Blob }
export type Work = { design: Design; assets: Attachment[] }
export const linkPrefix = '#cf1.'
export const fragmentLimit = 4096
const mib = 1024 * 1024
const maxBackup = 12 * mib

function encode(bytes: Uint8Array) {
  let raw = ''
  for (let i = 0; i < bytes.length; i += 16384)
    raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
  return btoa(raw).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function decode(code: string) {
  if (!/^[\w-]+$/.test(code) || code.length % 4 === 1) throw new Error('Invalid encoding.')
  const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0))
  if (encode(bytes) !== code) throw new Error('Noncanonical encoding.')
  return bytes
}

// A packed-size limit alone cannot prevent a small stream expanding into a very large document.
async function transform(bytes: Uint8Array<ArrayBuffer>, unpack: boolean, limit: number) {
  const codec = unpack ? new DecompressionStream('deflate') : new CompressionStream('deflate')
  const reader = new Blob([bytes]).stream().pipeThrough(codec).getReader()
  const out = new Uint8Array(limit)
  let n = 0
  try {
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      if (n + part.value.length > limit) throw new Error('Design too large for a link.')
      out.set(part.value, n)
      n += part.value.length
    }
    return out.slice(0, n)
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

export async function shareURL(doc: Design, href: string) {
  const json = JSON.stringify(doc)
  parseDesign(json)
  const packed = await transform(new TextEncoder().encode(json), false, fragmentLimit)
  const url = new URL(href)
  url.search = ''
  url.hash = linkPrefix + encode(packed)
  if (url.hash.length > fragmentLimit) throw new Error('Use a project backup for this design.')
  return url.href
}
export async function readFragment(hash: string) {
  if (hash.length > fragmentLimit || !hash.startsWith(linkPrefix))
    throw new Error('Unsupported or oversized link.')
  const raw = await transform(decode(hash.slice(linkPrefix.length)), true, maxBytes)
  return parseDesign(new TextDecoder('utf-8', { fatal: true }).decode(raw))
}

function fields(v: unknown, names: string): asserts v is Record<string, unknown> {
  const keys = names.split(' ')
  if (
    !v ||
    typeof v !== 'object' ||
    Array.isArray(v) ||
    Object.keys(v).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(v, k))
  )
    throw new Error('Invalid project structure.')
}
function checkImage(name: unknown, type: unknown, bytes: Uint8Array): asserts name is string {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 128 ||
    /[\p{Cc}\p{Cf}/\\]/u.test(name)
  )
    throw new Error('Choose a shorter image name without special characters.')
  if (!bytes.length || bytes.length > 4 * mib) throw new Error('Each image must be at most 4 MiB.')
  const head = String.fromCharCode(...bytes.subarray(0, 12))
  if (!(
    (type === 'image/png' && /\.png$/i.test(name) && head.startsWith('\x89PNG\r\n\x1a\n')) ||
    (type === 'image/jpeg' && /\.jpe?g$/i.test(name) && head.startsWith('\xff\xd8\xff')) ||
    (type === 'image/webp' &&
      /\.webp$/i.test(name) &&
      head.startsWith('RIFF') &&
      head.slice(8) === 'WEBP')
  ))
    throw new Error('Attach a PNG, JPEG or WebP image.')
}
function sizes(sizes: number[]) {
  if (
    sizes.length > 8 ||
    sizes.some((n) => n > 4 * mib) ||
    sizes.reduce((a, b) => a + b, 0) > 8 * mib
  )
    throw new Error('Use up to 8 images, 4 MiB per image and 8 MiB in total.')
}

export async function attach(current: Attachment[], files: File[]) {
  sizes([...current.map((a) => a.blob.size), ...files.map((f) => f.size)])
  const next = [...current]
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer())
    checkImage(f.name, f.type, bytes)
    // Own a byte copy even if the original file is moved or changed.
    next.push({ name: f.name, blob: new Blob([bytes], { type: f.type }) })
  }
  return next
}
export async function backup(work: Work) {
  sizes(work.assets.map((a) => a.blob.size))
  const design = parseDesign(JSON.stringify(work.design))
  const assets = []
  for (const { name, blob } of work.assets) {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    checkImage(name, blob.type, bytes)
    assets.push({ name, type: blob.type, data: encode(bytes) })
  }
  return new Blob([JSON.stringify({ format: 'chromafold', version: 1, design, assets }) + '\n'], {
    type: 'application/json',
  })
}
export async function readBackup(file: Blob): Promise<Work> {
  if (file.size > maxBackup) throw new Error('Choose a project backup of 12 MiB or less.')
  let v: unknown
  try {
    v = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()))
  } catch {
    throw new Error('Choose a valid .chromafold backup.')
  }
  fields(v, 'format version design assets')
  if (
    v.format !== 'chromafold' ||
    v.version !== 1 ||
    !Array.isArray(v.assets) ||
    v.assets.length > 8
  )
    throw new Error('Unsupported project format, version or attachment count.')
  const design = parseDesign(JSON.stringify(v.design))
  const assets: Attachment[] = []
  for (const item of v.assets as unknown[]) {
    fields(item, 'name type data')
    if (
      typeof item.type !== 'string' ||
      typeof item.data !== 'string' ||
      item.data.length > Math.ceil((4 * mib * 4) / 3)
    )
      throw new Error('Invalid image in backup.')
    const bytes = decode(item.data)
    checkImage(item.name, item.type, bytes)
    assets.push({ name: item.name, blob: new Blob([bytes], { type: item.type }) })
  }
  sizes(assets.map((a) => a.blob.size))
  return { design, assets }
}
