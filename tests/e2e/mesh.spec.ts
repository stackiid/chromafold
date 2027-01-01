import { readFile, writeFile } from 'node:fs/promises'
import { expect, test, type Page, type Locator } from '@playwright/test'
import type { Design } from '../../src/editor/design'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
async function openPalette(page: Page) {
  const menu = button(page, 'Open navigation')
  if (await menu.isVisible()) await menu.click()
  await button(page, 'Palette').click()
}
async function drag(page: Page, control: Locator, surface: Locator, x: number, y: number) {
  const rect = (await surface.boundingBox())!
  await control.hover()
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * x, rect.y + rect.height * y, { steps: 8 })
  await page.mouse.up()
}
function canvas(page: Page) {
  return page.locator('.canvas canvas')
}
async function fingerprint(page: Page) {
  return canvas(page).evaluate((c: HTMLCanvasElement) => {
    const p = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let hash = 7
    for (let i = 0; i < p.length; i += 149) hash = Math.imul(hash, 31) + p[i]!
    return hash | 0
  })
}
async function ready(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}
test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await button(page, 'Mesh').click()
  await ready(page)
})
test('anchor and divider edit separate properties and gestures undo once', async ({ page }) => {
  const handle = button(page, 'Mesh anchor 1')
  const cut = page.getByRole('slider', { name: 'Balance divider 1' })
  const initial = await fingerprint(page)
  await drag(page, handle, page.locator('.art-frame'), 0.38, 0.31)
  await expect(field(page, 'Anchor X')).toHaveValue('38')
  await expect(field(page, 'Anchor Y')).toHaveValue('31')
  await expect(cut).toHaveAttribute('aria-valuenow', '25')
  const moved = await fingerprint(page)
  expect(moved).not.toBe(initial)
  await drag(page, cut, page.locator('.bands'), 0.37, 0.5)
  await expect(cut).toHaveAttribute('aria-valuenow', '37')
  await expect(cut).toHaveAttribute('aria-valuetext', '37% and 13%')
  await expect(field(page, 'Anchor X')).toHaveValue('38')
  expect(await fingerprint(page)).not.toBe(moved)
  await button(page, 'Undo').click()
  expect(await fingerprint(page)).toBe(moved)
  await button(page, 'Undo').click()
  expect(await fingerprint(page)).toBe(initial)
  await handle.press('Shift+ArrowRight')
  await expect(field(page, 'Anchor X')).toHaveValue('30')
  await cut.press('ArrowRight')
  await expect(cut).toHaveAttribute('aria-valuenow', '26')
  await button(page, 'Reset mesh').click()
  expect(await fingerprint(page)).toBe(initial)
})
test('apply a family-filtered colour, reorder from the keyboard, undo, and preserve styles', async ({
  page,
}) => {
  await button(page, 'Mesh anchor 3').click()
  await openPalette(page)
  const results = page.locator('.swatch-card')
  await expect(results).toHaveCount(126)
  await expect(field(page, 'Target colour stop')).toHaveValue('stop-3')
  await button(page, 'Teal').click()
  await expect(results).toHaveCount(14)
  await field(page, 'Sort colours').selectOption('Hue')
  await field(page, 'Search colours').fill('berry')
  await expect(results).toHaveCount(0)
  await button(page, 'Clear filters').click()
  await button(page, 'Blue').click()
  await field(page, 'Sort colours').selectOption('Lightness')
  await field(page, 'Search colours').fill('cobalt')
  await expect(results).toHaveCount(1)
  await button(page, 'Apply Cobalt #2557DA').click()
  await expect(field(page, 'Stop 3 hex')).toHaveValue('#2557DA')
  await expect(field(page, 'Stop 2 hex')).toHaveValue('#FF687E')
  await button(page, 'Reorder stop 3').press('ArrowUp')
  await expect(field(page, 'Stop 2 hex')).toHaveValue('#2557DA')
  await page.keyboard.press('Control+z')
  await expect(field(page, 'Stop 3 hex')).toHaveValue('#2557DA')
  for (const kind of ['Conic', 'Radial', 'Linear', 'Mesh']) {
    await button(page, kind).click()
    await expect(field(page, 'Stop 3 hex')).toHaveValue('#2557DA')
  }
})
test('custom picker applies or cancels one transaction and shuffle repeats after undo', async ({
  page,
}) => {
  await button(page, 'Edit colour 2').click()
  await field(page, 'Picker hex').fill('123ABC')
  await field(page, 'Hue').press('ArrowRight')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(field(page, 'Stop 2 hex')).toHaveValue('#FF687E')
  await button(page, 'Edit colour 2').click()
  await page.locator('.sv-plane').click()
  await field(page, 'Saturation').press('ArrowLeft')
  await field(page, 'Brightness').press('ArrowUp')
  await field(page, 'Picker hex').fill('#D4BE21')
  await button(page, 'Apply colour').click()
  await expect(field(page, 'Stop 2 hex')).toHaveValue('#D4BE21')
  await button(page, 'Undo').click()
  await expect(field(page, 'Stop 2 hex')).toHaveValue('#FF687E')
  await button(page, 'Shuffle colours').click()
  const shuffled = await fingerprint(page)
  await button(page, 'Undo').click()
  await button(page, 'Shuffle colours').click()
  expect(await fingerprint(page)).toBe(shuffled)
})
test('framing, controls and theme captures', async ({ page }, info) => {
  async function capture(id: string) {
    await ready(page)
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true)
    await page.screenshot({ path: info.outputPath(id + '.png') })
  }
  await capture('mesh')
  const theme = page.getByRole('switch', { name: 'Dark theme' })
  await theme.click()
  await capture('dark')
  await theme.click()
  await button(page, 'Edit colour 2').click()
  await capture('picker')
  await button(page, 'Cancel').click()
  for (const [mode, w, h] of [
    ['1:1', 1080, 1080],
    ['4:5', 1080, 1350],
    ['16:9', 1920, 1080],
    ['9:16', 1080, 1920],
  ] as const) {
    await field(page, 'Frame ratio').selectOption(mode)
    const box = (await page.locator('.art-frame').boundingBox())!
    expect(Math.abs(box.width / box.height - w / h)).toBeLessThan(0.005)
    await expect(canvas(page)).toHaveJSProperty('width', w)
    await expect(canvas(page)).toHaveJSProperty('height', h)
    await expect(button(page, 'Mesh anchor 1')).toBeInViewport()
  }
  await capture('portrait')
  await button(page, 'Fullscreen').click()
  await expect(page.locator('dialog .mesh-anchor')).toHaveCount(0)
  await expect(page.locator('dialog canvas')).toHaveJSProperty('height', 1920)
  await page.keyboard.press('Escape')
  await openPalette(page)
  await capture('palette')
})
async function download(page: Page, action: string, file: string) {
  const wait = page.waitForEvent('download')
  await button(page, action).click()
  await (await wait).saveAs(file)
  return readFile(file)
}
test('portrait PNG matches every preview pixel and reopens from JSON without guides', async ({
  page,
}, info) => {
  await button(page, 'Orbit').click()
  await button(page, 'Mesh anchor 1').press('Shift+ArrowLeft')
  await page.getByRole('slider', { name: 'Balance divider 2' }).press('Shift+ArrowRight')
  await field(page, 'Frame ratio').selectOption('9:16')
  await page.getByRole('button', { name: /^Texture/ }).click()
  await field(page, 'Soften').fill('28')
  await field(page, 'Soften').press('Enter')
  await field(page, 'Grain').fill('4')
  await field(page, 'Grain').press('Enter')
  await ready(page)
  await expect(button(page, 'Mesh anchor 1')).toBeVisible()
  await button(page, 'Export').click()
  await expect(page.getByRole('dialog')).toContainText('1080 × 1920')
  const image = await download(page, 'Download PNG', info.outputPath('portrait.png'))
  const json = await download(page, 'Download JSON', info.outputPath('portrait.json'))
  const data = JSON.parse(json.toString()) as Design
  expect(data.frame).toEqual({ mode: '9:16', width: 1080, height: 1920 })
  expect(data.gradient).toMatchObject({ kind: 'Mesh', grain: 4, softness: 28 })
  expect(data.gradient.mesh.map((p) => p.weight)).toEqual([25, 35, 15, 25])
  expect(data.gradient.mesh[0]?.x).toBe(0.38)
  const result = await page.evaluate(async (base64) => {
    const url = 'data:image/png;base64,' + base64
    const css = document.querySelector<HTMLTextAreaElement>('#css-output')!.value
    const img = new Image()
    img.src = url
    await img.decode()
    const c = document.createElement('canvas')
    const w = (c.width = img.naturalWidth),
      h = (c.height = img.naturalHeight)
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const rgba = ctx.getImageData(0, 0, w, h).data
    const differences = ['.canvas canvas', 'dialog canvas'].map((selector) => {
      const ref = document
        .querySelector<HTMLCanvasElement>(selector)!
        .getContext('2d')!
        .getImageData(0, 0, w, h).data
      let diffs = 0
      for (let i = 0; i < rgba.length; i++) if (rgba[i] !== ref[i]) diffs++
      return diffs
    })
    return {
      width: w,
      height: h,
      differences,
      embedded: css.includes(url) && CSS.supports('background', css.slice(12, -1)),
    }
  }, image.toString('base64'))
  expect(result).toEqual({ width: 1080, height: 1920, differences: [0, 0], embedded: true })
  await writeFile(info.outputPath('report.json'), JSON.stringify(result))
  await page.reload()
  await button(page, 'Import JSON').click()
  await field(page, 'Choose JSON file').setInputFiles(info.outputPath('portrait.json'))
  await button(page, 'Import design').click()
  await expect(field(page, 'Frame ratio')).toHaveValue('9:16')
  await button(page, 'Export').click()
  expect(
    (await download(page, 'Download PNG', info.outputPath('reopened.png'))).equals(image),
  ).toBe(true)
})

