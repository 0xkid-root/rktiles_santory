'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Package, X } from 'lucide-react'
import { cancelMyOrder, getMyOrder } from '@/services/api/orders.api'
import { getApiErrorMessage } from '@/utils/error.utils'
import { PRODUCT_IMAGE_FALLBACK } from '@/lib/product-mapping'
import type { CartProduct } from '@/types/cart.types'
import type { Order, OrderStatus } from '@/types/order.types'

function formatDate(value?: string): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function formatAmount(value: number): string {
  return `INR ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function statusClass(status: OrderStatus): string {
  return `portal-order-status is-${status.toLowerCase()}`
}

function productImage(product: Order['items'][number]['product']): string {
  if (!product || typeof product === 'string') return PRODUCT_IMAGE_FALLBACK
  const images = (product as CartProduct).images
  if (Array.isArray(images) && typeof images[0] === 'string' && images[0]) return images[0]
  return PRODUCT_IMAGE_FALLBACK
}

function productSlug(product: Order['items'][number]['product']): string | null {
  if (!product || typeof product === 'string') return null
  return typeof (product as CartProduct).slug === 'string' ? (product as CartProduct).slug! : null
}

export function DealerOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  const loadOrder = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyOrder(orderId)
      setOrder(data)
    } catch (err) {
      setError(getApiErrorMessage(err))
      setOrder(null)
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => { void loadOrder() }, [loadOrder])

  useEffect(() => {
    if (!confirmingCancel) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !cancelling) setConfirmingCancel(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [confirmingCancel, cancelling])

  async function handleCancel() {
    if (!order || cancelling) return
    setCancelling(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const updated = await cancelMyOrder(order._id, cancelReason.trim() ? { reason: cancelReason.trim() } : {})
      setOrder(updated)
      setConfirmingCancel(false)
      setCancelReason('')
      setActionSuccess('Order cancelled successfully.')
    } catch (err) {
      setActionError(getApiErrorMessage(err))
    } finally {
      setCancelling(false)
    }
  }

  const canCancel = order?.status === 'CONFIRMED'

  return <div className="portal-page">
    <section className="portal-page-heading">
      <div>
        <p className="eyebrow">ORDER DETAILS</p>
        <h1>{order?.orderNumber ?? 'Order details'}</h1>
        <p>Review the products and status for this order.</p>
      </div>
      <Link className="portal-action-link" href="/dealer/orders"><ArrowLeft size={15}/> Back to My Orders</Link>
    </section>

    {actionSuccess && <p className="portal-feedback" role="status">{actionSuccess}</p>}
    {actionError && <p className="form-notice form-notice-error" role="alert">{actionError}</p>}
    {error && <p className="form-notice form-notice-error" role="alert">{error} <button type="button" className="category-retry" onClick={() => { void loadOrder() }}>Retry</button></p>}

    {loading ? <div className="portal-empty-inline" role="status" aria-live="polite" style={{ minHeight: 180 }}><Package size={24} strokeWidth={1.4}/><p>Loading order details.</p></div>
    : !order ? <div className="portal-empty-inline" style={{ minHeight: 180 }}><Package size={24} strokeWidth={1.4}/><p>Order not found.</p><Link className="portal-inline-link" href="/dealer/orders">Go to My Orders <ArrowLeft size={13}/></Link></div>
    : <div className="portal-order-detail-grid">
      <section className="portal-panel">
        <div className="portal-panel-heading">
          <div><p className="eyebrow">ORDER ITEMS</p><h2>Products in this order</h2></div>
          <span className="portal-count-note">{order.items.length} product{order.items.length === 1 ? '' : 's'}</span>
        </div>
        <div className="portal-order-items">
          {order.items.map((item, index) => {
            const slug = productSlug(item.product)
            const image = productImage(item.product)
            const content = <>
              <div className="portal-order-item-image">
                <Image src={image || PRODUCT_IMAGE_FALLBACK} alt={item.productName} fill sizes="88px" onError={(event) => { event.currentTarget.src = PRODUCT_IMAGE_FALLBACK }}/>
              </div>
              <div className="portal-order-item-copy">
                <p className="eyebrow">{slug ? 'PRODUCT' : 'ORDER ITEM'}</p>
                <h3>{item.productName}</h3>
                <div className="portal-order-item-meta">
                  <span>SKU: {item.sku || '-'}</span>
                  <span>Quantity: {item.quantity}</span>
                </div>
                <div className="portal-order-item-pricing">
                  <span>Unit price: <strong>{formatAmount(item.unitPrice)}</strong></span>
                  <span>Line total: <strong>{formatAmount(item.lineTotal)}</strong></span>
                </div>
              </div>
            </>
            return <article className="portal-order-item" key={item._id ?? `${item.productName}-${index}`}>
              {slug ? <Link href={`/products/${slug}`} style={{ display: 'contents' }} aria-label={`View ${item.productName}`}>{content}</Link> : content}
            </article>
          })}
        </div>
        <div className="portal-order-totals">
          <div><span>Total quantity</span><strong>{order.totalQuantity}</strong></div>
          <div><span>Total amount</span><strong>{formatAmount(order.totalAmount)}</strong></div>
        </div>
      </section>

      <section className="portal-panel">
        <div className="portal-panel-heading"><div><p className="eyebrow">ORDER SUMMARY</p><h2>Order information</h2></div></div>
        <dl className="portal-summary-stats">
          <div><dt>Order number</dt><dd style={{ fontSize: 14, fontFamily: 'var(--sans)', fontWeight: 600 }}>{order.orderNumber}</dd></div>
          <div><dt>Order date</dt><dd style={{ fontSize: 13, fontFamily: 'var(--sans)' }}>{formatDate(order.orderDate || order.createdAt)}</dd></div>
          <div><dt>Status</dt><dd style={{ fontSize: 13, fontFamily: 'var(--sans)' }}><span className={statusClass(order.status)}>{order.status}</span></dd></div>
          <div><dt>Unique products</dt><dd>{order.items.length}</dd></div>
          <div><dt>Total quantity</dt><dd>{order.totalQuantity}</dd></div>
          <div><dt>Total amount</dt><dd style={{ fontSize: 14, fontFamily: 'var(--sans)', fontWeight: 600 }}>{formatAmount(order.totalAmount)}</dd></div>
        </dl>

        {order.status === 'CANCELLED' && <div className="form-notice" style={{ marginTop: 16 }}>
          <p style={{ margin: 0 }}><strong>Order cancelled.</strong></p>
          {order.cancellationReason && <p style={{ margin: '6px 0 0' }}>Reason: {order.cancellationReason}</p>}
          {order.cancelledAt && <p style={{ margin: '6px 0 0' }}>Cancelled at: {formatDate(order.cancelledAt)}</p>}
          {order.cancelledByRole && <p style={{ margin: '6px 0 0' }}>Cancelled by: {order.cancelledByRole}</p>}
        </div>}

        {canCancel ? <div style={{ marginTop: 18 }}>
          <button type="button" className="portal-danger-button" onClick={() => { setActionError(null); setActionSuccess(null); setConfirmingCancel(true) }} disabled={cancelling}>Cancel Order</button>
          <p className="portal-order-cancel-note">You can cancel this order while it is confirmed. Cancellation restores inventory on the backend.</p>
        </div> : order.status !== 'CANCELLED' ? <p className="portal-order-cancel-note">This order can no longer be cancelled from the dealer portal.</p> : null}
      </section>
    </div>}

    {confirmingCancel && order && <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm cancel order" onClick={(event) => { if (event.target === event.currentTarget && !cancelling) setConfirmingCancel(false) }}>
      <div className="product-modal portal-confirm-modal">
        <button type="button" className="modal-close icon-button" aria-label="Close cancel dialog" onClick={() => { if (!cancelling) setConfirmingCancel(false) }} disabled={cancelling}><X size={18}/></button>
        <div className="modal-copy">
          <p className="eyebrow">CANCEL ORDER</p>
          <h2>Cancel this order?</h2>
          <p className="modal-description">Order <strong>{order.orderNumber}</strong> will be cancelled. Stock restoration is handled by the backend. This action cannot be undone.</p>
          <label className="portal-field" style={{ marginBottom: 18 }}>
            <span>Reason (optional)</span>
            <input type="text" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} maxLength={300} placeholder="Reason for cancellation" disabled={cancelling} />
          </label>
          <div className="portal-form-actions portal-confirm-actions">
            <button type="button" className="portal-danger-button" onClick={() => { void handleCancel() }} disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Confirm Cancel'}</button>
            <button type="button" className="portal-cancel-button" onClick={() => { if (!cancelling) setConfirmingCancel(false) }} disabled={cancelling}>Keep Order</button>
          </div>
        </div>
      </div>
    </div>}
  </div>
}
