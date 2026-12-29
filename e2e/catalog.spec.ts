import type { Locator, Page } from '@playwright/test'
import { expect, test } from './test.ts'

/** Each product card has exactly one of these headings. */
function productCards(page: Page) {
  return page.getByRole('heading', {
    level: 2,
    name: /^(Mockbeam Projector|Testvision TV) \d\d$/
  })
}

function findDeal(page: Page) {
  return page.getByRole('link', { name: 'Find deal' })
}

/**
 * Not locator.check(): it wants the box to change at once, and here the box
 * follows the address, which changes a moment after the click.
 */
async function tick(checkbox: Locator) {
  await checkbox.click()
  await expect(checkbox).toBeChecked()
}

test('main path from home to a store', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'TV & video' }).click()

  await expect(page).toHaveURL('/categories/tv')
  await expect(page).toHaveTitle('TV & video | Marketplace')
  await expect(productCards(page)).toHaveCount(20)

  await tick(page.getByRole('checkbox', { name: 'Projectors' }))
  await expect(productCards(page)).toHaveCount(10)

  await tick(page.getByRole('checkbox', { name: 'UHD 4K' }))
  await expect(page).toHaveURL(
    '/categories/tv?subcategory=projector&resolution=UHD+4K'
  )
  await expect(productCards(page)).toHaveCount(3)

  await page.getByRole('link', { name: 'Mockbeam Projector 05' }).click()
  await expect(page).toHaveURL('/categories/tv/items/mockbeam-05')
  await expect(page).toHaveTitle('Mockbeam Projector 05 | Marketplace')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Mockbeam Projector 05' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'From 750.00 € · 1 store' })
  ).toBeVisible()
  await expect(findDeal(page)).toBeHidden()

  const newTab = page.waitForEvent('popup')
  await page.getByRole('link', { name: /^Demo Store A 750\.00 €/ }).click()
  const store = await newTab
  await expect(store).toHaveURL(
    '/demo-stores/store.html?store=a&product=mockbeam-05&utm_source=agoralane&utm_medium=referral'
  )
  await expect(store.getByRole('heading')).toHaveText('This is a demo store')
})

test('a card opens its list of stores with the keyboard', async ({ page }) => {
  await page.goto('/categories/tv?subcategory=television')
  const card = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Testvision TV 01' }) })
  const toggle = card.getByRole('button', { name: /^From 210\.00 €/ })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle).toContainText('4 stores')

  await expect(async () => {
    // Until the page reacts to keys
    if ((await toggle.getAttribute('aria-expanded')) === 'false')
      await toggle.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  }).toPass()

  const stores = card.getByRole('list', {
    name: 'Stores that have Testvision TV 01'
  })
  // What a screen reader gets: the rows in order, and no logo or initial
  await expect(stores).toMatchAriaSnapshot(`
    - list "Stores that have Testvision TV 01":
      - listitem:
        - link "Demo Store B 210.00 € (opens in a new tab)"
      - listitem:
        - text: Store in Cyprus
        - strong: 220.00 €
      - listitem:
        - link "Demo Store A 230.00 € (opens in a new tab)"
      - listitem:
        - link "Demo Store C 240.00 € (opens in a new tab)"
  `)
  await page.keyboard.press('Tab')
  await expect(stores.getByRole('link').first()).toBeFocused()

  await toggle.press('Space')
  await expect(stores).toBeHidden()
  await expect(toggle).toBeFocused()
})

