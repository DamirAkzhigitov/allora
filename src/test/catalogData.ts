import type { Attribute, FiltersResponse, ItemDetail } from '../api/catalog.ts'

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

export function makeItem(patch: Partial<ItemDetail> = {}): ItemDetail {
  return {
    id: 'beam-one',
    categoryId: 'tv',
    subcategoryId: 'projector',
    title: 'Beam One',
    detail: 'A small test projector',
    brand: 'Testbrand',
    specs: { brightness_lumens: 3000, color: 'white' },
    image: '',
    available: true,
    fromPrice: '199.00',
    fromCurrency: 'EUR',
    offers: [{ price: '199.00', currency: 'EUR', available: true }],
    ...patch
  }
}
