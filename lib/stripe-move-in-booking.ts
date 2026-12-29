import "server-only"

import { sendMoveInBookingConfirmationEmail } from "@/lib/email"
import { formatHomeAddress, type HomeAddress } from "@/lib/mapbox"
import { getCampusById } from "@/lib/move-in-campuses"
import { createServiceRoleClient } from "@/lib/supabase/service"

export async function finalizeMoveInPayment(input: {
  moveInBookingId: string
  stripeSessionId: string
  profileId?: string | null
}): Promise<boolean> {
  const supabase = createServiceRoleClient()

  const { data: booking, error: fetchError } = await supabase
    .from("move_in_bookings")
    .select(
      "id, status, contact_email, contact_name, home_address, campus_id, move_in_date, own_boxes, box_delivery_date, box_delivery_address"
    )
    .eq("id", input.moveInBookingId)
    .maybeSingle()

  if (fetchError || !booking) {
    console.error("[move-in] booking not found:", input.moveInBookingId)
    return false
  }

  if (booking.status !== "pending_payment") {
    return true
  }

  const update: {
    status: "confirmed"
    stripe_session_id: string
    updated_at: string
    profile_id?: string
  } = {
    status: "confirmed",
    stripe_session_id: input.stripeSessionId,
    updated_at: new Date().toISOString(),
  }

  if (input.profileId) {
    update.profile_id = input.profileId
  }

  const { error: updateError } = await supabase
    .from("move_in_bookings")
    .update(update)
    .eq("id", input.moveInBookingId)

  if (updateError) {
    console.error("[move-in] finalize failed:", updateError.message)
    return false
  }

  const email = booking.contact_email?.trim()
  if (email) {
    const home = booking.home_address as HomeAddress
    const campus = getCampusById(booking.campus_id)
    await sendMoveInBookingConfirmationEmail({
      email,
      name: booking.contact_name ?? "",
      homeAddress: formatHomeAddress(home),
      campusName: campus?.name ?? "your campus",
      moveInDate: booking.move_in_date,
      boxDeliveryDate: booking.own_boxes ? null : booking.box_delivery_date,
      boxDeliveryAddress: booking.own_boxes
        ? null
        : booking.box_delivery_address,
    })
  }

  return true
}

export async function getMoveInBookingForConfirmation(bookingId: string) {
  const supabase = createServiceRoleClient()

  const { data, error } = await supabase
    .from("move_in_bookings")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle()

  if (error || !data) return null
  return data
}
