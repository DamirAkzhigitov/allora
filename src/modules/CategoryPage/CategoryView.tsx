import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import {
    CATEGORY_PAGE_SIZE,
    categoryItemsArg,
    categoryPageSearch,
    type Attribute,
    type CategoryItemsArg,
    type FiltersResponse,
    type Item
} from '../../api/catalog.ts';
import { useGetCategoryFiltersQuery, useGetCategoryItemsQuery } from '../../api/catalogApi.ts';
import { categories } from '../Home/categories.ts';
import { findDealUrl } from '../ItemPage/findDeal.ts';
import './CategoryView.css';

type ViewMode = 'list' | 'grid';

function formatOption(value: string) {
    return value.replaceAll('_', ' ');
}

function formatSpecValue(value: unknown, unit: string) {
    const text = Array.isArray(value)
        ? value.map((entry) => formatOption(String(entry))).join(', ')
        : typeof value === 'boolean'
          ? value
              ? 'Yes'
              : 'No'
          : formatOption(String(value));
    return unit ? `${text} ${unit}` : text;
}

function specMeta(filters: FiltersResponse | undefined, subcategoryId: string, key: string) {
    const groups = subcategoryId
        ? (filters?.subcategories.filter((entry) => entry.id === subcategoryId) ?? [])
        : (filters?.subcategories ?? []);
    for (const group of groups) {
        const attribute = group.attributes.find((entry) => entry.key === key);
        if (attribute) return attribute;
    }
    return undefined;
}

function itemSpecs(item: Item, filters: FiltersResponse | undefined) {
    return Object.entries(item.specs)
        .slice(0, 4)
        .map(([key, value]) => {
            const attribute = specMeta(filters, item.subcategoryId, key);
            return {
                key,
                label: attribute?.label ?? formatOption(key),
                value: formatSpecValue(value, attribute?.unit ?? '')
            };
        });
}

function selectedValues(specs: Record<string, string> | undefined, key: string) {
    return (specs?.[key] ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
}

function RangeFilter({
    label,
    unit,
    min,
    max,
    onApply
}: {
    label: string;
    unit: string;
    min: string;
    max: string;
    onApply: (nextMin: string, nextMax: string) => void;
}) {
    const [draftMin, setDraftMin] = useState(min);
    const [draftMax, setDraftMax] = useState(max);

    function apply() {
        if (draftMin === min && draftMax === max) return;
        onApply(draftMin.trim(), draftMax.trim());
    }

    return (
        <fieldset className="category-filter">
            <legend>
                {label}
                {unit ? `, ${unit}` : ''}
            </legend>
            <div className="category-range">
                <input
                    inputMode="decimal"
                    placeholder="from"
                    value={draftMin}
                    onChange={(event) => setDraftMin(event.target.value)}
                    onBlur={apply}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') apply();
                    }}
                />
                <input
                    inputMode="decimal"
                    placeholder="to"
                    value={draftMax}
                    onChange={(event) => setDraftMax(event.target.value)}
                    onBlur={apply}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') apply();
                    }}
                />
            </div>
        </fieldset>
    );
}

function AttributeFilter({
    attribute,
    specs,
    onChange,
    onRange
}: {
    attribute: Attribute;
    specs: Record<string, string> | undefined;
    onChange: (key: string, value: string) => void;
    onRange: (key: string, min: string, max: string) => void;
}) {
    if (!attribute.filterable) return null;

    if (attribute.type === 'integer' || attribute.type === 'decimal') {
        return (
            <RangeFilter
                key={`${specs?.[`${attribute.key}_min`] ?? ''}:${specs?.[`${attribute.key}_max`] ?? ''}`}
                label={attribute.label}
                unit={attribute.unit}
                min={specs?.[`${attribute.key}_min`] ?? ''}
                max={specs?.[`${attribute.key}_max`] ?? ''}
                onApply={(min, max) => onRange(attribute.key, min, max)}
            />
        );
    }

    if (attribute.type === 'boolean') {
        const current = specs?.[attribute.key] ?? '';
        return (
            <fieldset className="category-filter">
                <legend>{attribute.label}</legend>
                <label>
                    <input
                        type="checkbox"
                        checked={current === 'true'}
                        onChange={() => onChange(attribute.key, current === 'true' ? '' : 'true')}
                    />
                    Yes
                </label>
            </fieldset>
        );
    }

    const selected = selectedValues(specs, attribute.key);
    const multiple = attribute.type === 'multi_enum';

    return (
        <fieldset className="category-filter">
            <legend>{attribute.label}</legend>
            <ul>
                {attribute.options.map((option) => {
                    const checked = selected.includes(option);
                    return (
                        <li key={option}>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                        if (multiple) {
                                            const next = checked
                                                ? selected.filter((value) => value !== option)
                                                : [...selected, option];
                                            onChange(attribute.key, next.join(','));
                                            return;
                                        }
                                        onChange(attribute.key, checked ? '' : option);
                                    }}
                                />
                                {formatOption(option)}
                            </label>
                        </li>
                    );
                })}
            </ul>
        </fieldset>
    );
}

