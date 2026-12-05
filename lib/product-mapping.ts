import type { TileProduct } from '@/lib/products'
import { categoryTokens } from '@/lib/category-mapping'
import type { ApiProduct } from '@/types/product.types'

const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85'

export const PRODUCT_IMAGE_FALLBACK = FALLBACK_PRODUCT_IMAGE

/** First valid image from `images[]`; safe fallback. */
export function firstProductImage(product: Pick<ApiProduct, 'images'>, fallbackCategoryImage?: string): string {
  const images = Array.isArray(product.images) ? product.images : []
  const first = images.find((url) => typeof url === 'string' && url.trim().length > 0)?.trim()
  return first || (fallbackCategoryImage?.trim() || FALLBACK_PRODUCT_IMAGE)
}

function stockLabel(stockQuantity: number | undefined): string {
  if (typeof stockQuantity !== 'number' || !Number.isFinite(stockQuantity)) return ''
  if (stockQuantity <= 0) return 'Out of stock'
  return `${stockQuantity} in stock`
}

/**
 * Map API product → existing `TileProduct` shape consumed by `ProductCatalog`.
 * `categoryTags` includes the populated category name + selected frontend tag so existing filters keep working.
 */
export function mapApiProduct(product: ApiProduct, selectedTag?: string, categoryImage?: string): TileProduct {
  const categoryName = product.category?.name ?? selectedTag ?? ''
  const tags = new Set<string>()
  if (categoryName) tags.add(categoryName)
  if (selectedTag) tags.add(selectedTag)
  return {
    slug: product.slug,
    name: product.name,
    code: product.SKU ?? '',
    size: product.size ?? '',
    finish: product.finish ?? '',
    color: product.color ?? '',
    category: categoryName,
    categoryTags: Array.from(tags),
    image: firstProductImage(product, categoryImage ?? product.category?.image),
    stock: stockLabel(product.stockQuantity),
    description: product.description ?? '',
  }
}

/** Only public products; API normally filters, but guard anyway. Does NOT mutate input. */
export function mapApiProducts(products: ApiProduct[], selectedTag?: string, categoryImage?: string): TileProduct[] {
  return products
    .filter((product) => product.isActive !== false && product.isVisible !== false)
    .map((product) => mapApiProduct(product, selectedTag, categoryImage))
}

function norm(value: string): string { return value.trim().toLowerCase() }

/**
 * Safe category match: normalized `categoryTags`/`category` match + existing static mapping + token overlap.
 * Used so an API-sourced category filter list still filters currently loaded products. No mutation.
 */
export function productMatchesCategory(product: TileProduct, selected: string | null): boolean {
  if (!selected) return true
  const target = norm(selected)
  const tags = Array.isArray(product.categoryTags) ? product.categoryTags : []
  if (tags.some((tag) => norm(tag) === target)) return true
  if (norm(product.category ?? '') === target) return true
  // Token-overlap fallback (e.g. 'wooden-tiles' -> 'Wooden surfaces', 'marble-tiles' -> 'Marble collection').
  const queryTokens = categoryTokens(selected)
  const productTokens = [...tags.flatMap(categoryTokens), ...categoryTokens(product.category ?? '')]
  return queryTokens.some((token) => productTokens.includes(token))
}


