import type { ApiProduct } from '@/types/product.types'

/**
 * Share Product helpers. All shared content is derived dynamically from the
 * selected `ApiProduct`. No product details or URLs are hardcoded.
 * Reuses existing `ApiProduct` type; no duplicate product data.
 */

/** Brand shown in shared messages. Not product-specific. */
export const SHARE_BRAND = 'RK Tiles & Sanitary'

/** Optional explicit public site origin (NOT the backend API URL). Trailing slashes stripped. */
export function getConfiguredSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '')
  return configured
}

/**
 * Public base URL for shared/canonical links.
 * - Prefer explicit `NEXT_PUBLIC_SITE_URL`.
 * - Otherwise current origin (`window.location.origin`) on the client.
 * - `''` during server rendering when nothing is configured.
 * Never points to a dealer/admin portal; never invents a domain. In production the
 * current origin / configured public URL is used, never localhost.
 */
export function getSiteBaseUrl(): string {
  const configured = getConfiguredSiteUrl()
  if (configured) return configured
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin
  return ''
}

export function getProductShareTitle(product: Pick<ApiProduct, 'name'>): string {
  return product.name?.trim() || 'RK Tiles product'
}

export function getProductShareCode(product: Pick<ApiProduct, 'SKU'>): string {
  return product.SKU?.trim() || ''
}

export function getShortProductDescription(product: Pick<ApiProduct, 'description'>, maxLength = 180): string {
  const description = product.description?.trim().replace(/\s+/g, ' ')
  if (!description) return ''
  if (description.length <= maxLength) return description
  return `${description.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`
}

/**
 * Actual public product URL: `<origin>/products/<slug>`.
 * Not a localhost production URL; not an admin/dealer URL; not a backend API URL.
 */
export function getPublicProductUrl(product: Pick<ApiProduct, 'slug'>, origin?: string): string {
  const slug = product.slug?.trim()
  if (!slug) return ''
  const base = (origin ?? getSiteBaseUrl()).replace(/\/+$/, '')
  return `${base}/products/${encodeURIComponent(slug)}`
}

/** Multi-line share message including product name, product code, brand and public URL. */
export function buildShareMessage(product: ApiProduct, origin?: string): string {
  const lines: string[] = [getProductShareTitle(product)]
  const code = getProductShareCode(product)
  if (code) lines.push(`Product Code: ${code}`)
  lines.push(`Brand: ${SHARE_BRAND}`)
  const url = getPublicProductUrl(product, origin)
  if (url) lines.push(url)
  return lines.join('\n')
}

/** Official WhatsApp share URL: https://wa.me/?text=ENCODED_MESSAGE */
export function buildWhatsAppHref(product: ApiProduct, origin?: string): string {
  return `https://wa.me/?text=${encodeURIComponent(buildShareMessage(product, origin))}`
}

/** `mailto:` link; product name + code + public URL in subject/body. */
export function buildEmailHref(product: ApiProduct, origin?: string): string {
  const title = getProductShareTitle(product)
  const code = getProductShareCode(product)
  const url = getPublicProductUrl(product, origin)
  const subjectCore = code ? `${title} (${code})` : title
  const subject = `${subjectCore} - ${SHARE_BRAND}`
  const body = buildShareMessage(product, origin)
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/** Payload for `navigator.share`: product title, short description, actual public URL. */
export function buildNativeSharePayload(product: ApiProduct, origin?: string): { title: string; text: string; url: string } {
  const title = getProductShareTitle(product)
  const text = getShortProductDescription(product) || title
  return { title, text, url: getPublicProductUrl(product, origin) }
}
