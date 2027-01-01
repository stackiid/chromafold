import { readFile, writeFile } from 'node:fs/promises'
import { deflateSync, inflateSync } from 'node:zlib'
import { test, expect, type Page, type TestInfo } from '@playwright/test'
import type { Design } from '../../src/editor/design'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const click = (page: Page, name: string) => button(page, name).click()
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function go(page: Page, name: string) {
  if (await button(page, 'Open navigation').isVisible()) await click(page, 'Open navigation')
  await click(page, name)
}
async function save(page: Page, name: string) {
  await click(page, 'Save project')
  await field(page, 'Project name').fill(name)
  await click(page, 'Save to collection')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function download(page: Page, action: string, path: string) {
  const task = page.waitForEvent('download')
  await click(page, action)
  const file = await task
  await file.saveAs(path)
  return readFile(path)
}
async function capture(page: Page, info: TestInfo, name: string) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  })
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight &&
        ![
          ...document.querySelectorAll('.actions,.section-wrap,dialog[open],.shell,.project-bar'),
        ].some((el) => el.scrollWidth > el.clientWidth + 1),
    ),
  ).toBe(true)
  await page.screenshot({ path: info.outputPath(name + '.png') })
}
async function input(page: Page, name: string, value: string) {
  await field(page, name).fill(value)
  await field(page, name).press('Enter')
}
async function importPortrait(page: Page) {
  await click(page, 'Import JSON')
  await field(page, 'Choose JSON file').setInputFiles('examples/mesh-portrait.json')
  await click(page, 'Import design')
  await expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
}
async function backUp(page: Page) {
  await click(page, 'Save project')
  await click(page, 'Backup & attachments')
}
async function link(page: Page) {
  await click(page, 'Share design')
  const fieldURL = field(page, 'Design link')
  await expect(fieldURL).toHaveValue(/^http.*#cf1\.[\w-]+$/)
  return fieldURL.inputValue()
}
test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(button(page, 'Save project')).toBeVisible()
})
test('save two snapshots, recover a later edit, duplicate, remove and reopen independently', async ({
  page,
}, info) => {
  await click(page, 'Radial')
  await save(page, 'Soft light')
  await click(page, 'Mesh')
  await click(page, 'Orbit')
  await save(page, 'In orbit')
  await input(page, 'Stop 3 hex', '#CDA113')
  await expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
  await page.reload()
  await expect(page.getByText('Draft restored', { exact: true })).toBeAttached()
  await expect(field(page, 'Stop 3 hex')).toHaveValue('#CDA113')
  await expect(button(page, 'Undo')).toBeDisabled()
  await capture(page, info, 'recovery')
  await go(page, 'Saved')
  await expect(page.locator('.saved-card')).toHaveCount(2)
  await click(page, 'Duplicate In orbit')
  await expect(page.locator('.saved-card')).toHaveCount(3)
  await click(page, 'Remove In orbit')
  await click(page, 'Cancel')
  await expect(page.locator('.saved-card')).toHaveCount(3)
  await click(page, 'Remove In orbit')
  await click(page, 'Remove project')
  await expect(page.locator('.saved-card')).toHaveCount(2)
  await page.reload()
  await expect(field(page, 'Stop 3 hex')).toHaveValue('#CDA113')
  await go(page, 'Saved')
  await expect(button(page, 'Open Soft light')).toBeVisible()
  await expect(button(page, 'Open In orbit')).toHaveCount(0)
  await click(page, 'Open In orbit copy')
  await click(page, 'Open in Studio')
  await expect(button(page, 'Mesh')).toHaveAttribute('aria-pressed', 'true')
  await expect(field(page, 'Stop 3 hex')).toHaveValue('#5539DD')
  await go(page, 'Saved')
  await click(page, 'Open Soft light')
  await click(page, 'Open in Studio')
  await expect(button(page, 'Radial')).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(button(page, 'Radial')).toHaveAttribute('aria-pressed', 'true')
})
test('a shared mesh reopens in a clean profile and leaves an existing draft untouched', async ({
  page,
  browser,
  baseURL,
  context,
}, info) => {
  await importPortrait(page)
  const design = JSON.parse(await readFile('examples/mesh-portrait.json', 'utf8')) as Design
  const url = await link(page)
  expect(url.split('#')[0]).toBe(baseURL)
  expect(
    JSON.parse(inflateSync(Buffer.from(url.split('#cf1.')[1]!, 'base64url')).toString()),
  ).toEqual(design)
  await capture(page, info, 'share')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await click(page, 'Copy link')
  await expect(button(page, 'Link copied')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url)
  await writeFile(info.outputPath('fragment.txt'), new URL(url).hash + '\n')
  await page.keyboard.press('Escape')
  const clean = await browser.newContext({ viewport: page.viewportSize() })
  try {
    const fresh = await clean.newPage()
    await fresh.goto(url)
    await expect(button(fresh, 'Back to draft')).toBeVisible()
    await expect(field(fresh, 'Frame ratio')).toHaveValue('9:16')
    await capture(fresh, info, 'shared')
    await click(fresh, 'Export')
    const json = await download(fresh, 'Download JSON', info.outputPath('shared.json'))
    expect(JSON.parse(json.toString())).toEqual(design)
    const png = await download(fresh, 'Download PNG', info.outputPath('shared-download.png'))
    expect(png.readUInt32BE(16)).toBe(1080)
    expect(png.readUInt32BE(20)).toBe(1920)
  } finally {
    await clean.close()
  }
  await click(page, 'Linear')
  await input(page, 'Angle', '311')
  await expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
  await page.goto(url)
  await expect(button(page, 'Back to draft')).toBeVisible()
  await expect(button(page, 'Mesh')).toHaveAttribute('aria-pressed', 'true')
  await click(page, 'Tide')
  await save(page, 'From a link')
  await click(page, 'Back to draft')
  await expect(field(page, 'Angle')).toHaveValue('311')
  await expect(page).toHaveURL(baseURL!)
  await page.reload()
  await expect(field(page, 'Angle')).toHaveValue('311')
  await go(page, 'Saved')
  await expect(button(page, 'Open From a link')).toBeVisible()
})
test('malformed links and compressed or encoded oversize data do not change the draft', async ({
  page,
  baseURL,
}) => {
  await input(page, 'Angle', '162')
  await expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
  for (const payload of [
    'cf1.x!',
    'cf8.abc',
    'cf1.' + 'A'.repeat(4097),
    'cf1.' + deflateSync(' '.repeat(34000)).toString('base64url'),
  ]) {
    await page.goto(baseURL! + '#' + payload)
    await expect(page.getByRole('alert')).toContainText('invalid')
    await expect(field(page, 'Angle')).toHaveValue('162')
    await expect(page).toHaveURL(baseURL!)
    await click(page, 'Dismiss link error')
  }
  await page.reload()
  await expect(field(page, 'Angle')).toHaveValue('162')
})
test('storage unavailable offers a real backup that restores in a different profile', async ({
  page,
  browser,
  baseURL,
}, info) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Access denied', 'SecurityError')
      },
    }),
  )
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Local storage unavailable')
  await input(page, 'Angle', '209')
  await capture(page, info, 'unavailable')
  await click(page, 'Backup')
  const path = info.outputPath('emergency.chromafold')
  const file = await download(page, 'Download backup', path)
  expect(JSON.parse(file.toString())).toMatchObject({
    version: 1,
    format: 'chromafold',
    design: { gradient: { angle: 209 } },
  })
  const clean = await browser.newContext({ viewport: page.viewportSize() })
  try {
    const fresh = await clean.newPage()
    await fresh.goto(baseURL!)
    await go(fresh, 'Saved')
    await click(fresh, 'Open backup')
    await field(fresh, 'Choose project backup').setInputFiles(path)
    await click(fresh, 'Open in Studio')
    await expect(field(fresh, 'Angle')).toHaveValue('209')
    await expect(fresh.getByText('Draft saved', { exact: true })).toBeAttached()
    await fresh.reload()
    await expect(field(fresh, 'Angle')).toHaveValue('209')
  } finally {
    await clean.close()
  }
})
test('quota errors roll back writes, leave existing copies intact and support retry', async ({
  page,
}, info) => {
  await input(page, 'Angle', '201')
  await save(page, 'Before quota')
  await page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(IDBObjectStore.prototype, 'put')!
    const add = Object.getOwnPropertyDescriptor(IDBObjectStore.prototype, 'add')!
    Object.assign(window, {
      restoreDB: () => {
        Object.defineProperty(IDBObjectStore.prototype, 'put', original)
        Object.defineProperty(IDBObjectStore.prototype, 'add', add)
      },
    })
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('Full', 'QuotaExceededError')
    }
    IDBObjectStore.prototype.add = function (...args: Parameters<IDBObjectStore['add']>) {
      if (this.name === 'thumbnails') throw new DOMException('Full', 'QuotaExceededError')
      return (add.value as IDBObjectStore['add']).apply(this, args)
    }
  })
  await input(page, 'Angle', '300')
  await expect(page.getByRole('alert')).toContainText('Storage is full')
  await click(page, 'Save project')
  await field(page, 'Project name').fill('Must roll back')
  await click(page, 'Save to collection')
  await expect(page.getByRole('dialog')).toContainText('Project was not saved')
  await click(page, 'Backup & attachments')
  const raw = await download(page, 'Download backup', info.outputPath('quota.chromafold'))
  expect(JSON.parse(raw.toString())).toMatchObject({ design: { gradient: { angle: 300 } } })
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    ;(window as unknown as Window & { restoreDB: () => void }).restoreDB()
  })
  await click(page, 'Retry')
  await expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
  await page.reload()
  await expect(field(page, 'Angle')).toHaveValue('300')
  await go(page, 'Saved')
  await expect(button(page, 'Open Before quota')).toBeVisible()
  await expect(page.locator('.saved-card')).toHaveCount(1)
})
test('stale tabs cannot silently replace a newer draft', async ({ page, context }, info) => {
  const other = await context.newPage()
  await other.goto('./')
  await expect(field(other, 'Angle')).toHaveValue('137')
  await input(page, 'Angle', '266')
  await expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
  await input(other, 'Angle', '169')
  await expect(other.getByRole('alert')).toContainText('Another tab')
  await click(other, 'Backup')
  const raw = await download(other, 'Download backup', info.outputPath('conflict.chromafold'))
  expect(JSON.parse(raw.toString())).toMatchObject({ design: { gradient: { angle: 169 } } })
  await other.close()
  await page.reload()
  await expect(field(page, 'Angle')).toHaveValue('266')
})
test('reference blobs survive save, duplication, removal and restore, and stay out of links', async ({
  page,
}, info) => {
  await importPortrait(page)
  const image = await readFile('examples/radial.png')
  await backUp(page)
  await field(page, 'Reference image files').setInputFiles('examples/radial.png')
  await expect(button(page, 'Download radial.png')).toBeVisible()
  await capture(page, info, 'backup')
  const path = info.outputPath('portrait.chromafold')
  const bytes = await download(page, 'Download backup', path)
  const data = JSON.parse(bytes.toString()) as { assets: { data: string }[] }
  expect(Buffer.from(data.assets[0]!.data, 'base64url').equals(image)).toBe(true)
  await page.keyboard.press('Escape')
  await save(page, 'Original')
  await page.reload()
  await backUp(page)
  await click(page, 'Detach radial.png')
  await page.keyboard.press('Escape')
  await go(page, 'Saved')
  await click(page, 'Duplicate Original')
  await click(page, 'Remove Original')
  await click(page, 'Remove project')
  await page.reload()
  await go(page, 'Saved')
  await click(page, 'Open Original copy')
  await click(page, 'Open in Studio')
  await backUp(page)
  expect(
    (await download(page, 'Download radial.png', info.outputPath('copy.png'))).equals(image),
  ).toBe(true)
  await page.keyboard.press('Escape')
  const url = await link(page)
  const payload = inflateSync(Buffer.from(url.split('#cf1.')[1]!, 'base64url')).toString()
  expect(payload).not.toContain('radial.png')
  expect(payload).not.toContain('assets')
  await page.keyboard.press('Escape')
  await go(page, 'Saved')
  await click(page, 'Open backup')
  await field(page, 'Choose project backup').setInputFiles({
    name: 'broken.chromafold',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":2}'),
  })
  await expect(page.getByRole('alert')).toContainText('Invalid project')
  await expect(button(page, 'Open in Studio')).toHaveCount(0)
  await field(page, 'Choose project backup').setInputFiles(path)
  await click(page, 'Open in Studio')
  await backUp(page)
  expect(
    (await download(page, 'Download radial.png', info.outputPath('restored.png'))).equals(image),
  ).toBe(true)
})
test('collection previews, names and theme adapt to the viewport', async ({ page }, info) => {
  for (const [type, preset, name] of [
    ['Mesh', 'Lagoon', 'Saltwater'],
    ['Radial', 'Ember', 'Solar flare'],
    ['Linear', 'Matcha', 'New leaves'],
    ['Conic', 'Glacier', 'Polar hour'],
    ['Mesh', 'Afterglow', 'Afterglow'],
    ['Linear', 'Bloom', 'Peony'],
  ] as const) {
    await click(page, type)
    await click(page, preset)
    if (type === 'Mesh') await click(page, 'Tide')
    await save(page, name)
  }
  await page.reload()
  await go(page, 'Saved')
  await expect(page.locator('.saved-card')).toHaveCount(6)
  await expect
    .poll(() =>
      page
        .locator('.saved-cover img')
        .evaluateAll((images) => images.every((el) => (el as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true)
  await capture(page, info, 'saved')
  await page.getByRole('switch', { name: 'Dark theme' }).click()
  await capture(page, info, 'dark')
  await go(page, 'Studio')
  await click(page, 'Save project')
  await capture(page, info, 'save')
})

test('manual copy stays usable when clipboard access is denied', async ({ page }) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
  )
  const url = await link(page)
  await click(page, 'Copy link')
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Copy the selected link')
  expect(
    await field(page, 'Design link').evaluate((e: HTMLInputElement) =>
      e.value.slice(e.selectionStart!, e.selectionEnd!),
    ),
  ).toBe(url)
})

test('the packaged fragment opens directly and keeps all portrait handles reachable', async ({
  page,
  baseURL,
}, info) => {
  const hash = (await readFile('examples/afterglow-fragment.txt', 'utf8')).trim()
  await page.goto(baseURL! + hash)
  await page.reload()
  await expect(button(page, 'Back to draft')).toBeVisible()
  await expect(field(page, 'Frame ratio')).toHaveValue('9:16')
  const sizes =
    info.project.name === 'phone'
      ? [
          [320, 568],
          [568, 320],
          [390, 844],
        ]
      : info.project.name === 'tablet'
        ? [
            [760, 950],
            [768, 1024],
          ]
        : [[1440, 900]]
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w!, height: h! })
    await expect
      .poll(() =>
        page.locator('.mesh-anchor').evaluateAll(
          (rows) =>
            rows.filter((el) => {
              const box = el.getBoundingClientRect()
              return el.contains(
                document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
              )
            }).length,
        ),
      )
      .toBe(4)
  }
  await click(page, 'Back to draft')
  await expect(button(page, 'Linear')).toHaveAttribute('aria-pressed', 'true')
})
test('a packaged backup reopens with its exact reference image and familiar settings', async ({
  page,
}, info) => {
  await go(page, 'Saved')
  await click(page, 'Open backup')
  await field(page, 'Choose project backup').setInputFiles('examples/afterglow.chromafold')
  await click(page, 'Open in Studio')
  await expect(field(page, 'Frame ratio')).toHaveValue('9:16')
  await expect(field(page, 'Anchor X')).toHaveValue('78')
  await backUp(page)
  const png = await download(page, 'Download radial.png', info.outputPath('included.png'))
  expect(png.equals(await readFile('examples/radial.png'))).toBe(true)
})
