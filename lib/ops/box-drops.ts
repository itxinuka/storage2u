import type { createServiceRoleClient } from "@/lib/supabase/service"

type Supabase = ReturnType<typeof createServiceRoleClient>

export type BoxDropKind = "storage" | "move_in"

export type BoxDrop = {
  id: string
  kind: BoxDropKind
  stopKey: string
  orderId: string
  customer: string
  phone: string | null
  university: string | null
  address: string
  boxes: number
  date: string
  shiftAssignmentId: string | null
  van: string | null
  deliveredAt: string | null
  deliveredBy: string | null
  /** True while the customer still needs boxes, i.e. nothing has been picked up yet. */
  needsBoxes: boolean
}

export type BoxDropGroups = {
  overdue: BoxDrop[]
  upcoming: BoxDrop[]
  delivered: BoxDrop[]
}

const STOP_PREFIX: Record<BoxDropKind, string> = {
  storage: "box",
  move_in: "box-move-in",
}

export function boxDropStopKey(kind: BoxDropKind, id: string): string {
  return `${STOP_PREFIX[kind]}:${id}`
}

export function parseBoxDropStopKey(
  stopKey: string
): { kind: BoxDropKind; id: string } | null {
  const [prefix, id] = stopKey.split(":")
  if (!id) return null
  if (prefix === STOP_PREFIX.storage) return { kind: "storage", id }
  if (prefix === STOP_PREFIX.move_in) return { kind: "move_in", id }
  return null
}

export function groupBoxDrops(drops: BoxDrop[], today: string): BoxDropGroups {
  const open = drops
    .filter((drop) => !drop.deliveredAt && drop.needsBoxes)
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    overdue: open.filter((drop) => drop.date < today),
    upcoming: open.filter((drop) => drop.date >= today),
    delivered: drops
      .filter((drop) => drop.deliveredAt)
      .sort((a, b) => (b.deliveredAt ?? "").localeCompare(a.deliveredAt ?? "")),
  }
}

function formatHomeAddress(value: unknown): string {
  const home = value as {
    street?: string
    city?: string
    province?: string
    postalCode?: string
  } | null
  return (
    [home?.street, home?.city, home?.province, home?.postalCode]
      .filter(Boolean)
      .join(", ") || "—"
  )
}

const RECORD_COLUMNS = `
  shift_assignment_id,
  delivered_at,
  delivered_by,
  shift_assignments ( vehicles ( label ) )
`

/** Empty box drop-offs on paid bookings. Unpaid and cancelled bookings are left out. */
export async function getBoxDrops(
  supabase: Supabase,
  range: { from?: string; to?: string } = {}
): Promise<BoxDrop[]> {
  let storageQuery = supabase
    .from("bookings")
    .select(
      `
      id,
      status,
      box_delivery_date,
      box_delivery_address,
      pickup_address,
      residence,
      university,
      contact_phone,
      profiles ( full_name, phone ),
      booking_items ( kind, qty ),
      box_deliveries ( ${RECORD_COLUMNS} )
    `
    )
    .eq("own_boxes", false)
    .not("box_delivery_date", "is", null)
    .not("status", "in", "(pending_payment,cancelled)")

  let moveInQuery = supabase
    .from("move_in_bookings")
    .select(
      `
      id,
      box_delivery_date,
      box_delivery_address,
      home_address,
      contact_name,
      contact_phone,
      items,
      box_deliveries ( ${RECORD_COLUMNS} )
    `
    )
    .eq("own_boxes", false)
    .not("box_delivery_date", "is", null)
    .eq("status", "confirmed")

  if (range.from) {
    storageQuery = storageQuery.gte("box_delivery_date", range.from)
    moveInQuery = moveInQuery.gte("box_delivery_date", range.from)
  }
  if (range.to) {
    storageQuery = storageQuery.lte("box_delivery_date", range.to)
    moveInQuery = moveInQuery.lte("box_delivery_date", range.to)
  }

  const [storage, moveIn] = await Promise.all([storageQuery, moveInQuery])
  if (storage.error) throw storage.error
  if (moveIn.error) throw moveIn.error

  const storageDrops = storage.data.map((row): BoxDrop => {
    const record = row.box_deliveries
    return {
      id: row.id,
      kind: "storage",
      stopKey: boxDropStopKey("storage", row.id),
      orderId: row.id.slice(0, 8).toUpperCase(),
      customer: row.profiles?.full_name ?? "—",
      phone: row.contact_phone ?? row.profiles?.phone ?? null,
      university: row.university,
      address:
        row.box_delivery_address ||
        [row.residence, row.pickup_address].filter(Boolean).join(" · "),
      boxes: row.booking_items
        .filter((item) => item.kind === "box")
        .reduce((sum, item) => sum + item.qty, 0),
      date: row.box_delivery_date ?? "",
      shiftAssignmentId: record?.shift_assignment_id ?? null,
      van: record?.shift_assignments?.vehicles?.label ?? null,
      deliveredAt: record?.delivered_at ?? null,
      deliveredBy: record?.delivered_by ?? null,
      needsBoxes: row.status === "scheduled",
    }
  })

  const moveInDrops = moveIn.data.map((row): BoxDrop => {
    const record = row.box_deliveries
    const items = (row.items ?? {}) as Record<string, number>
    return {
      id: row.id,
      kind: "move_in",
      stopKey: boxDropStopKey("move_in", row.id),
      orderId: row.id.slice(0, 8).toUpperCase(),
      customer: row.contact_name ?? "—",
      phone: row.contact_phone,
      university: null,
      address: row.box_delivery_address || formatHomeAddress(row.home_address),
      boxes: Number(items.large_box ?? 0),
      date: row.box_delivery_date ?? "",
      shiftAssignmentId: record?.shift_assignment_id ?? null,
      van: record?.shift_assignments?.vehicles?.label ?? null,
      deliveredAt: record?.delivered_at ?? null,
      deliveredBy: record?.delivered_by ?? null,
      needsBoxes: true,
    }
  })

  return [...storageDrops, ...moveInDrops]
}

type BoxDropChange = {
  shift_assignment_id?: string | null
  delivered_at?: string | null
  delivered_by?: string | null
}

/** Saves a change to a drop-off, creating its record the first time. */
export async function saveBoxDrop(
  supabase: Supabase,
  stopKey: string,
  change: BoxDropChange
): Promise<{ success: boolean; error?: string }> {
  const parsed = parseBoxDropStopKey(stopKey)
  if (!parsed) return { success: false, error: "Invalid box drop-off" }

  const { error } =
    parsed.kind === "storage"
      ? await supabase
          .from("box_deliveries")
          .upsert({ booking_id: parsed.id, ...change }, { onConflict: "booking_id" })
      : await supabase
          .from("box_deliveries")
          .upsert(
            { move_in_booking_id: parsed.id, ...change },
            { onConflict: "move_in_booking_id" }
          )

  return error ? { success: false, error: error.message } : { success: true }
}

/** Looks up one drop-off, or null when it is unpaid, cancelled or not needed. */
export async function findBoxDrop(
  supabase: Supabase,
  stopKey: string
): Promise<BoxDrop | null> {
  const drops = await getBoxDrops(supabase)
  return drops.find((drop) => drop.stopKey === stopKey) ?? null
}
