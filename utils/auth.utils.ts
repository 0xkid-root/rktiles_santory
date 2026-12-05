import type { Dealer } from '@/types/dealer.types'

export const DEALER_ROLE = 'dealer' as const
export const DEALER_PORTAL_STORAGE_KEY = 'rk-dealer-portal-v1'

/** Safely remove cached dealer portal session data in browser environments. */
export function clearDealerPortalStorage(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(DEALER_PORTAL_STORAGE_KEY)
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}

export type DealerEligibility = { eligible: boolean; reason: 'ok' | 'wrong_role' | 'pending' | 'rejected' | 'suspended' | 'inactive' | 'unknown' }

/**
 * Centralized dealer portal eligibility check. Reused by auth service, context, protected routes.
 * A dealer can access the portal ONLY if role==='dealer' AND approvalStatus==='approved'
 * AND accountStatus==='active' AND isActive===true.
 */
export function getDealerEligibility(user: Dealer | null | undefined): DealerEligibility {
  if (!user) return { eligible: false, reason: 'unknown' }
  if (user.role !== DEALER_ROLE) return { eligible: false, reason: 'wrong_role' }
  if (user.isActive !== true) return { eligible: false, reason: 'inactive' }
  if (user.accountStatus !== 'active') return { eligible: false, reason: 'suspended' }
  if (user.approvalStatus === 'pending') return { eligible: false, reason: 'pending' }
  if (user.approvalStatus === 'rejected') return { eligible: false, reason: 'rejected' }
  if (user.approvalStatus !== 'approved') return { eligible: false, reason: 'unknown' }
  return { eligible: true, reason: 'ok' }
}

export function isApprovedDealer(user: Dealer | null | undefined): boolean {
  return getDealerEligibility(user).eligible
}

export function hasDealerRole(user: Dealer | null | undefined): boolean {
  return user?.role === DEALER_ROLE
}

/**
 * Validate a `?next=` redirect target to prevent open redirects.
 * Allows only safe same-origin internal paths starting with a single `/`.
 */
export function getSafeDealerRedirect(rawNext: string | null | undefined, fallback = '/dealer/dashboard'): string {
  if (typeof rawNext !== 'string') return fallback
  const trimmed = rawNext.trim()
  if (
    !trimmed ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return fallback
  }

  try {
    const parsed = new URL(trimmed, 'https://rk-tiles.local')
    if (parsed.origin !== 'https://rk-tiles.local') return fallback
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`
    if (!normalized.startsWith('/') || normalized.startsWith('//')) return fallback
    if (normalized === '/dealer/login' || normalized.startsWith('/dealer/login?')) return fallback
    return normalized
  } catch {
    return fallback
  }
}
