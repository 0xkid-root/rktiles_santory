import { apiClient } from '@/lib/axios'
import type { ApiCartResponse, Cart } from '@/types/cart.types'

/**
 * Dealer Cart API module. Reuses the SHARED `apiClient` (cookie auth + withCredentials). No duplicate HTTP.
 * Backend requires authenticated + approved dealer. No inventory/stock deduction.
 *
 * 1. GET    /dealer/cart
 * 2. POST   /dealer/cart/items            { productId, quantity }
 * 3. PATCH  /dealer/cart/items/:productId { quantity }     (replacement)
 * 4. DELETE /dealer/cart/items/:productId
 * 5. DELETE /dealer/cart
 */
function normalizeCart(data: Cart | undefined): Cart {
  const items = Array.isArray(data?.items) ? data!.items : []
  return {
    _id: data?._id,
    dealer: data?.dealer,
    items,
    totalUniqueProducts: typeof data?.totalUniqueProducts === 'number' ? data.totalUniqueProducts : items.length,
    totalQuantity:
      typeof data?.totalQuantity === 'number' ? data.totalQuantity : items.reduce((sum, item) => sum + (item.quantity || 0), 0),
    distinctCategoriesCount: typeof data?.distinctCategoriesCount === 'number' ? data.distinctCategoriesCount : 0,
    createdAt: data?.createdAt,
    updatedAt: data?.updatedAt,
  }
}

export async function getCart(): Promise<Cart> {
  const { data } = await apiClient.get<ApiCartResponse>('/dealer/cart')
  return normalizeCart(data?.data)
}

export async function addCartItem(productId: string, quantity = 1): Promise<Cart> {
  const { data } = await apiClient.post<ApiCartResponse>('/dealer/cart/items', { productId, quantity })
  return normalizeCart(data?.data)
}

export async function updateCartItem(productId: string, quantity: number): Promise<Cart> {
  const { data } = await apiClient.patch<ApiCartResponse>(`/dealer/cart/items/${encodeURIComponent(productId)}`, { quantity })
  return normalizeCart(data?.data)
}

export async function removeCartItem(productId: string): Promise<Cart> {
  const { data } = await apiClient.delete<ApiCartResponse>(`/dealer/cart/items/${encodeURIComponent(productId)}`)
  return normalizeCart(data?.data)
}

export async function clearCart(): Promise<Cart> {
  const { data } = await apiClient.delete<ApiCartResponse>('/dealer/cart')
  return normalizeCart(data?.data)
}
