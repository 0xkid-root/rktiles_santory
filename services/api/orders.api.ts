import { apiClient } from '@/lib/axios'
import type {
  ApiOrderResponse,
  ApiOrdersResponse,
  CancelOrderPayload,
  Order,
  OrderListParams,
  OrdersListResult,
} from '@/types/order.types'

/**
 * Dealer Order API module. Reuses the shared `apiClient` (cookie auth + withCredentials).
 * Backend requires authenticated + approved dealer.
 */
export async function placeOrder(): Promise<Order> {
  const { data } = await apiClient.post<ApiOrderResponse>('/dealer/orders')
  return data.data
}

export async function getMyOrders(params: OrderListParams = {}): Promise<OrdersListResult> {
  const query: Record<string, string | number> = {}
  if (params.page) query.page = params.page
  if (params.limit) query.limit = params.limit
  if (params.status) query.status = params.status
  if (params.sort) query.sort = params.sort
  const { data } = await apiClient.get<ApiOrdersResponse>('/dealer/orders', { params: query })
  return { orders: Array.isArray(data.data) ? data.data : [], pagination: data.pagination }
}

export async function getMyOrder(orderId: string): Promise<Order> {
  const { data } = await apiClient.get<ApiOrderResponse>(`/dealer/orders/${encodeURIComponent(orderId)}`)
  return data.data
}

export async function cancelMyOrder(orderId: string, payload: CancelOrderPayload = {}): Promise<Order> {
  const body: CancelOrderPayload = {}
  if (payload.reason && payload.reason.trim()) body.reason = payload.reason.trim()
  const { data } = await apiClient.patch<ApiOrderResponse>(`/dealer/orders/${encodeURIComponent(orderId)}/cancel`, body)
  return data.data
}
