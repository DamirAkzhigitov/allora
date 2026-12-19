import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router';
import { pageMeta } from '../pageMeta.ts';
import type { RootState } from '../store.ts';

export function DocumentMeta() {
    const location = useLocation();
    const itemMatch = location.pathname.match(/^\/categories\/([^/]+)\/items\/([^/]+)\/?$/);
    const itemKey = itemMatch
        ? `${decodeURIComponent(itemMatch[1])}/${decodeURIComponent(itemMatch[2])}`
        : null;
    const itemTitle = useSelector((state: RootState) =>
        itemKey && state.catalog.itemKey === itemKey && state.catalog.itemStatus === 'ready'
            ? state.catalog.item?.title
            : null
    );

    useEffect(() => {
        const meta = pageMeta(location.pathname, itemTitle);
        document.title = meta.title;
        const description = document.querySelector('meta[name="description"]');
        if (description) description.setAttribute('content', meta.description);
    }, [location.pathname, itemTitle]);

    return null;
}
