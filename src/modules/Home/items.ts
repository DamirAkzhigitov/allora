export type Item = {
    id: string;
    categoryId: string;
    title: string;
    detail: string;
};

/** Temporary stand-ins until items come from the catalog. */
export const items: Item[] = [
    {
        id: 'fridge',
        categoryId: 'home-appliances',
        title: 'Fridge',
        detail: 'Full-size refrigerator'
    },
    {
        id: 'washer',
        categoryId: 'home-appliances',
        title: 'Washer',
        detail: 'Front-load washing machine'
    },
    {
        id: 'kettle',
        categoryId: 'small-appliances',
        title: 'Kettle',
        detail: 'Electric kettle'
    },
    {
        id: 'blender',
        categoryId: 'small-appliances',
        title: 'Blender',
        detail: 'Countertop blender'
    },
    {
        id: 'speaker',
        categoryId: 'music',
        title: 'Speaker',
        detail: 'Bookshelf speaker'
    },
    {
        id: 'headphones',
        categoryId: 'music',
        title: 'Headphones',
        detail: 'Over-ear headphones'
    },
    {
        id: 'television',
        categoryId: 'tv',
        title: 'Television',
        detail: '4K television'
    },
    {
        id: 'projector',
        categoryId: 'tv',
        title: 'Projector',
        detail: 'Home projector'
    },
    {
        id: 'laptop',
        categoryId: 'pc',
        title: 'Laptop',
        detail: 'Everyday laptop'
    },
    {
        id: 'monitor',
        categoryId: 'pc',
        title: 'Monitor',
        detail: 'Desktop monitor'
    },
    {
        id: 'smartphone',
        categoryId: 'phones',
        title: 'Smartphone',
        detail: 'Unlocked smartphone'
    },
    {
        id: 'case',
        categoryId: 'phones',
        title: 'Phone case',
        detail: 'Protective case'
    },
    {
        id: 'purifier',
        categoryId: 'climate',
        title: 'Air purifier',
        detail: 'Room air purifier'
    },
    {
        id: 'fan',
        categoryId: 'climate',
        title: 'Fan',
        detail: 'Standing fan'
    },
    {
        id: 'console',
        categoryId: 'gaming',
        title: 'Console',
        detail: 'Home game console'
    },
    {
        id: 'headset',
        categoryId: 'gaming',
        title: 'Headset',
        detail: 'Gaming headset'
    },
    {
        id: 'camera',
        categoryId: 'photo',
        title: 'Camera',
        detail: 'Mirrorless camera'
    },
    {
        id: 'lens',
        categoryId: 'photo',
        title: 'Lens',
        detail: 'Interchangeable lens'
    },
    {
        id: 'light',
        categoryId: 'smart-home',
        title: 'Light',
        detail: 'Smart bulb'
    },
    {
        id: 'hub',
        categoryId: 'smart-home',
        title: 'Hub',
        detail: 'Smart home hub'
    }
];

export function itemsForCategory(categoryId: string) {
    return items.filter((item) => item.categoryId === categoryId);
}

export function findItem(categoryId: string, itemId: string) {
    return items.find((item) => item.categoryId === categoryId && item.id === itemId);
}
