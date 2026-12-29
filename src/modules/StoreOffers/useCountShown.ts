import { useEffect } from 'react'
import type { ItemDetail } from '../../api/catalog.ts'
import { countShown } from '../../api/counts.ts'

/**
 * Counts that the stores of a product were shown. A page opened in a background
 * tab counts when the shopper looks at it. Pass undefined while there is no list.
 */
export function useCountShown(item: ItemDetail | undefined) {
  const listed = item && item.offers.length > 0 ? item : undefined
  const id = listed?.id
  const categoryId = listed?.categoryId

  useEffect(() => {
    if (id === undefined || categoryId === undefined) return
    const product = { id, categoryId }
    const countIfVisible = () => {
      if (document.visibilityState === 'visible') countShown(product)
    }
    countIfVisible()
    document.addEventListener('visibilitychange', countIfVisible)
    return () =>
      document.removeEventListener('visibilitychange', countIfVisible)
  }, [id, categoryId])
}
