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
  await expect(page.getByRole('link')).toHaveCount(9)
  expect(external).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('examples.png'), fullPage: true })
})
