import { expect, test, type Page } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { fields, recipes, type Field } from '../../src/fields/settings'

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const input = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const canvas = (page: Page) => page.locator('.canvas canvas')
async function preset(page: Page, kind: Field) {
  await btn(page, kind).click()
  await btn(page, 'Apply ' + recipes[kind].title).click()
  await expect(canvas(page)).toHaveAttribute('data-ms', '0')
}
async function download(page: Page, action: string, file: string) {
  const pending = page.waitForEvent('download')
  await btn(page, action).click()
  await (await pending).saveAs(file)
  return readFile(file)
}
test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('field PNGs, CSS and saved frames match Studio and Export', async ({ page }, info) => {
  test.setTimeout(180000)
  const results = []
  const list: readonly Field[] = info.project.name === 'desktop' ? fields : ['Aurora', 'Still']
  for (const kind of list) {
    await preset(page, kind)
    const ms = kind === 'Still' ? 0 : 1350
    if (ms) await input(page, 'Timeline').fill(String(ms))
    else await expect(input(page, 'Timeline')).toHaveCount(0)
    await input(page, 'Frame ratio').selectOption('1:1')
    await expect(canvas(page)).toHaveAttribute('data-ms', String(ms))
    await expect(canvas(page)).toHaveJSProperty('width', 1080)
    await btn(page, 'Export').click()
    const json: unknown = JSON.parse(
      (await download(page, 'Download JSON', info.outputPath(kind + '.json'))).toString(),
    )
    expect(json).toMatchObject({
      version: 3,
      seed: recipes[kind].seed,
      gradient: { kind },
      field: { frameMs: ms },
    })
    if (kind === 'Aurora') await page.screenshot({ path: info.outputPath('export.png') })
    const png = await download(page, 'Download PNG', info.outputPath(kind + '.png'))
    const stats = await page.evaluate(
      async (url) => {
        const img = new Image()
        img.src = url
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const g = c.getContext('2d', { willReadFrequently: true })!
        g.drawImage(img, 0, 0)
        const data = () => g.getImageData(0, 0, c.width, c.height).data
        const ref = data()
        function compare(selector: string) {
          const target = document.querySelector<HTMLCanvasElement>(selector)!
          if (target.width !== c.width || target.height !== c.height)
            throw new Error('Frame size mismatch')
          g.clearRect(0, 0, c.width, c.height)
          g.drawImage(target, 0, 0)
          const pixels = data()
          let changed = 0
          for (let i = 0; i < pixels.length; i += 4)
            if (
              pixels[i] !== ref[i] ||
              pixels[i + 1] !== ref[i + 1] ||
              pixels[i + 2] !== ref[i + 2] ||
              pixels[i + 3] !== ref[i + 3]
            )
              changed++
          return changed
        }
        const css = document.querySelector<HTMLTextAreaElement>('#css-output')!.value.includes(url)
        return {
          width: c.width,
          height: c.height,
          studioDifferences: compare('.canvas canvas'),
          exportDifferences: compare('dialog canvas'),
          css,
        }
      },
      'data:image/png;base64,' + png.toString('base64'),
    )
    expect(stats, kind).toEqual({
      width: 1080,
      height: 1080,
      studioDifferences: 0,
      exportDifferences: 0,
      css: true,
    })
    results.push({ kind, seed: recipes[kind].seed, ms, ...stats })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await writeFile(info.outputPath('comparisons.json'), JSON.stringify(results, null, 2) + '\n')
})

test('pause, speed, seed, fullscreen and recovered playhead', async ({ page }, info) => {
  await preset(page, 'Aurora')
  await expect(btn(page, 'Play animation')).toBeEnabled()
  await page.evaluate(() => document.fonts.ready)
  const capture = async (name: string) => {
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true)
    await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' })
  }
  await capture('studio')
  const theme = page.getByRole('switch', { name: 'Dark theme' })
  await theme.click()
  await capture('dark')
  await theme.click()
  await input(page, 'Playback speed').selectOption('150')
  await input(page, 'Preview resolution').selectOption('50%')
  const full = await canvas(page).evaluate((c) => (c as HTMLCanvasElement).width)
  await btn(page, 'Play animation').click()
  await expect
    .poll(async () => Number(await canvas(page).getAttribute('data-ms')))
    .toBeGreaterThan(0)
  await expect(canvas(page)).toHaveJSProperty('width', Math.round(full / 2))
  await btn(page, 'Pause animation').click()
  const paused = await input(page, 'Timeline').inputValue()
  await expect(canvas(page)).toHaveJSProperty('width', full)
  await expect(canvas(page)).toHaveAttribute('data-ms', paused)
  await btn(page, 'Go to start').click()
  await input(page, 'Timeline').fill('1350')
  await btn(page, 'Fullscreen').click()
  await expect(page.locator('dialog canvas')).toHaveAttribute('data-ms', '1350')
  await capture('fullscreen')
  await page.keyboard.press('Escape')
  await input(page, 'Field seed').fill('524')
  await input(page, 'Field seed').press('Enter')
  await expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
  await expect(canvas(page)).toHaveAttribute('data-ms', '1350')
  await page.reload()
  await expect(canvas(page)).toHaveAttribute('data-ms', '1350')
  await expect(input(page, 'Field seed')).toHaveValue('524')
  await expect(input(page, 'Playback speed')).toHaveValue('150')
  await expect(btn(page, 'Play animation')).toBeEnabled()
})

