import { expect, test } from '@playwright/test'

test('loads all production assets under the configured path and survives refresh', async ({
  page,
  baseURL,
}, info) => {
  if (!baseURL) throw new Error('A base URL is required')
  const failures: string[] = []
  const assets = new Set<string>()
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('requestfailed', (request) => failures.push(request.url()))
  page.on('response', (response) => {
    const url = response.url()
    if (!url.startsWith(baseURL) || response.status() >= 400) failures.push(url)
    assets.add(response.request().resourceType())
  })

  await page.goto('./')
  for (const stage of ['first load', 'refresh']) {
    if (stage === 'refresh') await page.reload()

    await expect(page).toHaveTitle(/Chromafold/)
    await expect(page.getByRole('img', { name: /Afterglow Linear/ })).toBeVisible()
    await expect(
      page.getByRole('group', { name: 'Gradient types' }).getByRole('button'),
    ).toHaveCount(20)
    await expect(page).toHaveURL(baseURL)
    const state = await page.evaluate(async () => {
      await document.fonts.ready
      return {
        font: Array.from(document.fonts).some(
          (font) => font.family.includes('Geist') && font.status === 'loaded',
        ),
        images: Array.from(document.images, (image) => image.naturalWidth),
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      }
    })
    expect(state.font).toBe(true)
    expect(state.images).toHaveLength(1)
    expect(state.images.every((width) => width > 0)).toBe(true)
    expect(state.overflow).toBe(false)
  }

  for (const type of ['script', 'stylesheet', 'image', 'font']) {
    expect(assets.has(type), type + ' was requested').toBe(true)
  }
  expect(failures).toEqual([])
  await page.screenshot({ path: info.outputPath('after-refresh.png'), fullPage: true })
})

test('project notes display the base path and restore focus on dismissal', async ({
  page,
  baseURL,
}) => {
  await page.goto('./')
  const trigger = page.getByRole('button', { name: 'Project notes' })
  const dialog = page.getByRole('dialog', { name: 'Project notes' })
  for (
    let step = 0;
    step < 10 && !(await trigger.evaluate((el) => el === document.activeElement));
    step++
  )
    await page.keyboard.press('Tab')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText(new URL(baseURL ?? '').pathname, { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await dialog.getByRole('button', { name: 'Close project notes' }).click()
  await expect(dialog).not.toBeVisible()
})

test('the original study and third-party notices are available as local files', async ({
  page,
  request,
}) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Project notes' }).click()
  const artwork = await page.getByRole('link', { name: /original artwork/ }).getAttribute('href')
  if (!artwork) throw new Error('Missing artwork URL')
  const original = await request.get(artwork)
  expect(original.ok()).toBe(true)
  expect(original.headers()['content-type']).toContain('image/svg+xml')
  expect(await original.text()).toContain('<title>Afterglow</title>')
  const notices = await request.get('third-party-licenses.txt')
  expect(notices.ok()).toBe(true)
  expect(await notices.text()).toContain('SIL Open Font License')
})
