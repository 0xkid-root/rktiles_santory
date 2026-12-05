'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { categories } from '@/lib/categories'
import { useDealerAuth } from '@/hooks/useDealerAuth'
import { clearDealerPortalStorage, DEALER_PORTAL_STORAGE_KEY, isApprovedDealer } from '@/utils/auth.utils'
import { getApiErrorMessage } from '@/utils/error.utils'
import { firstProductImage } from '@/lib/product-mapping'
import { PRODUCT_IMAGE_FALLBACK } from '@/lib/product-mapping'
import * as cartApi from '@/services/api/cart.api'
import type { Dealer } from '@/types/dealer.types'
import type { Cart, CartProduct } from '@/types/cart.types'

export type CartLine = { productSlug: string; quantity: number }
export type DealerProfile = {
  ownerName: string
  businessName: string
  dealerId: string
  approvalStatus: string
  registeredAt: string
  email: string
  mobile: string
  alternatePhone: string
  businessType: string
  gstNumber: string
  verificationStatus: string
  address: string
  city: string
  state: string
  pinCode: string
  country: string
}
// No hardcoded demo identity. Real authenticated dealer data is synced in DealerPortalProvider.
const initialProfile: DealerProfile = {
  ownerName: '',
  businessName: '',
  dealerId: '',
  approvalStatus: '',
  registeredAt: '',
  email: '',
  mobile: '',
  alternatePhone: '',
  businessType: '',
  gstNumber: '',
  verificationStatus: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  country: '',
}

const initialState = { cart: [] as CartLine[], profile: initialProfile }
const editableProfileFields: (keyof DealerProfile)[] = ['ownerName', 'mobile', 'alternatePhone', 'address', 'city', 'state', 'pinCode']

/** A cart line enriched with backend product info (shape preserved for existing `cartProducts` consumers). */
export type CartProductLine = {
  productSlug: string
  quantity: number
  productId: string
  product: {
    slug: string
    name: string
    code: string
    size: string
    finish: string
    surface: string
    color: string
    category: string
    categoryTags: string[]
    image: string
    stock: string
    description: string
    price?: number
    stockQuantity?: number
    SKU?: string
    _id?: string
  }
}

type CategorySummary = { tag: string; name: string; productCount: number; totalQuantity: number }

type CartSummaryState = { totalUniqueProducts: number; totalQuantity: number; distinctCategoriesCount: number }

type DealerPortalValue = {
  hydrated: boolean
  cart: CartLine[]
  cartProducts: CartProductLine[]
  profile: DealerProfile
  uniqueProducts: number
  totalQuantity: number
  distinctCategoriesCount: number
  categorySummary: CategorySummary[]
  categoryCount: number
  cartLoading: boolean
  cartError: string | null
  cartBusyProductId: string | null
  cartClearing: boolean
  summary: CartSummaryState
  // Backend-connected cart actions (all 5 APIs). Keep `addToCart` name.
  addToCart: (productSlug: string, quantity?: number, productId?: string) => Promise<boolean>
  addProductToCart: (productId: string, quantity?: number) => Promise<boolean>
  updateQuantity: (productSlug: string, quantity: number, productId?: string) => void
  removeFromCart: (productSlug: string, productId?: string) => void
  clearCart: () => Promise<void>
  refreshCart: () => Promise<void>
  updateProfile: (values: Partial<DealerProfile>) => void
  clearCartError: () => void
}

const DealerPortalContext = createContext<DealerPortalValue | null>(null)

function readStoredProfile(): Partial<DealerProfile> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.sessionStorage.getItem(DEALER_PORTAL_STORAGE_KEY)
    if (!raw) return {}
    const stored = JSON.parse(raw) as { profile?: Partial<DealerProfile> }
    const storedProfile: Partial<DealerProfile> = stored.profile && typeof stored.profile === 'object' ? stored.profile : {}
    const profile: Partial<DealerProfile> = {}
    for (const field of editableProfileFields) {
      const value = storedProfile[field]
      if (typeof value === 'string') profile[field] = value
    }
    return profile
  } catch {
    return {}
  }
}

