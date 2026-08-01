/** One-time move-in service pricing (CAD). */

import { BOOKING_CATALOG, type SelectionMap } from "@/lib/booking-catalog"
import type { MoveInServiceProvince } from "@/lib/move-in-campuses"

export const BASE_FEE = 99
export const FREE_ZONE_KM = 25
export const PER_KM_RATE = 1.5
export const MAX_AUTO_KM = 150
/** Large boxes included in the $99 base fee (before any sale bonus). */
export const INCLUDED_BOXES = 4
export const LARGE_BOX_CATALOG_ID = "large_box"
export const EXTRA_ITEM_FEE = 4

/** Flip to false to end the summer sale (pricing + UI badges). */
export const SUMMER_SALE_ACTIVE = true
export const SUMMER_SALE_FREE_LARGE_BOXES = 2
export const SUMMER_SALE_ENDS_LABEL = "ENDS SEP 30"
export const SUMMER_SALE_BOOK_BY = "September 30"
export const SUMMER_SALE_VALUE_LABEL = "$26/mo value"

/** Large boxes included in the base fee after applying any active sale bonus. */
export function effectiveIncludedBoxes(): number {
  return (
    INCLUDED_BOXES +
    (SUMMER_SALE_ACTIVE ? SUMMER_SALE_FREE_LARGE_BOXES : 0)
  )
}

/** Shared summer-sale headline for banners and summary. */
export function summerSaleBannerHeadline(): string {
  return `${INCLUDED_BOXES} large boxes included + ${SUMMER_SALE_FREE_LARGE_BOXES} large boxes`
}

/** Shared summer-sale promo line for move-in UI. */
export function summerSalePromoLine(): string {
  return summerSaleBannerHeadline()
}

/** Compact banner subline under the headline. */
export function summerSaleBannerSubline(): string {
  return `College move-in only · ${SUMMER_SALE_VALUE_LABEL}, added automatically at checkout.`
}

/** Full home-page badge label. */
export function summerSaleFullBadgeLabel(): string {
  return `College move-in · Summer sale · ${SUMMER_SALE_ENDS_LABEL}`
}

/** Full home-page headline — keeps the offer clear with move-in context. */
export function summerSaleFullHeadline(): string {
  return `College move-in: ${INCLUDED_BOXES} large boxes + ${SUMMER_SALE_FREE_LARGE_BOXES} free`
}

/** Full banner body copy for the home page. */
export function summerSaleBannerBody(): string {
  return `Book our $${BASE_FEE} college move-in before ${SUMMER_SALE_BOOK_BY} and we'll add ${SUMMER_SALE_FREE_LARGE_BOXES} extra large boxes — delivered to your residence on move-in day. Applied automatically, no code needed.`
}

/** CTA label for the home-page summer sale section. */
export function summerSaleFullCtaLabel(): string {
  return "Book college move-in"
}

/** Explains when extra large-box charges begin during the summer sale. */
export function summerSaleExtraBoxesLine(): string {
  return `Extra large boxes after ${effectiveIncludedBoxes()} are $${EXTRA_ITEM_FEE} each`
}

/** Large-box card label for move-in item selection. */
export function largeBoxIncludedLabel(): string {
  return `${INCLUDED_BOXES} large boxes included`
}

/** Per-extra item/box label for move-in item selection. */
export function moveInExtraItemLabel(): string {
  return `+$${EXTRA_ITEM_FEE} each`
}

/** Dollar charge for large boxes beyond the included allowance. */
export function moveInLargeBoxLineCharge(qty: number): number {
  return Math.max(0, qty - effectiveIncludedBoxes()) * EXTRA_ITEM_FEE
}

/** Dollar charge for non-box items (always billed). */
export function moveInOtherItemLineCharge(qty: number): number {
  return Math.max(0, qty) * EXTRA_ITEM_FEE
}

