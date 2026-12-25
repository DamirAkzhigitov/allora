import { expect, test } from './test.ts'

test.use({ colorScheme: 'light' })

test('the theme choice survives a reload', async ({ page }) => {
  // The button offers the other theme
  const toDark = page.getByRole('button', { name: 'Dark theme' })
  const toLight = page.getByRole('button', { name: 'Light theme' })
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor)

  await page.goto('/')
  await expect(toDark).toBeVisible()
  const light = await background()

  await toDark.click()
  await expect(toLight).toBeVisible()
  const dark = await background()
  expect(dark).not.toBe(light)

  await page.reload()
  await expect(toLight).toBeVisible()
  expect(await background()).toBe(dark)

  await toLight.click()
  await page.reload()
  await expect(toDark).toBeVisible()
  expect(await background()).toBe(light)
})
