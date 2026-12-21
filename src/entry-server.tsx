import './index.css'
import { renderToString } from 'react-dom/server'
import { I18nextProvider } from 'react-i18next'
import { Provider } from 'react-redux'
import { StaticRouter } from 'react-router'
import App from './App'
import { categoryItemsArg } from './api/catalog.ts'
import { catalogApi } from './api/catalogApi.ts'
import { createI18n } from './i18n/index.ts'
import { localeBasename, localeFromPath, stripLocale } from './i18n/locale.ts'
import { categories } from './modules/Home/categories.ts'
import { applyDocumentMeta, pageMeta } from './pageMeta.ts'
import { makeStore } from './store'

function catalogRoute(url: string) {
  const queryIndex = url.indexOf('?')
  const path = queryIndex === -1 ? url : url.slice(0, queryIndex)
  const search = new URLSearchParams(
    queryIndex === -1 ? '' : url.slice(queryIndex + 1)
  )
  const itemMatch = path.match(/^\/categories\/([^/]+)\/items\/([^/]+)\/?$/)
  if (itemMatch) {
    return {
      categoryId: decodeURIComponent(itemMatch[1]),
      itemId: decodeURIComponent(itemMatch[2]),
      search
    }
  }
  const categoryMatch = path.match(/^\/categories\/([^/]+)\/?$/)
  if (categoryMatch) {
    return { categoryId: decodeURIComponent(categoryMatch[1]), search }
  }
  return null
}

export { applyDocumentMeta }

export async function render(url: string) {
  const store = makeStore()
  const locale = localeFromPath(url)
  const i18n = await createI18n(locale)
  const localUrl = stripLocale(url, locale)
  const route = catalogRoute(localUrl)
  const category = route
    ? categories.find((entry) => entry.id === route.categoryId)
    : undefined

  if (category && route?.itemId) {
    store.dispatch(
      catalogApi.endpoints.getItem.initiate({
        categoryId: category.id,
        itemId: route.itemId
      })
    )
  } else if (category) {
    store.dispatch(
      catalogApi.endpoints.getCategoryFilters.initiate(category.id)
    )
    store.dispatch(
      catalogApi.endpoints.getCategoryItems.initiate(
        categoryItemsArg(category.id, route?.search ?? new URLSearchParams())
      )
    )
  }

  await Promise.all(store.dispatch(catalogApi.util.getRunningQueriesThunk()))

  const html = renderToString(
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <StaticRouter basename={localeBasename(locale)} location={url}>
          <App />
        </StaticRouter>
      </I18nextProvider>
    </Provider>
  )

  const state = store.getState()
  const itemTitle =
    category && route?.itemId
      ? catalogApi.endpoints.getItem.select({
          categoryId: category.id,
          itemId: route.itemId
        })(state).data?.title
      : undefined
  const meta = pageMeta(localUrl, itemTitle)

  return {
    html,
    state,
    locale,
    title: meta.title,
    description: meta.description
  }
}
