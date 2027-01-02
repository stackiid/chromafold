import { expect, test, type Page } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { materials, recipes, type Material } from '../../src/materials/settings'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const input = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const canvas = (page: Page) => page.locator('.canvas canvas')
const go = async (page: Page, kind: Material) => {
  await button(page, kind).click()
  await button(page, 'Apply ' + recipes[kind].title).click()
  await expect(canvas(page)).toHaveAttribute('data-style', kind)
  await expect(canvas(page)).toHaveAttribute('data-ms', '0')
}
const saved = async (page: Page) =>
  expect(page.getByText('Draft saved', { exact: true })).toBeAttached()
const download = async (page: Page, name: string, path: string) => {
  const wait = page.waitForEvent('download')
  await button(page, 'Download ' + name).click()
  await (await wait).saveAs(path)
  return readFile(path)
}
async function pixels(page: Page, side = 0) {
  return canvas(page).evaluate((el, side) => {
    const live = el as HTMLCanvasElement
    const c = document.createElement('canvas')
    c.width = side || live.width
    c.height = side || live.height
    const g = c.getContext('2d')!
    g.drawImage(live, 0, 0, c.width, c.height)
    const rgba = g.getImageData(0, 0, c.width, c.height).data
    let key = 2166136261
    for (const n of rgba) key = Math.imul(key ^ n, 16777619)
    return { hash: key >>> 0, png: side === 400 ? c.toDataURL().split(',')[1]! : '' }
  }, side)
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await button(page, 'Materials').click()
  await expect(page.getByRole('group', { name: 'Gradient types' }).getByRole('button')).toHaveCount(
    6,
  )
})

const pairs: Record<Material, [string, number][]> = {
  Silk: [
    ['Depth', 12],
    ['Light angle', 128],
  ],
  Watercolors: [
    ['Wetness', 98],
    ['Dry edges', 0],
  ],
  Prism: [
    ['Strips', 4],
    ['Blend', 0],
  ],
  Lines: [
    ['Taper', 0],
    ['Curl', 100],
  ],
  Glow: [
    ['Edge glow', 0],
    ['Diffusion', 100],
  ],
  Glassy: [
    ['Frost', 100],
    ['Refraction', 0],
  ],
}
test('material controls change pixels and undo restores each frame', async ({ page }, info) => {
  test.setTimeout(180000)
  const list: readonly Material[] = info.project.name === 'desktop' ? materials : ['Glow', 'Prism']
  const report = []
  for (const kind of list) {
    await go(page, kind)
    await input(page, 'Frame ratio').selectOption('1:1')
    const before = await pixels(page)
    await writeFile(
      info.outputPath(kind + '-start.png'),
      Buffer.from((await pixels(page, 400)).png, 'base64'),
    )
    for (const [i, [label, value]] of pairs[kind].entries()) {
      const original = Number(await input(page, label).inputValue())
      await input(page, label + ' slider').fill(String(value))
      await expect(input(page, label)).toHaveValue(String(value))
      const after = await pixels(page)
      expect(after.hash, kind + ' ' + label).not.toEqual(before.hash)
      await writeFile(
        info.outputPath(kind + '-' + (i + 1) + '.png'),
        Buffer.from((await pixels(page, 400)).png, 'base64'),
      )
      await button(page, 'Undo').click()
      await expect(input(page, label)).toHaveValue(String(original))
      const undo = await pixels(page)
      expect(undo.hash).toEqual(before.hash)
      report.push({
        kind,
        label,
        original,
        value,
        before: before.hash,
        after: after.hash,
        undo: undo.hash,
      })
    }
  }
  await writeFile(info.outputPath('controls.json'), JSON.stringify(report, null, 2) + '\n')
})

