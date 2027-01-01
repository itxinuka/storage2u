/** In-progress booking shared by the home card and the wizard. Home address never goes in the URL. */

import {
  BOOKING_CATALOG,
  computeSelectionTotals,
  isBookableCatalogId,
  type BookingMode,
  type SelectionMap,
} from "@/lib/booking-catalog"
import {
  campusFromStorageUniversity,
  getCampusById,
  isBookableCampusId,
  type CampusId,
} from "@/lib/campuses"

export const TRIP_STORAGE_KEY = "s2u-trip"
export const TRIP_HOME_KEY = "s2u-trip-home"
export const BOOK_FLOW_MODE_KEY = "s2u-book-flow-mode"

const DEFAULT_BOXES = 1
const TRIP_VERSION = 2

export type BookingTrip = {
  mode: BookingMode
  campus: CampusId | null
  home: string
  counts: SelectionMap
  date: string | null
  back: string | null
  drop: string | null
  own: boolean
}

export const EMPTY_TRIP: BookingTrip = {
  mode: "pickup",
  campus: null,
  home: "",
  counts: { large_box: DEFAULT_BOXES },
  date: null,
  back: null,
  drop: null,
  own: false,
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
}

export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

export function formatTripDate(value: string, long = false): string {
  return parseIsoDate(value).toLocaleDateString(
    "en-CA",
    long
      ? { weekday: "long", month: "long", day: "numeric" }
      : { weekday: "short", month: "short", day: "numeric" }
  )
}

function okDate(value: string | null | undefined, today = todayIso()): string | null {
  if (!value || !ISO_DATE.test(value) || value < today) return null
  return value
}

function clampCount(value: unknown): number {
  return Math.max(0, Math.min(40, Math.floor(Number(value) || 0)))
}

export function cleanCounts(counts: SelectionMap | undefined): SelectionMap {
  const next: SelectionMap = {}
  for (const [id, qty] of Object.entries(counts ?? {})) {
    if (!isBookableCatalogId(id)) continue
    const n = clampCount(qty)
    if (n) next[id] = n
  }
  return next
}

export function cleanTrip(trip: Partial<BookingTrip>, today = todayIso()): BookingTrip {
  const campus =
    trip.campus && isBookableCampusId(trip.campus) ? trip.campus : null
  const date = okDate(trip.date, today)
  const back = okDate(trip.back, today)
  const drop = okDate(trip.drop, today)
  return {
    mode: trip.mode === "delivery" ? "delivery" : "pickup",
    campus,
    home: String(trip.home ?? "").replace(/\n/g, " ").slice(0, 160),
    counts: cleanCounts(trip.counts),
    date,
    back: back && (!date || back > date) ? back : null,
    drop: drop && (!date || drop < date) ? drop : null,
    own: trip.own === true,
  }
}

function readJson(storage: Storage, key: string): unknown {
  try {
    return JSON.parse(storage.getItem(key) || "null")
  } catch {
    return null
  }
}

let clientTrip: BookingTrip | null = null
const tripListeners = new Set<() => void>()

export function subscribeBookingTrip(listener: () => void) {
  tripListeners.add(listener)
  return () => {
    tripListeners.delete(listener)
  }
}

export function getBookingTripSnapshot(): BookingTrip {
  if (!clientTrip) clientTrip = loadTrip()
  return clientTrip
}

const SERVER_TRIP: BookingTrip = {
  ...EMPTY_TRIP,
  counts: { ...EMPTY_TRIP.counts },
}

export function getBookingTripServerSnapshot(): BookingTrip {
  return SERVER_TRIP
}

/** Trips saved before version 2 often still hold the old default of 4 boxes. */
export function storedCounts(
  stored: Partial<BookingTrip> & { version?: number }
): SelectionMap {
  if (!stored.counts) return EMPTY_TRIP.counts
  const counts = cleanCounts(stored.counts)
  const isOldDefault =
    stored.version !== TRIP_VERSION &&
    stored.mode !== "delivery" &&
    counts.large_box === 4 &&
    Object.keys(counts).length === 1
  return isOldDefault ? { large_box: DEFAULT_BOXES } : counts
}

