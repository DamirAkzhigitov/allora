import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router';
import { catalogApi } from '../api/catalogApi.ts';
import { pageMeta } from '../pageMeta.ts';
import type { RootState } from '../store.ts';

export function DocumentMeta() {
    const location = useLocation();
    const itemMatch = location.pathname.match(/^\/categories\/([^/]+)\/items\/([^/]+)\/?$/);
    const itemTitle = useSelector((state: RootState) => {
        if (!itemMatch) return null;
        const categoryId = decodeURIComponent(itemMatch[1]);
        const itemId = decodeURIComponent(itemMatch[2]);
        return (
            catalogApi.endpoints.getItem.select({ categoryId, itemId })(state).data?.title ?? null
        );
    });

    useEffect(() => {
        const meta = pageMeta(location.pathname, itemTitle);
        document.title = meta.title;
        const description = document.querySelector('meta[name="description"]');
        if (description) description.setAttribute('content', meta.description);
    }, [location.pathname, itemTitle]);

    return null;
}
