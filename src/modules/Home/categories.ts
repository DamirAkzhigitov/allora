import homeAppliance from './images/home_appliance.webp';
import homeApplianceDark from './images/home_appliance_dark.webp';
import pc from './images/pc.webp';
import pcDark from './images/pc_dark.webp';

export type Category = {
    id: string;
    title: string;
    detail: string;
    large?: boolean;
    image?: string;
    imageDark?: string;
};

/** Temporary stand-ins until categories come from the catalog. */
export const categories: Category[] = [
    {
        id: 'home-appliances',
        title: 'Home appliances',
        detail: 'Fridges, washers, ovens',
        large: true,
        image: homeAppliance,
        imageDark: homeApplianceDark
    },
    {
        id: 'small-appliances',
        title: 'Small appliances',
        detail: 'Kettles, blenders, toasters'
    },
    {
        id: 'music',
        title: 'Music',
        detail: 'Speakers, headphones, turntables'
    },
    {
        id: 'tv',
        title: 'TV & video',
        detail: 'Televisions and projectors'
    },
    {
        id: 'pc',
        title: 'PC',
        detail: 'Laptops, desktops, monitors',
        large: true,
        image: pc,
        imageDark: pcDark
    },
    {
        id: 'phones',
        title: 'Phones',
        detail: 'Smartphones and accessories'
    },
    {
        id: 'climate',
        title: 'Climate',
        detail: 'Air care, fans, heaters'
    },
    {
        id: 'gaming',
        title: 'Gaming',
        detail: 'Consoles, headsets, chairs'
    },
    {
        id: 'photo',
        title: 'Photo',
        detail: 'Cameras and lenses'
    },
    {
        id: 'smart-home',
        title: 'Smart home',
        detail: 'Lights, hubs, sensors'
    }
];
