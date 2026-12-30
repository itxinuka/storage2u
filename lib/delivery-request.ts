import {
  parseTimeWindowId,
  timeWindowLabel,
  validateBookingSchedule,
  type BookingBlock,
} from "@/lib/booking-availability"
import { addIsoDays } from "@/lib/box-delivery"
import type { Database } from "@/lib/database.types"

type BookingStatus = Database["public"]["Enums"]["booking_status"]

/** Days of notice needed before a return delivery. */
export const DELIVERY_LEAD_DAYS = 2

const DELIVERY_TIME_ZONE = "America/St_Johns"
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_ADDRESS_LENGTH = 300

/** Today in Newfoundland, so the browser and the UTC server agree on the first day. */
export function deliveryToday(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: DELIVERY_TIME_ZONE })
}

export function firstDeliveryDate(today = deliveryToday()): string {
  return addIsoDays(today, DELIVERY_LEAD_DAYS)
}

/**
 * True once we should be holding the customer's things. Paid bookings whose
 * pickup day has passed count too, because staff don't always update the status.
 */
export function canRequestDelivery(
  booking: { status: BookingStatus; pickupDate: string | null },
  today = deliveryToday()
): boolean {
  if (booking.status === "picked_up" || booking.status === "in_storage") {
    return true
  }
  return (
    booking.status === "scheduled" &&
    booking.pickupDate !== null &&
    booking.pickupDate < today
  )
}

export type DeliveryRequestDetails = {
  date: string
  timeWindow: string
  address: string
}

export function validateDeliveryRequest(
  input: DeliveryRequestDetails,
  blocks: BookingBlock[],
  today = deliveryToday()
):
  | { ok: true; details: DeliveryRequestDetails }
  | { ok: false; error: string } {
  const { date } = input
  if (!ISO_DATE.test(date) || addIsoDays(date, 0) !== date) {
    return { ok: false, error: "Pick a delivery day." }
  }
  if (date < firstDeliveryDate(today)) {
    return {
      ok: false,
      error: `Deliveries need at least ${DELIVERY_LEAD_DAYS} days' notice.`,
    }
  }

  const windowId = parseTimeWindowId(input.timeWindow)
  if (!windowId) return { ok: false, error: "Pick a time window." }
  const timeWindow = timeWindowLabel(windowId)

  const scheduleError = validateBookingSchedule(date, timeWindow, blocks)
  if (scheduleError) return { ok: false, error: scheduleError }

  const address = input.address.trim()
  if (!address) return { ok: false, error: "Add a delivery address." }
  if (address.length > MAX_ADDRESS_LENGTH) {
    return { ok: false, error: "That address is too long." }
  }

  return { ok: true, details: { date, timeWindow, address } }
}
