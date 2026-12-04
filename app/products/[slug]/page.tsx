'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, X } from 'lucide-react'
import { AddToCartButton } from '@/components/add-to-cart-button'
import { ShareProductButton } from '@/components/share-product-button'
import { useProductBySlug } from '@/hooks/useProductBySlug'
import { useAllProducts } from '@/hooks/useAllProducts'
import { firstProductImage, PRODUCT_IMAGE_FALLBACK } from '@/lib/product-mapping'
import { findStaticCategory } from '@/lib/category-mapping'
import type { ApiProduct } from '@/types/product.types'
import type { TileProduct } from '@/lib/products'

function stockLabel(stockQuantity: number | undefined): string {
  if (typeof stockQuantity !== 'number' || !Number.isFinite(stockQuantity)) return ''
  if (stockQuantity <= 0) return 'Out of stock'
  return `${stockQuantity} in stock`
}

/** Escape a string for safe literal use inside a RegExp. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Product description WITHOUT duplicated product code.
 * Root cause: backend `description` for some products contains `SKU` repeated (e.g. `RK-MAR-002RK-MAR-002...`)
 * and `product.description` was rendered verbatim. We render the product code once, separately (`.eyebrow`),
 * and strip ONLY occurrences of `product.SKU` from the description — never a hardcoded code, never CSS hiding,
 * never removing any other valid description text.
 */
function getProductDescription(product: Pick<ApiProduct, 'description' | 'SKU'>): string {
  const raw = product.description?.trim() ?? ''
  if (!raw) return ''
  const sku = product.SKU?.trim() ?? ''
  if (!sku) return raw
  return raw
    .replace(new RegExp(escapeRegExp(sku), 'gi'), ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function ProductDetailView({ product, relatedProducts }: { product: ApiProduct; relatedProducts: TileProduct[] }) {
  const image = firstProductImage(product, product.category?.image)
  const categoryName = product.category?.name ?? ''
  const sku = product.SKU ?? ''
  // Safe back-to-category: existing static `/categories/<slug>` when matched, else `/products`; never break routes.
  const staticCategory = findStaticCategory({ slug: product.category?.slug ?? '', name: product.category?.name ?? '' })
  const categoryHref = staticCategory ? `/categories/${staticCategory.slug}` : '/products'

  return <main className="detail-page">
    <header className="detail-header"><Link className="brand" href="/"><span className="brand-monogram">RK</span><span className="brand-name">TILES &amp; SANITARY</span></Link><Link className="detail-back" href="/#products"><ArrowLeft size={15}/> All surfaces</Link></header>
    <section className="detail-main">
      <div className="detail-visual"><Image src={image} alt={`${product.name} tile surface`} fill priority sizes="(max-width: 700px) 100vw, 55vw" onError={(event) => { event.currentTarget.src = PRODUCT_IMAGE_FALLBACK }}/><span className="detail-photo-label">SURFACE STUDY</span></div>
      <div className="detail-info">
        <p className="eyebrow">{categoryName}{categoryName && sku ? ' / ' : ''}{sku}</p>
        <h1>{product.name}</h1>
        <p className="detail-description">{getProductDescription(product)}</p>
        <div className="detail-specs">
          <div><span>FORMAT</span><strong>{product.size ?? ''}</strong></div>
          <div><span>FINISH</span><strong>{product.finish ?? ''}</strong></div>
          <div><span>SURFACE</span><strong>{product.surface ?? ''}</strong></div>
          <div><span>COLOUR</span><strong>{product.color ?? ''}</strong></div>
          <div><span>AVAILABILITY</span><strong><i className="availability-dot"/> {stockLabel(product.stockQuantity)}</strong></div>
        </div>
        <div className="detail-actions">
          <AddToCartButton productName={product.name} productId={product._id ?? ''} quantity={1}/>
          <ShareProductButton product={product}/>
        </div>
        <p className="detail-disclaimer">Availability is sample catalogue information and should be confirmed with RK Tiles &amp; Sanitary.</p>
        <Link className="detail-collection-link" href={categoryHref}>Back to category <ArrowUpRight size={15}/></Link>
        <Link className="detail-collection-link" href="/#collections">Explore collections <ArrowUpRight size={15}/></Link>
      </div>
    </section>
    {relatedProducts.length > 0 && <section className="detail-related"><div className="section-title"><p className="eyebrow">CONTINUE EXPLORING</p><h2>More surfaces to consider.</h2></div><div className="detail-related-grid">
      {relatedProducts.map((item) => <Link className="detail-related-card" key={item.slug} href={`/products/${item.slug}`}>
        <span className="detail-related-image"><Image src={item.image?.trim() || PRODUCT_IMAGE_FALLBACK} alt={`${item.name} surface`} fill sizes="(max-width: 700px) 75vw, 30vw" onError={(event) => { event.currentTarget.src = PRODUCT_IMAGE_FALLBACK }}/></span>
        <span className="detail-related-name">{item.name}<ArrowUpRight size={15}/></span>
        <span className="detail-related-spec">{item.size ?? ''} · {item.finish ?? ''}</span>
      </Link>)}
    </div></section>}
    <footer className="detail-footer"><Link href="/">RK TILES &amp; SANITARY</Link><span>RK TILES &amp; SANITARY</span><Link href="/dealer">Trade enquiries <ArrowUpRight size={13}/></Link></footer>
  </main>
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>()
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug

  const { product, status, error, notFound, retry } = useProductBySlug(slug ?? null)
  const { products: allProducts } = useAllProducts()

  if (status === 'loading') {
    return <main className="detail-page"><div className="product-empty" role="status" aria-live="polite"><p>Loading product…</p></div></main>
  }

  if (status === 'error' || !product) {
    return <main className="detail-page">
      <header className="detail-header"><Link className="brand" href="/"><span className="brand-monogram">RK</span><span className="brand-name">TILES &amp; SANITARY</span></Link><Link className="detail-back" href="/products"><ArrowLeft size={15}/> All surfaces</Link></header>
      <div className="product-empty" role="alert"><p>{notFound ? 'Product not found.' : `Couldn’t load product. ${error ?? ''}`}</p><button type="button" className="text-link" onClick={retry}>Retry <X size={14}/></button><Link className="text-link" href="/products">Browse all surfaces <ArrowUpRight size={14}/></Link></div>
    </main>
  }

  const relatedProducts = allProducts.filter((item) => item.slug !== product.slug).slice(0, 3)
  return <ProductDetailView product={product} relatedProducts={relatedProducts} />
}
