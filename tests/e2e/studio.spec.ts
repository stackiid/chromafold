import { expect, test, type Page } from '@playwright/test'

function button(page: Page, name: string | RegExp) {
  return page.getByRole('button', { name, exact: typeof name === 'string' })
}
async function go(page: Page, name: string) {
  const menu = button(page, 'Open navigation')
  if (await menu.isVisible()) await menu.click()
  await page
    .getByRole('navigation', { name: 'Sections' })
    .getByRole('button', { name, exact: true })
    .click()
  await expect(page.getByRole('main')).toBeVisible()
}
async function verifyLayout(page: Page) {
  const issues = await page.evaluate(() => {
    const errors: string[] = []
    const doc = document.documentElement
    if (doc.scrollWidth > innerWidth || doc.scrollHeight > innerHeight) errors.push('page overflow')
    const shell = document.querySelector('.shell')!
    if (shell.scrollWidth > shell.clientWidth + 1 || shell.scrollHeight > shell.clientHeight + 1)
      errors.push('workspace overflow')
    for (const element of document.querySelectorAll<HTMLElement>(
      'button, [role=tablist], .actions, .app-header, .inspector-scroll, .workspace, .art-title, .section-wrap, .gallery-name, .colour-tags, .canvas',
    )) {
      if (!element.getClientRects().length) continue
      const { left, right } = element.getBoundingClientRect()
      if (left < -1 || right > innerWidth + 1 || element.scrollWidth > element.clientWidth + 1)
        errors.push(element.className + ' ' + element.innerText.slice(0, 22))
    }
    return errors
  })
  expect(issues).toEqual([])
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await button(page, 'Samples').click()
  await expect(page.getByRole('heading', { name: /Afterglow/ })).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
})

test('sample selection, swatch inspection, shuffle, tag visibility and reset', async ({ page }) => {
  const sample = page.getByRole('region', { name: /sample/ })
  const title = page.getByRole('heading', { level: 1 })
  const reset = button(page, 'Reset view')
  await expect(reset).toBeDisabled()
  for (const style of ['Mesh', 'Aurora', 'Silk', 'Prism', 'Waves', 'Flow']) {
    await button(page, style).click()
    await expect(title).toContainText(style)
    await expect(button(page, style)).toHaveAttribute('aria-pressed', 'true')
    await expect(sample.locator('.art--' + style.toLowerCase())).toHaveCount(1)
  }
  await button(page, 'Lagoon').click()
  await expect(title).toContainText('Lagoon')
  await expect(sample.locator('.art-title')).toHaveText('Lagoon')
  await expect(sample.locator('img')).toHaveJSProperty('complete', true)
  const tag = button(page, /Inspect Sea foam/)
  await tag.click()
  const detail = page.getByRole('dialog', { name: 'Sea foam' })
  await expect(detail).toContainText('#C4FFEF')
  await expect(detail).toContainText('196, 255, 239')
  await page.keyboard.press('Escape')
  await expect(tag).toBeFocused()
  await button(page, 'Hide tags').click()
  await expect(tag).toBeHidden()
  await button(page, 'Sea foam · 25%').click()
  await expect(detail).toBeVisible()
  await button(page, 'Close sea foam').click()
  await button(page, 'Show tags').click()
  await button(page, 'Shuffle preset').click()
  await expect(title).not.toContainText('Lagoon')
  await button(page, 'Silk').click()
  await reset.click()
  await expect(title).toContainText('Afterglow')
  await expect(button(page, 'Flow')).toHaveAttribute('aria-pressed', 'true')
  await expect(reset).toBeDisabled()
})

