import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { defaultLocale, type Locale } from './locale.ts'
import en from './locales/en.json'

// Loaded on demand, so the browser only downloads the locale it shows.
const messageLoaders: Record<
  Exclude<Locale, typeof defaultLocale>,
  () => Promise<{ default: object }>
> = {
  el: () => import('./locales/el.json')
}

/** Returns a new instance each time so server requests never share a locale. */
export async function createI18n(locale: Locale) {
  const i18n = createInstance()
  await i18n.use(initReactI18next).init({
    lng: locale,
    fallbackLng: defaultLocale,
    resources: {
      en: { translation: en },
      ...(locale !== defaultLocale && {
        [locale]: { translation: (await messageLoaders[locale]()).default }
      })
    },
    // React already escapes interpolated values.
    interpolation: { escapeValue: false }
  })
  return i18n
}
