import {
  IconArrowRight,
  IconBolt,
  IconBulb,
  IconChevronDown,
  IconChevronUp,
  IconDeviceDesktop,
  IconDeviceProjector,
  IconDeviceSpeaker,
  IconInfoCircle,
  IconLayoutGrid,
  IconList,
  IconPalette,
  IconRuler,
  IconSun,
  IconWifi,
  type Icon
} from '@tabler/icons-react'
import { useId, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import {
  CATEGORY_PAGE_SIZE,
  categoryItemsArg,
  categoryPageSearch,
  webUrl,
  type Attribute,
  type CategoryItemsArg,
  type FiltersResponse,
  type Item
} from '../../api/catalog.ts'
import {
  useGetCategoryFiltersQuery,
  useGetCategoryItemsQuery,
  useGetItemQuery
} from '../../api/catalogApi.ts'
import { countFindDeal, countStoreClick } from '../../api/counts.ts'
import { loadErrorMessage } from '../../api/errors.ts'
import { categories } from '../Home/categories.ts'
import { findDealUrl } from '../ItemPage/findDeal.ts'
import { OfferPrice } from '../StoreOffers/OfferPrice.tsx'
import {
  PRICE_NOTE,
  saleEndText,
  storeCountText
} from '../StoreOffers/priceText.ts'
import { StoreOffers } from '../StoreOffers/StoreOffers.tsx'
import { useCountShown } from '../StoreOffers/useCountShown.ts'
import {
  formatOption,
  itemHighlights,
  itemTags,
  selectedValues
} from './itemFormat.ts'
import './CategoryView.css'

type ViewMode = 'list' | 'grid'

type FilterGroup = FiltersResponse['subcategories'][number]

const specIcons: Record<string, Icon> = {
  brightness_lumens: IconSun,
  resolution: IconDeviceDesktop,
  wireless: IconWifi,
  features: IconWifi,
  technology: IconDeviceProjector,
  light_source: IconBulb,
  throw_type: IconRuler,
  color: IconPalette,
  power_w: IconBolt,
  channels: IconDeviceSpeaker
}

function SpecIcon({ name }: { name: string }) {
  const Glyph = specIcons[name] ?? IconInfoCircle
  return (
    <Glyph
      className="category-icon"
      size={18}
      stroke={1.7}
      aria-hidden="true"
    />
  )
}

function Chevron({ open }: { open: boolean }) {
  const Glyph = open ? IconChevronUp : IconChevronDown
  return (
    <Glyph
      className="category-chevron"
      size={14}
      stroke={1.7}
      aria-hidden="true"
    />
  )
}

function FilterSection({
  title,
  open,
  onToggle,
  children
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <section className="category-filter-section">
      <button
        type="button"
        className="category-filter-toggle"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span>{title}</span>
        <Chevron open={open} />
      </button>
      {open ? <div>{children}</div> : null}
    </section>
  )
}

function RangeFilter({
  min,
  max,
  onApply
}: {
  min: string
  max: string
  onApply: (nextMin: string, nextMax: string) => void
}) {
  const [draftMin, setDraftMin] = useState(min)
  const [draftMax, setDraftMax] = useState(max)

  function apply() {
    if (draftMin === min && draftMax === max) return
    onApply(draftMin.trim(), draftMax.trim())
  }

  return (
    <div className="category-range">
      <input
        inputMode="decimal"
        placeholder="from"
        aria-label="from"
        value={draftMin}
        onChange={(event) => setDraftMin(event.target.value)}
        onBlur={apply}
        onKeyDown={(event) => {
          if (event.key === 'Enter') apply()
        }}
      />
      <input
        inputMode="decimal"
        placeholder="to"
        aria-label="to"
        value={draftMax}
        onChange={(event) => setDraftMax(event.target.value)}
        onBlur={apply}
        onKeyDown={(event) => {
          if (event.key === 'Enter') apply()
        }}
      />
    </div>
  )
}

function AttributeFilter({
  attribute,
  label,
  specs,
  open,
  onToggle,
  onChange,
  onRange
}: {
  attribute: Attribute
  label: string
  specs: Record<string, string> | undefined
  open: boolean
  onToggle: () => void
  onChange: (key: string, value: string) => void
  onRange: (key: string, min: string, max: string) => void
}) {
  if (!attribute.filterable) return null

  const title = attribute.unit ? `${label}, ${attribute.unit}` : label

  if (attribute.type === 'integer' || attribute.type === 'decimal') {
    return (
      <FilterSection title={title} open={open} onToggle={onToggle}>
        <RangeFilter
          key={`${specs?.[`${attribute.key}_min`] ?? ''}:${specs?.[`${attribute.key}_max`] ?? ''}`}
          min={specs?.[`${attribute.key}_min`] ?? ''}
          max={specs?.[`${attribute.key}_max`] ?? ''}
          onApply={(min, max) => onRange(attribute.key, min, max)}
        />
      </FilterSection>
    )
  }

  if (attribute.type === 'boolean') {
    const current = specs?.[attribute.key] ?? ''
    return (
      <FilterSection title={title} open={open} onToggle={onToggle}>
        <label className="category-check">
          <input
            type="checkbox"
            checked={current === 'true'}
            onChange={() =>
              onChange(attribute.key, current === 'true' ? '' : 'true')
            }
          />
          Yes
        </label>
      </FilterSection>
    )
  }

  const selected = selectedValues(specs, attribute.key)
  const multiple = attribute.type === 'multi_enum'

  return (
    <FilterSection title={title} open={open} onToggle={onToggle}>
      <ul className="category-check-list">
        {attribute.options.map((option) => {
          const checked = selected.includes(option)
          return (
            <li key={option}>
              <label className="category-check">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    if (multiple) {
                      const next = checked
                        ? selected.filter((value) => value !== option)
                        : [...selected, option]
                      onChange(attribute.key, next.join(','))
                      return
                    }
                    onChange(attribute.key, checked ? '' : option)
                  }}
                />
                {formatOption(option)}
              </label>
            </li>
          )
        })}
      </ul>
    </FilterSection>
  )
}

