/** Booking is open unless BOOKING_PAUSED is set to true (redeploy to apply). */
function readBookingPaused(): boolean {
  const value = process.env.BOOKING_PAUSED?.trim().toLowerCase()
  return value === "true" || value === "1"
}

export const BOOKING_PAUSED = readBookingPaused()

export const BOOKING_PAUSED_MESSAGE =
  "Booking is paused for a few weeks. Leave your email on the book page and we'll let you know when we're back."

export function isBookingPaused(): boolean {
  return BOOKING_PAUSED
}
