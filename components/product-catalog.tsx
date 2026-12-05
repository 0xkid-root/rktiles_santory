'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, X } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { TileProduct } from '@/lib/products'
import { useCategoryProducts } from '@/hooks/useCategoryProducts'
import { useAllProducts } from '@/hooks/useAllProducts'
import { useCategories } from '@/hooks/useCategories'
import { mapApiCategories } from '@/lib/category-mapping'
import { PRODUCT_IMAGE_FALLBACK, productMatchesCategory } from '@/lib/product-mapping'

type ProductCatalogProps = {
  initialCategory?: string
  /** When set (category detail route), live products are fetched via GET /products/category/:categoryId. */
  routeSlug?: string
  /** `all` -> `/products` live products via GET /products. */
  productsMode?: 'all'
}

const finishFilters = ['Matt', 'Polished', 'Silk', 'Textured']

export default function ProductCatalog({ initialCategory, routeSlug, productsMode }: ProductCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory ?? null)
  const [selectedFinish, setSelectedFinish] = useState<string | null>(null)

  // Shared API client. Category filter list from GET /api/v1/categories.
  const { categories: apiCategories } = useCategories()

  // Category mode: resolve backend `_id` then GET /products/category/:categoryId.
  const { products: apiProducts, status, error, retry } = useCategoryProducts(routeSlug ?? '', initialCategory, apiCategories)
  // All-products mode (`/products`): GET /products.
  const { products: allProducts, status: allStatus, error: allError, retry: retryAll } = useAllProducts()

  const categoryMode = Boolean(routeSlug)
  const allProductsMode = productsMode === 'all'
  const apiMode = categoryMode || allProductsMode
  const activeStatus = categoryMode ? status : allStatus
  const activeError = categoryMode ? error : allError
  const activeRetry = categoryMode ? retry : retryAll

  // Preserve UI + order. No dummy fallback.
  const categoryFilters = mapApiCategories(apiCategories).map((category) => category.tag)
  const sourceProducts: TileProduct[] = categoryMode ? apiProducts : allProducts
  const visibleProducts = sourceProducts.filter((product) =>
    productMatchesCategory(product, selectedCategory) &&
    (!selectedFinish || product.finish === selectedFinish)
  )

  const hasActiveFilters = Boolean(selectedCategory || selectedFinish)
  const title = selectedCategory === 'Bathroom'
    ? 'Bathroom tiles'
    : selectedCategory ?? (selectedFinish ? `${selectedFinish} finish` : 'Designed to inspire. Made to last.')

  const clearFilters = () => {
    setSelectedCategory(null)
    setSelectedFinish(null)
  }

  return <section className="products section-pad" id="products">
    <div className="section-head">
      <div className="section-title">
        <p className="eyebrow">{hasActiveFilters ? 'YOUR SELECTION' : 'CURATED FOR YOU'}</p>
        <h1>{title}</h1>
        {hasActiveFilters && <p className="section-note">{visibleProducts.length} {visibleProducts.length === 1 ? 'surface' : 'surfaces'} match your filters.</p>}
      </div>
      {hasActiveFilters && <button className="text-link clear-category" type="button" onClick={clearFilters}>Clear filters <X size={14}/></button>}
      <Link className="text-link desktop-link" href="/#contact">Enquire about a collection <ArrowUpRight size={15}/></Link>
    </div>
    <div className="catalog-filters">
      <div className="filter-line">
        <span className="eyebrow">CATEGORY</span>
        <ToggleGroup value={selectedCategory ? [selectedCategory] : ['all']} onValueChange={(value) => setSelectedCategory(value?.[0] === 'all' ? null : value?.[0] ?? null)} className="filter-options" aria-label="Filter products by category">
          <ToggleGroupItem value="all" className="filter-chip">All categories</ToggleGroupItem>
          {categoryFilters.map((category) => <ToggleGroupItem value={category} key={category} className="filter-chip">{category}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
      <div className="filter-line">
        <span className="eyebrow">FINISH</span>
        <ToggleGroup value={selectedFinish ? [selectedFinish] : ['all']} onValueChange={(value) => setSelectedFinish(value?.[0] === 'all' ? null : value?.[0] ?? null)} className="filter-options" aria-label="Filter products by finish">
          <ToggleGroupItem value="all" className="filter-chip">All finishes</ToggleGroupItem>
          {finishFilters.map((finish) => <ToggleGroupItem value={finish} key={finish} className="filter-chip">{finish}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
    </div>
    {apiMode && activeStatus === 'loading' ? <div className="product-empty" role="status" aria-live="polite"><p>Loading products…</p></div> :
      apiMode && activeStatus === 'error' ? <div className="product-empty" role="alert"><p>Couldn’t load products. {activeError}</p><button type="button" className="text-link" onClick={activeRetry}>Retry <X size={14}/></button></div> :
      <>
        <p className="product-count" aria-live="polite">{visibleProducts.length}{' '}{visibleProducts.length === 1 ? 'surface' : 'surfaces'}</p>
        {visibleProducts.length ? <div className="product-grid">
          {visibleProducts.map((product, index) => <Link className="product-card" key={product.slug || product.code} href={`/products/${product.slug}`} aria-label={`View details for ${product.name}`}>
            <span className="product-image"><Image src={product.image?.trim() || PRODUCT_IMAGE_FALLBACK} alt={`${product.name} tile surface`} fill sizes="(max-width: 700px) 75vw, 25vw" onError={(event) => { event.currentTarget.src = PRODUCT_IMAGE_FALLBACK }}/><span className="product-index">0{index + 1}</span><span className="product-action">View details <ArrowUpRight size={14}/></span></span>
            <span className="product-info"><span className="product-name">{product.name}</span><span className="product-code">{product.code}</span><span className="product-spec">{product.size} <i/> {product.finish}</span><span className="stock"><span/> {product.stock}</span></span>
          </Link>)}
        </div> : <div className="product-empty"><p>{apiMode && activeStatus === 'empty' ? 'No products in this category.' : 'No surfaces match both filters.'}</p>{hasActiveFilters ? <button type="button" className="text-link" onClick={clearFilters}>Clear filters <X size={14}/></button> : null}</div>}
      </>}
    <div className="mobile-center"><Link className="text-link" href="/#contact">Explore all surfaces <ArrowUpRight size={15}/></Link></div>
  </section>
}