export function loadTrip(): BookingTrip {
  if (typeof window === "undefined") return { ...EMPTY_TRIP, counts: { ...EMPTY_TRIP.counts } }
  const stored = readJson(localStorage, TRIP_STORAGE_KEY)
  const home =
    typeof sessionStorage.getItem(TRIP_HOME_KEY) === "string"
      ? sessionStorage.getItem(TRIP_HOME_KEY) ?? ""
      : ""
  const base =
    stored && typeof stored === "object"
      ? (stored as Partial<BookingTrip> & { version?: number })
      : EMPTY_TRIP
  return cleanTrip({ ...EMPTY_TRIP, ...base, home, counts: storedCounts(base) })
}

export function saveTrip(trip: BookingTrip): void {
  if (typeof window === "undefined") return
  const cleaned = cleanTrip(trip)
  clientTrip = cleaned
  tripListeners.forEach((listener) => listener())
  try {
    localStorage.setItem(
      TRIP_STORAGE_KEY,
      JSON.stringify({
        version: TRIP_VERSION,
        mode: cleaned.mode,
        campus: cleaned.campus,
        counts: cleaned.counts,
        date: cleaned.date,
        back: cleaned.back,
        drop: cleaned.drop,
        own: cleaned.own,
      })
    )
    sessionStorage.setItem(TRIP_HOME_KEY, cleaned.home)
    sessionStorage.setItem(BOOK_FLOW_MODE_KEY, cleaned.mode)
  } catch {
    // Storage can be blocked.
  }
}

export function tripFromSearchParams(
  params: URLSearchParams,
  fallback: BookingTrip = loadTrip()
): BookingTrip {
  const next: BookingTrip = { ...fallback, counts: { ...fallback.counts }, home: fallback.home }
  const mode = params.get("mode")
  if (mode === "delivery" || mode === "pickup") next.mode = mode
  const campus = params.get("campus")
  if (campus) next.campus = isBookableCampusId(campus) ? (campus as CampusId) : null
  const large = params.get("large_box") ?? params.get("large")
  if (large !== null) next.counts.large_box = clampCount(large)
  for (const item of BOOKING_CATALOG) {
    if (item.kind !== "item") continue
    if (params.has(item.id)) next.counts[item.id] = clampCount(params.get(item.id))
  }
  const date = params.get("date")
  if (date) next.date = date
  const back = params.get("back")
  if (back) next.back = back
  const drop = params.get("drop")
  if (drop) next.drop = drop
  if (params.get("own") === "1") next.own = true
  return cleanTrip(next)
}

/** Query string for /book. Home address is omitted on purpose. */
export function tripBookHref(
  trip: BookingTrip,
  extras?: { addItems?: boolean }
): string {
  const cleaned = cleanTrip(trip)
  const query = new URLSearchParams({ mode: cleaned.mode })
  if (cleaned.campus) {
    query.set("campus", cleaned.campus)
    query.set("large_box", String(cleaned.counts.large_box ?? 0))
    for (const item of BOOKING_CATALOG) {
      if (item.kind !== "item") continue
      query.set(item.id, String(cleaned.counts[item.id] ?? 0))
    }
    if (cleaned.date) query.set("date", cleaned.date)
    if (cleaned.back) query.set("back", cleaned.back)
    if (cleaned.drop) query.set("drop", cleaned.drop)
    if (cleaned.own) query.set("own", "1")
  }
  if (extras?.addItems) query.set("add", "items")
  return `/book?${query.toString()}`
}

export function tripTotals(trip: BookingTrip) {
  return computeSelectionTotals(trip.counts)
}

export function campusStorageName(campusId: CampusId | null): string | null {
  return getCampusById(campusId)?.storageName ?? null
}

export function campusIdFromUniversityName(university: string): CampusId | null {
  return campusFromStorageUniversity(university)?.id ?? null
}
