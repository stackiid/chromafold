import { expect, test, type Page } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

// Independent fixed documents make changing render/serialization code observable.
function fixture(kind: string) {
  return {
    version: 1,
    id: 'chromafold-fixture-' + kind.toLowerCase(),
    name: 'Solstice',
    seed: 25,
    frame: { width: 1080, height: 1080 },
    layers: [{ type: 'gradient', ref: 'paint' }],
    gradient: {
      id: 'paint',
      kind,
      angle: kind === 'Linear' ? 127 : 90,
      origin: { x: 0.3, y: 0.4 },
      stops: [
        { id: 'start', colour: '#FFDB89', position: 0 },
        { id: 'middle', colour: '#FB5278', position: 0.5 },
        { id: 'end', colour: '#4533CA', position: 1 },
      ],
    },
  }
}
function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}
async function importJSON(page: Page, source: Buffer) {
  await page.goto('./')
  await button(page, 'Import JSON').click()
  await page
    .getByLabel('Choose JSON file')
    .setInputFiles({ name: 'design.json', mimeType: 'application/json', buffer: source })
  await button(page, 'Import design').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function download(page: Page, action: string, path: string) {
  const result = page.waitForEvent('download')
  await button(page, action).click()
  await (await result).saveAs(path)
  return readFile(path)
}
async function paintCSS(blank: Page, css: string, width: number, height: number) {
  await blank.setViewportSize({ width, height })
  await blank.setContent(
    '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body {margin:0} main {width:100vw;height:100vh;' +
      css +
      '}</style></head><body><main></main></body></html>',
  )
  await expect(blank.locator('main')).toBeVisible()
  await expect(blank.locator('main')).toHaveCSS('background-image', /gradient/)
  return (await blank.screenshot()).toString('base64')
}
async function pixels(page: Page, source: string, target: string) {
  return page.evaluate(
    async ({ source, target }) => {
      async function read(url: string) {
        const image = new Image()
        image.src = 'data:image/png;base64,' + url
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(image, 0, 0)
        return {
          width: canvas.width,
          height: canvas.height,
          pixels: ctx.getImageData(0, 0, canvas.width, canvas.height).data,
        }
      }
      const [a, b] = await Promise.all([read(source), read(target)])
      if (a.width !== b.width || a.height !== b.height)
        throw new Error([a.width, a.height, b.width, b.height].join(' vs '))
      let max = 0,
        count = 0
      // Check a grid inside each raster, plus edges and both sides of the conic seam.
      for (let y = 7; y < a.height; y += 19) {
        for (let x = 11; x < a.width; x += 23) {
          const off = (y * a.width + x) * 4
          for (let i = off; i < off + 4; i++)
            max = Math.max(max, Math.abs(a.pixels[i]! - b.pixels[i]!))
          count++
        }
      }
      function rgb(x: number, y: number) {
        const index = (y * a.width + x) * 4
        return [...a.pixels.slice(index, index + 3)]
      }
      return {
        width: a.width,
        height: a.height,
        max,
        count,
        first: rgb(0, 0),
        middle: rgb(540, 540),
        last: rgb(1079, 1079),
        origin: rgb(324, 432),
        far: rgb(1079, 1079),
        seamStart: rgb(1000, 433),
        seamEnd: rgb(1000, 431),
      }
    },
    { source, target },
  )
}
function near(values: number[], reference: number[]) {
  expect(values.length).toBe(3)
  values.forEach((n, i) => expect(Math.abs(n - reference[i]!)).toBeLessThanOrEqual(2))
}

test.describe('Fixed exports', () => {
  for (const kind of ['Linear', 'Radial', 'Conic']) {
    test(
      kind + ' CSS matches both canvases and downloaded JSON reopens',
      async ({ page, context, browser }, info) => {
        const design = fixture(kind)
        const slug = kind.toLowerCase()
        await importJSON(page, Buffer.from(JSON.stringify(design)))
        await expect(button(page, kind)).toHaveAttribute('aria-pressed', 'true')
        await expect(page.getByLabel('Stop 2 hex')).toHaveValue('#FB5278')
        await button(page, 'Undo').click()
        await expect(page.getByLabel('Stop 2 hex')).toHaveValue('#FF687E')
        await button(page, 'Redo').click()
        const preview = await page.locator('.canvas canvas').evaluate((el: HTMLCanvasElement) => ({
          width: el.width,
          height: el.height,
          png: el.toDataURL().split(',')[1]!,
        }))
        await context.grantPermissions(['clipboard-write', 'clipboard-read'])
        await button(page, 'Copy CSS').click()
        await expect(button(page, 'CSS copied')).toBeVisible()
        const css = await page.evaluate(() => navigator.clipboard.readText())
        expect(css).toContain('background-image: ' + slug + '-gradient(')
        await writeFile(
          info.outputPath(slug + '.css'),
          '.solstice-' + slug + ' {\n  ' + css + '\n}\n',
        )
        await button(page, 'Export').click()
        await expect(page.getByLabel('CSS', { exact: true })).toHaveValue(css)
        const png = await download(page, 'Download PNG', info.outputPath(slug + '.png'))
        const json = await download(page, 'Download JSON', info.outputPath(slug + '.json'))
        expect(JSON.parse(json.toString())).toMatchObject({ ...design, version: 2 })
        const blank = await browser.newPage({ deviceScaleFactor: 1, isMobile: false })
        const square = await pixels(
          blank,
          png.toString('base64'),
          await paintCSS(blank, css, 1080, 1080),
        )
        expect(square).toMatchObject({ width: 1080, height: 1080 })
        expect(square.max).toBeLessThanOrEqual(3)
        expect(square.count).toBeGreaterThan(2400)
        const a = [255, 219, 137],
          b = [251, 82, 120],
          c = [69, 51, 202]
        if (kind === 'Linear') {
          near(square.first, a)
          near(square.middle, b)
          near(square.last, c)
        }
        if (kind === 'Radial') {
          near(square.origin, a)
          near(square.far, c)
        }
        if (kind === 'Conic') {
          near(square.seamStart, a)
          near(square.seamEnd, c)
        }
        const live = await pixels(
          blank,
          preview.png,
          await paintCSS(blank, css, preview.width, preview.height),
        )
        expect(live.max).toBeLessThanOrEqual(3)
        await blank.close()
        const fresh = await context.newPage()
        await importJSON(fresh, json)
        await expect(button(fresh, kind)).toHaveAttribute('aria-pressed', 'true')
        await button(fresh, 'Export').click()
        await expect(fresh.getByLabel('CSS', { exact: true })).toHaveValue(css)
        const reopened = await download(
          fresh,
          'Download PNG',
          info.outputPath('reopened-' + slug + '.png'),
        )
        expect(reopened.equals(png)).toBe(true)
        await fresh.close()
        await writeFile(
          info.outputPath('comparison.json'),
          JSON.stringify(
            {
              square,
              live: { width: live.width, height: live.height, max: live.max, count: live.count },
            },
            null,
            2,
          ),
        )
      },
    )
  }
})
