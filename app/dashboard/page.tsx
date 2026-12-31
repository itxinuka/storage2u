import { auth, currentUser } from "@clerk/nextjs/server"

import { DashboardView } from "@/components/dashboard-view"
import type { BookingBlock } from "@/lib/booking-availability"
import { getBoxDeliveredAt } from "@/lib/box-delivery-records.server"
import { splitBookingsForDisplay, type OpenDelivery } from "@/lib/booking-display"
import { deliveryToday } from "@/lib/delivery-request"
import { OPEN_DELIVERY_STATUSES } from "@/lib/delivery-statuses"
import { getBookingBlocks } from "@/lib/ops/availability-data"
import type { BookingWithItems } from "@/lib/database.types"
import {
  ensureLinkedBillingCustomer,
  verifiedPrimaryEmail,
} from "@/lib/billing-customer"
import { getActiveSubscriptionMonthlyCents } from "@/lib/stripe"
import { createClient } from "@/lib/server"

export default async function DashboardPage() {
  const { userId } = await auth()

  if (!userId) {
    return null
  }

  const supabase = await createClient()

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, university, email, stripe_customer_id")
    .eq("clerk_user_id", userId)
    .maybeSingle()

  if (profileError) {
    console.error("[dashboard] profile query failed:", profileError.message)
  }

  let bookings: BookingWithItems[] = []
  const openDeliveries = new Map<string, OpenDelivery>()
  let nextDelivery: { bookingId: string; date: string; inTransit: boolean } | null =
    null
  let boxDeliveredAt = new Map<string, string>()

  if (profile) {
    const [{ data: bookingData }, { data: deliveryData }] = await Promise.all([
      supabase
        .from("bookings")
        .select("*, booking_items(*)")
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("delivery_requests")
        .select("booking_id, requested_date, time_window, status")
        .eq("profile_id", profile.id)
        .in("status", [...OPEN_DELIVERY_STATUSES])
        .order("requested_date", { ascending: true }),
    ])

    bookings = (bookingData ?? []) as BookingWithItems[]
    boxDeliveredAt = (
      await getBoxDeliveredAt({
        bookingIds: bookings.map((booking) => booking.id),
      })
    ).bookings

    for (const request of deliveryData ?? []) {
      // Dated requests come first, so keep the earliest one per booking.
      if (!openDeliveries.has(request.booking_id)) {
        openDeliveries.set(request.booking_id, {
          status: request.status,
          requestedDate: request.requested_date,
          timeWindow: request.time_window,
        })
      }
      if (!nextDelivery && request.requested_date) {
        nextDelivery = {
          bookingId: request.booking_id,
          date: request.requested_date,
          inTransit: request.status === "in_transit",
        }
      }
    }
  }

  let bookingBlocks: BookingBlock[] = []
  try {
    bookingBlocks = await getBookingBlocks(deliveryToday())
  } catch (error) {
    // The server action checks availability again before saving.
    console.error("[dashboard] availability query failed:", error)
  }

  const { activeBookings, pastBookings } = splitBookingsForDisplay(
    bookings,
    { university: profile?.university ?? null },
    openDeliveries,
    deliveryToday(),
    boxDeliveredAt
  )

  const nextDeliveryBoxes =
    activeBookings.find((b) => b.id === nextDelivery?.bookingId)?.boxes ?? null

  const user = await currentUser()
  const lookupEmail =
    verifiedPrimaryEmail(user) ?? profile?.email ?? null
  const customerId = await ensureLinkedBillingCustomer({
    clerkUserId: userId,
    profileId: profile?.id,
    storedCustomerId: profile?.stripe_customer_id,
    lookupEmail,
  })
  const monthlyTotalCents = await getActiveSubscriptionMonthlyCents(customerId)

  return (
    <DashboardView
      activeBookings={activeBookings}
      pastBookings={pastBookings}
      university={profile?.university ?? null}
      monthlyTotalCents={monthlyTotalCents}
      nextDeliveryDate={nextDelivery?.date ?? null}
      nextDeliveryBoxes={nextDeliveryBoxes}
      nextDeliveryInTransit={nextDelivery?.inTransit ?? false}
      bookingBlocks={bookingBlocks}
    />
  )
}
