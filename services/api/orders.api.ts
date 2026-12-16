import { apiClient } from '@/lib/axios'
import type { ApiOrderResponse, Order } from '@/types/order.types'

/**
 * Dealer Order API module. Reuses the shared `apiClient` (cookie auth + withCredentials).
 * Backend requires authenticated + approved dealer.
 *
 * POST /dealer/orders - submits the dealer's existing backend cart as a CONFIRMED order.
 * Body: none (backend reads the cart). Stock deduction + cart clearing happen atomically on success.
 */
export async function placeOrder(): Promise<Order> {
  const { data } = await apiClient.post<ApiOrderResponse>('/dealer/orders')
  return data.data
}