function CategoryCard({
    item,
    categoryId,
    filters,
    view
}: {
    item: Item;
    categoryId: string;
    filters: FiltersResponse | undefined;
    view: ViewMode;
}) {
    const href = `/categories/${categoryId}/items/${item.id}`;
    const specs = itemSpecs(item, filters);
    const initial = (item.brand || item.title).trim().charAt(0).toUpperCase() || '•';

    return (
        <li className={view === 'grid' ? 'category-item category-item--grid' : 'category-item'}>
            <Link className="category-item-media" to={href} aria-hidden="true" tabIndex={-1}>
                <span>{initial}</span>
            </Link>
            <div className="category-item-body">
                <h2>
                    <Link to={href}>{item.title}</Link>
                </h2>
                {item.brand ? <p className="category-item-brand">{item.brand}</p> : null}
                {specs.length > 0 ? (
                    <dl className="category-item-specs">
                        {specs.map((spec) => (
                            <div key={spec.key}>
                                <dt>{spec.label}</dt>
                                <dd>{spec.value}</dd>
                            </div>
                        ))}
                    </dl>
                ) : null}
            </div>
            <div className="category-item-buy">
                {item.fromPrice ? (
                    <p className="category-item-price">
                        From {item.fromPrice} {item.fromCurrency}
                    </p>
                ) : (
                    <p className="category-item-price">No price yet</p>
                )}
                <p className="category-item-stock">
                    {item.available ? 'Available' : 'Unavailable'}
                </p>
                <a
                    className="find-deal"
                    href={findDealUrl(item)}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Find deal
                </a>
            </div>
        </li>
    );
}

