import {
  AdminOverview,
  type OverviewDeliveryRequest,
  type OverviewPickup,
  type OverviewReopenSignup,
} from "@/components/admin/admin-overview"
import { BOOKING_PAUSED } from "@/lib/booking-pause"
import type { Database } from "@/lib/database.types"
import { OPEN_DELIVERY_STATUSES } from "@/lib/delivery-statuses"
import { createServiceRoleClient } from "@/lib/supabase/service"

type ScheduledBookingRow = {
  id: string
  pickup_date: string | null
  pickup_address: string
  profiles: {
    full_name: string | null
  } | null
  items: { id: string }[]
}

type OpenDeliveryRow = {
  id: string
  status: Database["public"]["Enums"]["delivery_request_status"]
  requested_date: string | null
  time_window: string | null
  delivery_address: string
  profiles: {
    full_name: string | null
  } | null
}

function getTodayDateString(): string {
  return new Date().toLocaleDateString("en-CA")
}

export default async function AdminPage() {
  const supabase = createServiceRoleClient()
  const today = getTodayDateString()

  const [
    scheduledResult,
    openDeliveriesResult,
    inStorageResult,
    reopenSignupsResult,
  ] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        `
        id,
        pickup_date,
        pickup_address,
        profiles (
          full_name
        ),
        items (
          id
        )
      `
      )
      .eq("status", "scheduled")
      .order("pickup_date", { ascending: true }),
    supabase
      .from("delivery_requests")
      .select(
        `
        id,
        status,
        requested_date,
        time_window,
        delivery_address,
        profiles (
          full_name
        )
      `
      )
      .in("status", [...OPEN_DELIVERY_STATUSES])
      .order("requested_date", { ascending: true }),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("status", "in_storage"),
    supabase
      .from("booking_reopen_signups")
      .select("id, email, created_at")
      .order("created_at", { ascending: false }),
  ])

  if (scheduledResult.error) {
    console.error("Failed to fetch scheduled bookings:", scheduledResult.error)
  }
  if (openDeliveriesResult.error) {
    console.error(
      "Failed to fetch open delivery requests:",
      openDeliveriesResult.error
    )
  }
  if (inStorageResult.error) {
    console.error("Failed to fetch in-storage count:", inStorageResult.error)
  }
  if (reopenSignupsResult.error) {
    console.error(
      "Failed to fetch booking reopen signups:",
      reopenSignupsResult.error
    )
  }

  const scheduledBookings =
    (scheduledResult.data as ScheduledBookingRow[] | null) ?? []

  const todaysPickups: OverviewPickup[] = scheduledBookings
    .filter((row) => row.pickup_date === today)
    .map((row) => ({
      id: row.id,
      customerName: row.profiles?.full_name ?? "—",
      address: row.pickup_address,
      pickupDate: row.pickup_date,
      itemCount: row.items?.length ?? 0,
    }))

  const deliveryRequests: OverviewDeliveryRequest[] = (
    (openDeliveriesResult.data as OpenDeliveryRow[] | null) ?? []
  ).map((row) => ({
    id: row.id,
    customerName: row.profiles?.full_name ?? "—",
    requestedDate: row.requested_date,
    timeWindow: row.time_window,
    deliveryAddress: row.delivery_address,
    inTransit: row.status === "in_transit",
  }))

  const reopenSignups: OverviewReopenSignup[] = (
    reopenSignupsResult.data ?? []
  ).map((row) => ({
    id: row.id,
    email: row.email,
    createdAt: row.created_at,
  }))

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Daily operations at a glance.
        </p>
      </div>
      <AdminOverview
        upcomingPickupsCount={scheduledBookings.length}
        pendingDeliveriesCount={
          deliveryRequests.filter((request) => !request.inTransit).length
        }
        inStorageCount={inStorageResult.count ?? 0}
        todaysPickups={todaysPickups}
        deliveryRequests={deliveryRequests}
        reopenSignups={reopenSignups}
        bookingPaused={BOOKING_PAUSED}
      />
    </div>
  )
}