test('material exports match the full size canvas and CSS', async ({ page }, info) => {
  test.setTimeout(200000)
  const results = []
  const list: readonly Material[] =
    info.project.name === 'desktop' ? materials : ['Glassy', 'Prism']
  for (const kind of list) {
    await go(page, kind)
    const ms = recipes[kind].moving ? 1650 : 0
    if (ms) await input(page, 'Timeline').fill(String(ms))
    else await expect(input(page, 'Timeline')).toHaveCount(0)
    await input(page, 'Frame ratio').selectOption('1:1')
    await expect(canvas(page)).toHaveAttribute('data-ms', String(ms))
    await button(page, 'Export').click()
    const json: unknown = JSON.parse(
      (await download(page, 'JSON', info.outputPath(kind + '.json'))).toString(),
    )
    expect(json).toMatchObject({
      version: 5,
      seed: recipes[kind].seed,
      gradient: { kind },
      material: { frameMs: ms },
    })
    const png = await download(page, 'PNG', info.outputPath(kind + '.png'))
    if (kind === 'Prism') {
      const vector = await download(page, 'SVG', info.outputPath(kind + '.svg'))
      expect(vector.toString()).toContain('<g id="artwork">')
      expect(vector.toString()).not.toMatch(/<image|<script|NaN|undefined|Infinity/)
    } else await expect(button(page, 'Download SVG')).toHaveCount(0)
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

test('material views and handles work in Studio', async ({ page }, info) => {
  test.setTimeout(90000)
  const capture = async (name: string, layer = false) => {
    await saved(page)
    await page.evaluate(async (layer) => {
      await document.fonts.ready
      const panel = document.querySelector('.inspector-scroll:not([hidden])')
      if (panel) panel.scrollTop = 0
      if (layer && panel) {
        const stack = document.querySelector('.material-stack')!
        panel.scrollTop = stack.getBoundingClientRect().top - panel.getBoundingClientRect().top - 4
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    }, layer)
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true)
    await page.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' })
  }
  await go(page, 'Silk')
  await capture('studio')
  await page.getByRole('switch', { name: 'Dark theme' }).click()
  await go(page, 'Glassy')
  await capture('dark')
  await page.getByRole('switch', { name: 'Dark theme' }).click()
  for (const [kind, item, grip, x] of [
    ['Lines', 'path', 'Path 3 Handle 1', 'Handle 1 X'],
    ['Glow', 'shape', 'Shape 3 centre', 'Centre X'],
  ] as const) {
    await go(page, kind)
    if (kind === 'Lines') {
      await input(page, 'Tube text').fill('CHROMA')
      await input(page, 'Tube text').press('Enter')
    }
    await capture(item, true)
    const start = Number(await input(page, x).inputValue())
    await button(page, grip).press('Shift+ArrowRight')
    await expect(input(page, x)).toHaveValue(String(start + 10))
    await button(page, 'Undo').click()
    await expect(input(page, x)).toHaveValue(String(start))
    await button(page, 'Add ' + item).click()
    await expect(button(page, 'Add ' + item)).toBeDisabled()
    if (kind === 'Glow') await input(page, 'Shape type').selectOption('3')
    for (let i = 0; i < 3; i++) await button(page, 'Remove ' + item).click()
    await expect(button(page, 'Remove ' + item)).toBeDisabled()
  }
  await go(page, 'Prism')
  await button(page, 'Export').click()
  await expect(button(page, 'Download SVG')).toBeVisible()
  await page.screenshot({ path: info.outputPath('export.png') })
})
test('saved seed and layer order survive reload and reopening', async ({ page }, info) => {
  test.setTimeout(150000)
  const report = []
  const list: readonly Material[] =
    info.project.name === 'desktop' ? ['Watercolors', 'Lines', 'Glow'] : ['Watercolors', 'Glow']
  for (const kind of list) {
    await button(page, 'Materials').click()
    await go(page, kind)
    await input(page, 'Frame ratio').selectOption('1:1')
    const start = await pixels(page)
    const rows = page.locator('.layer-order button')
    const first = kind === 'Lines' ? 'Path ' : 'Shape '
    const order = kind === 'Watercolors' ? [] : [1, 3, 2].map((n) => first + n)
    if (kind === 'Watercolors') {
      await input(page, 'Paint seed').fill('367134')
      await input(page, 'Paint seed').press('Enter')
      await expect(input(page, 'Paint seed')).toHaveValue('367134')
    } else {
      if (kind === 'Lines') {
        await input(page, 'Tube text').fill('thread 08')
        await input(page, 'Tube text').press('Enter')
        expect((await pixels(page)).hash).not.toBe(start.hash)
      }
      const top = await pixels(page)
      await button(page, 'Move backward').click()
      await expect(rows).toHaveText(order)
      expect((await pixels(page)).hash).not.toBe(top.hash)
      await button(page, 'Move forward').click()
      expect((await pixels(page)).hash).toBe(top.hash)
      await button(page, 'Move backward').click()
    }
    await saved(page)
    const before = (await pixels(page)).hash
    expect(before).not.toBe(start.hash)
    const title = kind + ' revision'
    await button(page, 'Save project').click()
    await input(page, 'Project name').fill(title)
    await button(page, 'Save to collection').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.reload()
    await expect(canvas(page)).toHaveAttribute('data-style', kind)
    const after = (await pixels(page)).hash
    expect(after).toBe(before)
    if (order.length) await expect(rows).toHaveText(order)
    await button(page, 'Linear').click()
    await saved(page)
    if (await button(page, 'Open navigation').isVisible())
      await button(page, 'Open navigation').click()
    await button(page, 'Saved').click()
    await button(page, 'Open ' + title).click()
    await button(page, 'Open in Studio').click()
    await expect(canvas(page)).toHaveAttribute('data-style', kind)
    const reopened = (await pixels(page)).hash
    expect(reopened).toBe(before)
    if (kind === 'Watercolors') await expect(input(page, 'Paint seed')).toHaveValue('367134')
    else await expect(rows).toHaveText(order)
    await button(page, 'Export').click()
    const png = await download(page, 'PNG', info.outputPath(kind + '-edit.png'))
    const json: unknown = JSON.parse(
      (await download(page, 'JSON', info.outputPath(kind + '-edit.json'))).toString(),
    )
    expect(json).toMatchObject(
      kind === 'Watercolors'
        ? { seed: 367134 }
        : {
            material: {
              layers: [
                { id: 1 },
                kind === 'Lines' ? { id: 3, text: 'THREAD 08' } : { id: 3 },
                { id: 2 },
              ],
            },
          },
    )
    const exact = await canvas(page).evaluate(
      (el) => (el as HTMLCanvasElement).toDataURL().split(',')[1],
    )
    expect(png.equals(Buffer.from(exact!, 'base64'))).toBe(true)
    await page.keyboard.press('Escape')
    report.push({
      kind,
      before,
      after,
      reopened,
      order,
      seed: kind === 'Watercolors' ? 367134 : recipes[kind].seed,
      exportMatches: true,
    })
    await writeFile(info.outputPath('restore.json'), JSON.stringify(report, null, 2) + '\n')
  }
})

test('repeated style switches reuse GPU resources without stale frames', async ({ page }, info) => {
  test.setTimeout(140000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(`{
   const gl=WebGL2RenderingContext.prototype
   const calls={contexts:0,createProgram:0,createShader:0,deleteShader:0,createTexture:0,createBuffer:0,createFramebuffer:0,losses:0}
   const seen=new WeakSet()
   const get=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(...args){
     const ctx=get.apply(this,args)
     if(args[0]==='webgl2'&&ctx&&!seen.has(ctx)){
       calls.contexts++;seen.add(ctx)
       this.addEventListener('webglcontextlost',()=>calls.losses++)
     }
     return ctx
   }
   for(const key of Object.keys(calls)){
     if(!gl[key])continue
     const original=gl[key]
     gl[key]=function(...args){calls[key]++;return original.apply(this,args)}
   }
   window.gpuCounts=calls
 }`)
  await page.reload()
  await button(page, 'Materials').click()
  const rounds = info.project.name === 'desktop' ? 5 : 2
  const results = await page.evaluate(
    async ({ kinds, rounds }) => {
      const records = []
      const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.style-grid button'))
      const c = document.createElement('canvas')
      c.width = 80
      c.height = 56
      const ctx = c.getContext('2d', { willReadFrequently: true })!
      for (let pass = 1; pass <= rounds; pass++) {
        const images: Record<string, number> = {}
        for (const kind of kinds) {
          buttons.find((b) => b.textContent === kind)!.click()
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          const live = document.querySelector<HTMLCanvasElement>('.canvas canvas')!
          if (live.dataset.style !== kind || live.style.visibility === 'hidden')
            throw Error('Stale frame ' + kind)
          ctx.drawImage(live, 0, 0, c.width, c.height)
          let hash = 2166136261
          for (const n of ctx.getImageData(0, 0, c.width, c.height).data)
            hash = Math.imul(hash ^ n, 16777619)
          images[kind] = hash >>> 0
          if (kind !== 'Prism' && live.getContext('webgl2')!.getError() !== 0)
            throw Error('Graphics error ' + kind)
        }
        const counts = {
          ...(window as Window & typeof globalThis & { gpuCounts: Record<string, number> })
            .gpuCounts,
        }
        records.push({ pass, images, counts })
      }
      return records
    },
    { kinds: materials, rounds },
  )
  await writeFile(info.outputPath('stress.json'), JSON.stringify(results, null, 2) + '\n')
  expect(new Set(Object.values(results[0]!.images)).size).toBe(6)
  for (const r of results) {
    expect(r.images).toEqual(results[0]!.images)
    expect(r.counts).toEqual(results[0]!.counts)
    expect(r.counts).toMatchObject({
      contexts: 1,
      createProgram: 5,
      createShader: 10,
      deleteShader: 10,
      losses: 0,
    })
  }
  expect(errors).toEqual([])
})
test('limited devices reduce live work and still export full frames', async ({ page }, info) => {
  test.setTimeout(90000)
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 }),
  )
  await page.reload()
  await button(page, 'Materials').click()
  await go(page, 'Glassy')
  await input(page, 'Frame ratio').selectOption('16:9')
  await input(page, 'Refraction slider').fill('100')
  await input(page, 'Tile shape').selectOption('2')
  await button(page, 'Play animation').click()
  await expect
    .poll(async () => Number(await canvas(page).getAttribute('data-ms')))
    .toBeGreaterThan(0)
  const live = await canvas(page).evaluate((el) => (el as HTMLCanvasElement).width)
  expect(live).toBeLessThanOrEqual(460)
  await button(page, 'Pause animation').click()
  await expect(canvas(page)).toHaveJSProperty('width', 1920)
  await input(page, 'Timeline').fill('2670')
  await button(page, 'Export').click()
  const png = await download(page, 'PNG', info.outputPath('Glassy-wide.png'))
  expect(png.readUInt32BE(16)).toBe(1920)
  expect(png.readUInt32BE(20)).toBe(1080)
  const exact = await canvas(page).evaluate(
    (el) => (el as HTMLCanvasElement).toDataURL().split(',')[1],
  )
  expect(png.equals(Buffer.from(exact!, 'base64'))).toBe(true)
  await writeFile(
    info.outputPath('quality.json'),
    JSON.stringify(
      { cores: 2, live, paused: 1920, exportWidth: 1920, exportHeight: 1080, ms: 2670 },
      null,
      2,
    ) + '\n',
  )
})

test('Prism remains available after a WebGL2 error', async ({ page }) => {
  await page.addInitScript(`{
 const get=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...opts){
   return type==='webgl2'?null:get.call(this,type,...opts)
 }
 }`)
  await page.reload()
  await button(page, 'Materials').click()
  await button(page, 'Silk').click()
  await expect(page.getByRole('alert')).toContainText('WebGL2 unavailable')
  await go(page, 'Prism')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(button(page, 'Play animation')).toBeEnabled()
})
