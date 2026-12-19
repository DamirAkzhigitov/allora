import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router';
import { categories } from '../Home/categories.ts';
import { loadItem, type AppDispatch, type RootState } from '../../store.ts';
import { findDealUrl } from './findDeal.ts';

function formatSpec(value: unknown) {
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
}

export function ItemView() {
    const { categoryId = '', itemId = '' } = useParams();
    const category = categories.find((entry) => entry.id === categoryId);
    const dispatch = useDispatch<AppDispatch>();
    const catalog = useSelector((state: RootState) => state.catalog);
    const requestKey = `${categoryId}/${itemId}`;
    const listReady = Boolean(
        category && catalog.categoryId === category.id && catalog.itemsStatus === 'ready'
    );
    const missingFromList = listReady && catalog.items.every((entry) => entry.id !== itemId);
    const status = missingFromList
        ? 'missing'
        : catalog.itemKey === requestKey
          ? catalog.itemStatus
          : 'idle';
    const item =
        catalog.itemKey === requestKey && catalog.itemStatus === 'ready' ? catalog.item : null;

    useEffect(() => {
        if (!category || missingFromList) return;
        if (catalog.itemKey === requestKey && catalog.itemStatus !== 'idle') return;
        void dispatch(loadItem({ categoryId: category.id, itemId }));
    }, [
        category,
        missingFromList,
        catalog.itemKey,
        catalog.itemStatus,
        requestKey,
        itemId,
        dispatch
    ]);

    if (!category) {
        return (
            <main className="page">
                <p className="page-missing">Item not found.</p>
                <p>
                    <Link className="page-back" to="/">
                        All categories
                    </Link>
                </p>
            </main>
        );
    }

    if (!item) {
        const message =
            status === 'error'
                ? 'Item could not be loaded.'
                : status === 'loading' || status === 'idle'
                  ? 'Loading item…'
                  : 'Item not found.';
        return (
            <main className="page">
                <p className="page-missing">{message}</p>
                <p>
                    <Link className="page-back" to={`/categories/${category.id}`}>
                        {category.title}
                    </Link>
                </p>
            </main>
        );
    }

    return (
        <main className="page">
            <Link className="page-back" to={`/categories/${category.id}`}>
                {category.title}
            </Link>
            <header className="page-header">
                <h1>{item.title}</h1>
                {item.brand ? <p>{item.brand}</p> : null}
                {item.detail ? <p>{item.detail}</p> : null}
            </header>
            <p className="page-note">
                Marketplace does not sell this product. Prices are indicative and may change.
            </p>
            <a
                className="find-deal"
                href={findDealUrl(item)}
                target="_blank"
                rel="noopener noreferrer"
            >
                Find deal
            </a>
            {Object.keys(item.specs).length > 0 ? (
                <ul className="page-list">
                    {Object.entries(item.specs).map(([key, value]) => (
                        <li key={key}>
                            <h2>{key}</h2>
                            <p>{formatSpec(value)}</p>
                        </li>
                    ))}
                </ul>
            ) : null}
            {item.offers.length === 0 ? <p>No prices yet.</p> : null}
            <ul className="page-list">
                {item.offers.map((offer, index) => (
                    <li key={`${offer.currency}-${offer.price}-${index}`}>
                        <h2>
                            {offer.price} {offer.currency}
                        </h2>
                        <p>{offer.available ? 'Available' : 'Unavailable'}</p>
                    </li>
                ))}
            </ul>
        </main>
    );
}
