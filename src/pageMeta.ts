import { categories } from './modules/Home/categories.ts'

type PageMeta = {
  title: string
  description: string
}

const homeDescription =
  'Marketplace is an independent catalog of products and indicative store prices in Cyprus. We do not sell products.'

function normalizePath(pathname: string) {
  const path = pathname.split('?')[0].split('#')[0]
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1)
  return path || '/'
}

export function pageMeta(
  pathname: string,
  itemTitle?: string | null
): PageMeta {
  const path = normalizePath(pathname)

  if (path === '/') {
    return {
      title: 'Marketplace | Products and prices in Cyprus',
      description: homeDescription
    }
  }

  if (path === '/about') {
    return {
      title: 'About | Marketplace',
      description:
        'Who runs Marketplace and how we work with stores. An independent catalog for Cyprus. We do not sell products, take payment, or deliver orders.'
    }
  }

  if (path === '/how-it-works') {
    return {
      title: 'How it works | Marketplace',
      description:
        'Browse a category, compare indicative store prices for a product, then open the store that suits you.'
    }
  }

  if (path === '/privacy') {
    return {
      title: 'Privacy | Marketplace',
      description:
        'Marketplace stores a theme preference in your browser and counts clicks as daily totals, without data about you. Store links and Find deal open other sites, which have their own privacy policies.'
    }
  }

  if (path === '/terms') {
    return {
      title: 'Terms | Marketplace',
      description:
        'Marketplace is an informational catalog. Prices are indicative, and we do not sell products or process orders.'
    }
  }

  const itemMatch = path.match(/^\/categories\/([^/]+)\/items\/([^/]+)$/)
  if (itemMatch) {
    const categoryId = decodeURIComponent(itemMatch[1])
    const category = categories.find((entry) => entry.id === categoryId)
    const title = itemTitle?.trim()
    return {
      title: `${title || 'Product'} | Marketplace`,
      description: title
        ? `${title} in the Marketplace catalog for Cyprus. Compare indicative prices from stores.`
        : `Product details in the Marketplace catalog for Cyprus.${category ? ` ${category.title}.` : ''}`
    }
  }

  const categoryMatch = path.match(/^\/categories\/([^/]+)$/)
  if (categoryMatch) {
    const categoryId = decodeURIComponent(categoryMatch[1])
    const category = categories.find((entry) => entry.id === categoryId)
    if (category) {
      return {
        title: `${category.title} | Marketplace`,
        description: `${category.title}: ${category.detail}. Browse products and indicative prices in Cyprus.`
      }
    }
  }

  return {
    title: 'Page not found | Marketplace',
    description: homeDescription
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function applyDocumentMeta(
  template: string,
  title: string,
  description: string
) {
  return template
    .replace('<!--app-title-->', () => escapeHtml(title))
    .replace('<!--app-description-->', () => escapeHtml(description))
}