test('Find deal is there only when no store can be opened', async ({
  page
}) => {
  // The only store has not agreed to be named
  await page.goto('/categories/tv/items/mockbeam-02')
  await expect(
    page.getByRole('heading', { name: 'From 900.00 € · 1 store' })
  ).toBeVisible()
  await expect(page.getByText('Store in Cyprus')).toBeVisible()

  // Only read the address: opening it would leave the machine
  await expect(findDeal(page)).toHaveAttribute('target', '_blank')
  const target = new URL((await findDeal(page).getAttribute('href')) ?? '')
  expect(target.origin + target.pathname).toBe('https://www.google.com/search')
  expect(target.searchParams.get('q')).toBe('Mockbeam Projector 02 Cyprus')

  // No store has it in stock
  await page.goto('/categories/tv/items/testvision-04')
  await expect(
    page.getByRole('heading', { name: 'Not in stock right now' })
  ).toBeVisible()
  await expect(page.getByText(/^From/)).toBeHidden()
  await expect(findDeal(page)).toBeVisible()

  // At least one store can be opened
  await page.goto('/categories/tv/items/testvision-01')
  await expect(page.getByRole('link', { name: /^Demo Store/ })).toHaveCount(3)
  await expect(findDeal(page)).toBeHidden()
})

test.describe('store logo that does not load', () => {
  test.use({ allowedConsoleErrors: [/status of 404 .*demo-store-b\.svg\)$/] })

  test('becomes an initial', async ({ page }) => {
    await page.route('**/demo-store-b.svg', (route) =>
      route.fulfill({ status: 404 })
    )
    await page.goto('/categories/tv/items/testvision-01')
    // The image is in the HTML, so it can fail before the page starts
    const store = page.getByRole('link', { name: /^Demo Store B/ })
    await expect(store.getByText('D', { exact: true })).toBeVisible()
    await expect(store.locator('img')).toHaveCount(0)
  })
})

test('a discount shows the old price on the card, the page and the list', async ({
  page
}) => {
  const prices = 'Old price 1299.00 € New price 220.00 €'
  await page.goto('/categories/tv?subcategory=television')
  const toggle = page.getByRole('button', {
    name: `From ${prices} until 31 December 2099`
  })
  await expect(toggle.getByRole('deletion')).toHaveText('1299.00 €')
  // TV 03 has a discount only in a store that is not its cheapest
  await expect(
    page.getByRole('button', { name: /^From 230\.00 €/ })
  ).toBeVisible()

  await expect(async () => {
    if ((await toggle.getAttribute('aria-expanded')) === 'false')
      await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  }).toPass()
  await expect(
    page.getByRole('link', {
      name: `Demo Store B ${prices} until 31 December 2099 (opens in a new tab)`
    })
  ).toBeVisible()

  await page.goto('/categories/tv/items/testvision-02')
  await expect(
    page.getByRole('heading', { name: `From ${prices} · 4 stores` })
  ).toBeVisible()
  await expect(page.getByText('Discount until 31 December 2099')).toBeVisible()
  await expect(page.getByRole('deletion')).toHaveText([
    '1299.00 €',
    '1299.00 €',
    '320.00 €'
  ])
})

test('filters and sorting survive a reload', async ({ page }) => {
  await page.goto('/categories/tv')
  await tick(page.getByRole('checkbox', { name: 'Televisions' }))
  await tick(page.getByRole('checkbox', { name: 'Available now' }))
  await tick(page.getByRole('checkbox', { name: 'wifi' }))
  await tick(page.getByRole('checkbox', { name: 'bluetooth' }))
  await page.getByRole('textbox', { name: 'from' }).fill('40')
  await page.getByRole('textbox', { name: 'from' }).press('Enter')
  await page.getByRole('button', { name: 'Price: High to Low' }).click()

  async function expectFilteredPage() {
    // Of televisions 10 to 16, 12 and 16 are out of stock, 12 and 15 lack Bluetooth
    await expect(page.getByRole('heading', { name: /^Testvision/ })).toHaveText(
      [
        'Testvision TV 14',
        'Testvision TV 13',
        'Testvision TV 11',
        'Testvision TV 10'
      ]
    )
    for (const name of ['Televisions', 'Available now', 'wifi', 'bluetooth']) {
      await expect(page.getByRole('checkbox', { name })).toBeChecked()
    }
    await expect(
      page.getByRole('checkbox', { name: 'voice control' })
    ).not.toBeChecked()
    await expect(page.getByRole('textbox', { name: 'from' })).toHaveValue('40')
    await expect(
      page.getByRole('button', { name: 'Price: High to Low' })
    ).toHaveAttribute('aria-pressed', 'true')
  }

  await expectFilteredPage()
  await page.reload()
  await expectFilteredPage()
})

