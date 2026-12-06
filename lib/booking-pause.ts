/** Flip to false when booking reopens. */
export const BOOKING_PAUSED = true

export const BOOKING_PAUSED_MESSAGE =
  "Booking is paused for a few weeks. Leave your email on the book page and we'll let you know when we're back."

export function isBookingPaused(): boolean {
  return BOOKING_PAUSED
}
