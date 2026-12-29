export const BOOKING_DRAFT_KEY = "s2u-booking-draft"
export const PENDING_CHECKOUT_KEY = "s2u-pending-checkout"

export type PendingCheckout = {
  bookingId: string
  fingerprint: string
}

export function formFingerprint(form: unknown) {
  return JSON.stringify(form)
}

export function readPendingCheckout(): PendingCheckout | null {
  if (typeof window === "undefined") return null
  try {
    const raw = sessionStorage.getItem(PENDING_CHECKOUT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PendingCheckout
    if (!parsed.bookingId || !parsed.fingerprint) return null
    return parsed
  } catch {
    return null
  }
}

export function writePendingCheckout(bookingId: string, fingerprint: string) {
  sessionStorage.setItem(
    PENDING_CHECKOUT_KEY,
    JSON.stringify({
      bookingId,
      fingerprint,
    } satisfies PendingCheckout)
  )
}

export function clearPendingCheckout() {
  if (typeof window === "undefined") return
  sessionStorage.removeItem(PENDING_CHECKOUT_KEY)
}

export function clearBookingCheckoutState() {
  if (typeof window === "undefined") return
  sessionStorage.removeItem(BOOKING_DRAFT_KEY)
  sessionStorage.removeItem(PENDING_CHECKOUT_KEY)
}
