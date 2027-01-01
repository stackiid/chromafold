import { test, expect, type Page } from '@playwright/test'

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true })
function stops(p: Page) {
  return p.locator('.stop-row').evaluateAll((rows) =>
    rows.map((row) => {
      const [hex, position] = row.querySelectorAll<HTMLInputElement>('.hex,input[type=number]')
      return [hex?.value, position?.value]
    }),
  )
}
test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('img', { name: 'Afterglow Linear gradient' })).toBeVisible()
})
test('one drag of the middle stop makes one undo point, including after redo', async ({ page }) => {
  await button(page, 'Remove stop 3').click()
  const before = [
    ['#FFDEAC', '0'],
    ['#FF687E', '34'],
    ['#21115E', '100'],
  ]
  expect(await stops(page)).toEqual(before)
  const rail = (await page.locator('.track').boundingBox())!
  const knob = page.getByRole('slider', { name: 'Stop 2 handle' })
  await knob.hover()
  await page.mouse.down()
  await page.mouse.move(rail.x + rail.width * 0.56, rail.y + rail.height / 2, { steps: 10 })
  await page.mouse.up()
  const after = [before[0], ['#FF687E', '56'], before[2]]
  expect(await stops(page)).toEqual(after)
  await button(page, 'Undo').click()
  expect(await stops(page)).toEqual(before)
  await button(page, 'Redo').click()
  expect(await stops(page)).toEqual(after)
  await page.keyboard.press('Control+z')
  expect(await stops(page)).toEqual(before)
  await page.keyboard.press('Control+Shift+z')
  expect(await stops(page)).toEqual(after)
  await knob.press('Shift+ArrowRight')
  await expect(knob).toHaveAttribute('aria-valuenow', '66')
  await knob.press('Home')
  await expect(knob).toHaveAttribute('aria-valuenow', '1')
  await button(page, 'Undo').click()
  await button(page, 'Add stop').click()
  await expect(button(page, 'Redo')).toBeDisabled()
  expect(await stops(page)).toHaveLength(4)
})

test('hex, position, colour input, palettes, tabs and sample view retain the design', async ({
  page,
}) => {
  const hex = field(page, 'Stop 2 hex')
  await button(page, 'Edit stop 2 #FF687E').click()
  await expect(hex).toBeFocused()
  await hex.fill('26f')
  await hex.press('Enter')
  await expect(hex).toHaveValue('#2266FF')
  await hex.fill('invalid')
  await hex.press('Enter')
  await expect(page.getByRole('alert')).toContainText('Invalid hex')
  await expect(hex).toHaveValue('#2266FF')
  await button(page, 'Edit colour 2').click()
  await field(page, 'Stop 2 colour').fill('#debb11')
  await button(page, 'Apply colour').click()
  await expect(hex).toHaveValue('#DEBB11')
  await button(page, 'Undo').click()
  await expect(hex).toHaveValue('#2266FF')
  const pos = field(page, 'Stop 2 position')
  await pos.fill('43')
  await pos.press('Enter')
  await expect(pos).toHaveValue('43')
  await button(page, 'Lagoon').click()
  await expect(hex).toHaveValue('#47D9CD')
  await expect(pos).toHaveValue('43')
  const snapshot = await stops(page)
  await button(page, 'Samples').click()
  await button(page, 'Silk').click()
  await button(page, 'Back to editor').click()
  expect(await stops(page)).toEqual(snapshot)
  await page.getByRole('tab', { name: 'Text' }).click()
  await expect(page.locator('#panel-Design')).toBeHidden()
  await button(page, 'Italic').click()
  await expect(page.locator('.art-title')).toHaveText('Lagoon')
  await button(page, 'Fullscreen').click()
  await expect(page.locator('dialog canvas')).toBeVisible()
  await button(page, 'Hide title').click()
  await page.keyboard.press('Escape')
  await page.getByRole('tab', { name: 'Design' }).click()
  expect(await stops(page)).toEqual(snapshot)
  await button(page, 'Reset gradient').click()
  await expect(hex).toHaveValue('#FF687E')
  await button(page, 'Undo').click()
  expect(await stops(page)).toEqual(snapshot)
})

