import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import { deflateSync, inflateSync } from 'node:zlib'
import { describe, it, expect } from 'vitest'
import { createDesign, parseDesign, withGradient, maxBytes } from '../editor/design'
import { frameFor, shuffleDesign } from '../editor/geometry'
import {
  readFragment,
  linkPrefix,
  fragmentLimit,
  shareURL,
  attach,
  backup,
  readBackup,
} from './portable'

const doc = {
  ...withGradient(createDesign('gradient-1', 0xffffffff), { kind: 'Mesh', grain: 5, softness: 40 }),
  name: 'Café · نیلا',
  frame: frameFor('9:16'),
}
const pack = (text: string) => linkPrefix + deflateSync(text).toString('base64url')
const json = (item: unknown) => new Blob([JSON.stringify(item)])
const manifest = { format: 'chromafold', version: 1, design: doc, assets: [] }
describe('portable design fragments', () => {
  it('round trips UTF-8, seed, mesh geometry and frame under a project path', async () => {
    const url = new URL(await shareURL(doc, 'https://example.org/tools/colours/?from=private#old'))
    expect(url.href.split('#')[0]).toBe('https://example.org/tools/colours/')
    expect(url.hash).toMatch(/^#cf1\.[\w-]+$/)
    expect(url.hash.length).toBeLessThan(fragmentLimit)
    const raw = inflateSync(Buffer.from(url.hash.slice(linkPrefix.length), 'base64url')).toString()
    expect(JSON.parse(raw)).toEqual(doc)
    const next = await readFragment(url.hash)
    expect(next).toEqual(doc)
    expect(shuffleDesign(next)).toEqual(shuffleDesign(doc))
  })
  it('preserves the root path and strips unrelated search parameters', async () => {
    expect(await shareURL(doc, 'https://example.org/?key=private')).toMatch(
      /^https:\/\/example.org\/#cf1\./,
    )
  })
  it('rejects malformed, truncated or unknown encodings and invalid UTF-8', async () => {
    const valid = pack(JSON.stringify(doc))
    for (const bad of [
      '#cf4.AA',
      '#cf1._',
      '#!',
      '#cf1.',
      '%24',
      valid.slice(0, -4),
      valid + '!',
      '#cf1.' + deflateSync(Buffer.from([255])).toString('base64url'),
    ]) {
      await expect(readFragment(bad)).rejects.toThrow()
    }
  })
  it('enforces limits before and during decompression', async () => {
    await expect(readFragment('#cf1.' + 'x'.repeat(fragmentLimit))).rejects.toThrow(/oversized/)
    await expect(readFragment(pack(' '.repeat(maxBytes) + JSON.stringify(doc)))).rejects.toThrow(
      /large/,
    )
  })
  it('rejects unexpected fields and invalid design values inside valid streams', async () => {
    for (const bad of [
      { ...doc, extra: 1 },
      { ...doc, seed: -1 },
      { ...doc, name: 'bad\nname' },
      { ...doc, frame: { ...doc.frame, width: 2048 } },
      { ...doc, gradient: { ...doc.gradient, angle: 555 } },
    ]) {
      await expect(readFragment(pack(JSON.stringify(bad)))).rejects.toThrow()
    }
  })
})
describe('project files', () => {
  it('round trips a real local image without including it in design JSON', async () => {
    const data = await readFile('examples/linear.png')
    const file = new File([Uint8Array.from(data)], 'example.png', { type: 'image/png' })
    const assets = await attach([], [file])
    expect(assets[0]!.blob).not.toBe(file)
    const restored = await readBackup(await backup({ design: doc, assets }))
    expect(restored.design).toEqual(doc)
    expect(restored.assets[0]!.name).toBe('example.png')
    expect(Buffer.from(await restored.assets[0]!.blob.arrayBuffer()).equals(data)).toBe(true)
    expect(JSON.stringify(restored.design)).not.toContain('example.png')
  })
  it('migrates older design documents on opening', async () => {
    const old = await readFile('examples/linear.json', 'utf8')
    expect(
      (await readBackup(json({ ...manifest, design: JSON.parse(old) as unknown }))).design,
    ).toEqual(parseDesign(old))
  })
  it('rejects extra keys, unsupported versions, invalid data and damaged backups', async () => {
    for (const value of [
      { ...manifest, version: 2 },
      { ...manifest, format: 'project' },
      { ...manifest, code: 'value' },
      { ...manifest, design: { ...doc, seed: -1 } },
      { ...manifest, assets: [{ name: 'a.png', type: 'image/png', data: 'bad' }] },
    ]) {
      await expect(readBackup(json(value))).rejects.toThrow()
    }
    await expect(readBackup(new Blob(['{']))).rejects.toThrow(/valid/)
  })
  it('checks image type, extension, signature and safe file names', async () => {
    for (const [name, type, head] of [
      ['a.svg', 'image/svg+xml', '<svg/>'],
      ['../a.jpg', 'image/jpeg', '\xff\xd8\xff'],
      ['a.png', 'image/png', 'text'],
      ['a.exe', 'image/png', '\x89PNG\r\n\x1a\n'],
    ] as const) {
      await expect(
        attach([], [new File([Uint8Array.from(Buffer.from(head, 'latin1'))], name, { type })]),
      ).rejects.toThrow()
    }
  })
  it('limits backup size, image size, count and total attachment bytes', async () => {
    const big = new File([new Uint8Array(4 * 1024 * 1024)], 'big.png', { type: 'image/png' })
    await expect(readBackup(new Blob([big, big, big, 'x']))).rejects.toThrow(/12 MiB/)
    await expect(attach([], [new File([big, 'x'], 'big.png')])).rejects.toThrow(/4 MiB/)
    await expect(attach([], [big, big, big])).rejects.toThrow(/8 MiB/)
    await expect(
      attach(
        [],
        Array.from({ length: 9 }, () => new File(['x'], 'small.png')),
      ),
    ).rejects.toThrow(/8 images/)
  })
})
