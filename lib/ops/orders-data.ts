import { OPEN_DELIVERY_STATUSES } from "@/lib/delivery-statuses"
import type { Database } from "@/lib/database.types"
import type { OpsOrderStatus } from "@/lib/ops-types"
import { derivePickupVariance } from "@/lib/ops/pickup-data"
import { getOpsHub } from "@/lib/ops/schedule-data"
import type {
  OpsOrder,
  OpsOrderLineItem,
  OpsUnitLabel,
  OrdersPageData,
} from "@/lib/ops/orders-types"
import { createServiceRoleClient } from "@/lib/supabase/service"

type BookingStatus = Database["public"]["Enums"]["booking_status"]
type DeliveryRequestStatus =
  Database["public"]["Enums"]["delivery_request_status"]

type BookingRow = {
  id: string
  profile_id: string
  created_at: string
  pickup_date: string | null
  delivery_date: string | null
  own_boxes: boolean
  box_delivery_date: string | null
  university: string | null
  mode: Database["public"]["Enums"]["booking_mode"]
  status: BookingStatus
  monthly_total_cents: number
  profiles:
    | {
        full_name: string | null
        email: string | null
        phone: string | null
      }
    | {
        full_name: string | null
        email: string | null
        phone: string | null
      }[]
    | null
  booking_items: Array<{
    id: string
    kind: Database["public"]["Enums"]["booking_item_kind"]
    name: string
    qty: number
    unit_price_cents: number
  }> | null
  booking_units: Array<{
    id: string
    kind: Database["public"]["Enums"]["booking_unit_kind"]
    code: string
    label_name: string
    unit_index: number
    booking_item_id: string | null
    created_at: string
  }> | null
}

type DeliveryRow = {
  booking_id: string
  status: DeliveryRequestStatus
  requested_date: string | null
}

type DispatchRow = {
  booking_id: string
  stop_kind: Database["public"]["Enums"]["stop_kind"]
  shift_assignments: {
    vehicles: { label: string } | null
  } | null
}

const UNIVERSITY_SHORT: Record<string, string> = {
  "Memorial University": "Memorial",
  "St. Francis Xavier University": "StFX",
  "Dalhousie University": "Dalhousie",
  "College of the North Atlantic": "CNA",
}

function shortenUniversity(name: string | null | undefined): string {
  if (!name) return "—"
  return UNIVERSITY_SHORT[name] ?? name
}

function profileName(
  profiles: BookingRow["profiles"]
): string {
  if (!profiles) return "—"
  if (Array.isArray(profiles)) return profiles[0]?.full_name ?? "—"
  return profiles.full_name ?? "—"
}

function profileContact(
  profiles: BookingRow["profiles"],
  field: "email" | "phone"
): string | null {
  if (!profiles) return null
  const profile = Array.isArray(profiles) ? profiles[0] : profiles
  return profile?.[field]?.trim() || null
}

