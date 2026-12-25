import { expect, test } from './test.ts'

/*
 * One address for each kind of page in src/App.tsx. The checks for console,
 * page and hydration errors are in test.ts.
 */
const routes = [
  { path: '/', heading: 'Browse by category' },
  { path: '/about', heading: 'About' },
  { path: '/how-it-works', heading: 'How it works' },
  { path: '/privacy', heading: 'Privacy' },
  { path: '/terms', heading: 'Terms' },
  { path: '/categories/tv', heading: 'TV & video' },
  {
    path: '/categories/tv?subcategory=television&features=wifi,bluetooth&offset=0',
    heading: 'Televisions'
  },
  { path: '/categories/tv/items/testvision-01', heading: 'Testvision TV 01' },
  { path: '/categories/tv/items/mockbeam-10', heading: 'Mockbeam Projector 10' }
]

for (const { path, heading } of routes) {
  test(`${path} loads without errors`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await page.waitForLoadState('networkidle')
  })
}

const messages = [
  { path: '/categories/gaming', message: 'No items yet.' },
  { path: '/categories/unknown', message: 'Category not found.' },
  { path: '/categories/unknown/items/unknown', message: 'Item not found.' },
  { path: '/unknown', message: 'Page not found.' }
]

for (const { path, message } of messages) {
  test(`${path} says "${message}"`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByText(message)).toBeVisible()
    await page.waitForLoadState('networkidle')
  })
}

test.describe('unknown product', () => {
  // The browser itself logs the 404 of the catalog request
  test.use({ allowedConsoleErrors: [/status of 404 .*\/items\/unknown\/\)$/] })

  test('says "Item not found."', async ({ page }) => {
    await page.goto('/categories/tv/items/unknown')
    await expect(page.getByText('Item not found.')).toBeVisible()
    await page.waitForLoadState('networkidle')
  })
})
