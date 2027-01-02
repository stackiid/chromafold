import { expect, test, type Page } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { patterns, patternsByName, hasOrigin, type Pattern } from '../../src/patterns/settings'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const input = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const canvas = (page: Page) => page.locator('.canvas canvas')
const go = async (page: Page, kind: Pattern) => {
  await button(page, kind).click()
  await button(page, 'Apply ' + patternsByName[kind].title).click()
  await expect(canvas(page)).toHaveAttribute('data-ms', '0')
}
const download = async (page: Page, name: string, path: string) => {
  const wait = page.waitForEvent('download')
  await button(page, 'Download ' + name).click()
  await (await wait).saveAs(path)
  return readFile(path)
}
const saved = async (page: Page) =>
  expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
const hash = (page: Page) =>
  canvas(page).evaluate((el) => {
    const c = el as HTMLCanvasElement
    const rgba = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let key = 2166136261
    for (let i = 0; i < rgba.length; i++) key = Math.imul(key ^ rgba[i]!, 16777619)
    return key >>> 0
  })
test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await button(page, 'Patterns').click()
  await expect(page.getByRole('group', { name: 'Gradient types' }).getByRole('button')).toHaveCount(
    9,
  )
})
test('pattern gallery exports exact PNGs and editable SVG at three aspect ratios', async ({
  page,
}, info) => {
  test.setTimeout(240000)
  const desktop = info.project.name === 'desktop'
  const list: readonly Pattern[] = desktop ? patterns : ['Rings', 'Balls']
  const reports = []
  for (const kind of list) {
    await go(page, kind)
    const t = patternsByName[kind].moving ? 1650 : 0
    if (t) await input(page, 'Timeline').fill(String(t))
    else await expect(input(page, 'Timeline')).toHaveCount(0)
    for (const [mode, width, height, id] of [
      ['1:1', 1080, 1080, 'square'],
      ['9:16', 1080, 1920, 'portrait'],
      ['16:9', 1920, 1080, 'wide'],
    ] as const) {
      if (!desktop && id !== 'square') continue
      await input(page, 'Frame ratio').selectOption(mode)
      await expect(canvas(page)).toHaveJSProperty('width', width)
      await expect(canvas(page)).toHaveJSProperty('height', height)
      await expect(canvas(page)).toHaveAttribute('data-ms', String(t))
      await button(page, 'Export').click()
      const base = kind + '-' + id
      const png = await download(page, 'PNG', info.outputPath(base + '.png'))
      const svg = await download(page, 'SVG', info.outputPath(base + '.svg'))
      const json: unknown = JSON.parse(
        (await download(page, 'JSON', info.outputPath(base + '.json'))).toString(),
      )
      expect(json).toMatchObject({
        version: 4,
        gradient: { kind },
        frame: { mode, width, height },
        pattern: { frameMs: t },
      })
      const stats = await page.evaluate(
        async ({ url, vector }) => {
          const studio = document.querySelector<HTMLCanvasElement>('.canvas canvas')!
          const frame = document.querySelector<HTMLCanvasElement>('dialog canvas')!
          const ctx = studio.getContext('2d')!
          const w = studio.width,
            h = studio.height
          const orig = ctx.getImageData(0, 0, w, h).data
          const c = document.createElement('canvas')
          c.width = w
          c.height = h
          const g = c.getContext('2d', { willReadFrequently: true })!
          const pixels = async (src: string) => {
            const img = new Image()
            img.src = src
            await img.decode()
            if (img.naturalWidth !== w || img.naturalHeight !== h) throw Error('Wrong output size')
            g.clearRect(0, 0, w, h)
            g.drawImage(img, 0, 0)
            return g.getImageData(0, 0, w, h).data
          }
          const png = await pixels(url)
          const preview = frame.getContext('2d')!.getImageData(0, 0, w, h).data
          const xml = new DOMParser().parseFromString(vector, 'image/svg+xml')
          const shapes = xml.querySelectorAll('#artwork > :is(rect,path,circle)').length
          if (xml.querySelector('parsererror,script,image,foreignObject') || !shapes)
            throw Error('Expected editable SVG')
          const image = URL.createObjectURL(new Blob([vector], { type: 'image/svg+xml' }))
          const svg = await pixels(image)
          URL.revokeObjectURL(image)
          let difference = 0,
            missing = 0,
            vectorError = 0
          for (let i = 0; i < orig.length; i++) {
            if (orig[i] !== png[i] || orig[i] !== preview[i]) difference++
            if (i % 4 === 3) {
              if (orig[i] !== 255 || svg[i] !== 255) missing++
            } else vectorError += Math.abs(orig[i]! - svg[i]!)
          }
          return {
            difference,
            missing,
            shapes,
            svgMeanAbsError: +(vectorError / (w * h * 3)).toFixed(4),
            css: document.querySelector<HTMLTextAreaElement>('#css-output')!.value.includes(url),
          }
        },
        { url: 'data:image/png;base64,' + png.toString('base64'), vector: svg.toString() },
      )
      reports.push({ kind, mode, width, height, ms: t, ...stats })
      await writeFile(info.outputPath('results.json'), JSON.stringify(reports, null, 2) + '\n')
      expect(stats, base).toMatchObject({ difference: 0, missing: 0, css: true })
      expect(stats.svgMeanAbsError, base).toBeLessThan(2)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
  }
})

test('each pattern saves and reopens at control limits with the same pixels', async ({
  page,
}, info) => {
  test.setTimeout(170000)
  const list: readonly Pattern[] =
    info.project.name === 'desktop' ? patterns : ['Blocks', 'Stripes']
  const records = []
  for (const kind of list) {
    await go(page, kind)
    await input(page, 'Frame ratio').selectOption('1:1')
    if (patternsByName[kind].moving) await input(page, 'Timeline').fill('2438')
    const bounds = []
    for (const ctrl of patternsByName[kind].controls) {
      const field = input(page, ctrl.label)
      if (ctrl.options) {
        await field.selectOption(String(ctrl.max))
        await expect(field).toHaveValue(String(ctrl.max))
      } else {
        const slider = input(page, ctrl.label + ' slider')
        await slider.press('Home')
        await expect(field).toHaveValue(String(ctrl.min))
        await slider.press('End')
        await expect(field).toHaveValue(String(ctrl.max))
      }
      bounds.push([ctrl.key, ctrl.min, ctrl.max])
    }
    if (hasOrigin(kind)) {
      for (const axis of ['X', 'Y']) {
        const slider = input(page, 'Origin ' + axis + ' slider')
        await slider.press('Home')
        await expect(input(page, 'Origin ' + axis)).toHaveValue('0')
        await slider.press('End')
        await expect(input(page, 'Origin ' + axis)).toHaveValue('100')
      }
      await page.getByRole('button', { name: /Gradient origin/ }).press('Shift+ArrowLeft')
      await expect(input(page, 'Origin X')).toHaveValue('90')
    }
    await saved(page)
    const before = await hash(page)
    const title = kind + ' study'
    await button(page, 'Save project').click()
    await input(page, 'Project name').fill(title)
    await button(page, 'Save to collection').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.reload()
    await expect(button(page, kind)).toHaveAttribute('aria-pressed', 'true')
    await expect(canvas(page)).toHaveAttribute(
      'data-ms',
      patternsByName[kind].moving ? '2438' : '0',
    )
    const after = await hash(page)
    expect(after, kind).toBe(before)
    await button(page, 'Linear').click()
    await saved(page)
    if (await button(page, 'Open navigation').isVisible())
      await button(page, 'Open navigation').click()
    await button(page, 'Saved').click()
    await button(page, 'Open ' + title).click()
    await button(page, 'Open in Studio').click()
    await expect(canvas(page)).toHaveAttribute(
      'data-ms',
      patternsByName[kind].moving ? '2438' : '0',
    )
    const reopened = await hash(page)
    expect(reopened, kind).toBe(before)
    if (hasOrigin(kind)) {
      await expect(input(page, 'Origin X')).toHaveValue('90')
      await expect(input(page, 'Origin Y')).toHaveValue('100')
    }
    records.push({ kind, bounds, before, after, reopened })
    await writeFile(info.outputPath('restore.json'), JSON.stringify(records, null, 2) + '\n')
  }
})
test('pattern views, motion and static choices stay usable without WebGL2', async ({
  page,
}, info) => {
  await page.addInitScript(`{
 const get=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...opts){
   return type==='webgl2'?null:get.call(this,type,...opts)
 }
 }`)
  await page.reload()
  await button(page, 'Patterns').click()
  const capture = async (name: string) => {
    await page.evaluate(async () => {
      await document.fonts.ready
      const panel = document.querySelector('.inspector-scroll:not([hidden])')
      if (panel) panel.scrollTop = 0
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    })
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true)
    await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' })
  }
  await go(page, 'Columns')
  await saved(page)
  await capture('studio')
  await page.getByRole('switch', { name: 'Dark theme' }).click()
  await go(page, 'Balls')
  await expect(input(page, 'Timeline')).toHaveCount(0)
  await capture('dark')
  await page.getByRole('switch', { name: 'Dark theme' }).click()
  await go(page, 'Rings')
  await input(page, 'Playback speed').selectOption('150')
  await button(page, 'Play animation').click()
  await expect
    .poll(async () => Number(await canvas(page).getAttribute('data-ms')))
    .toBeGreaterThan(0)
  await button(page, 'Pause animation').click()
  await input(page, 'Timeline').fill('1200')
  await capture('origin')
  await button(page, 'Fullscreen').click()
  await expect(page.locator('dialog canvas')).toHaveAttribute('data-ms', '1200')
  await capture('fullscreen')
  await page.keyboard.press('Escape')
  await button(page, 'Export').click()
  await expect(button(page, 'Download SVG')).toBeVisible()
  await capture('export')
  await page.keyboard.press('Escape')
  await button(page, 'Fields').click()
  await button(page, 'Flow').click()
  await expect(page.getByRole('alert')).toContainText('WebGL2 unavailable')
  await button(page, 'Patterns').click()
  await go(page, 'Pixel')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(button(page, 'Play animation')).toBeEnabled()
})

