/** Dealer Cart backend shapes (`/api/v1/dealer/cart`). */
export type CartProductCategory = { _id?: string; name?: string; slug?: string; isActive?: boolean; isVisible?: boolean }

export type CartProduct = {
  _id?: string
  name: string
  slug?: string
  SKU?: string
  images?: string[]
  size?: string
  finish?: string
  surface?: string
  color?: string
  price?: number
  stockQuantity?: number
  isActive?: boolean
  isVisible?: boolean
  category?: CartProductCategory
}

export type CartItem = {
  product: CartProduct | string | null
  quantity: number
  addedAt?: string
  updatedAt?: string
}

export type CartSummary = { totalUniqueProducts: number; totalQuantity: number; distinctCategoriesCount: number }

export type Cart = {
  _id?: string
  dealer?: string
  items: CartItem[]
  totalUniqueProducts: number
  totalQuantity: number
  distinctCategoriesCount: number
  createdAt?: string
  updatedAt?: string
}

export type ApiCartResponse = { success: boolean; message: string; data: Cart }
