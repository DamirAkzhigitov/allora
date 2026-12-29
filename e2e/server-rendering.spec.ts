import { expect, test } from './test.ts'

// Whatever these pages show was in the HTML the Worker sent
test.use({ javaScriptEnabled: false })

test('category HTML has the products', async ({ page }) => {
  await page.goto('/categories/tv')

  await expect(page).toHaveTitle('TV & video | Marketplace')
  await expect(
    page.getByRole('heading', { level: 2, name: /^(Mock|Test)/ })
  ).toHaveCount(20)
  await expect(
    page.getByRole('link', { name: 'Mockbeam Projector 01' })
  ).toHaveAttribute('href', '/categories/tv/items/mockbeam-01')
})

test('category HTML follows the filters in the address', async ({ page }) => {
  await page.goto(
    '/categories/tv?subcategory=projector&brightness_lumens_min=4000&sort=-brightness_lumens'
  )

  await expect(page.getByRole('heading', { name: /^Mockbeam/ })).toHaveText([
    'Mockbeam Projector 09',
    'Mockbeam Projector 08'
  ])
})

test('product HTML has the product', async ({ page }) => {
  await page.goto('/categories/tv/items/testvision-01')

  await expect(page).toHaveTitle('Testvision TV 01 | Marketplace')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Testvision TV 01' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'From 210.00 € · 4 stores' })
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /^Demo Store/ })).toHaveCount(3)
})