test('shared geometry survives editing, playback and a change in preview quality', async ({
  page,
  browser,
}) => {
  await go(page, 'Rings')
  await input(page, 'Frame ratio').selectOption('1:1')
  await input(page, 'Origin X slider').fill('22')
  await input(page, 'Origin Y slider').fill('71')
  await input(page, 'Timeline').fill('981')
  await input(page, 'Preview resolution').selectOption('50%')
  const key = await hash(page)
  await button(page, 'Play animation').click()
  await expect.poll(async () => Number(await canvas(page).getAttribute('data-ms'))).not.toEqual(981)
  await button(page, 'Pause animation').click()
  await input(page, 'Timeline').fill('981')
  await input(page, 'Preview resolution').selectOption('100%')
  expect(await hash(page)).toEqual(key)
  await button(page, 'Share design').click()
  const link = input(page, 'Design link')
  await expect(link).toHaveValue(/^http.*#cf1\./)
  const clean = await browser.newPage({ viewport: page.viewportSize() })
  try {
    await clean.goto(await link.inputValue())
    await expect(canvas(clean)).toHaveAttribute('data-ms', '981')
    await expect(input(clean, 'Origin X')).toHaveValue('22')
    await expect(input(clean, 'Origin Y')).toHaveValue('71')
    expect(await hash(clean)).toBe(key)
  } finally {
    await clean.close()
  }
})

test('save a pattern and decode its thumbnail even when idle callbacks are delayed', async ({
  page,
}) => {
  await go(page, 'Blocks')
  await input(page, 'Frame ratio').selectOption('9:16')
  await saved(page)
  await page.evaluate(() => {
    // Model a browser that is too busy to deliver the asynchronous PNG callback.
    HTMLCanvasElement.prototype.toBlob = () => {}
  })
  await button(page, 'Save project').click()
  await input(page, 'Project name').fill('Portrait stack')
  await button(page, 'Save to collection').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  if (await button(page, 'Open navigation').isVisible())
    await button(page, 'Open navigation').click()
  await button(page, 'Saved').click()
  await expect(button(page, 'Open Portrait stack')).toBeVisible()
  const preview = page.locator('.saved-cover img')
  await expect(preview).toHaveJSProperty('naturalWidth', 225)
  await expect(preview).toHaveJSProperty('naturalHeight', 400)
})
