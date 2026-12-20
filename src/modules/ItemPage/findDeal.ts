export function findDealUrl(item: { title: string; brand: string }) {
    const title = item.title.trim();
    const brand = item.brand.trim();
    const parts: string[] = [];

    if (brand && !title.toLowerCase().startsWith(brand.toLowerCase())) {
        parts.push(brand);
    }
    if (title) parts.push(title);
    parts.push('Cyprus');

    const params = new URLSearchParams({
        q: parts.join(' '),
        gl: 'cy'
    });
    return `https://www.google.com/search?${params.toString()}`;
}