test('angular and origin changes persist across styles and each drag undoes once', async ({
  page,
}) => {
  const slider = field(page, 'Angle slider')
  await slider.scrollIntoViewIfNeeded()
  const r = (await slider.boundingBox())!
  await page.mouse.move(r.x + r.width * 0.12, r.y + r.height / 2)
  await page.mouse.down()
  await page.mouse.move(r.x + r.width * 0.7, r.y + r.height / 2, { steps: 8 })
  await page.mouse.up()
  const angle = field(page, 'Angle')
  await expect(angle).not.toHaveValue('137')
  await button(page, 'Undo').click()
  await expect(angle).toHaveValue('137')
  await button(page, 'Radial').click()
  const origin = page.locator('.origin-handle')
  const canvas = (await page.locator('.canvas').boundingBox())!
  await origin.hover()
  await page.mouse.down()
  await page.mouse.move(canvas.x + canvas.width * 0.24, canvas.y + canvas.height * 0.58, {
    steps: 8,
  })
  await page.mouse.up()
  await expect(field(page, 'Origin X')).toHaveValue('24')
  await expect(field(page, 'Origin Y')).toHaveValue('58')
  await button(page, 'Undo').click()
  await expect(field(page, 'Origin X')).toHaveValue('48')
  await expect(field(page, 'Origin Y')).toHaveValue('46')
  await button(page, 'Redo').click()
  await button(page, 'Conic').click()
  await origin.press('ArrowUp')
  await expect(field(page, 'Origin X')).toHaveValue('24')
  await expect(field(page, 'Origin Y')).toHaveValue('57')
  await button(page, 'Hide tags').click()
  await expect(origin).toBeHidden()
  await expect(page.locator('.tag-choice')).toHaveCount(0)
})

test('invalid or oversized JSON leaves the current design unchanged', async ({ page }) => {
  const original = await stops(page)
  await button(page, 'Import JSON').click()
  await field(page, 'Choose JSON file').setInputFiles({
    name: 'large.json',
    mimeType: 'application/json',
    buffer: Buffer.alloc(32769),
  })
  await expect(page.getByRole('alert')).toContainText('32 KB')
  await field(page, 'Design JSON').fill('{"oops":')
  await button(page, 'Import design').click()
  await expect(page.getByRole('alert')).toContainText('Invalid JSON')
  await page.keyboard.press('Escape')
  await expect(button(page, 'Import JSON')).toBeFocused()
  expect(await stops(page)).toEqual(original)
  await expect(button(page, 'Undo')).toBeDisabled()
})

test('copy fallback selects useful CSS without clipboard access', async ({ page }) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
  )
  await button(page, 'Copy CSS').click()
  const dialog = page.getByRole('dialog', { name: 'Export gradient' })
  await expect(dialog).toContainText('Ctrl+C')
  const css = dialog.getByLabel('CSS', { exact: true })
  await expect(css).toBeFocused()
  await expect(css).toHaveValue(/^background-image: linear-gradient\(137deg,/)
  await dialog.getByRole('button', { name: 'Copy CSS', exact: true }).click()
  await expect(css).toBeFocused()
  expect(await css.evaluate((el: HTMLTextAreaElement) => el.selectionEnd - el.selectionStart)).toBe(
    (await css.inputValue()).length,
  )
})

test('editor screenshots in light and dark and alternate gradients', async ({ page }, info) => {
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  for (const mode of ['light', 'dark', 'radial', 'conic', 'export']) {
    if (mode === 'dark' || mode === 'radial')
      await page.getByRole('switch', { name: 'Dark theme' }).click()
    if (mode === 'radial') await button(page, 'Radial').click()
    if (mode === 'conic') await button(page, 'Conic').click()
    if (mode === 'export') await button(page, 'Export').click()
    await page.screenshot({ path: info.outputPath(mode + '.png'), fullPage: true })
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth === innerWidth &&
          document.documentElement.scrollHeight === innerHeight,
      ),
    ).toBe(true)
  }
})

test('build a three-stop design from two colours and reimport pasted JSON', async ({ page }) => {
  await button(page, 'Remove stop 3').click()
  await button(page, 'Remove stop 2').click()
  await expect(button(page, 'Remove stop 1')).toBeDisabled()
  await button(page, 'Add stop').click()
  await expect(field(page, 'Stop 2 position')).toHaveValue('50')
  await field(page, 'Stop 2 hex').fill('#ABC123')
  await field(page, 'Stop 2 hex').press('Enter')
  await field(page, 'Angle').fill('231')
  await field(page, 'Angle').press('Enter')
  await button(page, 'Export').click()
  const css = await field(page, 'CSS').inputValue()
  expect(css).toBe(
    'background-image: linear-gradient(231deg, #FFDEAC 0%, #ABC123 50%, #21115E 100%);',
  )
  const downloaded = page.waitForEvent('download')
  await button(page, 'Download JSON').click()
  const json = await (await downloaded).createReadStream()
  const content = (await json.toArray()) as Buffer[]
  await page.reload()
  await button(page, 'Import JSON').click()
  await field(page, 'Design JSON').fill(Buffer.concat(content).toString())
  await button(page, 'Import design').click()
  await expect(field(page, 'Angle')).toHaveValue('231')
  expect(await stops(page)).toEqual([
    ['#FFDEAC', '0'],
    ['#ABC123', '50'],
    ['#21115E', '100'],
  ])
})
