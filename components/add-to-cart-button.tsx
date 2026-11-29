'use client'

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useDealerAuth } from '@/hooks/useDealerAuth'
import { LOGIN_PATH } from '@/context/DealerAuthContext'
import { addCartItem } from '@/services/api/cart.api'
import { getApiErrorMessage } from '@/utils/error.utils'

type AddToCartButtonProps = {
  productName: string
  /** Backend product `_id`. Required for cart; slug/SKU are NOT valid `productId`. */
  productId?: string
  /** Existing quantity selection if present; defaults to 1. */
  quantity?: number
}

/**
 * Existing Product Details Add to Cart button connected to backend `POST /dealer/cart/items`.
 * Uses shared `apiClient`. Real product `_id`. Loading + no repeated submissions. Success/error.
 * Guest -> existing dealer login; pending/suspended -> access message. No stock deduction.
 * NOTE: public Product Details is outside `DealerPortalProvider`, so it calls `addCartItem` directly;
 * the dealer portal provider separately refreshes `GET /dealer/cart` on mount (cart count stays synced).
 */
export function AddToCartButton({ productName, productId, quantity = 1 }: AddToCartButtonProps) {
  const { isAuthenticated, isLoading, isInitialized } = useDealerAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [localAdded, setLocalAdded] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const authResolved = isInitialized && !isLoading
  const safeQuantity = Number.isInteger(quantity) && quantity >= 1 ? quantity : 1

  async function handleClick() {
    setLocalError(null)
    setLocalAdded(false)

    // Guest -> existing login route (no invented auth).
    if (authResolved && !isAuthenticated) {
      window.location.href = `${LOGIN_PATH}?next=${encodeURIComponent(window.location.pathname)}`
      return
    }
    if (!authResolved || isSubmitting) return

    if (!productId) {
      setLocalError('This product cannot be added to cart.')
      return
    }

    setIsSubmitting(true)
    try {
      await addCartItem(productId, safeQuantity) // additive; backend adds to existing quantity
      setLocalAdded(true)
    } catch (err) {
      setLocalError(getApiErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  const label = isSubmitting ? 'Adding...' : localAdded ? 'Added to cart' : 'Add to cart'
  const notice = localError ?? (localAdded ? `${productName} added to your cart.` : '')

  return (
    <span style={{ display: 'contents' }}>
      <button className="button button-dark" type="button" onClick={handleClick} disabled={isSubmitting || !productId}>
        <span aria-live="polite">{label}</span>
        <ArrowRight size={16} aria-hidden="true"/>
        <span className="sr-only" role="status">{notice}</span>
      </button>
      {!authResolved ? null : !isAuthenticated ? <span className="sr-only">You need to log in as an approved dealer.</span> : null}
      {localError ? <span role="alert" className="dealer-field-error" style={{ display: 'block', marginTop: 8 }}>{localError}</span> : null}
    </span>
  )
}
