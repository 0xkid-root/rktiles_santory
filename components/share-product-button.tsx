'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Check, Copy, Mail, MessageCircle, Share2, X } from 'lucide-react'
import type { ApiProduct } from '@/types/product.types'
import {
  buildEmailHref,
  buildNativeSharePayload,
  buildWhatsAppHref,
  getPublicProductUrl,
  getSiteBaseUrl,
} from '@/lib/share-product'

/**
 * Share Product button for the existing product details page.
 * - Uses the browser Web Share API (`navigator.share`) where supported.
 * - Falls back to a small accessible popover with WhatsApp, Copy Link, Email when Web Share is unavailable.
 * - All shared content is derived dynamically from `product`; no hardcoded product info or URLs.
 * - Does NOT touch Add to Cart; stops propagation + prevents default so Share can't trigger Add to Cart.
 */

function canNativeShare(payload: { title: string; text: string; url: string }): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
  try {
    if (typeof navigator.canShare === 'function') return navigator.canShare(payload)
  } catch {
    return true
  }
  return true
}

function isShareCancellation(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

export function ShareProductButton({ product }: { product: ApiProduct }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [origin, setOrigin] = useState('')
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const [copyMessage, setCopyMessage] = useState('')

  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const statusId = useId()

  // Resolve public origin on the client (safe no-op during SSR).
  useEffect(() => {
    setOrigin(getSiteBaseUrl())
  }, [])

  const currentOrigin = origin || getSiteBaseUrl()
  const publicUrl = getPublicProductUrl(product, currentOrigin)
  const whatsAppHref = buildWhatsAppHref(product, currentOrigin)
  const emailHref = buildEmailHref(product, currentOrigin)

  const resetCopy = useCallback(() => {
    setCopyState('idle')
    setCopyMessage('')
  }, [])

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    resetCopy()
  }, [resetCopy])

  // Close on Escape; close on outside click; restore focus to trigger on close.
  useEffect(() => {
    if (!menuOpen) return
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu()
        triggerRef.current?.focus()
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) closeMenu()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuOpen, closeMenu])

  async function handleShareClick(event: { preventDefault(): void; stopPropagation(): void }) {
    event.preventDefault()
    event.stopPropagation()
    resetCopy()

    const base = getSiteBaseUrl()
    const payload = buildNativeSharePayload(product, base)

    if (canNativeShare(payload)) {
      try {
        await navigator.share(payload)
        return
      } catch (error) {
        // User cancelled the native sheet → no error. Other failures → fall back to the menu.
        if (isShareCancellation(error)) return
      }
    }

    setOrigin(base || currentOrigin)
    setMenuOpen(true)
  }

  async function handleCopyLink(event: { preventDefault(): void; stopPropagation(): void }) {
    event.preventDefault()
    event.stopPropagation()
    const url = getPublicProductUrl(product, currentOrigin)
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(url)
      setCopyState('copied')
      setCopyMessage('Product link copied')
    } catch {
      setCopyState('error')
      setCopyMessage('Could not copy link. Please copy the URL manually.')
    }
  }

  return (
    <div className="detail-share" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="button button-outline detail-share-button"
        aria-label="Share product"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuId}
        onClick={handleShareClick}
      >
        <Share2 size={16} aria-hidden="true" />
        <span>Share</span>
      </button>

      {menuOpen && (
        <div
          id={menuId}
          className="detail-share-menu"
          role="menu"
          aria-label="Share product options"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="detail-share-menu-head">
            <span className="eyebrow">SHARE PRODUCT</span>
            <button type="button" className="icon-button detail-share-close" aria-label="Close share menu" onClick={(event) => { event.preventDefault(); event.stopPropagation(); closeMenu(); triggerRef.current?.focus() }}>
              <X size={15} aria-hidden="true" />
            </button>
          </div>

          <a
            role="menuitem"
            className="detail-share-item"
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on WhatsApp"
            onClick={(event) => { event.stopPropagation(); closeMenu() }}
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <button
            role="menuitem"
            type="button"
            className="detail-share-item"
            aria-label="Copy product link"
            onClick={handleCopyLink}
          >
            {copyState === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            <span>{copyState === 'copied' ? 'Product link copied' : 'Copy Link'}</span>
          </button>

          <a
            role="menuitem"
            className="detail-share-item"
            href={emailHref}
            aria-label="Share by email"
            onClick={(event) => { event.stopPropagation(); closeMenu() }}
          >
            <Mail size={16} aria-hidden="true" />
            <span>Email</span>
          </a>

          <p className="detail-share-url" title={publicUrl}>{publicUrl}</p>

          <p id={statusId} className={`detail-share-status${copyState === 'error' ? ' is-error' : ''}`} role="status" aria-live="polite">
            {copyMessage}
          </p>
        </div>
      )}
    </div>
  )
}