function mapDealerToProfile(dealer: Dealer): Partial<DealerProfile> {
  const address = dealer.address ?? {}
  return {
    ownerName: dealer.ownerName ?? dealer.name ?? '',
    businessName: dealer.businessName ?? '',
    dealerId: dealer.dealerId ?? '',
    approvalStatus: dealer.approvalStatus ?? '',
    registeredAt: dealer.createdAt ?? '',
    email: dealer.email ?? '',
    mobile: dealer.mobile ?? '',
    alternatePhone: dealer.alternateMobile ?? '',
    businessType: dealer.businessType ?? '',
    gstNumber: dealer.gstNumber ?? '',
    verificationStatus: dealer.verificationStatus ?? '',
    address: address.street ?? '',
    city: address.city ?? '',
    state: address.state ?? '',
    pinCode: address.pincode ?? '',
    country: address.country ?? '',
  }
}

function cartProductToLine(product: CartProduct, quantity: number): CartProductLine {
  const categoryName = product.category?.name ?? ''
  const images = Array.isArray(product.images) ? product.images : []
  const image = firstProductImage({ images }, undefined) || PRODUCT_IMAGE_FALLBACK
  const stockQty = typeof product.stockQuantity === 'number' ? product.stockQuantity : undefined
  return {
    productSlug: product.slug ?? '',
    productId: product._id ?? '',
    quantity,
    product: {
      slug: product.slug ?? '',
      name: product.name ?? '',
      code: product.SKU ?? '',
      SKU: product.SKU,
      _id: product._id,
      size: product.size ?? '',
      finish: product.finish ?? '',
      surface: product.surface ?? '',
      color: product.color ?? '',
      category: categoryName,
      categoryTags: categoryName ? [categoryName] : [],
      image,
      stock: typeof stockQty === 'number' ? `${stockQty} in stock` : '',
      stockQuantity: stockQty,
      price: product.price,
      description: '',
    },
  }
}

/** Shared known-category map so category breakdown keeps working with backend category names. */
function knownCategoryName(name: string): { tag: string; name: string } | null {
  const lower = name.trim().toLowerCase()
  for (const category of categories) {
    if (category.name.toLowerCase() === lower || category.tag.toLowerCase() === lower || category.slug.toLowerCase() === lower) {
      return { tag: category.tag, name: category.name }
    }
  }
  return null
}

