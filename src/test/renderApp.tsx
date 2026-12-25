import { cleanup, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router'
import { onTestFinished, vi } from 'vitest'
import App from '../App.tsx'
import { makeStore } from '../store.ts'
import { fakeCatalog, type FakeCatalogOptions } from './fakeCatalog.ts'

/** Opens the whole app at a URL, like a browser would, with a fake catalog. */
export function renderApp(url: string, options?: FakeCatalogOptions) {
  const catalog = fakeCatalog(options)
  vi.stubGlobal('scrollTo', vi.fn())
  window.history.replaceState(null, '', url)
  onTestFinished(cleanup)
  render(
    <Provider store={makeStore()}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  )
  return { catalog, user: userEvent.setup() }
}

/** The filters in the address bar. */
export function pageQuery() {
  return Object.fromEntries(new URLSearchParams(window.location.search))
}
