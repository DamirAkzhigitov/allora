import { makeStore, type RootState } from './store.ts'
import { setupListeners } from '@reduxjs/toolkit/query'
import { hydrateRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'
import { createI18n } from './i18n/index.ts'
import { localeBasename, localeFromPath } from './i18n/locale.ts'
import './index.css'

declare global {
  interface Window {
    __PRELOADED_STATE__?: RootState
  }
}

const store = makeStore(window.__PRELOADED_STATE__)

setupListeners(store.dispatch)

delete window.__PRELOADED_STATE__

const locale = localeFromPath(window.location.pathname)
const i18n = await createI18n(locale)

hydrateRoot(
  document.getElementById('root')!,
  <Provider store={store}>
    <I18nextProvider i18n={i18n}>
      <BrowserRouter basename={localeBasename(locale)}>
        <App />
      </BrowserRouter>
    </I18nextProvider>
  </Provider>
)