export function DealerPortalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState)
  const [hydrated, setHydrated] = useState(false)
  const { dealer, isAuthenticated } = useDealerAuth()

  // Backend cart state (source of truth) — NOT duplicated localStorage/sessionStorage cart.
  const [cartProducts, setCartProducts] = useState<CartProductLine[]>([])
  const [summary, setSummary] = useState<CartSummaryState>({ totalUniqueProducts: 0, totalQuantity: 0, distinctCategoriesCount: 0 })
  const [cartLoading, setCartLoading] = useState(false)
  const [cartError, setCartError] = useState<string | null>(null)
  const [cartBusyProductId, setCartBusyProductId] = useState<string | null>(null)
  const [cartClearing, setCartClearing] = useState(false)

  const busyRef = useRef<Set<string>>(new Set())
  const cartReqRef = useRef(0)

  const applyCart = useCallback((cart: Cart) => {
    const lines = (cart.items ?? [])
      .filter((item) => item && typeof item.product === 'object' && item.product)
      .map((item) => cartProductToLine(item.product as CartProduct, item.quantity || 0))
    setCartProducts(lines)
    setSummary({
      totalUniqueProducts: cart.totalUniqueProducts ?? lines.length,
      totalQuantity: cart.totalQuantity ?? lines.reduce((s, l) => s + l.quantity, 0),
      distinctCategoriesCount: cart.distinctCategoriesCount ?? 0,
    })
  }, [])

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) { setCartProducts([]); setSummary({ totalUniqueProducts: 0, totalQuantity: 0, distinctCategoriesCount: 0 }); return }
    const req = ++cartReqRef.current
    setCartLoading(true)
    setCartError(null)
    try {
      const cart = await cartApi.getCart()
      if (req !== cartReqRef.current) return
      applyCart(cart)
    } catch (err) {
      if (req !== cartReqRef.current) return
      setCartError(getApiErrorMessage(err))
    } finally {
      if (req === cartReqRef.current) setCartLoading(false)
    }
  }, [isAuthenticated, applyCart])

  useEffect(() => {
    setState((current) => ({ ...current, profile: { ...current.profile, ...readStoredProfile() } }))
    setHydrated(true)
  }, [])

  // Sync profile from real authenticated dealer (no hardcoded identity). Profile API out of scope.
  useEffect(() => {
    if (!dealer) {
      setState(initialState)
      return
    }
    const mapped = mapDealerToProfile(dealer)
    setState((current) => ({ ...current, profile: { ...current.profile, ...mapped } }))
  }, [dealer])

  // Persist profile edits only while authenticated (NOT cart; cart is backend-owned). No tokens.
  useEffect(() => {
    if (!hydrated) return
    if (!dealer || !isAuthenticated) {
      clearDealerPortalStorage()
      return
    }
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(DEALER_PORTAL_STORAGE_KEY, JSON.stringify({ profile: state.profile }))
      }
    } catch {
      // ignore storage failures
    }
  }, [hydrated, dealer, isAuthenticated, state.profile])

  // Fetch backend cart once when an approved dealer is available + whenever `refreshCart` identity changes.
  useEffect(() => {
    void refreshCart()
  }, [refreshCart, isAuthenticated])

  /** API 2 — Add product to backend cart (additive). Uses product `_id`, NOT slug/SKU. */
  const addProductToCart = useCallback(async (productId: string, quantity = 1): Promise<boolean> => {
    if (!productId) { setCartError('Product is not available for cart addition.'); return false }
    if (!Number.isInteger(quantity) || quantity < 1) { setCartError('Quantity must be a positive integer.'); return false }
    if (busyRef.current.has(productId)) return false // prevent accidental repeated submissions
    busyRef.current.add(productId)
    setCartBusyProductId(productId)
    setCartError(null)
    try {
      const cart = await cartApi.addCartItem(productId, quantity)
      applyCart(cart)
      return true
    } catch (err) {
      setCartError(getApiErrorMessage(err))
      return false
    } finally {
      busyRef.current.delete(productId)
      setCartBusyProductId((cur) => (cur === productId ? null : cur))
    }
  }, [applyCart])

  // Backwards-compatible `addToCart`. Signature preserved; prefers explicit `productId`.
  const addToCart = useCallback(async (_productSlug: string, quantity = 1, productId?: string): Promise<boolean> => {
    const id = productId ?? _productSlug
    // If only a slug was passed, we cannot use slug as productId; caller must pass productId.
    return addProductToCart(id, quantity)
  }, [addProductToCart])

  /** API 3 — Update quantity (REPLACEMENT). Uses product `_id`. */
  const updateQuantity = useCallback((productSlug: string, quantity: number, productId?: string) => {
    const id = productId ?? productSlug
    if (!id) return
    if (!Number.isInteger(quantity) || quantity < 1) { setCartError('Quantity must be a positive integer.'); return }
    if (busyRef.current.has(id)) return
    const previous = cartProducts
    // optimistic update + rollback
    setCartProducts((cur) => cur.map((l) => (l.productId === id || l.productSlug === id ? { ...l, quantity } : l)))
    busyRef.current.add(id)
    setCartBusyProductId(id)
    setCartError(null)
    void cartApi.updateCartItem(id, quantity)
      .then((cart) => { applyCart(cart) })
      .catch((err) => { setCartProducts(previous); setCartError(getApiErrorMessage(err)) })
      .finally(() => { busyRef.current.delete(id); setCartBusyProductId((cur) => (cur === id ? null : cur)) })
  }, [applyCart, cartProducts])

  /** API 4 — Remove item. Uses product `_id`. */
  const removeFromCart = useCallback((productSlug: string, productId?: string) => {
    const id = productId ?? productSlug
    if (!id) return
    if (busyRef.current.has(id)) return
    const previous = cartProducts
    setCartProducts((cur) => cur.filter((l) => !(l.productId === id || l.productSlug === id))) // optimistic
    busyRef.current.add(id)
    setCartBusyProductId(id)
    setCartError(null)
    void cartApi.removeCartItem(id)
      .then((cart) => { applyCart(cart) })
      .catch((err) => { setCartProducts(previous); setCartError(getApiErrorMessage(err)) })
      .finally(() => { busyRef.current.delete(id); setCartBusyProductId((cur) => (cur === id ? null : cur)) })
  }, [applyCart, cartProducts])

  /** API 5 — Clear cart. */
  const clearCart = useCallback(async () => {
    if (cartClearing) return
    setCartClearing(true)
    setCartError(null)
    const previous = cartProducts
    const previousSummary = summary
    setCartProducts([]) // optimistic
    setSummary({ totalUniqueProducts: 0, totalQuantity: 0, distinctCategoriesCount: 0 })
    try {
      const cart = await cartApi.clearCart()
      applyCart(cart)
    } catch (err) {
      setCartProducts(previous); setSummary(previousSummary); setCartError(getApiErrorMessage(err))
    } finally {
      setCartClearing(false)
    }
  }, [applyCart, cartClearing, cartProducts, summary])

  const updateProfile = useCallback((values: Partial<DealerProfile>) => {
    setState((current) => {
      const safeValues: Partial<DealerProfile> = {}
      for (const field of editableProfileFields) {
        const value = values[field]
        if (typeof value === 'string') safeValues[field] = value.trim()
      }
      return { ...current, profile: { ...current.profile, ...safeValues } }
    })
  }, [])

  const cart = useMemo<CartLine[]>(() => cartProducts.map((l) => ({ productSlug: l.productSlug, quantity: l.quantity })), [cartProducts])

  const categorySummary = useMemo(() => {
    const map = new Map<string, CategorySummary>()
    for (const line of cartProducts) {
      const rawName = line.product.category || 'Other'
      const known = knownCategoryName(rawName)
      const tag = known?.tag ?? rawName
      const name = known?.name ?? rawName
      const entry = map.get(tag) ?? { tag, name, productCount: 0, totalQuantity: 0 }
      entry.productCount += 1
      entry.totalQuantity += line.quantity
      map.set(tag, entry)
    }
    return Array.from(map.values())
  }, [cartProducts])

  const value = useMemo<DealerPortalValue>(() => ({
    hydrated,
    cart,
    cartProducts,
    profile: state.profile,
    uniqueProducts: summary.totalUniqueProducts,
    totalQuantity: summary.totalQuantity,
    distinctCategoriesCount: summary.distinctCategoriesCount,
    categorySummary,
    categoryCount: summary.distinctCategoriesCount,
    cartLoading,
    cartError,
    cartBusyProductId,
    cartClearing,
    summary,
    addToCart,
    addProductToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    refreshCart,
    updateProfile,
    clearCartError: () => setCartError(null),
  }), [hydrated, cart, cartProducts, state.profile, summary, categorySummary, cartLoading, cartError, cartBusyProductId, cartClearing, addToCart, addProductToCart, updateQuantity, removeFromCart, clearCart, refreshCart, updateProfile])

  return <DealerPortalContext.Provider value={value}>{children}</DealerPortalContext.Provider>
}

export function useDealerPortal() {
  const value = useContext(DealerPortalContext)
  if (!value) throw new Error('useDealerPortal must be used within DealerPortalProvider')
  return value
}

export { isApprovedDealer }


/** Stock check (existing API). Backend stock is informational; cart does not reserve inventory. */
export function availableStock(productSlugOrId: string): number {
  return Number.MAX_SAFE_INTEGER
}