export type MoveInSummaryLine = {
  catalogId: string
  name: string
  qty: number
  charge: number
  chargeLabel: string
}

/**
 * Per-selected-item lines for the move-in summary sidebar.
 * Large-box extras and other items are charged; included boxes show "Included".
 */
export function buildMoveInSummaryLines(
  selection: SelectionMap
): MoveInSummaryLine[] {
  return BOOKING_CATALOG.flatMap((entry) => {
    const qty = selection[entry.id] ?? 0
    if (qty <= 0) return []

    const isLargeBox = entry.id === LARGE_BOX_CATALOG_ID
    const charge = isLargeBox
      ? moveInLargeBoxLineCharge(qty)
      : moveInOtherItemLineCharge(qty)

    return [
      {
        catalogId: entry.id,
        name: entry.name,
        qty,
        charge,
        chargeLabel: charge === 0 && isLargeBox ? "Included" : `$${charge}`,
      },
    ]
  })
}

/** Base fee + item charges only (no distance). */
export function computeMoveInPartialTotal(selection: SelectionMap): number {
  const lines = buildMoveInSummaryLines(selection)
  return BASE_FEE + lines.reduce((sum, line) => sum + line.charge, 0)
}

export type MoveInOverCapReason = "out_of_province" | "distance"

export type MoveInPriceResult =
  | {
      overCap: false
      baseFee: number
      itemCharge: number
      extraItemCount: number
      extraBoxCount: number
      extraOtherItemCount: number
      distanceCharge: number
      total: number
      billableKm: number
    }
  | { overCap: true; overCapReason: MoveInOverCapReason }

/**
 * Normalize free-text Canadian province input to a service-area code.
 * Returns null when the province is unrecognized or outside NL/NS.
 */
export function normalizeProvinceCode(
  input: string
): MoveInServiceProvince | null {
  const raw = input
    .trim()
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ")

  if (!raw) return null

  if (
    raw === "nl" ||
    raw === "nfld" ||
    raw === "nfl" ||
    raw === "newfoundland" ||
    raw === "newfoundland and labrador" ||
    raw === "newfoundland & labrador"
  ) {
    return "NL"
  }

  if (raw === "ns" || raw === "nova scotia") {
    return "NS"
  }

  return null
}

export function provincesMatch(
  homeProvince: string,
  campusProvince: MoveInServiceProvince
): boolean {
  return normalizeProvinceCode(homeProvince) === campusProvince
}

/**
 * Compute one-time move-in total from driving distance (km) and selection counts.
 * The base fee covers large boxes only; other items are always billed per item.
 * Out-of-province homes and distances beyond MAX_AUTO_KM require a custom quote.
 * Rounds up to the nearest dollar.
 */
export function computeMoveInPrice(
  distanceKm: number,
  boxCount: number,
  otherItemCount: number,
  homeProvince: string,
  campusProvince: MoveInServiceProvince
): MoveInPriceResult {
  if (!provincesMatch(homeProvince, campusProvince)) {
    return { overCap: true, overCapReason: "out_of_province" }
  }

  if (distanceKm > MAX_AUTO_KM) {
    return { overCap: true, overCapReason: "distance" }
  }

  const baseFee = BASE_FEE
  const extraBoxCount = Math.max(0, boxCount - effectiveIncludedBoxes())
  const extraOtherItemCount = Math.max(0, otherItemCount)
  const extraItemCount = extraBoxCount + extraOtherItemCount
  const itemCharge = extraItemCount * EXTRA_ITEM_FEE
  const billableKm = Math.max(0, distanceKm - FREE_ZONE_KM)
  const distanceCharge = billableKm * PER_KM_RATE
  const total = Math.ceil(baseFee + itemCharge + distanceCharge)

  return {
    overCap: false,
    baseFee,
    itemCharge,
    extraItemCount,
    extraBoxCount,
    extraOtherItemCount,
    distanceCharge,
    total,
    billableKm,
  }
}
