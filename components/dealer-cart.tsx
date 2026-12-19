'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import { useDealerPortal } from '@/components/dealer-portal-context'
import { PRODUCT_IMAGE_FALLBACK } from '@/lib/product-mapping'
import { placeOrder } from '@/services/api/orders.api'
import { getApiErrorData, getApiErrorMessage } from '@/utils/error.utils'
import type { InsufficientStockItem } from '@/types/order.types'

function getInsufficientStockItems(error: unknown): InsufficientStockItem[] {
  const data = getApiErrorData(error)
  if (!data || typeof data !== 'object') return []
  const items = (data as { items?: unknown }).items
  if (!Array.isArray(items)) return []
  return items
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => ({
      productId: typeof item.productId === 'string' ? item.productId : undefined,
      productName: typeof item.productName === 'string' && item.productName.trim() ? item.productName : 'Unknown product',
      requestedQuantity: typeof item.requestedQuantity === 'number' ? item.requestedQuantity : Number(item.requestedQuantity) || 0,
      availableQuantity: typeof item.availableQuantity === 'number' ? item.availableQuantity : Number(item.availableQuantity) || 0,
    }))
}

export function DealerCart() {
  const {
    cartProducts, uniqueProducts, totalQuantity, categoryCount, categorySummary,
    updateQuantity, removeFromCart, clearCart, refreshCart,
    cartLoading, cartError, cartBusyProductId, cartClearing, clearCartError,
  } = useDealerPortal()

  const [confirmingClear, setConfirmingClear] = useState(false)
  const [confirmingOrder, setConfirmingOrder] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)
  const [orderError, setOrderError] = useState<string | null>(null)
  const [insufficientItems, setInsufficientItems] = useState<InsufficientStockItem[]>([])
  const [orderSuccess, setOrderSuccess] = useState<{ orderNumber: string } | null>(null)

  const totalUniqueProducts = uniqueProducts
  const busy = cartClearing || placingOrder

  useEffect(() => {
    if (!confirmingOrder) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !placingOrder) setConfirmingOrder(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [confirmingOrder, placingOrder])

  async function handlePlaceOrder() {
    if (placingOrder || cartClearing) return
    if (cartProducts.length === 0) {
      setOrderError('Your cart is empty. Add products before placing an order.')
      setInsufficientItems([])
      setConfirmingOrder(false)
      return
    }
    setPlacingOrder(true)
    setOrderError(null)
    setInsufficientItems([])
    setOrderSuccess(null)
    try {
      const order = await placeOrder()
      setConfirmingOrder(false)
      setOrderSuccess({ orderNumber: order.orderNumber })
      await refreshCart()
    } catch (err) {
      const stockItems = getInsufficientStockItems(err)
      setInsufficientItems(stockItems)
      setOrderError(getApiErrorMessage(err))
      setConfirmingOrder(false)
    } finally {
      setPlacingOrder(false)
    }
  }

  return <div className="portal-page">
    <section className="portal-page-heading">
      <div><p className="eyebrow">YOUR SELECTED SURFACES</p><h1>My Cart.</h1><p>Adjust quantities or remove products from your current selection.</p></div>
      {cartProducts.length > 0 && <button className="portal-action-button portal-action-link" type="button" onClick={() => { setConfirmingOrder(false); setConfirmingClear(true) }} disabled={busy}><Trash2 size={15}/> Clear cart</button>}
    </section>

    {confirmingClear && <section className="portal-panel" role="dialog" aria-modal="true" aria-label="Confirm clear cart">
      <p>Remove all products from your My Cart?</p>
      <div className="portal-form-actions">
        <button type="button" className="portal-submit-button" onClick={async () => { setConfirmingClear(false); await clearCart() }} disabled={cartClearing}>Yes, clear cart</button>
        <button type="button" className="portal-cancel-button" onClick={() => setConfirmingClear(false)} disabled={cartClearing}>Cancel</button>
      </div>
    </section>}

    {confirmingOrder && <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm place final order" onClick={(event) => { if (event.target === event.currentTarget && !placingOrder) setConfirmingOrder(false) }}>
      <div className="product-modal portal-confirm-modal">
        <button type="button" className="modal-close icon-button" aria-label="Close confirmation dialog" onClick={() => { if (!placingOrder) setConfirmingOrder(false) }} disabled={placingOrder}><X size={18}/></button>
        <div className="modal-copy">
          <p className="eyebrow">CONFIRM ORDER</p>
          <h2>Place final order?</h2>
          <p className="modal-description">You are about to place a final order for your current cart selection. Stock will be checked and deducted only after successful confirmation.</p>
          <dl className="portal-summary-stats portal-confirm-stats">
            <div><dt>Unique products</dt><dd>{totalUniqueProducts}</dd></div>
            <div><dt>Total quantity</dt><dd>{totalQuantity}</dd></div>
          </dl>
          <div className="portal-form-actions portal-confirm-actions">
            <button type="button" className="portal-submit-button" onClick={() => { void handlePlaceOrder() }} disabled={placingOrder || cartClearing || cartProducts.length === 0}>{placingOrder ? 'Placing order...' : 'Confirm Order'}</button>
            <button type="button" className="portal-cancel-button" onClick={() => { if (!placingOrder) setConfirmingOrder(false) }} disabled={placingOrder}>Cancel</button>
          </div>
        </div>
      </div>
    </div>}

    {orderSuccess && <p className="portal-feedback" role="status">Order placed successfully! Order number: <strong>{orderSuccess.orderNumber}</strong></p>}

    {orderError && <div className="form-notice form-notice-error" role="alert">
      <p style={{ margin: 0 }}>{orderError}</p>
      {insufficientItems.length > 0 && <ul style={{ margin: '10px 0 0', paddingLeft: 18 }}>
        {insufficientItems.map((item, index) => (
          <li key={`${item.productId ?? item.productName}-${index}`}>
            <strong>{item.productName}</strong>: requested {item.requestedQuantity}, available {item.availableQuantity}
          </li>
        ))}
      </ul>}
      {insufficientItems.length > 0 && <p style={{ margin: '10px 0 0' }}>Update the quantities in your cart and try again. Your cart was not changed.</p>}
    </div>}

    {cartError && <p className="form-notice form-notice-error" role="alert">{cartError} <button type="button" className="category-retry" onClick={() => { clearCartError(); void refreshCart() }}>Retry</button></p>}

    {cartLoading && cartProducts.length === 0 ? <section className="portal-empty-state portal-cart-empty" role="status" aria-live="polite"><ShoppingCart size={30} strokeWidth={1.4}/><p className="eyebrow">LOADING</p><h2>Loading your cart.</h2></section> :
    cartProducts.length ? <div className="portal-cart-layout">
      <section className="portal-cart-lines" aria-label="Products in My Cart">
        {cartProducts.map(({ product, quantity, productId }) => {
          const id = productId || product.slug
          const lineBusy = cartBusyProductId === id || placingOrder
          return <article className="portal-cart-line" key={productId || product.slug}>
            <Link className="portal-cart-image" href={`/products/${product.slug}`} aria-label={`View ${product.name} details`}><Image src={product.image || PRODUCT_IMAGE_FALLBACK} alt={`${product.name} tile surface`} fill sizes="(max-width: 700px) 35vw, 180px" onError={(event) => { event.currentTarget.src = PRODUCT_IMAGE_FALLBACK }}/></Link>
            <div className="portal-cart-product"><p className="eyebrow">{product.category}</p><h2>{product.name}</h2><p className="portal-cart-sku">SKU {product.code}</p><p className="portal-cart-spec">{product.size} <i/> {product.finish}</p>{product.surface ? <p className="portal-cart-spec">{product.surface}{product.color ? ` - ${product.color}` : ''}</p> : null}<p className="portal-stock"><span/> {product.stock}</p>
              <div className="portal-quantity-control" aria-label={`Quantity controls for ${product.name}`}>
                <button type="button" aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1 || lineBusy} onClick={() => updateQuantity(product.slug, quantity - 1, id)}><Minus size={14}/></button>
                <input aria-label={`${product.name} quantity`} type="number" min={1} step={1} value={quantity} disabled={lineBusy} onChange={(event) => { const v = event.currentTarget.valueAsNumber; if (Number.isInteger(v) && v >= 1) updateQuantity(product.slug, v, id) }}/>
                <button type="button" aria-label={`Increase ${product.name} quantity`} disabled={lineBusy} onClick={() => updateQuantity(product.slug, quantity + 1, id)}><Plus size={14}/></button>
              </div>
              <button className="portal-remove-button" type="button" disabled={lineBusy} onClick={() => removeFromCart(product.slug, id)}><Trash2 size={13}/> Remove</button>
            </div>
          </article>
        })}
      </section>

      <aside className="portal-cart-summary" aria-label="My Cart summary">
        <p className="eyebrow">CURRENT SELECTION</p><h2>Your cart activity.</h2>
        <dl className="portal-summary-stats"><div><dt>Unique products</dt><dd>{totalUniqueProducts}</dd></div><div><dt>Total quantity</dt><dd>{totalQuantity}</dd></div><div><dt>Categories</dt><dd>{categoryCount}</dd></div></dl>
        <div className="portal-summary-categories"><h3>Category breakdown</h3>{categorySummary.map((category) => <div key={category.tag}><span>{category.name}</span><strong>{category.productCount} {category.productCount === 1 ? 'product' : 'products'} - {category.totalQuantity} qty</strong></div>)}</div>
        <button type="button" className="portal-submit-button" onClick={() => { setOrderError(null); setInsufficientItems([]); setConfirmingClear(false); setConfirmingOrder(true) }} disabled={busy || cartProducts.length === 0}>{placingOrder ? 'Placing order...' : 'Place Final Order'}</button>
        <Link className="portal-submit-button" href="/dealer/profile" style={{ marginTop: 10 }}>View Profile Activity <ArrowRight size={15}/></Link>
        <p className="portal-summary-note">Placing the final order submits your current cart for confirmation. Stock is deducted only after successful order placement.</p>
      </aside>
    </div> : <section className="portal-empty-state portal-cart-empty"><ShoppingCart size={30} strokeWidth={1.4}/><p className="eyebrow">{orderSuccess ? 'ORDER PLACED' : 'NOTHING SELECTED YET'}</p><h2>{orderSuccess ? 'Your order has been placed.' : 'Your My Cart is empty.'}</h2><p>{orderSuccess ? `Order ${orderSuccess.orderNumber} was confirmed successfully.` : 'Your selected products will appear here.'}</p>{orderSuccess && <Link className="portal-submit-button" href="/products">Browse catalogue <ArrowRight size={15}/></Link>}</section>}
  </div>
}