test('drag a colour onto another row and undo the move', async ({ page }) => {
  const from = button(page, 'Reorder stop 2')
  const to = button(page, 'Reorder stop 3')
  await from.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await drag(page, from, to, 0.5, 0.5)
  await expect(field(page, 'Stop 3 hex')).toHaveValue('#FF687E')
  await expect(field(page, 'Stop 2 hex')).toHaveValue('#5539DD')
  await button(page, 'Undo').click()
  await expect(field(page, 'Stop 2 hex')).toHaveValue('#FF687E')
})
test('the included Afterglow JSON renders the pixels in the included portrait', async ({
  page,
}) => {
  await button(page, 'Import JSON').click()
  await field(page, 'Choose JSON file').setInputFiles('examples/mesh-portrait.json')
  await button(page, 'Import design').click()
  await ready(page)
  await expect(field(page, 'Frame ratio')).toHaveValue('9:16')
  const pixelsMatch = await canvas(page).evaluate(
    async (c: HTMLCanvasElement, png) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + png
      await img.decode()
      const temp = document.createElement('canvas')
      temp.width = img.naturalWidth
      temp.height = img.naturalHeight
      if (temp.width !== c.width || temp.height !== c.height) return false
      const ctx = temp.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const rgba = ctx.getImageData(0, 0, c.width, c.height).data
      const ref = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
      for (let i = 0; i < ref.length; i++) if (ref[i] !== rgba[i]) return false
      return true
    },
    (await readFile('examples/mesh-portrait.png')).toString('base64'),
  )
  expect(pixelsMatch).toBe(true)
})
