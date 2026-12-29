import { parseIsoDate, todayIso } from "@/lib/booking-trip"

/** Days of notice needed before empty boxes can arrive. Matches the design spec. */
export const BOX_DROP_LEAD_DAYS = 2

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export type BoxDeliveryInput = {
  boxCount: number
  ownBoxes: boolean
  boxDeliveryDate?: string | null
  boxDeliveryAddress?: string | null
  serviceDate: string
  defaultAddress: string
  today?: string
}

export type BoxDeliveryPlan = {
  ownBoxes: boolean
  boxDeliveryDate: string | null
  boxDeliveryAddress: string | null
}

export function addIsoDays(value: string, days: number): string {
  const date = parseIsoDate(value)
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

export function daysBetween(start: string, end: string): number {
  const ms = parseIsoDate(end).getTime() - parseIsoDate(start).getTime()
  return Math.round(ms / 86_400_000)
}

export function firstBoxDropDate(today = todayIso()): string {
  return addIsoDays(today, BOX_DROP_LEAD_DAYS)
}

export function needsBoxDrop(boxCount: number, ownBoxes: boolean): boolean {
  return boxCount > 0 && !ownBoxes
}

export function boxCountLabel(boxCount: number): string {
  return `${boxCount} large ${boxCount === 1 ? "box" : "boxes"}`
}

export function resolveBoxAddress(
  customAddress: string | null | undefined,
  defaultAddress: string
): string {
  const custom = customAddress?.trim() ?? ""
  return custom || defaultAddress.trim()
}

function okIsoDate(value: string | null | undefined): string | null {
  if (!value || !ISO_DATE.test(value)) return null
  return value
}

export function validateBoxDelivery(
  input: BoxDeliveryInput
): { ok: true; plan: BoxDeliveryPlan } | { ok: false; error: string } {
  const today = input.today ?? todayIso()
  const defaultAddress = input.defaultAddress.trim()
  const rawCustomAddress = input.boxDeliveryAddress
  const customGiven = rawCustomAddress != null
  const customAddress = customGiven ? rawCustomAddress.trim() : null
  const dropDate = okIsoDate(input.boxDeliveryDate ?? null)
  const serviceDate = okIsoDate(input.serviceDate)

  if (!serviceDate) {
    return { ok: false, error: "Please pick a date first." }
  }

  if (!needsBoxDrop(input.boxCount, input.ownBoxes)) {
    return {
      ok: true,
      plan: {
        ownBoxes: true,
        boxDeliveryDate: null,
        boxDeliveryAddress: null,
      },
    }
  }

  if (!dropDate) {
    return { ok: false, error: "Pick the day your empty boxes arrive." }
  }

  const firstDrop = firstBoxDropDate(today)
  if (dropDate < firstDrop) {
    return {
      ok: false,
      error: `Empty boxes need at least ${BOX_DROP_LEAD_DAYS} days' notice.`,
    }
  }

  if (serviceDate <= firstDrop) {
    return {
      ok: false,
      error:
        "That day is too soon for us to get boxes to you first. Pick a later day, or use your own boxes.",
    }
  }

  if (dropDate >= serviceDate) {
    return { ok: false, error: "Pick a day after your boxes arrive." }
  }

  if (!defaultAddress && !customAddress) {
    return { ok: false, error: "Add an address for the empty boxes." }
  }

  if (customGiven && !customAddress) {
    return { ok: false, error: "Add an address for the empty boxes." }
  }

  const resolved = resolveBoxAddress(customAddress, defaultAddress)
  if (!resolved) {
    return { ok: false, error: "Add an address for the empty boxes." }
  }

  return {
    ok: true,
    plan: {
      ownBoxes: false,
      boxDeliveryDate: dropDate,
      boxDeliveryAddress:
        customAddress && customAddress !== defaultAddress ? customAddress : null,
    },
  }
}
