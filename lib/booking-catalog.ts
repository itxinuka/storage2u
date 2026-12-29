import { siteContent } from "@/lib/site-content"

export type BookingMode = "pickup" | "delivery"

export type CatalogEntry = {
  id: string
  name: string
  price: number
  kind: "box" | "item"
  dims?: string
  blurb?: string
  icon?: string
  note?: string
  tag?: boolean
}

/** Full storage catalogue (prices from site-content). */
export const BOOKING_CATALOG: CatalogEntry[] = siteContent.items.map((item) => ({
  id: item.id,
  name: item.name,
  price: item.price,
  kind: item.kind,
  icon: item.icon,
  dims: "dims" in item ? item.dims : undefined,
  blurb: "blurb" in item ? item.blurb : undefined,
}))

/** Boxes section in the booking wizard. */
export const BOOKING_BOXES = BOOKING_CATALOG.filter((b) => b.kind === "box")

/** Common items section in the booking wizard. */
export const BOOKING_ITEMS = BOOKING_CATALOG.filter((b) => b.kind === "item")

export const RESIDENCES = [
  "On-campus residence",
  "Off-campus apartment",
  "Shared house",
  "Other",
] as const

export const TIME_WINDOWS = [
  { id: "morning", label: "Morning", hours: "8–11 AM" },
  { id: "afternoon", label: "Afternoon", hours: "12–4 PM" },
  { id: "evening", label: "Evening", hours: "5–8 PM" },
] as const

export type SelectionMap = Record<string, number>

export function getCatalogEntry(id: string): CatalogEntry | undefined {
  return BOOKING_CATALOG.find((x) => x.id === id)
}

export function isBookableCatalogId(id: string): boolean {
  return BOOKING_CATALOG.some((entry) => entry.id === id)
}

/** Catalog ids with qty > 0 that are not on the current new-booking catalogue. */
export function unknownBookableSelectionIds(selection: SelectionMap): string[] {
  return Object.entries(selection)
    .filter(([, qty]) => qty > 0)
    .map(([id]) => id)
    .filter((id) => !isBookableCatalogId(id))
}

export function priceOf(id: string): number {
  return getCatalogEntry(id)?.price ?? 0
}

export function computeSelectionTotals(selection: SelectionMap) {
  const entries = Object.entries(selection).filter(([, qty]) => qty > 0)
  const total = entries.reduce((sum, [id, qty]) => sum + priceOf(id) * qty, 0)
  const count = entries.reduce((sum, [, qty]) => sum + qty, 0)
  const boxCount = entries.reduce((sum, [id, qty]) => {
    const entry = getCatalogEntry(id)
    return entry?.kind === "box" ? sum + qty : sum
  }, 0)
  const itemCount = count - boxCount
  return { total, count, boxCount, itemCount }
}

export function formatSelectionCounts(selection: SelectionMap): string {
  const { count, boxCount, itemCount } = computeSelectionTotals(selection)
  if (count === 0) return "0 items"
  if (boxCount > 0 && itemCount > 0) {
    return `${boxCount} ${boxCount === 1 ? "box" : "boxes"} · ${itemCount} ${itemCount === 1 ? "item" : "items"}`
  }
  if (boxCount > 0) return `${boxCount} ${boxCount === 1 ? "box" : "boxes"}`
  return `${itemCount} ${itemCount === 1 ? "item" : "items"}`
}

export function selectionToLineItems(selection: SelectionMap) {
  return Object.entries(selection)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const entry = getCatalogEntry(id)
      if (!entry) return null
      return {
        catalog_id: id,
        name: entry.name,
        kind: entry.kind,
        qty,
        unit_price_cents: entry.price * 100,
      }
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
}

export function bookingSelectionError(selection: SelectionMap): string | null {
  const unknown = unknownBookableSelectionIds(selection)
  if (unknown.length > 0) {
    return "One or more selected items are no longer available for new bookings."
  }
  const { count } = computeSelectionTotals(selection)
  if (count === 0) return "Add at least one box or item."
  return null
}

export const BOOKING_MODES = {
  pickup: {
    steps: ["Items", "Pickup", "Schedule", "Review"],
    s1Title: "What are you storing?",
    s1Sub:
      "Add boxes and any bigger items. We'll do a final count at pickup — you only pay for what you store.",
    s2Title: "Where should we pick up?",
    s2Sub:
      "We'll come straight to your door on pickup day — no hauling across campus.",
    addrLabel: "Room or unit, and address",
    s3Title: "Pick a pickup date and time",
    s3Sub:
      "Choose a day and a window. You can reschedule any time before pickup.",
    dropTitle: "Schedule your boxes and pickup",
    dropSub:
      "First we bring your empty boxes. Once you've packed them, we come back and pick them up.",
    schedLabel: "Pickup time",
    sameAddress: "My pickup address",
    handBack: "at pickup",
    serviceDay: "Pickup day",
    reviewSub: "Quick once-over before we confirm your pickup.",
    storeLabel: "Storing",
    whereLabel: "Pickup from",
    whenLabel: "Pickup",
    showPlanned: true,
    summaryTitle: "Your pickup",
    payCta: "Pay and book pickup",
    confTitle: "You're all booked!",
    confVerb: "Our team will be at",
  },
  delivery: {
    steps: ["Items", "Deliver to", "Move-in day", "Review"],
    s1Title: "What should we deliver?",
    s1Sub:
      "Your stored items plus anything shipped ahead — we'll bring it to your new room on move-in day.",
    s1Note:
      "Shipping something ahead — instrument, lamp, odd-sized gear? Add a note and we'll handle it on move-in day.",
    s2Title: "Where's your new place?",
    s2Sub: "We'll deliver straight to your dorm or apartment on move-in day.",
    addrLabel: "New room / unit & address",
    s3Title: "Pick your move-in day",
    s3Sub:
      "Choose the day you're arriving and an arrival window. Reschedule any time before then.",
    schedLabel: "Arrival window",
    reviewSub: "Quick once-over before we confirm your move-in delivery.",
    storeLabel: "Delivering",
    whereLabel: "Deliver to",
    whenLabel: "Move-in day",
    showPlanned: false,
    summaryTitle: "Your move-in",
    payCta: "Pay & book delivery",
    confTitle: "Move-in booked!",
    confVerb: "We'll deliver everything to",
  },
} as const
