'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useDealerPortal } from '@/components/dealer-portal-context'
import { PRODUCT_IMAGE_FALLBACK } from '@/lib/product-mapping'

export function DealerCart() {
  const {
    cartProducts, uniqueProducts, totalQuantity, categoryCount, categorySummary,
    updateQuantity, removeFromCart, clearCart, refreshCart,
    cartLoading, cartError, cartBusyProductId, cartClearing, clearCartError,
  } = useDealerPortal()

  const [confirmingClear, setConfirmingClear] = useState(false)

  const totalUniqueProducts = uniqueProducts

  return <div className="portal-page">
    <section className="portal-page-heading">
      <div><p className="eyebrow">YOUR SELECTED SURFACES</p><h1>My Cart.</h1><p>Adjust quantities or remove products from your current selection.</p></div>
      {cartProducts.length > 0 && <button className="portal-action-button portal-action-link" type="button" onClick={() => setConfirmingClear(true)} disabled={cartClearing}><Trash2 size={15}/> Clear cart</button>}
    </section>

    {confirmingClear && <section className="portal-panel" role="dialog" aria-modal="true" aria-label="Confirm clear cart">
      <p>Remove all products from your My Cart?</p>
      <div className="portal-form-actions">
        <button type="button" className="portal-submit-button" onClick={async () => { setConfirmingClear(false); await clearCart() }} disabled={cartClearing}>Yes, clear cart</button>
        <button type="button" className="portal-cancel-button" onClick={() => setConfirmingClear(false)} disabled={cartClearing}>Cancel</button>
      </div>
    </section>}

    {cartError && <p className="form-notice form-notice-error" role="alert">{cartError} <button type="button" className="category-retry" onClick={() => { clearCartError(); void refreshCart() }}>Retry</button></p>}

    {cartLoading && cartProducts.length === 0 ? <section className="portal-empty-state portal-cart-empty" role="status" aria-live="polite"><ShoppingCart size={30} strokeWidth={1.4}/><p className="eyebrow">LOADING</p><h2>Loading your cart.</h2></section> :
    cartProducts.length ? <div className="portal-cart-layout">
      <section className="portal-cart-lines" aria-label="Products in My Cart">
        {cartProducts.map(({ product, quantity, productId }) => {
          const id = productId || product.slug
          const busy = cartBusyProductId === id
          return <article className="portal-cart-line" key={productId || product.slug}>
            <Link className="portal-cart-image" href={`/products/${product.slug}`} aria-label={`View ${product.name} details`}><Image src={product.image || PRODUCT_IMAGE_FALLBACK} alt={`${product.name} tile surface`} fill sizes="(max-width: 700px) 35vw, 180px" onError={(event) => { event.currentTarget.src = PRODUCT_IMAGE_FALLBACK }}/></Link>
            <div className="portal-cart-product"><p className="eyebrow">{product.category}</p><h2>{product.name}</h2><p className="portal-cart-sku">SKU {product.code}</p><p className="portal-cart-spec">{product.size} <i/> {product.finish}</p>{product.surface ? <p className="portal-cart-spec">{product.surface}{product.color ? ` - ${product.color}` : ''}</p> : null}<p className="portal-stock"><span/> {product.stock}</p>
              <div className="portal-quantity-control" aria-label={`Quantity controls for ${product.name}`}>
                <button type="button" aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1 || busy} onClick={() => updateQuantity(product.slug, quantity - 1, id)}><Minus size={14}/></button>
                <input aria-label={`${product.name} quantity`} type="number" min={1} step={1} value={quantity} disabled={busy} onChange={(event) => { const v = event.currentTarget.valueAsNumber; if (Number.isInteger(v) && v >= 1) updateQuantity(product.slug, v, id) }}/>
                <button type="button" aria-label={`Increase ${product.name} quantity`} disabled={busy} onClick={() => updateQuantity(product.slug, quantity + 1, id)}><Plus size={14}/></button>
              </div>
              <button className="portal-remove-button" type="button" disabled={busy} onClick={() => removeFromCart(product.slug, id)}><Trash2 size={13}/> Remove</button>
            </div>
          </article>
        })}
      </section>

      <aside className="portal-cart-summary" aria-label="My Cart summary">
        <p className="eyebrow">CURRENT SELECTION</p><h2>Your cart activity.</h2>
        <dl className="portal-summary-stats"><div><dt>Unique products</dt><dd>{totalUniqueProducts}</dd></div><div><dt>Total quantity</dt><dd>{totalQuantity}</dd></div><div><dt>Categories</dt><dd>{categoryCount}</dd></div></dl>
        <div className="portal-summary-categories"><h3>Category breakdown</h3>{categorySummary.map((category) => <div key={category.tag}><span>{category.name}</span><strong>{category.productCount} {category.productCount === 1 ? 'product' : 'products'} - {category.totalQuantity} qty</strong></div>)}</div>
        <Link className="portal-submit-button" href="/dealer/profile">View profile activity <ArrowRight size={15}/></Link>
        <p className="portal-summary-note">This is your working selection only. No order or request is submitted.</p>
      </aside>
    </div> : <section className="portal-empty-state portal-cart-empty"><ShoppingCart size={30} strokeWidth={1.4}/><p className="eyebrow">NOTHING SELECTED YET</p><h2>Your My Cart is empty.</h2><p>Your selected products will appear here.</p></section>}
  </div>
}

