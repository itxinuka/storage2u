import { auth, currentUser } from "@clerk/nextjs/server"

import { DashboardView } from "@/components/dashboard-view"
import { splitBookingsForDisplay } from "@/lib/booking-display"
import { OPEN_DELIVERY_STATUSES } from "@/lib/delivery-statuses"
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
  const outForDeliveryIds = new Set<string>()
  let nextDeliveryDate: string | null = null

  if (profile) {
    const [{ data: bookingData }, { data: deliveryData }] = await Promise.all([
      supabase
        .from("bookings")
        .select("*, booking_items(*)")
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("delivery_requests")
        .select("booking_id, requested_date, status")
        .eq("profile_id", profile.id)
        .in("status", [...OPEN_DELIVERY_STATUSES])
        .order("requested_date", { ascending: true }),
    ])

    bookings = (bookingData ?? []) as BookingWithItems[]

    for (const request of deliveryData ?? []) {
      outForDeliveryIds.add(request.booking_id)
      if (!nextDeliveryDate && request.requested_date) {
        nextDeliveryDate = request.requested_date
      }
    }
  }

  const { activeBookings, pastBookings } = splitBookingsForDisplay(
    bookings,
    { university: profile?.university ?? null },
    outForDeliveryIds
  )

  const nextDeliveryBoxes =
    activeBookings.find((b) => outForDeliveryIds.has(b.id))?.boxes ?? null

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
      nextDeliveryDate={nextDeliveryDate}
      nextDeliveryBoxes={nextDeliveryBoxes}
    />
  )
}
