'use client'

import { useCallback, useEffect, useState } from 'react'
import { getProductBySlug } from '@/services/api/products.api'
import { getApiErrorMessage } from '@/utils/error.utils'
import type { ApiProduct } from '@/types/product.types'

export type ProductDetailStatus = 'loading' | 'success' | 'error'

/** Reusable `GET /api/v1/products/slug/:slug`. Shared apiClient. No dummy fallback. Race-safe + retry. */
export function useProductBySlug(slug: string | null | undefined): {
  product: ApiProduct | null
  status: ProductDetailStatus
  error: string | null
  notFound: boolean
  isLoading: boolean
  retry: () => void
} {
  const [product, setProduct] = useState<ApiProduct | null>(null)
  const [status, setStatus] = useState<ProductDetailStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const retry = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => {
    let active = true
    setStatus('loading')
    setError(null)
    setNotFound(false)

    if (!slug) {
      setProduct(null)
      setNotFound(true)
      setStatus('error')
      return
    }

    getProductBySlug(slug)
      .then((result) => {
        if (!active) return
        if (!result) {
          setProduct(null)
          setNotFound(true)
          setStatus('error')
          setError('Product not found.')
          return
        }
        setProduct(result)
        setStatus('success')
      })
      .catch((err) => {
        if (!active) return
        setProduct(null)
        setError(getApiErrorMessage(err))
        setNotFound(true)
        setStatus('error')
      })

    return () => { active = false }
  }, [slug, reloadKey])

  return { product, status, error, notFound, isLoading: status === 'loading', retry }
}
