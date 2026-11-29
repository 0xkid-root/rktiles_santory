/** Backend `/api/v1/products/category/:categoryId` product record. */
export type ApiProduct = {
  _id?: string
  name: string
  slug: string
  SKU?: string
  category?: {
    _id?: string
    name?: string
    slug?: string
    image?: string
    isActive?: boolean
    isVisible?: boolean
  }
  description?: string
  images?: string[]
  size?: string
  finish?: string
  surface?: string
  color?: string
  price?: number
  stockQuantity?: number
  lowStockThreshold?: number
  isFeatured?: boolean
  isVisible?: boolean
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export type ApiPagination = { page?: number; limit?: number; total?: number; totalPages?: number }

export type ApiProductsResponse = { success: boolean; message: string; data: ApiProduct[]; pagination?: ApiPagination }

export type ApiProductResponse = { success: boolean; message: string; data: ApiProduct }