export function CategoryView() {
    const { categoryId = '' } = useParams();
    const category = categories.find((entry) => entry.id === categoryId);
    const [searchParams, setSearchParams] = useSearchParams();
    const [view, setView] = useState<ViewMode>('list');
    const [filtersOpen, setFiltersOpen] = useState(false);
    const query = categoryItemsArg(category?.id ?? '', searchParams);
    const { currentData, data, isError, isFetching, isSuccess, isUninitialized } =
        useGetCategoryItemsQuery(query, { skip: !category });
    const filtersQuery = useGetCategoryFiltersQuery(category?.id ?? '', { skip: !category });
    const filters = filtersQuery.data;
    const sameCategoryData =
        data && data.items.every((item) => item.categoryId === category?.id) ? data : undefined;
    const shown = currentData ?? sameCategoryData;
    const items = shown?.items ?? [];
    const total = shown?.total ?? 0;
    const shownOffset = shown?.offset ?? query.offset;
    const pageStart = total === 0 ? 0 : shownOffset + 1;
    const pageEnd = shownOffset + items.length;
    const canPrev = shownOffset > 0;
    const canNext = shown ? shownOffset + items.length < total : false;
    const showPager = total > CATEGORY_PAGE_SIZE;
    const selectedSubcategory = filters?.subcategories.find(
        (entry) => entry.id === query.subcategory
    );
    const sortableAttributes =
        selectedSubcategory?.attributes.filter((attribute) => attribute.sortable) ?? [];

    function updateQuery(patch: Partial<CategoryItemsArg>, resetOffset = true) {
        const next: CategoryItemsArg = {
            ...query,
            ...patch,
            specs: patch.specs ?? query.specs
        };
        if (resetOffset) next.offset = 0;
        if ('subcategory' in patch && patch.subcategory !== query.subcategory) {
            delete next.specs;
            if (next.sort && next.sort !== 'price' && next.sort !== '-price') delete next.sort;
        }
        if (!next.subcategory) {
            delete next.subcategory;
            delete next.specs;
            if (next.sort && next.sort !== 'price' && next.sort !== '-price') delete next.sort;
        }
        if (!next.sort) delete next.sort;
        if (!next.available) delete next.available;
        if (!next.specs || Object.keys(next.specs).length === 0) delete next.specs;
        setSearchParams(categoryPageSearch(next));
        window.scrollTo(0, 0);
    }

    function setSpec(key: string, value: string) {
        const specs = { ...(query.specs ?? {}) };
        if (value) specs[key] = value;
        else delete specs[key];
        updateQuery({ specs });
    }

    function setRange(minKey: string, maxKey: string, min: string, max: string) {
        const specs = { ...(query.specs ?? {}) };
        if (min) specs[minKey] = min;
        else delete specs[minKey];
        if (max) specs[maxKey] = max;
        else delete specs[maxKey];
        updateQuery({ specs });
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
        );
    }

    return (
        <main className="page category-page">
            <nav className="category-crumbs" aria-label="Breadcrumb">
                <Link to="/">Categories</Link>
                <span aria-hidden="true">/</span>
                {selectedSubcategory ? (
                    <>
                        <Link to={`/categories/${category.id}`}>{category.title}</Link>
                        <span aria-hidden="true">/</span>
                        <span>{selectedSubcategory.title}</span>
                    </>
                ) : (
                    <span>{category.title}</span>
                )}
            </nav>
            <header className="category-heading">
                <div>
                    <h1>{selectedSubcategory?.title ?? category.title}</h1>
                    <p>{selectedSubcategory?.detail ?? category.detail}</p>
                </div>
                {total > 0 ? (
                    <p className="category-count">
                        {total} {total === 1 ? 'product' : 'products'}
                    </p>
                ) : null}
            </header>
            <p className="page-note">Prices are indicative and may change.</p>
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
                    className={filtersOpen ? 'category-filters is-open' : 'category-filters'}
                    aria-label="Catalog filters"
                >
                    <section>
                        <h2>Category</h2>
                        <ul className="category-tree">
                            <li>
                                <button
                                    type="button"
                                    className={!query.subcategory ? 'is-active' : undefined}
                                    onClick={() => updateQuery({ subcategory: undefined })}
                                >
                                    All {category.title.toLowerCase()}
                                </button>
                            </li>
                            {(filters?.subcategories ?? []).map((subcategory) => (
                                <li key={subcategory.id}>
                                    <button
                                        type="button"
                                        className={
                                            query.subcategory === subcategory.id
                                                ? 'is-active'
                                                : undefined
                                        }
                                        onClick={() => updateQuery({ subcategory: subcategory.id })}
                                    >
                                        {subcategory.title}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                    <label className="category-available">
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
                    </label>
                    {selectedSubcategory?.attributes.map((attribute) => (
                        <AttributeFilter
                            key={attribute.key}
                            attribute={attribute}
                            specs={query.specs}
                            onChange={setSpec}
                            onRange={(key, min, max) =>
                                setRange(`${key}_min`, `${key}_max`, min, max)
                            }
                        />
                    ))}
                    {filtersQuery.isError ? (
                        <p className="page-missing">Filters could not be loaded.</p>
                    ) : null}
                </aside>
                <section className="category-results">
                    <div className="category-toolbar">
                        <div className="category-sort" role="group" aria-label="Sort products">
                            <button
                                type="button"
                                className={!query.sort ? 'is-active' : undefined}
                                onClick={() => updateQuery({ sort: undefined })}
                            >
                                by name
                            </button>
                            <button
                                type="button"
                                className={query.sort === 'price' ? 'is-active' : undefined}
                                onClick={() => updateQuery({ sort: 'price' })}
                            >
                                by price
                            </button>
                            <button
                                type="button"
                                className={query.sort === '-price' ? 'is-active' : undefined}
                                onClick={() => updateQuery({ sort: '-price' })}
                            >
                                by price, high to low
                            </button>
                            {sortableAttributes.map((attribute) => (
                                <button
                                    key={attribute.key}
                                    type="button"
                                    className={
                                        query.sort === attribute.key ||
                                        query.sort === `-${attribute.key}`
                                            ? 'is-active'
                                            : undefined
                                    }
                                    onClick={() =>
                                        updateQuery({
                                            sort:
                                                query.sort === attribute.key
                                                    ? `-${attribute.key}`
                                                    : attribute.key
                                        })
                                    }
                                >
                                    by {attribute.label.toLowerCase()}
                                </button>
                            ))}
                        </div>
                        <div className="category-view" role="group" aria-label="View">
                            <button
                                type="button"
                                className={view === 'list' ? 'is-active' : undefined}
                                onClick={() => setView('list')}
                            >
                                List
                            </button>
                            <button
                                type="button"
                                className={view === 'grid' ? 'is-active' : undefined}
                                onClick={() => setView('grid')}
                            >
                                Grid
                            </button>
                        </div>
                    </div>
                    {isError ? <p className="page-missing">Items could not be loaded.</p> : null}
                    {(isFetching || isUninitialized) && items.length === 0 ? (
                        <p>Loading items…</p>
                    ) : null}
                    {isSuccess && currentData && currentData.items.length === 0 ? (
                        <p>No items yet.</p>
                    ) : null}
                    <ul
                        className={
                            view === 'grid' ? 'category-list category-list--grid' : 'category-list'
                        }
                    >
                        {items.map((item) => (
                            <CategoryCard
                                key={item.id}
                                item={item}
                                categoryId={category.id}
                                filters={filters}
                                view={view}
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
                </section>
            </div>
        </main>
    );
}
