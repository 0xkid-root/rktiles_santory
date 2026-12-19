'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Package } from 'lucide-react'
import { getMyOrders } from '@/services/api/orders.api'
import { getApiErrorMessage } from '@/utils/error.utils'
import type { Order, OrderStatus, Pagination } from '@/types/order.types'

const STATUS_OPTIONS: Array<{ value: '' | OrderStatus; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

function formatDate(value?: string): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatAmount(value: number): string {
  return `INR ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function statusClass(status: OrderStatus): string {
  return `portal-order-status is-${status.toLowerCase()}`
}

export function DealerOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 1 })
  const [status, setStatus] = useState<'' | OrderStatus>('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadOrders = useCallback(async (nextPage: number, nextStatus: '' | OrderStatus) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getMyOrders({ page: nextPage, limit: 10, status: nextStatus || undefined, sort: undefined })
      setOrders(result.orders)
      setPagination(result.pagination)
    } catch (err) {
      setError(getApiErrorMessage(err))
      setOrders([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadOrders(page, status)
  }, [loadOrders, page, status])

  return <div className="portal-page">
    <section className="portal-page-heading">
      <div>
        <p className="eyebrow">ORDER HISTORY</p>
        <h1>My Orders.</h1>
        <p>Review your placed orders, check status, and open order details.</p>
      </div>
      <Link className="portal-action-link" href="/products">Browse catalogue <ArrowRight size={15}/></Link>
    </section>

    <section className="portal-panel">
      <div className="portal-orders-toolbar">
        <div className="portal-panel-heading" style={{ marginBottom: 0 }}>
          <div>
            <p className="eyebrow">YOUR ORDERS</p>
            <h2>Order list</h2>
          </div>
        </div>
        <div className="portal-orders-filters">
          <label className="portal-field">
            <span>Status</span>
            <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value as '' | OrderStatus) }} disabled={loading}>
              {STATUS_OPTIONS.map((option) => <option key={option.value || 'all'} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      {error && <p className="form-notice form-notice-error" role="alert" style={{ marginTop: 16 }}>
        {error} <button type="button" className="category-retry" onClick={() => { void loadOrders(page, status) }}>Retry</button>
      </p>}

      {loading ? <div className="portal-empty-inline" role="status" aria-live="polite" style={{ minHeight: 180 }}><Package size={24} strokeWidth={1.4}/><p>Loading orders.</p></div>
      : orders.length === 0 ? <div className="portal-empty-inline" style={{ minHeight: 180 }}><Package size={24} strokeWidth={1.4}/><p>No orders found.</p><span style={{ fontSize: 12, color: '#77746d' }}>{status ? 'Try a different status filter.' : 'Orders you place from your cart will appear here.'}</span></div>
      : <>
        <div className="portal-orders-table-wrap" style={{ marginTop: 18 }}>
          <table className="portal-orders-table">
            <thead>
              <tr>
                <th>Order number</th>
                <th>Order date</th>
                <th>Status</th>
                <th>Products</th>
                <th>Total quantity</th>
                <th>Total amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td><strong>{order.orderNumber}</strong></td>
                  <td>{formatDate(order.orderDate || order.createdAt)}</td>
                  <td><span className={statusClass(order.status)}>{order.status}</span></td>
                  <td>{Array.isArray(order.items) ? order.items.length : 0}</td>
                  <td>{order.totalQuantity}</td>
                  <td>{formatAmount(order.totalAmount)}</td>
                  <td><Link className="portal-inline-link" href={`/dealer/orders/${encodeURIComponent(order._id)}`}>View Details <ArrowUpRight size={13}/></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="portal-pagination" style={{ marginTop: 16 }}>
          <span style={{ fontSize: 12, color: '#77746d' }}>Page {pagination.page} of {pagination.totalPages} · {pagination.total} order{pagination.total === 1 ? '' : 's'}</span>
          <div className="portal-pagination-actions">
            <button type="button" className="portal-cancel-button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={loading || pagination.page <= 1}>Previous</button>
            <button type="button" className="portal-cancel-button" onClick={() => setPage((p) => Math.min(pagination.totalPages || 1, p + 1))} disabled={loading || pagination.page >= (pagination.totalPages || 1)}>Next</button>
          </div>
        </div>
      </>}
    </section>
  </div>
}
