import { test, expect, type Page } from '@playwright/test'
import { scenes, originals, landscapes, recipes } from '../../src/materials/settings'

const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const input = (p: Page, name: string) => p.getByLabel(name, { exact: true })
const grid = (p: Page) => p.getByRole('group', { name: 'Gradient types' }).getByRole('button')
const live = (p: Page) => p.locator('.canvas canvas')
const kindLabel = (p: Page) => p.locator('.catalogue-summary strong')
const fingerprint = (p: Page) =>
  live(p).evaluate((el) => {
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.drawImage(el as HTMLCanvasElement, 0, 0, 180, 128)
    let hash = 2166136261
    for (const byte of ctx.getImageData(0, 0, 180, 128).data)
      hash = Math.imul(hash ^ byte, 16777619)
    return hash >>> 0
  })
test.beforeEach(async ({ page }) => {
  await page.goto('./')
})
test('the six categories partition 33 styles and Popular links to nine existing styles', async ({
  page,
}, info) => {
  test.setTimeout(60000)
  await expect(grid(page)).toHaveCount(33)
  const all = await grid(page).allTextContents()
  expect(new Set(all).size).toBe(33)
  const families = []
  for (const [name, count] of Object.entries({
    Basic: 4,
    Fields: 7,
    Patterns: 9,
    Materials: 6,
    Scenes: 4,
    Originals: 3,
  })) {
    await btn(page, name).click()
    await expect(grid(page)).toHaveCount(count)
    families.push(...(await grid(page).allTextContents()))
    const missing = await page.locator('.field-button .sample-frame').evaluateAll(async (nodes) => {
      const broken: string[] = []
      for (const el of nodes) {
        const img = new Image()
        img.src = getComputedStyle(el).backgroundImage.slice(5, -2)
        try {
          await img.decode()
        } catch {
          broken.push(el.parentElement!.textContent)
        }
      }
      return broken
    })
    expect(missing).toEqual([])
  }
  expect(families).toEqual(all)
  await btn(page, 'Popular').click()
  const shortcuts = await grid(page).allTextContents()
  expect(new Set(shortcuts).size).toBe(9)
  expect(shortcuts.every((x) => all.includes(x))).toBeTruthy()
  await btn(page, 'Mist').click()
  await expect(input(page, 'Stop 1 hex')).toHaveValue('#FFDEAC')
  await btn(page, 'Apply Peach valley').click()
  await expect(input(page, 'Stop 1 hex')).toHaveValue('#141A43')
  await btn(page, 'Scenes').click()
  await expect(btn(page, 'Mist')).toHaveAttribute('aria-pressed', 'true')
  const capture = async (name: string) => {
    await expect(page.getByText('Draft saved', { exact: true })).toBeAttached({ timeout: 12000 })
    await page.evaluate(async () => {
      await document.fonts.ready
      document.querySelector('.inspector-scroll:not([hidden])')!.scrollTop = 0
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
  await capture('studio')
  await btn(page, 'Popular').click()
  await capture('popular')
  await btn(page, 'All').click()
  await capture('all')
  await btn(page, 'Scenes').click()
  await btn(page, 'Skyline').click()
  await btn(page, 'Apply Blue hour city').click()
  await page.getByRole('switch', { name: 'Dark theme' }).click()
  await capture('dark')
  await page.getByRole('switch', { name: 'Dark theme' }).click()
  await btn(page, 'Originals').click()
  await btn(page, 'Slipstream').click()
  await btn(page, 'Apply Tidal silk').click()
  await capture('originals')
})
test('Surprise preserves framing and undo restores the previous artwork', async ({ page }) => {
  await input(page, 'Frame ratio').selectOption('1:1')
  await btn(page, 'Scenes').click()
  await btn(page, 'Mist').click()
  await btn(page, 'Apply Peach valley').click()
  const start = await fingerprint(page)
  await btn(page, 'Surprise me').click()
  const name = await kindLabel(page).textContent()
  expect(name).not.toBe('Mist')
  await expect(input(page, 'Frame ratio')).toHaveValue('1:1')
  expect(await fingerprint(page)).not.toBe(start)
  await btn(page, 'Undo').click()
  await expect(kindLabel(page)).toHaveText('Mist')
  expect(await fingerprint(page)).toBe(start)
  await btn(page, 'Redo').click()
  await expect(kindLabel(page)).toHaveText(name!)
})
test('seed changes and timeline edits survive reload without stale scene frames', async ({
  page,
}, info) => {
  test.setTimeout(130000)
  const list = info.project.name === 'desktop' ? landscapes : ([scenes[2], originals[2]] as const)
  const frames = new Set<number>()
  for (const kind of list) {
    await btn(page, scenes.some((k) => k === kind) ? 'Scenes' : 'Originals').click()
    await btn(page, kind).click()
    await btn(page, 'Apply ' + recipes[kind].title).click()
    await expect(live(page)).toHaveAttribute('data-style', kind)
    await input(page, 'Frame ratio').selectOption('1:1')
    const before = await fingerprint(page)
    frames.add(before)
    await input(page, 'Scene seed').fill('2179983')
    await input(page, 'Scene seed').press('Enter')
    const custom = await fingerprint(page)
    expect(custom).not.toBe(before)
    if (recipes[kind].moving) {
      await input(page, 'Timeline').fill('2730')
      expect(await fingerprint(page)).not.toBe(custom)
    } else await expect(input(page, 'Timeline')).toHaveCount(0)
    await expect(page.getByText('Draft saved', { exact: true })).toBeAttached({ timeout: 12000 })
    const edit = await fingerprint(page)
    await page.reload()
    await expect(live(page)).toHaveAttribute('data-style', kind)
    await expect(input(page, 'Scene seed')).toHaveValue('2179983')
    expect(await fingerprint(page)).toBe(edit)
    expect(
      await live(page).evaluate((el) => (el as HTMLCanvasElement).getContext('webgl2')!.getError()),
    ).toBe(0)
  }
  expect(frames.size).toBe(list.length)
})
test('Surprise stays usable on a Canvas 2D device', async ({ page }) => {
  await page.addInitScript(`{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args)}
 }`)
  await page.reload()
  for (let i = 0; i < 4; i++) {
    await btn(page, 'Surprise me').click()
    await expect(page.locator('.catalogue-summary')).toContainText('Canvas 2D')
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
})
