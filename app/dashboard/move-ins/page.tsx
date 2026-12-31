import { auth } from "@clerk/nextjs/server"

import { MoveInsView } from "@/components/dashboard/move-ins-view"
import { getBoxDeliveredAt } from "@/lib/box-delivery-records.server"
import type { MoveInBooking } from "@/lib/database.types"
import { splitMoveInForDisplay } from "@/lib/move-in-display"
import { createClient } from "@/lib/server"

export default async function MoveInsPage() {
  const { userId } = await auth()

  if (!userId) {
    return null
  }

  const supabase = await createClient()

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("clerk_user_id", userId)
    .maybeSingle()

  if (profileError) {
    console.error("[dashboard] move-in profile query failed:", profileError.message)
  }

  let moveInBookings: MoveInBooking[] = []

  if (profile) {
    const { data: moveInData, error: moveInError } = await supabase
      .from("move_in_bookings")
      .select("*")
      .eq("profile_id", profile.id)
      .order("created_at", { ascending: false })

    if (moveInError) {
      console.error("[dashboard] move-in query failed:", moveInError.message)
    }

    moveInBookings = (moveInData ?? []) as MoveInBooking[]
  }

  const delivered = await getBoxDeliveredAt({
    moveInIds: moveInBookings.map((booking) => booking.id),
  })
  const { activeMoveIns, pastMoveIns } = splitMoveInForDisplay(
    moveInBookings,
    delivered.moveIns
  )

  return (
    <MoveInsView activeMoveIns={activeMoveIns} pastMoveIns={pastMoveIns} />
  )
}
