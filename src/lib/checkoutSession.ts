import type { Order } from '@/types/store'

const attemptKey = 'cg-checkout-attempt'
const receiptKey = 'cg-receipt'
const receiptLifetime = 30 * 60 * 1000

export async function requestForCheckout(payload: string) {
  const bytes = new TextEncoder().encode(payload)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  const prior = JSON.parse(sessionStorage.getItem(attemptKey) ?? 'null') as { fingerprint: string; id: string } | null
  if (prior?.fingerprint === fingerprint) return prior.id

  const id = crypto.randomUUID()
  sessionStorage.setItem(attemptKey, JSON.stringify({ id, fingerprint }))
  return id
}

export function saveCheckoutReceipt(order: Order) {
  sessionStorage.setItem(receiptKey, JSON.stringify({ order, expiresAt: Date.now() + receiptLifetime }))
  sessionStorage.removeItem(attemptKey)
}

export function readCheckoutReceipt() {
  try {
    const receipt = JSON.parse(sessionStorage.getItem(receiptKey) ?? 'null') as { order?: Order; expiresAt?: number } | null
    if (receipt?.order && Number(receipt.expiresAt) > Date.now()) return receipt.order
  } catch {
    // A stale receipt can be replaced by the next completed checkout.
  }
  sessionStorage.removeItem(receiptKey)
  return null
}

export function clearCheckoutSession() {
  sessionStorage.removeItem(attemptKey)
  sessionStorage.removeItem(receiptKey)
}
