import type { FiltersResponse, Item } from '../../api/catalog.ts'

export function formatOption(value: string) {
  return value.replaceAll('_', ' ')
}

export function formatSpecValue(value: unknown, unit: string) {
  const text = Array.isArray(value)
    ? value.map((entry) => formatOption(String(entry))).join(', ')
    : typeof value === 'boolean'
      ? value
        ? 'Yes'
        : 'No'
      : formatOption(String(value)).replace(/(\d)\s*[x×]\s*(\d)/gi, '$1×$2')
  return unit ? `${text} ${unit}` : text
}

export function specMeta(
  filters: FiltersResponse | undefined,
  subcategoryId: string,
  key: string
) {
  const groups = subcategoryId
    ? (filters?.subcategories.filter((entry) => entry.id === subcategoryId) ??
      [])
    : (filters?.subcategories ?? [])
  for (const group of groups) {
    const attribute = group.attributes.find((entry) => entry.key === key)
    if (attribute) return attribute
  }
  return undefined
}

export function mentionsWireless(item: Item) {
  return /wireless|wi-?fi/i.test(`${item.title} ${item.detail}`)
}

export function itemTags(item: Item) {
  const tags: string[] = []
  const push = (value: string) => {
    const label = formatOption(value).trim()
    if (label && !tags.some((tag) => tag.toLowerCase() === label.toLowerCase()))
      tags.push(label)
  }

  if (item.brand) push(item.brand)
  for (const key of [
    'technology',
    'light_source',
    'resolution',
    'channels',
    'color'
  ]) {
    const value = item.specs[key]
    if (typeof value === 'string') push(value)
  }
  const features = item.specs.features
  if (Array.isArray(features)) {
    for (const feature of features) push(String(feature))
  }
  if (mentionsWireless(item)) {
    const wirelessAt = tags.findIndex((tag) => tag.toLowerCase() === 'wireless')
    if (wirelessAt >= 0) tags.splice(wirelessAt, 1)
    tags.splice(Math.min(tags.length, 3), 0, 'Wireless')
  }
  return tags.slice(0, 4)
}

/** "screen_in" as "Screen in", for a spec that the filters do not name. */
function readableName(key: string) {
  const name = formatOption(key)
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** The specs with the labels and units of the category's filters. */
export function itemSpecs(
  item: Item,
  filters: FiltersResponse | undefined,
  keys = Object.keys(item.specs)
) {
  return keys.map((key) => {
    const attribute = specMeta(filters, item.subcategoryId, key)
    return {
      key,
      label: attribute?.label ?? readableName(key),
      value: formatSpecValue(item.specs[key], attribute?.unit ?? '')
    }
  })
}

export function itemHighlights(
  item: Item,
  filters: FiltersResponse | undefined
) {
  const preferred = [
    'brightness_lumens',
    'resolution',
    'light_source',
    'technology',
    'channels'
  ]
  const keys = [
    ...preferred.filter((key) => key in item.specs),
    ...Object.keys(item.specs).filter((key) => !preferred.includes(key))
  ]
  const highlights = itemSpecs(item, filters, keys.slice(0, 3))

  if (highlights.length < 3 && mentionsWireless(item)) {
    highlights.push({ key: 'wireless', label: 'Wireless', value: 'Yes' })
  }
  return highlights.slice(0, 3)
}

export function selectedValues(
  specs: Record<string, string> | undefined,
  key: string
) {
  return (specs?.[key] ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
}
