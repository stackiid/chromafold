// Run after npm run build. Each row uses a clean browser profile and real Studio actions.
import { chromium, expect } from '@playwright/test'
import { createServer, preview } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const dest = process.env.REVIEW_DIR || 'test-results/catalogue'
await mkdir(dest, { recursive: true })
const { catalogue } = await (async () => {
  const dev = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  })
  try {
    return await dev.ssrLoadModule('/src/catalogue/catalogue.ts')
  } finally {
    await dev.close()
  }
})()
assert.equal(catalogue.length, 33)
assert.equal(new Set(catalogue.map((s) => s.kind)).size, 33)
const server = await preview({ preview: { host: '127.0.0.1', port: 5619, strictPort: true } })
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
})
const digest = (data) => createHash('sha256').update(data).digest('hex')
const report = []
try {
  for (const meta of catalogue) {
    const { kind, title, category } = meta
    const base = join(dest, kind)
    if (process.argv.length > 2 && !process.argv.slice(2).includes(kind)) continue
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 840 },
    })
    const errors = []
    page.setDefaultTimeout(20000)
    page.on('pageerror', (err) => errors.push(err.message))
    const btn = (name) => page.getByRole('button', { name, exact: true })
    const input = (name) => page.getByLabel(name, { exact: true })
    const live = page.locator('.canvas canvas')
    const sample = async (w, h) => {
      await expect(live).toHaveJSProperty('width', w === h ? 1080 : 1920)
      await expect(live).toHaveJSProperty('height', 1080)
      const image = await live.evaluate(
        (el, [w, h]) => {
          if (el.style.visibility === 'hidden') throw new Error('Invisible canvas')
          if (!w) return el.toDataURL().split(',')[1]
          const c = document.createElement('canvas')
          c.width = w
          c.height = h
          const ctx = c.getContext('2d')
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(el, 0, 0, w, h)
          return c.toDataURL().split(',')[1]
        },
        [w, h],
      )
      return Buffer.from(image, 'base64')
    }
    const download = async (ext) => {
      const path = base + '.' + ext
      const wait = page.waitForEvent('download')
      await btn('Download ' + ext.toUpperCase()).click()
      await (await wait).saveAs(path)
      return readFile(path)
    }
    try {
      await page.goto(server.resolvedUrls.local[0])
      await btn(category).click()
      await btn(kind).click()
      await btn('Apply ' + title).click()
      await expect(page.locator('.catalogue-summary strong')).toHaveText(kind)
      for (let i = 0; i < 4; i++)
        await expect(input('Stop ' + (i + 1) + ' hex')).toHaveValue(meta.palette[i])
      await input('Frame ratio').selectOption('16:9')
      const wide = await sample(480, 270)
      await writeFile(base + '-wide.png', wide)
      await input('Frame ratio').selectOption('1:1')
      const square = await sample(320, 320)
      await writeFile(base + '-square.png', square)
      const before = digest(await sample(0, 0))
      const label = kind === 'Forms' || kind === 'Beacon' ? 'Scale' : meta.controls[0]
      const field = input(label)
      const from = Number(await field.inputValue())
      const max = Number(await field.getAttribute('max'))
      const min = Number(await field.getAttribute('min'))
      const to = Math.round(min + (max - min) * (from > min + 0.5 * (max - min) ? 0.31 : 0.74))
      await field.fill(String(to))
      await field.press('Enter')
      await expect(field).toHaveValue(String(to))
      const edit = digest(await sample(0, 0))
      assert.notEqual(edit, before)
      await btn('Save project').click()
      const name = kind + ' study'
      await input('Project name').fill(name)
      await btn('Save to collection').click()
      await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 18000 })
      await btn('All').click()
      await btn(kind === 'Linear' ? 'Radial' : 'Linear').click()
      await btn('Saved').click()
      await btn('Open ' + name).click()
      await btn('Open in Studio').click()
      await expect(page.locator('.catalogue-summary strong')).toHaveText(kind)
      await expect(field).toHaveValue(String(to))
      const restored = digest(await sample(0, 0))
      assert.equal(restored, edit)
      await btn('Export').click()
      const png = await download('png')
      const json = JSON.parse((await download('json')).toString())
      assert.equal(json.gradient.kind, kind)
      assert.equal(json.frame.mode, '1:1')
      assert.equal(png.readUInt32BE(16), 1080)
      assert.equal(png.readUInt32BE(20), 1080)
      const equal = await page.evaluate(
        async (src) => {
          const img = new Image()
          img.src = src
          await img.decode()
          const c = document.createElement('canvas')
          c.width = c.height = 1080
          const ctx = c.getContext('2d', { willReadFrequently: true })
          const data = (image) => {
            ctx.clearRect(0, 0, 1080, 1080)
            ctx.drawImage(image, 0, 0)
            return ctx.getImageData(0, 0, 1080, 1080).data
          }
          const ref = data(img)
          return ['.canvas canvas', 'dialog canvas'].every((selector) => {
            const other = data(document.querySelector(selector))
            for (let i = 0; i < ref.length; i++) if (ref[i] !== other[i]) return false
            return true
          })
        },
        'data:image/png;base64,' + png.toString('base64'),
      )
      assert.ok(equal)
      assert.deepEqual(errors, [])
      const row = {
        ...meta,
        edit: { label, from, to },
        saved: true,
        reopened: true,
        studioAndExportMatch: equal,
        sha256: digest(png),
        seed: json.seed,
        version: json.version,
        before,
        edited: edit,
        restored,
        square: digest(square),
        wide: digest(wide),
      }
      await writeFile(base + '-result.json', JSON.stringify(row, null, 2) + '\n')
      console.log(kind, 'PASS', label, from, to)
      report.push(row)
    } catch (err) {
      console.error(kind, 'FAIL', String(err).slice(0, 420))
      await page.screenshot({ path: base + '-failure.png' }).catch(() => {})
      process.exitCode = 1
    } finally {
      await page.close()
    }
  }
  if (!process.exitCode && report.length === 33)
    await writeFile(join(dest, 'checks.json'), JSON.stringify(report, null, 2) + '\n')
} finally {
  await browser.close()
  server.httpServer.close()
}