function CategoryItemMedia({ item, href }: { item: Item; href: string }) {
  const initial =
    (item.brand || item.title).trim().charAt(0).toUpperCase() || '•'
  const src = webUrl(item.image)
  const [failedSrc, setFailedSrc] = useState('')
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <Link
      className="category-item-media"
      to={href}
      aria-hidden="true"
      tabIndex={-1}
    >
      {showImage ? (
        <img src={src} alt="" onError={() => setFailedSrc(src)} />
      ) : (
        <span>{initial}</span>
      )}
    </Link>
  )
}

function CategoryCard({
  item,
  categoryId,
  filters,
  view,
  loadedAt
}: {
  item: Item
  categoryId: string
  filters: FiltersResponse | undefined
  view: ViewMode
  /** When the list of products was loaded. */
  loadedAt: number | undefined
}) {
  const href = `/categories/${categoryId}/items/${item.id}`
  const tags = itemTags(item)
  const highlights = itemHighlights(item, filters)
  const [storeList, setStoreList] = useState<'unopened' | 'open' | 'closed'>(
    'unopened'
  )
  const storeListId = useId()
  // The list of products comes without stores, so they load on the first open
  const stores = useGetItemQuery(
    { categoryId, itemId: item.id },
    { skip: storeList === 'unopened' }
  )
  // Once loaded, "From" has to match the list, even if the price just changed
  const {
    fromPrice,
    fromCurrency,
    fromOldPrice,
    fromSaleEndsAt,
    storeCount,
    hasStoreLink
  } = stores.data ?? item
  const saleEnd = fromOldPrice ? saleEndText(fromSaleEndsAt, loadedAt) : null
  const storesOpen = storeList === 'open' && fromPrice !== null
  useCountShown(storesOpen ? stores.data : undefined)

  return (
    <li
      className={
        view === 'grid' ? 'category-item category-item--grid' : 'category-item'
      }
    >
      <CategoryItemMedia item={item} href={href} />
      <div className="category-item-body">
        <h2>
          <Link to={href}>{item.title}</Link>
        </h2>
        {tags.length > 0 ? (
          <ul className="category-item-tags">
            {tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        ) : null}
        {highlights.length > 0 ? (
          <dl className="category-item-specs">
            {highlights.map((spec) => (
              <div key={spec.key}>
                <SpecIcon name={spec.key} />
                <div>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      <div className="category-item-buy">
        {fromPrice !== null ? (
          <button
            type="button"
            className={
              fromOldPrice
                ? 'category-item-from category-item-from--sale'
                : 'category-item-from'
            }
            aria-expanded={storesOpen}
            aria-controls={storesOpen ? storeListId : undefined}
            onClick={() => setStoreList(storesOpen ? 'closed' : 'open')}
          >
            <span className="category-item-price">
              From{' '}
              <OfferPrice
                price={fromPrice}
                currency={fromCurrency}
                oldPrice={fromOldPrice}
              />
              {saleEnd ? (
                <>
                  {' '}
                  <span className="category-item-until">{saleEnd}</span>
                </>
              ) : null}
            </span>{' '}
            <span className="category-item-dot">·</span>{' '}
            <span className="category-item-count">
              {storeCountText(storeCount)}
              <Chevron open={storesOpen} />
            </span>
          </button>
        ) : (
          <p className="category-item-stock">Not in stock right now</p>
        )}
        {hasStoreLink ? null : (
          <a
            className="find-deal"
            href={findDealUrl(item)}
            target="_blank"
            rel="noopener noreferrer"
            {...countFindDeal(item)}
          >
            Find deal
            <IconArrowRight size={16} stroke={2} aria-hidden="true" />
          </a>
        )}
      </div>
      {storesOpen ? (
        <div id={storeListId} className="category-item-stores">
          {stores.data ? (
            <StoreOffers
              offers={stores.data.offers}
              loadedAt={loadedAt}
              label={`Stores that have ${item.title}`}
              note={PRICE_NOTE}
              onStoreClick={(offer) => countStoreClick(item, offer)}
            />
          ) : stores.isError && !stores.isFetching ? (
            <p role="alert">
              {loadErrorMessage(stores.error, 'Stores could not be loaded.')}{' '}
              <button type="button" onClick={() => void stores.refetch()}>
                Try again
              </button>
            </p>
          ) : (
            <p role="status">Loading stores…</p>
          )}
        </div>
      ) : null}
    </li>
  )
}

export function CategoryView() {
  const { categoryId = '' } = useParams()
  const category = categories.find((entry) => entry.id === categoryId)
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState<ViewMode>('list')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [closedSections, setClosedSections] = useState<Record<string, boolean>>(
    {}
  )
  const query = categoryItemsArg(category?.id ?? '', searchParams)
  const {
    currentData,
    data,
    error,
    fulfilledTimeStamp,
    isError,
    isFetching,
    isSuccess,
    isUninitialized
  } = useGetCategoryItemsQuery(query, { skip: !category })
  const filtersQuery = useGetCategoryFiltersQuery(category?.id ?? '', {
    skip: !category
  })
  const filters = filtersQuery.data
  const sameCategoryData =
    data && data.items.every((item) => item.categoryId === category?.id)
      ? data
      : undefined
  const shown = currentData ?? sameCategoryData
  const items = shown?.items ?? []
  const total = shown?.total ?? 0
  const shownOffset = shown?.offset ?? query.offset
  const pageStart = total === 0 ? 0 : shownOffset + 1
  const pageEnd = shownOffset + items.length
  const canPrev = shownOffset > 0
  const canNext = shown ? shownOffset + items.length < total : false
  const showPager = total > CATEGORY_PAGE_SIZE
  const selectedSubcategory = filters?.subcategories.find(
    (entry) => entry.id === query.subcategory
  )
  const filterGroups: FilterGroup[] = selectedSubcategory
    ? [selectedSubcategory]
    : (filters?.subcategories.filter((group) =>
        group.attributes.some((attribute) => attribute.filterable)
      ) ?? [])
  const sortableAttributes = filterGroups.flatMap((group) =>
    group.attributes
      .filter((attribute) => attribute.sortable)
      .map((attribute) => ({
        key: attribute.key,
        label: attributeLabel(group, attribute),
        subcategoryId: group.id
      }))
  )

  function attributeLabel(group: FilterGroup, attribute: Attribute) {
    return selectedSubcategory
      ? attribute.label
      : `${group.title}: ${attribute.label}`
  }

  function sectionOpen(id: string) {
    return !closedSections[id]
  }

  function toggleSection(id: string) {
    setClosedSections((current) => ({ ...current, [id]: !current[id] }))
  }

  function updateQuery(patch: Partial<CategoryItemsArg>, resetOffset = true) {
    const next: CategoryItemsArg = {
      ...query,
      ...patch,
      specs: 'specs' in patch ? patch.specs : query.specs
    }
    if (resetOffset) next.offset = 0
    const subcategoryChanged =
      'subcategory' in patch &&
      patch.subcategory !== query.subcategory &&
      !('specs' in patch)
    if (subcategoryChanged) {
      delete next.specs
      if (
        !('sort' in patch) &&
        next.sort &&
        next.sort !== 'price' &&
        next.sort !== '-price'
      )
        delete next.sort
    }
    if (!next.subcategory) {
      delete next.subcategory
      delete next.specs
      if (next.sort && next.sort !== 'price' && next.sort !== '-price')
        delete next.sort
    }
    if (!next.sort) delete next.sort
    if (!next.available) delete next.available
    if (!next.specs || Object.keys(next.specs).length === 0) delete next.specs
    setSearchParams(categoryPageSearch(next))
    window.scrollTo(0, 0)
  }

  function setSpec(subcategory: string, key: string, value: string) {
    const specs = { ...(query.specs ?? {}) }
    if (value) specs[key] = value
    else delete specs[key]
    updateQuery({ specs, subcategory })
  }

  function setRange(
    subcategory: string,
    key: string,
    min: string,
    max: string
  ) {
    const specs = { ...(query.specs ?? {}) }
    if (min) specs[`${key}_min`] = min
    else delete specs[`${key}_min`]
    if (max) specs[`${key}_max`] = max
    else delete specs[`${key}_max`]
    updateQuery({ specs, subcategory })
  }

  function resetFilters() {
    updateQuery({
      subcategory: undefined,
      available: undefined,
      specs: undefined
    })
  }

  if (!category) {
    return (
      <main className="page">
        <p className="page-missing">Category not found.</p>
        <p>
          <Link className="page-back" to="/">
            All categories
          </Link>
        </p>
      </main>
    )
  }

  const sortOptions = [
    { id: 'price', value: 'price', label: 'Price: Low to High' },
    { id: '-price', value: '-price', label: 'Price: High to Low' },
    ...sortableAttributes.map((attribute) => ({
      id: `${attribute.subcategoryId}:${attribute.key}`,
      value: attribute.key,
      label: attribute.label,
      subcategoryId: attribute.subcategoryId
    })),
    { id: 'name', value: '', label: 'Name' }
  ]

  const availableNow = (
    <>
      <input
        type="checkbox"
        checked={query.available === 'true'}
        onChange={() =>
          updateQuery({
            available: query.available === 'true' ? undefined : 'true'
          })
        }
      />
      Available now
    </>
  )

  return (
    <main className="page category-page">
      <h1 className="sr-only">
        {selectedSubcategory?.title ?? category.title}
      </h1>
      <button
        type="button"
        className="category-filters-toggle"
        aria-expanded={filtersOpen}
        onClick={() => setFiltersOpen((open) => !open)}
      >
        Filters
      </button>
      <div className="category-layout">
        <aside
          className={
            filtersOpen ? 'category-filters is-open' : 'category-filters'
          }
          aria-label="Catalog filters"
        >
          <div className="category-filters-head">
            <h2>Filters</h2>
            <button
              type="button"
              className="category-reset"
              onClick={resetFilters}
            >
              Reset all
            </button>
          </div>
          <FilterSection
            title="Category"
            open={sectionOpen('category')}
            onToggle={() => toggleSection('category')}
          >
            <ul className="category-check-list">
              <li>
                <label className="category-check">
                  <input
                    type="checkbox"
                    checked={!query.subcategory}
                    onChange={() => updateQuery({ subcategory: undefined })}
                  />
                  All {category.title}
                </label>
              </li>
              {(filters?.subcategories ?? []).map((subcategory) => (
                <li key={subcategory.id}>
                  <label className="category-check">
                    <input
                      type="checkbox"
                      checked={query.subcategory === subcategory.id}
                      onChange={() =>
                        updateQuery({
                          subcategory:
                            query.subcategory === subcategory.id
                              ? undefined
                              : subcategory.id
                        })
                      }
                    />
                    {subcategory.title}
                  </label>
                </li>
              ))}
            </ul>
          </FilterSection>
          {selectedSubcategory ? (
            <FilterSection
              title={selectedSubcategory.title}
              open={sectionOpen(selectedSubcategory.id)}
              onToggle={() => toggleSection(selectedSubcategory.id)}
            >
              <label className="category-check">{availableNow}</label>
            </FilterSection>
          ) : (
            <label className="category-check category-available">
              {availableNow}
            </label>
          )}
          {filterGroups.flatMap((group) =>
            group.attributes.map((attribute) => (
              <AttributeFilter
                key={`${group.id}-${attribute.key}`}
                attribute={attribute}
                label={attributeLabel(group, attribute)}
                specs={query.specs}
                open={sectionOpen(`${group.id}-${attribute.key}`)}
                onToggle={() => toggleSection(`${group.id}-${attribute.key}`)}
                onChange={(key, value) => setSpec(group.id, key, value)}
                onRange={(key, min, max) => setRange(group.id, key, min, max)}
              />
            ))
          )}
          {filtersQuery.isError ? (
            <p className="page-missing">Filters could not be loaded.</p>
          ) : null}
        </aside>
        <section>
          <div className="category-toolbar">
            <div
              className="category-sort"
              role="group"
              aria-label="Sort products"
            >
              <span className="category-sort-label">Sort by:</span>
              {sortOptions.map((option) => {
                const active =
                  option.value === ''
                    ? !query.sort
                    : query.sort === option.value ||
                      query.sort === `-${option.value}`
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={active ? 'is-active' : undefined}
                    aria-pressed={active}
                    onClick={() => {
                      if (option.value === '') {
                        updateQuery({ sort: undefined })
                        return
                      }
                      if ('subcategoryId' in option) {
                        updateQuery({
                          sort: option.value,
                          subcategory: option.subcategoryId
                        })
                        return
                      }
                      updateQuery({ sort: option.value })
                    }}
                  >
                    {option.label}
                    {active ? (
                      <IconChevronDown
                        size={14}
                        stroke={1.8}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                )
              })}
            </div>
            <div className="category-view" role="group" aria-label="View">
              <button
                type="button"
                className={view === 'list' ? 'is-active' : undefined}
                aria-pressed={view === 'list'}
                aria-label="List view"
                onClick={() => setView('list')}
              >
                <IconList size={18} stroke={1.7} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={view === 'grid' ? 'is-active' : undefined}
                aria-pressed={view === 'grid'}
                aria-label="Grid view"
                onClick={() => setView('grid')}
              >
                <IconLayoutGrid size={18} stroke={1.7} aria-hidden="true" />
              </button>
            </div>
          </div>
          {isError ? (
            <p className="page-missing">
              {loadErrorMessage(error, 'Items could not be loaded.')}
            </p>
          ) : null}
          {(isFetching || isUninitialized) && items.length === 0 ? (
            <p className="category-status">Loading items…</p>
          ) : null}
          {isSuccess && currentData && currentData.items.length === 0 ? (
            <p className="category-status">No items yet.</p>
          ) : null}
          <ul
            className={
              view === 'grid'
                ? 'category-list category-list--grid'
                : 'category-list'
            }
          >
            {items.map((item) => (
              <CategoryCard
                key={item.id}
                item={item}
                categoryId={category.id}
                filters={filters}
                view={view}
                loadedAt={fulfilledTimeStamp}
              />
            ))}
          </ul>
          {showPager ? (
            <nav className="page-pager" aria-label="Catalog pages">
              <button
                type="button"
                disabled={!canPrev}
                onClick={() =>
                  updateQuery(
                    { offset: Math.max(0, query.offset - CATEGORY_PAGE_SIZE) },
                    false
                  )
                }
              >
                Previous
              </button>
              <p>
                {pageStart}–{pageEnd} of {total}
              </p>
              <button
                type="button"
                disabled={!canNext}
                onClick={() =>
                  updateQuery(
                    { offset: query.offset + CATEGORY_PAGE_SIZE },
                    false
                  )
                }
              >
                Next
              </button>
            </nav>
          ) : null}
          <p className="category-note">Prices are indicative and may change.</p>
        </section>
      </div>
    </main>
  )
}
