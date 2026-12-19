export type Offer = {
    price: string;
    currency: string;
    available: boolean;
};

export type Item = {
    id: string;
    categoryId: string;
    subcategoryId: string;
    title: string;
    detail: string;
    brand: string;
    specs: Record<string, unknown>;
    available: boolean;
    fromPrice: string | null;
    fromCurrency: string | null;
};

export type ItemDetail = Item & {
    offers: Offer[];
};

function apiBase() {
    const configured = import.meta.env.VITE_API_URL;
    if (configured) return configured.replace(/\/$/, '');
    return 'http://127.0.0.1:8000';
}

export async function fetchCategoryItems(categoryId: string): Promise<Item[]> {
    const response = await fetch(
        `${apiBase()}/api/categories/${encodeURIComponent(categoryId)}/items/`
    );
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`Could not load items (${response.status})`);
    const body = (await response.json()) as { items: Item[] };
    return body.items;
}

export async function fetchItem(categoryId: string, itemId: string): Promise<ItemDetail | null> {
    const response = await fetch(
        `${apiBase()}/api/categories/${encodeURIComponent(categoryId)}/items/${encodeURIComponent(itemId)}/`
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Could not load item (${response.status})`);
    return (await response.json()) as ItemDetail;
}