function formatOrderDate(date: string | null | undefined): string {
  if (!date) return "—"
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatPlacedDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatMonthly(cents: number): string {
  if (cents <= 0) return "—"
  return `$${Math.round(cents / 100)}/mo`
}

function toDisplayId(id: string): string {
  return id.slice(0, 8).toUpperCase()
}

export function mapBookingToOpsStatus(
  bookingStatus: BookingStatus,
  openDelivery: Pick<DeliveryRow, "status"> | null
): OpsOrderStatus {
  if (bookingStatus === "cancelled") return "cancelled"
  if (bookingStatus === "delivered") return "delivered"

  if (
    openDelivery &&
    (OPEN_DELIVERY_STATUSES as readonly string[]).includes(openDelivery.status)
  ) {
    return openDelivery.status === "in_transit"
      ? "out_for_delivery"
      : "delivery_requested"
  }

  if (bookingStatus === "in_storage" || bookingStatus === "picked_up") {
    return "in_storage"
  }

  return "scheduled"
}

function buildLineItems(
  items: BookingRow["booking_items"]
): OpsOrderLineItem[] {
  return (items ?? [])
    .filter((item) => item.qty > 0)
    .map((item) => ({
      id: item.id,
      kind: item.kind,
      label: item.name,
      qty: item.qty,
      unitPriceCents: item.unit_price_cents,
      subtotalCents: item.qty * item.unit_price_cents,
    }))
}

function buildUnits(
  units: BookingRow["booking_units"],
  items: BookingRow["booking_items"]
): OpsUnitLabel[] {
  const qtyByItemId = new Map((items ?? []).map((item) => [item.id, item.qty]))

  return [...(units ?? [])]
    .filter((unit) => unit.kind === "unit")
    .sort((a, b) => {
      if (a.unit_index !== b.unit_index) return a.unit_index - b.unit_index
      return a.code.localeCompare(b.code)
    })
    .map((unit) => ({
      id: unit.id,
      kind: unit.kind,
      code: unit.code,
      labelName: unit.label_name,
      unitIndex: unit.unit_index,
      unitQty: unit.booking_item_id
        ? (qtyByItemId.get(unit.booking_item_id) ?? null)
        : null,
      bookingItemId: unit.booking_item_id,
      createdAt: unit.created_at,
      dateLabel: formatPlacedDate(unit.created_at),
    }))
}

function countBoxes(items: BookingRow["booking_items"]): number {
  return (items ?? [])
    .filter((item) => item.kind === "box")
    .reduce((sum, item) => sum + item.qty, 0)
}

function countItems(items: BookingRow["booking_items"]): number {
  return (items ?? [])
    .filter((item) => item.kind === "item")
    .reduce((sum, item) => sum + item.qty, 0)
}

function resolveOrderType(
  mode: BookingRow["mode"],
  openDelivery: DeliveryRow | null
): "pickup" | "delivery" {
  if (openDelivery) return "delivery"
  return mode
}

function resolveScheduledDate(
  row: BookingRow,
  openDelivery: DeliveryRow | null,
  orderType: "pickup" | "delivery"
): string {
  if (openDelivery) return formatOrderDate(openDelivery.requested_date)
  if (orderType === "delivery") {
    return formatOrderDate(row.delivery_date ?? row.pickup_date)
  }
  return formatOrderDate(row.pickup_date)
}

function resolveDriverLabel(
  bookingId: string,
  orderType: "pickup" | "delivery",
  dispatchByBooking: Map<string, DispatchRow[]>
): string | null {
  const rows = dispatchByBooking.get(bookingId) ?? []
  const preferred =
    rows.find((row) => row.stop_kind === orderType) ??
    rows.find((row) => row.stop_kind === "delivery") ??
    rows[0]

  return preferred?.shift_assignments?.vehicles?.label ?? null
}

type PickupSessionRow = {
  booking_id: string
  status: Database["public"]["Enums"]["pickup_session_status"]
  expected_count: number
  scanned_count: number
  added_count: number
  missing_count: number
  signer_name: string | null
  signed_at: string | null
  signature_data_url: string | null
  variance_notes: string | null
  billing_note: string | null
  completed_at: string | null
}

function resolvePickupSignoff(
  session: PickupSessionRow | null
): OpsOrder["pickupSignoff"] {
  if (!session || session.status !== "completed" || !session.signer_name || !session.signed_at) {
    return null
  }
  return {
    signerName: session.signer_name,
    signedAt: session.signed_at,
    signatureDataUrl: session.signature_data_url,
    scannedCount: session.scanned_count,
    addedCount: session.added_count,
    missingCount: session.missing_count,
    varianceNotes: session.variance_notes,
    billingNote: session.billing_note,
  }
}

export async function getOrdersPageData(): Promise<OrdersPageData> {
  const supabase = createServiceRoleClient()
  const hub = getOpsHub()

  const [bookingsResult, deliveriesResult, dispatchResult, pickupResult] =
    await Promise.all([
      supabase
        .from("bookings")
        .select(
          `
        id,
        profile_id,
        created_at,
        pickup_date,
        delivery_date,
        own_boxes,
        box_delivery_date,
        university,
        mode,
        status,
        monthly_total_cents,
        profiles ( full_name, email, phone ),
        booking_items ( id, kind, name, qty, unit_price_cents ),
        booking_units ( id, kind, code, label_name, unit_index, booking_item_id, created_at )
      `
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("delivery_requests")
        .select("booking_id, status, requested_date")
        .in("status", [...OPEN_DELIVERY_STATUSES]),
      supabase
        .from("dispatch_assignments")
        .select(
          `
        booking_id,
        stop_kind,
        shift_assignments (
          vehicles ( label )
        )
      `
        ),
      supabase
        .from("pickup_sessions")
        .select(
          `
        booking_id,
        status,
        expected_count,
        scanned_count,
        added_count,
        missing_count,
        signer_name,
        signed_at,
        signature_data_url,
        variance_notes,
        billing_note,
        completed_at
      `
        )
        .eq("status", "completed")
        .order("completed_at", { ascending: false }),
    ])

  if (bookingsResult.error) throw bookingsResult.error
  if (deliveriesResult.error) throw deliveriesResult.error
  if (dispatchResult.error) throw dispatchResult.error
  if (pickupResult.error) throw pickupResult.error

  const openDeliveryByBooking = new Map<string, DeliveryRow>()
  for (const row of deliveriesResult.data ?? []) {
    if (!openDeliveryByBooking.has(row.booking_id)) {
      openDeliveryByBooking.set(row.booking_id, row)
    }
  }

  const dispatchByBooking = new Map<string, DispatchRow[]>()
  for (const row of (dispatchResult.data as DispatchRow[] | null) ?? []) {
    const current = dispatchByBooking.get(row.booking_id) ?? []
    current.push(row)
    dispatchByBooking.set(row.booking_id, current)
  }

  const pickupByBooking = new Map<string, PickupSessionRow>()
  for (const row of (pickupResult.data as PickupSessionRow[] | null) ?? []) {
    if (!pickupByBooking.has(row.booking_id)) {
      pickupByBooking.set(row.booking_id, row)
    }
  }

  const orders: OpsOrder[] = ((bookingsResult.data as BookingRow[] | null) ?? []).map(
    (row) => {
      const openDelivery = openDeliveryByBooking.get(row.id) ?? null
      const status = mapBookingToOpsStatus(row.status, openDelivery)
      const type = resolveOrderType(row.mode, openDelivery)
      const lineItems = buildLineItems(row.booking_items)
      const units = buildUnits(row.booking_units, row.booking_items)
      const monthlyTotalCents =
        row.monthly_total_cents > 0
          ? row.monthly_total_cents
          : lineItems.reduce((sum, item) => sum + item.subtotalCents, 0)
      const pickupSession = pickupByBooking.get(row.id) ?? null

      return {
        id: row.id,
        displayId: toDisplayId(row.id),
        profileId: row.profile_id,
        customer: profileName(row.profiles),
        customerEmail: profileContact(row.profiles, "email"),
        customerPhone: profileContact(row.profiles, "phone"),
        university: shortenUniversity(row.university),
        universityFull: row.university,
        type,
        status,
        boxCount: countBoxes(row.booking_items),
        itemCount: countItems(row.booking_items),
        scheduledDate: resolveScheduledDate(row, openDelivery, type),
        boxDeliveryDate:
          !row.own_boxes && row.box_delivery_date
            ? formatOrderDate(row.box_delivery_date)
            : null,
        monthlyTotalCents,
        monthlyDisplay: formatMonthly(monthlyTotalCents),
        createdAt: row.created_at,
        placedDateLabel: formatPlacedDate(row.created_at),
        lineItems,
        units,
        driver: resolveDriverLabel(row.id, type, dispatchByBooking),
        pickupVariance: pickupSession
          ? derivePickupVariance({
              expectedCount: pickupSession.expected_count,
              scannedCount: pickupSession.scanned_count,
              addedCount: pickupSession.added_count,
              missingCount: pickupSession.missing_count,
              status: pickupSession.status,
            })
          : null,
        pickupSignoff: resolvePickupSignoff(pickupSession),
      }
    }
  )

  return { hub, orders }
}

export function getOrdersForCampuses(
  orders: OpsOrder[],
  campuses: string[]
): OpsOrder[] {
  if (campuses.length === 0) return []

  const campusSet = new Set(campuses.map((campus) => campus.toLowerCase()))

  return orders.filter(
    (order) =>
      campusSet.has(order.university.toLowerCase()) ||
      (order.universityFull
        ? campusSet.has(order.universityFull.toLowerCase())
        : false)
  )
}
