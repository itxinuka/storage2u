import "server-only"

import { createServiceRoleClient } from "@/lib/supabase/service"

/** Delivery times for empty box drop-offs. Customers cannot read this table directly. */
export async function getBoxDeliveredAt(ids: {
  bookingIds?: string[]
  moveInIds?: string[]
}): Promise<{ bookings: Map<string, string>; moveIns: Map<string, string> }> {
  const bookings = new Map<string, string>()
  const moveIns = new Map<string, string>()
  const bookingIds = ids.bookingIds ?? []
  const moveInIds = ids.moveInIds ?? []
  if (bookingIds.length === 0 && moveInIds.length === 0) {
    return { bookings, moveIns }
  }

  const supabase = createServiceRoleClient()
  const [storage, moveIn] = await Promise.all([
    bookingIds.length
      ? supabase
          .from("box_deliveries")
          .select("booking_id, delivered_at")
          .in("booking_id", bookingIds)
          .not("delivered_at", "is", null)
      : Promise.resolve({ data: [], error: null }),
    moveInIds.length
      ? supabase
          .from("box_deliveries")
          .select("move_in_booking_id, delivered_at")
          .in("move_in_booking_id", moveInIds)
          .not("delivered_at", "is", null)
      : Promise.resolve({ data: [], error: null }),
  ])

  if (storage.error) console.error("[boxes] storage delivery lookup failed:", storage.error.message)
  if (moveIn.error) console.error("[boxes] move-in delivery lookup failed:", moveIn.error.message)

  for (const row of storage.data ?? []) {
    if (row.booking_id && row.delivered_at) bookings.set(row.booking_id, row.delivered_at)
  }
  for (const row of moveIn.data ?? []) {
    if (row.move_in_booking_id && row.delivered_at) {
      moveIns.set(row.move_in_booking_id, row.delivered_at)
    }
  }
  return { bookings, moveIns }
}
