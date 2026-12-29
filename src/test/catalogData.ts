import type {
  Attribute,
  FiltersResponse,
  ItemDetail,
  Offer
} from '../api/catalog.ts'

function attribute(
  patch: Pick<Attribute, 'key' | 'label' | 'type'> & Partial<Attribute>
): Attribute {
  return {
    unit: '',
    filterable: true,
    sortable: false,
    options: [],
    ...patch
  }
}

export const tvFilters: FiltersResponse = {
  subcategories: [
    {
      id: 'television',
      title: 'Televisions',
      detail: '',
      attributes: [
        attribute({
          key: 'screen_size',
          label: 'Screen size',
          type: 'integer',
          unit: 'in',
          sortable: true
        })
      ]
    },
    {
      id: 'projector',
      title: 'Projectors',
      detail: '',
      attributes: [
        attribute({
          key: 'brightness_lumens',
          label: 'Brightness',
          type: 'integer',
          unit: 'lm',
          sortable: true
        }),
        attribute({
          key: 'color',
          label: 'Color',
          type: 'enum',
          options: ['white', 'dark_grey']
        }),
        attribute({
          key: 'features',
          label: 'Features',
          type: 'multi_enum',
          options: ['hdmi', 'lens_shift', 'usb']
        }),
        attribute({ key: 'portable', label: 'Portable', type: 'boolean' })
      ]
    }
  ]
}

/** A row of a made-up store that agreed to be shown. */
export function makeOffer(
  letter: string,
  price: string,
  discount: { oldPrice?: string; saleEndsAt?: string } = {}
): Offer {
  const site = `https://demo-store-${letter.toLowerCase()}.test`
  return {
    ref: `offer-${letter}`,
    store: { name: `Demo Store ${letter}`, logo: `${site}/logo.svg` },
    url: `${site}/products/1`,
    price,
    currency: 'EUR',
    oldPrice: discount.oldPrice ?? null,
    saleEndsAt: discount.saleEndsAt ?? null
  }
}

/** A row of a store that has not agreed. */
export function makeAnonymousOffer(price: string): Offer {
  return {
    ref: null,
    store: null,
    url: null,
    price,
    currency: 'EUR',
    oldPrice: null,
    saleEndsAt: null
  }
}

/** Prices, availability and store counts follow the offers, like in the API. */
export function makeItem({
  offers = [makeOffer('A', '199.00')],
  ...patch
}: Partial<ItemDetail> = {}): ItemDetail {
  return {
    id: 'beam-one',
    categoryId: 'tv',
    subcategoryId: 'projector',
    title: 'Beam One',
    detail: 'A small test projector',
    brand: 'Testbrand',
    specs: { brightness_lumens: 3000, color: 'white' },
    image: '',
    available: offers.length > 0,
    fromPrice: offers[0]?.price ?? null,
    fromCurrency: offers[0]?.currency ?? null,
    fromOldPrice: offers[0]?.oldPrice ?? null,
    fromSaleEndsAt: offers[0]?.saleEndsAt ?? null,
    storeCount: offers.length,
    hasStoreLink: offers.some((offer) => offer.url !== null),
    offers,
    ...patch
  }
}
