import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { headers } from 'next/headers'

/**
 * Dynamic, server-generated Open Graph / social-preview metadata for product details.
 *
 * The sibling `page.tsx` is a client component and loads product data client-side for
 * rendering; Next.js `generateMetadata` must run in a server component. This thin
 * server `layout.tsx` adds `generateMetadata` WITHOUT changing routing, redesigning,
 * or converting `page.tsx`. Product data is fetched server-side from the SAME existing
 * public endpoint `GET {NEXT_PUBLIC_API_BASE_URL}/products/slug/:slug`; no backend
 * changes; no hardcoded products; safe fallback if the product can't be loaded.
 */

const BRAND = 'RK Tiles & Sanitary'

type ProductForMeta = {
  name?: string
  slug?: string
  SKU?: string
  description?: string
  images?: string[]
  category?: { image?: string }
}

function trim(value?: string): string {
  return value?.trim() ?? ''
}

function shorten(value: string, maxLength = 200): string {
  const text = value.replace(/\s+/g, ' ').trim()
  if (text.length <= maxLength) return text
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`
}

async function fetchProduct(slug: string): Promise<ProductForMeta | null> {
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
  if (!base) return null
  try {
    const response = await fetch(`${base}/products/slug/${encodeURIComponent(slug)}`, { cache: 'no-store' })
    if (!response.ok) return null
    const json = (await response.json()) as { data?: ProductForMeta } | null
    const product = json?.data ?? null
    return product && typeof product.name === 'string' ? product : null
  } catch {
    return null
  }
}

/** Public site origin. Prefer `NEXT_PUBLIC_SITE_URL`, else derive from request headers. Never localhost in production. */
async function resolveSiteUrl(): Promise<string> {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '')
  if (configured) return configured
  try {
    const headerList = await headers()
    const host = headerList.get('host')
    if (host) {
      const proto = headerList.get('x-forwarded-proto') || 'https'
      return `${proto}://${host}`
    }
  } catch {
    /* headers unavailable */
  }
  return ''
}

function firstImage(product: ProductForMeta, siteUrl: string): string | undefined {
  const fromImages = Array.isArray(product.images) ? product.images.find((url) => typeof url === 'string' && url.trim().length > 0) : undefined
  const raw = (fromImages ?? product.category?.image ?? '').trim()
  if (!raw) return undefined
  if (/^https?:\/\//i.test(raw)) return raw
  if (raw.startsWith('//')) return `https:${raw}`
  if (siteUrl) {
    try {
      return new URL(raw, siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).toString()
    } catch {
      return raw
    }
  }
  return raw
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const siteUrl = await resolveSiteUrl()
  const canonicalPath = `/products/${encodeURIComponent(slug)}`
  const canonical = siteUrl ? `${siteUrl}${canonicalPath}` : canonicalPath
  const metadataBase = siteUrl ? { metadataBase: new URL(siteUrl) } : {}

  const product = await fetchProduct(slug)

  if (!product?.name) {
    return { title: BRAND, alternates: { canonical }, ...metadataBase }
  }

  const title = trim(product.name)
  const description = shorten(trim(product.description)) || `${title} — premium tile surface from ${BRAND}.`
  const image = firstImage(product, siteUrl)

  return {
    title: `${title} | ${BRAND}`,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: BRAND,
      type: 'website',
      images: image ? [{ url: image, alt: title }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : [],
    },
    ...metadataBase,
  }
}

export default function ProductDetailLayout({ children }: { children: ReactNode }) {
  return children
}