test('tabs follow arrows, Home and End, and collapse restores focus', async ({ page }) => {
  const tab = (name: string) => page.getByRole('tab', { name })
  const inspector = page.getByRole('complementary')
  await tab('Design').focus()
  await page.keyboard.press('ArrowRight')
  await expect(tab('Text')).toBeFocused()
  await expect(tab('Text')).toHaveAttribute('aria-selected', 'true')
  await button(page, 'Italic').click()
  await expect(page.locator('.art-title.font-Italic')).toHaveCount(1)
  const show = page.getByRole('switch', { name: 'Show title' })
  await show.click()
  await expect(page.locator('.art-title')).toHaveCount(0)
  await button(page, 'Sans').click()
  await expect(page.locator('.art-title.font-Sans')).toBeVisible()
  await tab('Text').press('End')
  await expect(tab('Image')).toBeFocused()
  await expect(page.getByText('No image layers')).toBeVisible()
  await tab('Image').press('Home')
  await expect(tab('Design')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tab('Image')).toBeFocused()
  await button(page, 'Back to Design').click()
  await expect(tab('Design')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(inspector).toBeHidden()
  await expect(button(page, 'Show controls')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(tab('Design')).toBeFocused()
  await button(page, /^(Hide|Collapse) controls$/).click()
  await expect(inspector).toBeHidden()
  await button(page, 'Show controls').click()
  await expect(inspector).toBeVisible()
})

test('fullscreen fills the viewport, preserves title choice and releases focus', async ({
  page,
}) => {
  const trigger = button(page, 'Fullscreen')
  await trigger.click()
  const modal = page.getByRole('dialog', { name: 'Fullscreen preview' })
  await expect(modal).toBeVisible()
  expect(await modal.boundingBox()).toMatchObject({ x: 0, y: 0, ...page.viewportSize() })
  await button(page, 'Hide title').click()
  await expect(modal.locator('.art-title')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(modal).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(page.locator('.canvas .art-title')).toHaveCount(0)
  await trigger.click()
  await button(page, 'Show title').click()
  await button(page, 'Exit fullscreen').click()
  await expect(page.locator('.canvas .art-title')).toBeVisible()
})

test('all five sections work with desktop or compact navigation', async ({ page }) => {
  const menu = button(page, 'Open navigation')
  if (await menu.isVisible()) {
    await menu.click()
    await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
  }
  await go(page, 'Gallery')
  await expect(page.getByRole('heading', { name: 'Gallery' })).toBeVisible()
  await verifyLayout(page)
  await button(page, /Velvet.*Silk/).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Velvet')
  await go(page, 'Palette')
  await verifyLayout(page)
  await button(page, 'Matcha').click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Matcha')
  await go(page, 'Saved')
  await expect(page.getByText('Nothing saved yet')).toBeVisible()
  await verifyLayout(page)
  await button(page, 'Return to Studio').click()
  await go(page, 'What’s new')
  await verifyLayout(page)
  await expect(page.getByRole('article')).toHaveCount(7)
  await go(page, 'Studio')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Matcha')
  await expect(button(page, 'Silk')).toHaveAttribute('aria-pressed', 'true')
})

test('both themes survive reload and respect reduced motion', async ({ page }, info) => {
  const toggle = page.getByRole('switch', { name: 'Dark theme' })
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await toggle.click()
    await page.reload()
    await button(page, 'Samples').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await expect(toggle).toHaveAttribute('aria-checked', String(theme === 'dark'))
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((image) => image.decode()))
    })
    await verifyLayout(page)
    expect(await toggle.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s')
    await page.screenshot({ path: info.outputPath(theme + '.png'), fullPage: true })
  }
  await toggle.click()
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
})

test('storage restrictions keep theme controls usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage unavailable')
      },
    })
  })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  const toggle = page.getByRole('switch', { name: 'Dark theme' })
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByRole('img', { name: /Afterglow Linear/ })).toBeVisible()
})

test('scrolling the inspector leaves the canvas fixed', async ({ page }) => {
  const canvas = page.locator('.canvas')
  const first = await canvas.boundingBox()
  const row = button(page, 'Indigo #21115E')
  await row.scrollIntoViewIfNeeded()
  await row.click()
  await expect(page.getByRole('dialog', { name: 'Indigo' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(row).toBeFocused()
  expect(await canvas.boundingBox()).toEqual(first)
  await verifyLayout(page)
})

test('viewport changes keep the shell within the page', async ({ page }, info) => {
  const sizes = {
    phone: [
      [320, 568],
      [360, 740],
      [375, 667],
      [412, 915],
      [568, 320],
      [640, 360],
    ],
    tablet: [
      [600, 900],
      [720, 900],
      [760, 950],
      [844, 390],
      [820, 1180],
      [1024, 768],
    ],
    desktop: [
      [960, 680],
      [1120, 700],
      [1280, 720],
      [1366, 768],
      [1920, 1080],
    ],
  } as const
  await button(page, 'Back to editor').click()
  const profile = info.project.name as keyof typeof sizes
  for (const [width, height] of sizes[profile]) {
    await test.step(width + ' × ' + height, async () => {
      await page.setViewportSize({ width, height })
      await verifyLayout(page)
      await button(page, 'Samples').click()
      await verifyLayout(page)
      await button(page, 'Back to editor').click()
    })
  }
})

async function checkTargets(page: Page) {
  const blocked = await page.evaluate(() => {
    const scope = document.querySelector('dialog[open]') ?? document.body
    const errors: string[] = []
    for (const target of scope.querySelectorAll<HTMLElement>('button:enabled, a[href]')) {
      if (!target.getClientRects().length) continue
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
      const { x, y, width, height } = target.getBoundingClientRect()
      const hit = document.elementFromPoint(x + width / 2, y + height / 2)
      if (
        x < -1 ||
        y < -1 ||
        x + width > innerWidth + 1 ||
        y + height > innerHeight + 1 ||
        !target.contains(hit) ||
        target.scrollWidth > target.clientWidth + 1
      )
        errors.push(target.getAttribute('aria-label') ?? target.innerText)
    }
    if (scrollY || scrollX) errors.push('unexpected document scroll')
    return errors
  })
  expect(blocked).toEqual([])
}

test('all panels and sections keep pointer targets reachable in both themes', async ({ page }) => {
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('switch', { name: 'Dark theme' }).click()
    await checkTargets(page)
    const menu = button(page, 'Open navigation')
    if (await menu.isVisible()) {
      await menu.click()
      await checkTargets(page)
      await page.keyboard.press('Escape')
    }
    for (const name of ['Project notes', 'Fullscreen', 'Apricot · 25%']) {
      await button(page, name).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await checkTargets(page)
      await page.keyboard.press('Escape')
    }
    for (const name of ['Text', 'Image', 'Design']) {
      await page.getByRole('tab', { name }).click()
      await checkTargets(page)
    }
    await button(page, /^(Hide|Collapse) controls$/).click()
    await checkTargets(page)
    await button(page, 'Show controls').click()
    for (const name of ['Gallery', 'Palette', 'Saved', 'What’s new', 'Studio']) {
      await go(page, name)
      await checkTargets(page)
    }
  }
})
