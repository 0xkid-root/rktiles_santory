'use client'

import { useCallback, useEffect, useState } from 'react'
import { getAllProducts } from '@/services/api/products.api'
import { mapApiProducts } from '@/lib/product-mapping'
import { getApiErrorMessage } from '@/utils/error.utils'
import type { TileProduct } from '@/lib/products'

export type AllProductsStatus = 'loading' | 'success' | 'empty' | 'error'

/** Reusable `GET /api/v1/products`. Shared apiClient. No dummy fallback. Race-safe + retry. */
export function useAllProducts(): {
  products: TileProduct[]
  status: AllProductsStatus
  error: string | null
  isLoading: boolean
  retry: () => void
} {
  const [products, setProducts] = useState<TileProduct[]>([])
  const [status, setStatus] = useState<AllProductsStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const retry = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => {
    let active = true
    setStatus('loading')
    setError(null)
    getAllProducts()
      .then((list) => {
        if (!active) return
        const mapped = mapApiProducts(list)
        setProducts(mapped)
        setStatus(mapped.length === 0 ? 'empty' : 'success')
      })
      .catch((err) => {
        if (!active) return
        setProducts([])
        setError(getApiErrorMessage(err))
        setStatus('error')
      })
    return () => { active = false }
  }, [reloadKey])

  return { products, status, error, isLoading: status === 'loading', retry }
}
