// @vitest-environment jsdom
import { act, screen } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { CountingSwitch } from '../modules/Info/CountingSwitch.tsx'
import { makeAnonymousOffer, makeItem, makeOffer } from '../test/catalogData.ts'
import { renderApp } from '../test/renderApp.tsx'

/** Counts are remembered until a reload, so every test has its own product. */
let id = 'none'
let number = 0
let beacons: unknown[] = []
let visibility: DocumentVisibilityState = 'visible'
let accepted = true

function define(target: object, name: string, get: () => unknown) {
  Object.defineProperty(target, name, { configurable: true, get })
}

beforeEach(() => {
  number += 1
  id = `beam-${number}`
  beacons = []
  visibility = 'visible'
  accepted = true
  localStorage.clear()
  define(document, 'visibilityState', () => visibility)
  define(navigator, 'webdriver', () => false)
  define(navigator, 'sendBeacon', () => (url: string, body: string) => {
    expect(url).toBe('/api/counts/')
    if (accepted) beacons.push(JSON.parse(body))
    return accepted
  })
})

const count = (event: string, offer?: string) => ({
  event,
  category: 'tv',
  item: id,
  ...(offer ? { offer } : {})
})

function openItem(
  offers = [makeAnonymousOffer('5.00'), makeOffer('B', '9.00')]
) {
  return renderApp(`/categories/tv/items/${id}`, {
    items: [makeItem({ id, offers })]
  })
}

describe('product page', () => {
  it('counts the store list once, and a store when it is opened', async () => {
    const { user } = openItem()
    const store = await screen.findByRole('link', { name: /Demo Store B/ })
    expect(beacons).toEqual([count('shown')])

    store.focus()
    await user.keyboard('{Enter}')
    await user.keyboard('{Enter}')
    expect(beacons).toEqual([count('shown'), count('click', 'offer-B')])
  })

  it('counts the middle mouse button, but not the right one', async () => {
    const { user } = openItem()
    const store = await screen.findByRole('link', { name: /Demo Store B/ })
    await user.pointer({ keys: '[MouseRight]', target: store })
    expect(beacons).toEqual([count('shown')])
    await user.pointer({ keys: '[MouseMiddle]', target: store })
    expect(beacons).toEqual([count('shown'), count('click', 'offer-B')])
  })

  it('counts a page in a background tab when the shopper looks at it', async () => {
    visibility = 'hidden'
    openItem()
    await screen.findByRole('link', { name: /Demo Store B/ })
    expect(beacons).toEqual([])
    visibility = 'visible'
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(beacons).toEqual([count('shown')])
  })

  it('counts Find deal, and no store list when there is none', async () => {
    const { user } = openItem([])
    const link = await screen.findByRole('link', { name: 'Find deal' })
    expect(beacons).toEqual([])
    link.focus()
    await user.keyboard('{Enter}')
    await user.pointer({ keys: '[MouseMiddle]', target: link })
    expect(beacons).toEqual([count('find_deal')])
  })
})

describe('category page', () => {
  it('counts a store list when it is opened, once', async () => {
    const { user } = renderApp('/categories/tv', { items: [makeItem({ id })] })
    const toggle = await screen.findByRole('button', { name: /1 store/ })
    expect(beacons).toEqual([])
    await user.click(toggle)
    const store = await screen.findByRole('link', { name: /Demo Store A/ })
    expect(beacons).toEqual([count('shown')])
    await user.click(toggle)
    await user.click(toggle)
    expect(beacons).toEqual([count('shown')])

    store.focus()
    await user.pointer({
      keys: '[MouseMiddle]',
      target: await screen.findByRole('link', { name: /Demo Store A/ })
    })
    expect(beacons).toEqual([count('shown'), count('click', 'offer-A')])
  })
})

describe('leaving counting out', () => {
  it('stops with the switch on the Privacy page and starts again', async () => {
    const { user } = renderApp('/privacy')
    const box = screen.getByRole<HTMLInputElement>('checkbox', {
      name: 'Do not count my visits in this browser'
    })
    expect(box.checked).toBe(false)
    await user.click(box)
    expect(box.checked).toBe(true)
    expect({ ...localStorage }).toEqual({ counting: 'off' })

    openItem()
    await screen.findByRole('link', { name: /Demo Store B/ })
    expect(beacons).toEqual([])

    await user.click(box)
    expect(box.checked).toBe(false)
    expect({ ...localStorage }).toEqual({})
  })

  it('shows the stored choice on a page that comes from the server', () => {
    const errors = vi.spyOn(console, 'error')
    const root = document.createElement('div')
    root.innerHTML = renderToString(<CountingSwitch />)
    expect(root.querySelector('input')!.checked).toBe(false)
    localStorage.setItem('counting', 'off')
    act(() => {
      const app = hydrateRoot(root, <CountingSwitch />)
      onTestFinished(() => act(() => app.unmount()))
    })
    expect(root.querySelector('input')!.checked).toBe(true)
    expect(errors).not.toHaveBeenCalled()
  })

  it('works in a browser that stores nothing', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    const { user } = renderApp('/privacy')
    const box = screen.getByRole<HTMLInputElement>('checkbox')
    await user.click(box)
    expect(box.checked).toBe(false)
  })

  it('does not count a browser that a program drives', async () => {
    define(navigator, 'webdriver', () => true)
    openItem()
    await screen.findByRole('link', { name: /Demo Store B/ })
    expect(beacons).toEqual([])
  })

  it('leaves the page alone when a browser has no beacons or refuses one', async () => {
    define(navigator, 'sendBeacon', () => undefined)
    const { user } = openItem()
    const store = await screen.findByRole('link', { name: /Demo Store B/ })
    await user.pointer({ keys: '[MouseMiddle]', target: store })

    accepted = false
    define(navigator, 'sendBeacon', () => () => accepted)
    await user.pointer({ keys: '[MouseMiddle]', target: store })
    expect(store.isConnected).toBe(true)
  })
})
