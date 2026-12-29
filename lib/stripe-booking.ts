import "server-only"

import { sendStorageBookingConfirmationEmail } from "@/lib/email"
import { createServiceRoleClient } from "@/lib/supabase/service"

export async function finalizeBookingPayment({
  bookingId,
  stripeCustomerId,
  stripeSubscriptionId,
  amountTotalCents,
}: {
  bookingId: string
  stripeCustomerId: string
  stripeSubscriptionId: string
  /** Final amount charged on the Checkout session (post-discount), in cents. */
  amountTotalCents?: number | null
}): Promise<boolean> {
  const supabase = createServiceRoleClient()

  const { data: booking } = await supabase
    .from("bookings")
    .select(
      "id, profile_id, status, pickup_address, pickup_date, time_window, box_delivery_date, box_delivery_address, own_boxes"
    )
    .eq("id", bookingId)
    .maybeSingle()

  if (!booking) return false
  if (booking.status !== "pending_payment") return true

  const update: {
    status: "scheduled"
    stripe_subscription_id: string
    stripe_payment_id: string
    monthly_total_cents?: number
  } = {
    status: "scheduled",
    stripe_subscription_id: stripeSubscriptionId,
    stripe_payment_id: stripeSubscriptionId,
  }

  // Persist the amount Stripe actually charged (includes promo discounts).
  if (typeof amountTotalCents === "number" && amountTotalCents >= 0) {
    update.monthly_total_cents = amountTotalCents
  }

  const { error: bookingError } = await supabase
    .from("bookings")
    .update(update)
    .eq("id", bookingId)

  if (bookingError) return false

  await supabase
    .from("profiles")
    .update({ stripe_customer_id: stripeCustomerId })
    .eq("id", booking.profile_id)

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, full_name")
    .eq("id", booking.profile_id)
    .maybeSingle()

  if (profile?.email && booking.pickup_date) {
    await sendStorageBookingConfirmationEmail({
      email: profile.email,
      name: profile.full_name ?? "",
      address: booking.pickup_address,
      pickupDate: booking.pickup_date,
      timeWindow: booking.time_window,
      boxDeliveryDate: booking.own_boxes ? null : booking.box_delivery_date,
      boxDeliveryAddress: booking.own_boxes
        ? null
        : booking.box_delivery_address ?? booking.pickup_address,
    })
  }

  return true
}
