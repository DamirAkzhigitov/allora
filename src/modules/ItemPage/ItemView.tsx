import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { isNotFoundError, itemImageSrc } from '../../api/catalog.ts';
import { useGetItemQuery } from '../../api/catalogApi.ts';
import { categories } from '../Home/categories.ts';
import { findDealUrl } from './findDeal.ts';
import './ItemView.css';

function formatSpec(value: unknown) {
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
}

function ItemMedia({ src, alt }: { src: string; alt: string }) {
    const [failedSrc, setFailedSrc] = useState('');
    if (!src || failedSrc === src) return null;

    return (
        <div className="item-media">
            <img src={src} alt={alt} onError={() => setFailedSrc(src)} />
        </div>
    );
}

export function ItemView() {
    const { categoryId = '', itemId = '' } = useParams();
    const category = categories.find((entry) => entry.id === categoryId);
    const {
        data: item,
        error,
        isError,
        isLoading,
        isUninitialized
    } = useGetItemQuery({ categoryId: category?.id ?? '', itemId }, { skip: !category });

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
        const message = isError
            ? isNotFoundError(error)
                ? 'Item not found.'
                : 'Item could not be loaded.'
            : isLoading || isUninitialized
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
            <ItemMedia src={itemImageSrc(item.image)} alt={item.title} />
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
