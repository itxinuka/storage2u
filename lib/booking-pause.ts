/**
 * Booking stays paused unless BOOKING_PAUSED is set to false.
 * Flip the default to false when booking reopens for everyone.
 */
function readBookingPaused(): boolean {
  const value = process.env.BOOKING_PAUSED?.trim().toLowerCase()
  if (value === "false" || value === "0") return false
  if (value === "true" || value === "1") return true
  return true
}

export const BOOKING_PAUSED = readBookingPaused()

export const BOOKING_PAUSED_MESSAGE =
  "Booking is paused for a few weeks. Leave your email on the book page and we'll let you know when we're back."

export function isBookingPaused(): boolean {
  return BOOKING_PAUSED
}