test('the back button restores the previous filters', async ({ page }) => {
  const projectors = page.getByRole('checkbox', { name: 'Projectors' })
  const portable = page.getByRole('checkbox', { name: 'Yes' })

  await page.goto('/categories/tv')
  await tick(projectors)
  await tick(portable)
  await expect(productCards(page)).toHaveCount(4)
  await page.getByRole('link', { name: 'Mockbeam Projector 01' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Mockbeam Projector 01' })
  ).toBeVisible()

  await page.goBack()
  await expect(portable).toBeChecked()
  await expect(productCards(page)).toHaveCount(4)

  await page.goBack()
  await expect(portable).not.toBeChecked()
  await expect(projectors).toBeChecked()
  await expect(productCards(page)).toHaveCount(10)

  await page.goBack()
  await expect(page).toHaveURL('/categories/tv')
  await expect(projectors).not.toBeChecked()
  await expect(productCards(page)).toHaveCount(20)
})

test('paging through a category', async ({ page }) => {
  const pager = page.getByRole('navigation', { name: 'Catalog pages' })
  const previous = pager.getByRole('button', { name: 'Previous' })
  const next = pager.getByRole('button', { name: 'Next' })
  const firstItem = page.getByRole('link', { name: 'Mockbeam Projector 01' })
  const lastItem = page.getByRole('link', { name: 'Testvision TV 16' })

  await page.goto('/categories/tv')
  await expect(pager).toContainText('1–20 of 26')
  await expect(previous).toBeDisabled()
  await expect(firstItem).toBeVisible()
  await expect(lastItem).toBeHidden()

  await next.click()
  await expect(pager).toContainText('21–26 of 26')
  await expect(page).toHaveURL('/categories/tv?offset=20')
  await expect(productCards(page)).toHaveCount(6)
  await expect(lastItem).toBeVisible()
  await expect(firstItem).toBeHidden()
  await expect(next).toBeDisabled()

  await previous.click()
  await expect(pager).toContainText('1–20 of 26')
  await expect(page).toHaveURL('/categories/tv')
  await expect(firstItem).toBeVisible()

  // A new filter starts again from the first page
  await next.click()
  await expect(pager).toContainText('21–26 of 26')
  await tick(page.getByRole('checkbox', { name: 'Available now' }))
  await expect(pager).toContainText('1–20 of 21')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('filters open and close', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Filters', exact: true })
    const filters = page.getByRole('complementary', { name: 'Catalog filters' })

    await page.goto('/categories/tv')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(filters).toBeHidden()

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(filters).toBeVisible()
    await tick(filters.getByRole('checkbox', { name: 'Projectors' }))

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(filters).toBeHidden()
    await expect(productCards(page)).toHaveCount(10)
  })

  test.describe('with touch', () => {
    test.use({ hasTouch: true })

    test('a tap opens the stores, and nothing is wider than the screen', async ({
      page
    }) => {
      await page.goto('/categories/tv?subcategory=television')
      const toggle = page.getByRole('button', { name: /^From 210\.00 €/ })
      await expect(async () => {
        if ((await toggle.getAttribute('aria-expanded')) === 'false')
          await toggle.tap()
        await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      }).toPass()
      await expect(page.getByRole('link', { name: /^Demo Store/ })).toHaveCount(
        3
      )

      const width = () =>
        page.evaluate(() => document.documentElement.scrollWidth)
      expect(await width()).toBeLessThanOrEqual(390)
      await page.goto('/categories/tv/items/testvision-01')
      await expect(page.getByRole('link', { name: /^Demo Store/ })).toHaveCount(
        3
      )
      expect(await width()).toBeLessThanOrEqual(390)
    })
  })
})
