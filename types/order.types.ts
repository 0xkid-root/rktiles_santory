/** Dealer order backend shapes (`/api/v1/dealer/orders`). */
import type { CartProduct } from '@/types/cart.types'

export type OrderStatus = 'CONFIRMED' | 'PROCESSING' | 'DISPATCHED' | 'COMPLETED' | 'CANCELLED'

export type OrderDealer = {
  _id?: string
  dealerId?: string
  businessName?: string
  ownerName?: string
  email?: string
  mobile?: string
}

export type OrderItem = {
  _id?: string
  product?: CartProduct | string | null
  productName: string
  sku?: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type Order = {
  _id: string
  orderNumber: string
  dealer?: OrderDealer | string
  items: OrderItem[]
  totalQuantity: number
  totalAmount: number
  status: OrderStatus
  orderDate?: string
  createdAt?: string
  updatedAt?: string
  cancellationReason?: string
  cancelledByRole?: 'admin' | 'dealer'
  cancelledAt?: string
  inventoryRestoredAt?: string
}

export type ApiOrderResponse = { success: boolean; message: string; data: Order }

export type Pagination = { page: number; limit: number; total: number; totalPages: number }

export type ApiOrdersResponse = { success: boolean; message: string; data: Order[]; pagination: Pagination }

export type OrderListParams = {
  page?: number
  limit?: number
  status?: OrderStatus
  sort?: 'oldest' | 'amount_desc' | 'amount_asc'
}

export type OrdersListResult = { orders: Order[]; pagination: Pagination }

export type CancelOrderPayload = { reason?: string }

export type InsufficientStockItem = {
  productId?: string
  productName: string
  requestedQuantity: number
  availableQuantity: number
}

export type InsufficientStockData = {
  items: InsufficientStockItem[]
}
