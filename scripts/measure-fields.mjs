// Reproducible local diagnostics. The app itself never runs this benchmark.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { cpus } from 'node:os'
const app = await createServer({ server: { host: '127.0.0.1', port: 5292, strictPort: true } })
await app.listen()
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  })
  const page = await browser.newPage({
    viewport: { width: 1200, height: 760 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  await page.goto(app.resolvedUrls.local[0])
  const render = await page.evaluate(async () => {
    const { renderScene } = await import('/src/editor/renderer.ts')
    const { fieldPreset, createDesign } = await import('/src/editor/design.ts')
    const { fields, loopMs } = await import('/src/fields/settings.ts')
    const canvas = document.createElement('canvas')
    const width = 640,
      height = 360
    const times = []
    const pixel = new Uint8Array(4)
    for (const kind of fields) {
      const design = fieldPreset(createDesign('measure', 1), kind)
      function draw(time) {
        renderScene({ design, width, height, time }).draw(canvas, true)
      }
      draw(0)
      const gl = canvas.getContext('webgl2')
      function image(time) {
        draw(time)
        const bytes = new Uint8Array(width * height * 4)
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
        return bytes
      }
      const first = image(0),
        last = image(loopMs),
        next = image(2100)
      if (!first.every((v, i) => v === last[i])) throw Error(kind + ' differs at the loop boundary')
      if (first.some((v, i) => v !== next[i]) === (kind === 'Still'))
        throw Error(kind + ' motion mismatch')
      const ms = []
      for (let i = -6; i < 36; i++) {
        const begin = performance.now()
        draw(((i + 6) * 1000) / 24)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        if (i >= 0) ms.push(performance.now() - begin)
      }
      ms.sort((a, b) => a - b)
      times.push({
        kind,
        seed: design.seed,
        medianMs: +((ms[17] + ms[18]) / 2).toFixed(2),
        p95Ms: +ms[34].toFixed(2),
        meanMs: +(ms.reduce((a, v) => a + v, 0) / ms.length).toFixed(2),
      })
    }
    const gl = canvas.getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      browser: navigator.userAgent,
      reportedThreads: navigator.hardwareConcurrency,
      renderer: gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      width,
      height,
      warmup: 6,
      samples: 36,
      loopAndMotionChecks: true,
      times,
    }
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  await click('Flow')
  await click('Apply Electric tide')
  await page.getByLabel('Preview resolution').selectOption('75%')
  await click('Play animation')
  const live = await page.locator('.canvas canvas').evaluate(async (canvas) => {
    const gl = canvas.getContext('webgl2')
    const pixel = new Uint8Array(4)
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    for (let i = 0; i < 10; i++) await frame()
    const start = performance.now()
    let previous = canvas.dataset.ms
    let changes = 0
    for (let i = 0; i < 60; i++) {
      await frame()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      if (canvas.dataset.ms !== previous) changes++
      previous = canvas.dataset.ms
    }
    const elapsedMs = performance.now() - start
    return {
      kind: 'Flow',
      quality: '75%',
      viewport: [innerWidth, innerHeight],
      dpr: devicePixelRatio,
      width: canvas.width,
      height: canvas.height,
      changes,
      elapsedMs: +elapsedMs.toFixed(1),
      fps: +((changes * 1000) / elapsedMs).toFixed(1),
    }
  })
  const report = { cpu: cpus()[0]?.model, render, live }
  await mkdir('test-results/performance', { recursive: true })
  await writeFile(
    'test-results/performance/performance.json',
    JSON.stringify(report, null, 2) + '\n',
  )
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser?.close()
  await app.close()
}
