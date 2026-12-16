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

export type InsufficientStockItem = {
  productId?: string
  productName: string
  requestedQuantity: number
  availableQuantity: number
}

export type InsufficientStockData = {
  items: InsufficientStockItem[]
}
