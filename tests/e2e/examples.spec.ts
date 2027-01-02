import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { test, expect } from '@playwright/test'

test('the comparison page works directly from the extracted folder without a server', async ({
  page,
}, info) => {
  const external: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith('file:')) external.push(request.url())
  })
  await page.goto(pathToFileURL(resolve('examples/index.html')).href)
  await expect(page.getByRole('heading', { name: 'Solstice' })).toBeVisible()
  for (const type of ['linear', 'radial', 'conic']) {
    await expect(page.locator('.solstice-' + type)).toHaveCSS(
      'background-image',
      new RegExp(type + '-gradient'),
    )
    const img = page.locator('img[src="' + type + '.png"]')
    await expect(img).toHaveJSProperty('naturalWidth', 1080)
    await expect(img).toHaveJSProperty('naturalHeight', 1080)
  }
  const mesh = page.getByRole('img', { name: 'Afterglow mesh PNG' })
  await expect(mesh).toHaveJSProperty('naturalWidth', 1080)
  await expect(mesh).toHaveJSProperty('naturalHeight', 1920)
  expect(
    await page
      .locator('.afterglow-mesh')
      .evaluate((el) =>
        getComputedStyle(el).backgroundImage.startsWith('url("data:image/png;base64,'),
      ),
  ).toBe(true)
  await expect(page.getByRole('link')).toHaveCount(15)
  expect(external).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('examples.png'), fullPage: true })
})

test('all seven field downloads open in the offline review sheet', async ({ page }, info) => {
  const network: string[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith('file:')) network.push(r.url())
  })
  await page.goto(pathToFileURL(resolve('examples/fields/index.html')).href)
  await expect(page.getByRole('heading', { name: 'Atmospheric fields' })).toBeVisible()
  await expect(page.locator('article img')).toHaveCount(7)
  await expect(page.locator('article a[href$=".json"]')).toHaveCount(7)
  for (const art of await page.locator('article img').all()) {
    await expect(art).toHaveJSProperty('naturalWidth', 1080)
    await expect(art).toHaveJSProperty('naturalHeight', 1080)
  }
  await expect(page.locator('video')).toHaveAttribute('src', /flow-probe\.mp4$/)
  expect(network).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('fields.png'), fullPage: true })
})

test('the local geometric sheet switches between 27 native vectors', async ({ page }) => {
  const network: string[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith('file:')) network.push(r.url())
  })
  await page.goto(pathToFileURL(resolve('examples/patterns/index.html')).href)
  await expect(page.locator('article img')).toHaveCount(9)
  for (const [name, w, h] of [
    ['1:1', 1080, 1080],
    ['9:16', 1080, 1920],
    ['16:9', 1920, 1080],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    for (const img of await page.locator('article img').all()) {
      await expect(img).toHaveJSProperty('naturalWidth', w)
      await expect(img).toHaveJSProperty('naturalHeight', h)
    }
    await expect(page.getByRole('link', { name: 'SVG ' + name, exact: true })).toHaveCount(9)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  expect(network).toEqual([])
})
