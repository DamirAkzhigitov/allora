// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toggleTheme } from './theme.ts'

const root = document.documentElement

function preferDark(dark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' && dark
  }))
}

function themeColor() {
  return document
    .querySelector('meta[name="theme-color"]')
    ?.getAttribute('content')
}

beforeEach(() => {
  delete root.dataset.theme
  document.head.innerHTML = '<meta name="theme-color" content="initial">'
  localStorage.clear()
  preferDark(false)
})

describe('toggleTheme', () => {
  it('switches the theme set on the page, whatever the system prefers', () => {
    preferDark(true)
    root.dataset.theme = 'light'

    toggleTheme()
    expect(root.dataset.theme).toBe('dark')

    toggleTheme()
    expect(root.dataset.theme).toBe('light')
  })

  it.each([
    { system: 'dark', dark: true, next: 'light' },
    { system: 'light', dark: false, next: 'dark' }
  ])(
    'switches to $next when no theme is set and the system is $system',
    ({ dark, next }) => {
      preferDark(dark)
      toggleTheme()
      expect(root.dataset.theme).toBe(next)
    }
  )

  it('uses the system preference when the theme on the page is unknown', () => {
    preferDark(true)
    root.dataset.theme = 'sepia'
    toggleTheme()
    expect(root.dataset.theme).toBe('light')
  })

  it('remembers the choice', () => {
    toggleTheme()
    expect(localStorage.getItem('theme')).toBe('dark')
    toggleTheme()
    expect(localStorage.getItem('theme')).toBe('light')
  })

  it('updates the browser theme color', () => {
    toggleTheme()
    expect(themeColor()).toBe('#16171d')
    toggleTheme()
    expect(themeColor()).toBe('#ffffff')
  })

  it('works without a theme-color meta tag', () => {
    document.head.innerHTML = ''
    toggleTheme()
    expect(root.dataset.theme).toBe('dark')
  })

  it('still switches when saving to localStorage fails', () => {
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError')
      })
    toggleTheme()
    expect(setItem).toHaveBeenCalled()
    expect(root.dataset.theme).toBe('dark')
    expect(themeColor()).toBe('#16171d')
  })

  it('still switches when the browser blocks localStorage', () => {
    const storage = vi
      .spyOn(globalThis, 'localStorage', 'get')
      .mockImplementation(() => {
        throw new DOMException('Blocked', 'SecurityError')
      })
    toggleTheme()
    expect(storage).toHaveBeenCalled()
    expect(root.dataset.theme).toBe('dark')
    expect(themeColor()).toBe('#16171d')
  })
})