test('restore a lost WebGL context and redraw the same pixels', async ({ page }) => {
  await preset(page, 'Flow')
  await input(page, 'Timeline').fill('701')
  const stamp = () =>
    canvas(page).evaluate((el) => {
      const c = el as HTMLCanvasElement
      const gl = c.getContext('webgl2')!
      const pixels = new Uint8Array(c.width * c.height * 4)
      gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels.reduce((n, x) => Math.imul(n ^ x, 16777619), 2166136261)
    })
  const before = await stamp()
  await canvas(page).evaluate((el) => {
    const ext = (el as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!
    ext.loseContext()
    setTimeout(() => ext.restoreContext(), 1000)
  })
  await expect(page.getByRole('alert')).toContainText('Graphics interrupted')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(canvas(page)).toBeVisible()
  await expect(canvas(page)).toHaveAttribute('data-ms', '701')
  expect(await stamp()).toBe(before)
})

test('without WebGL2 retain colours and edit a basic gradient', async ({ page }, info) => {
  await page.addInitScript(`{
 const get=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...opts){
   return type==='webgl2'?null:get.call(this,type,...opts)
 }
 }`)
  await page.reload()
  await btn(page, 'Flow').click()
  await expect(page.getByRole('alert')).toContainText('WebGL2 unavailable')
  await page.screenshot({ path: info.outputPath('fallback.png') })
  await btn(page, 'Use Linear').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await input(page, 'Angle').fill('212')
  await input(page, 'Angle').press('Enter')
  await btn(page, 'Export').click()
  await expect(page.locator('#css-output')).toHaveValue(/linear-gradient\(212deg/)
  await expect(btn(page, 'Download PNG')).toBeEnabled()
})

test('a playing field freezes when shared and reopens at that frame from Saved', async ({
  page,
  browser,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await btn(page, 'Flow').click()
  await btn(page, 'Apply Electric tide').click()
  await expect(btn(page, 'Pause animation')).toBeVisible()
  await expect
    .poll(async () => Number(await canvas(page).getAttribute('data-ms')))
    .toBeGreaterThan(0)
  await btn(page, 'Share design').click()
  const link = input(page, 'Design link')
  await expect(link).toHaveValue(/^http.*#cf1\./)
  const ms = await input(page, 'Timeline').inputValue()
  await expect(canvas(page)).toHaveAttribute('data-ms', ms)
  const other = await browser.newPage({ viewport: page.viewportSize() })
  try {
    await other.goto(await link.inputValue())
    await expect(btn(other, 'Back to draft')).toBeVisible()
    await expect(canvas(other)).toHaveAttribute('data-ms', ms)
    await expect(btn(other, 'Play animation')).toBeVisible()
    await expect(input(other, 'Field seed')).toHaveValue('2319')
  } finally {
    await other.close()
  }
  await page.keyboard.press('Escape')
  await btn(page, 'Save project').click()
  await input(page, 'Project name').fill('Paused tide')
  await btn(page, 'Save to collection').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await btn(page, 'Linear').click()
  if (await btn(page, 'Open navigation').isVisible()) await btn(page, 'Open navigation').click()
  await btn(page, 'Saved').click()
  await btn(page, 'Open Paused tide').click()
  await btn(page, 'Open in Studio').click()
  await expect(canvas(page)).toHaveAttribute('data-ms', ms)
  await expect(input(page, 'Field seed')).toHaveValue('2319')
})
