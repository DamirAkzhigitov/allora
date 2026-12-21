export const locales = ['en', 'el'] as const

export type Locale = (typeof locales)[number]

export const defaultLocale = 'en' satisfies Locale

/** The default locale has no URL prefix; the others live under `/<locale>`. */
export function localeFromPath(path: string): Locale {
  const segment = path.split(/[/?#]/)[1]
  return locales.find((locale) => locale === segment) ?? defaultLocale
}

export function localeBasename(locale: Locale) {
  return locale === defaultLocale ? '/' : `/${locale}`
}

export function stripLocale(path: string, locale: Locale) {
  if (locale === defaultLocale) return path
  const rest = path.slice(localeBasename(locale).length)
  return rest.startsWith('/') ? rest : `/${rest}`
}
