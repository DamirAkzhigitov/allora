import { categories } from './modules/Home/categories.ts';

export type PageMeta = {
    title: string;
    description: string;
};

const homeDescription =
    'Marketplace is an independent catalog of products and indicative prices in Cyprus. We do not sell products. Find deal opens a Google search.';

function normalizePath(pathname: string) {
    const path = pathname.split('?')[0].split('#')[0];
    if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
    return path || '/';
}

export function pageMeta(pathname: string, itemTitle?: string | null): PageMeta {
    const path = normalizePath(pathname);

    if (path === '/') {
        return {
            title: 'Marketplace | Products and prices in Cyprus',
            description: homeDescription
        };
    }

    if (path === '/about') {
        return {
            title: 'About | Marketplace',
            description:
                'Marketplace is an independent catalog for products in Cyprus. We do not sell products, take payment, or deliver orders.'
        };
    }

    if (path === '/how-it-works') {
        return {
            title: 'How it works | Marketplace',
            description:
                'Browse a category, open a product to see indicative prices, then use Find deal to search Google.'
        };
    }

    if (path === '/privacy') {
        return {
            title: 'Privacy | Marketplace',
            description:
                'Marketplace stores a theme preference in your browser. Find deal opens Google, which has its own privacy policy.'
        };
    }

    if (path === '/terms') {
        return {
            title: 'Terms | Marketplace',
            description:
                'Marketplace is an informational catalog. Prices are indicative, and we do not sell products or process orders.'
        };
    }

    const itemMatch = path.match(/^\/categories\/([^/]+)\/items\/([^/]+)$/);
    if (itemMatch) {
        const categoryId = decodeURIComponent(itemMatch[1]);
        const category = categories.find((entry) => entry.id === categoryId);
        const title = itemTitle?.trim();
        return {
            title: `${title || 'Product'} | Marketplace`,
            description: title
                ? `${title} in the Marketplace catalog for Cyprus. Prices are indicative. Find deal opens a Google search.`
                : `Product details in the Marketplace catalog for Cyprus.${category ? ` ${category.title}.` : ''}`
        };
    }

    const categoryMatch = path.match(/^\/categories\/([^/]+)$/);
    if (categoryMatch) {
        const categoryId = decodeURIComponent(categoryMatch[1]);
        const category = categories.find((entry) => entry.id === categoryId);
        if (category) {
            return {
                title: `${category.title} | Marketplace`,
                description: `${category.title}: ${category.detail}. Browse products and indicative prices in Cyprus.`
            };
        }
    }

    return {
        title: 'Page not found | Marketplace',
        description: homeDescription
    };
}

export function escapeHtml(value: string) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function applyDocumentMeta(template: string, title: string, description: string) {
    return template
        .replace('<!--app-title-->', () => escapeHtml(title))
        .replace('<!--app-description-->', () => escapeHtml(description));
}
