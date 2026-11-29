'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { getProductsByCategory } from '@/services/api/products.api'
import { findBackendCategory } from '@/lib/category-mapping'
import { mapApiProducts } from '@/lib/product-mapping'
import { getApiErrorMessage } from '@/utils/error.utils'
import type { TileProduct } from '@/lib/products'
import type { ApiCategory } from '@/types/category.types'

export type CategoryProductsStatus = 'loading' | 'success' | 'empty' | 'error'

export type UseCategoryProductsResult = {
  products: TileProduct[]
  status: CategoryProductsStatus
  error: string | null
  isLoading: boolean
  categoryName: string | null
  retry: () => void
}

/**
 * Reusable: resolve backend category `_id` (NEVER slug) from an already-fetched category list,
 * then fetch `GET /api/v1/products/category/:categoryId`. Reuses shared apiClient. Race-safe + retry.
 * Categories are supplied by `useCategories` so `GET /api/v1/categories` is not duplicated.
 */
export function useCategoryProducts(routeSlug: string, fallbackTag?: string, categories: ApiCategory[] = []): UseCategoryProductsResult {
  const [products, setProducts] = useState<TileProduct[]>([])
  const [status, setStatus] = useState<CategoryProductsStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const retry = useCallback(() => setReloadKey((key) => key + 1), [])
  const categoriesKey = useMemo(() => categories.map((category) => category._id ?? category.slug).join(','), [categories])

  useEffect(() => {
    let active = true
    setStatus('loading')
    setError(null)

    if (!routeSlug) {
      setProducts([])
      setStatus('empty')
      return
    }

    // Wait until categories are available to resolve backend `_id`.
    if (categories.length === 0) {
      setStatus('loading')
      return
    }

    async function run() {
      try {
        const match = findBackendCategory(categories, routeSlug, fallbackTag)
        if (active) setCategoryName(match?.name ?? null)

        const categoryId = match?._id
        if (!categoryId) {
          if (active) { setProducts([]); setStatus('empty') }
          return
        }

        const apiProducts = await getProductsByCategory(categoryId)
        if (!active) return
        const mapped = mapApiProducts(apiProducts, fallbackTag ?? match?.name, match?.image)
        setProducts(mapped)
        setStatus(mapped.length === 0 ? 'empty' : 'success')
      } catch (err) {
        if (!active) return
        setProducts([])
        setError(getApiErrorMessage(err))
        setStatus('error')
      }
    }

    void run()
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeSlug, fallbackTag, reloadKey, categoriesKey])

  return { products, status, error, isLoading: status === 'loading', categoryName, retry }
}
