// Phase 6 developer experiment only. The browser emits an Annex B stream, not a container.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
const dir = 'test-results/encode'
await mkdir(dir, { recursive: true })
const app = await createServer({ server: { host: '127.0.0.1', port: 5291, strictPort: true } })
await app.listen()
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
})
try {
  const page = await browser.newPage()
  await page.goto(app.resolvedUrls.local[0])
  const result = await page.evaluate(async () => {
    const { renderScene } = await import('/src/editor/renderer.ts')
    const { fieldPreset, createDesign } = await import('/src/editor/design.ts')
    const design = fieldPreset(createDesign('encode-probe', 1), 'Flow')
    const width = 384,
      height = 216,
      framerate = 24
    const config = {
      codec: 'avc1.42E01E',
      width,
      height,
      framerate,
      bitrate: 800000,
      avc: { format: 'annexb' },
      latencyMode: 'realtime',
    }
    if (
      !window.VideoEncoder ||
      !window.VideoDecoder ||
      !(await VideoEncoder.isConfigSupported(config)).supported
    )
      throw new Error('This browser lacks the requested WebCodecs H.264 encoder or decoder.')
    const chunks = [],
      times = [],
      errors = []
    const error = (e) => errors.push(e.message)
    const encoder = new VideoEncoder({ output: (c) => chunks.push(c), error })
    encoder.configure(config)
    const canvas = document.createElement('canvas')
    const count = 48
    for (let i = 0; i < count; i++) {
      const time = (i * 1000) / framerate
      renderScene({ design, width, height, time }).draw(canvas, true)
      const frame = new VideoFrame(canvas, {
        timestamp: Math.round(time * 1000),
        duration: Math.round(1e6 / framerate),
      })
      encoder.encode(frame, { keyFrame: i % framerate === 0 })
      frame.close()
      if (encoder.encodeQueueSize > 8) await encoder.flush()
    }
    await encoder.flush()
    encoder.close()
    const decoder = new VideoDecoder({
      output: (f) => {
        times.push(f.timestamp)
        f.close()
      },
      error,
    })
    decoder.configure({ codec: config.codec, codedWidth: width, codedHeight: height })
    for (const c of chunks) decoder.decode(c)
    await decoder.flush()
    decoder.close()
    if (
      errors.length ||
      times.length !== count ||
      times.some((t, i) => t !== Math.round((i * 1e6) / framerate))
    )
      throw new Error('Encode or decode mismatch. ' + errors.join(', '))
    const bytes = new Uint8Array(chunks.reduce((total, c) => total + c.byteLength, 0))
    let offset = 0
    for (const c of chunks) {
      c.copyTo(bytes.subarray(offset))
      offset += c.byteLength
    }
    let raw = ''
    for (let i = 0; i < bytes.length; i += 16384)
      raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
    return {
      payload: btoa(raw),
      report: {
        browser: navigator.userAgent,
        style: design.gradient.kind,
        seed: design.seed,
        config,
        encoded: chunks.length,
        decoded: times.length,
        bytes: bytes.length,
        firstUs: times[0],
        lastUs: times.at(-1),
        keyframes: chunks.filter((c) => c.type === 'key').length,
        errors,
      },
    }
  })
  await writeFile(dir + '/flow.h264', Buffer.from(result.payload, 'base64'))
  await writeFile(dir + '/report.json', JSON.stringify(result.report, null, 2) + '\n')
  console.log(result.report)
} finally {
  await browser.close()
  await app.close()
}
