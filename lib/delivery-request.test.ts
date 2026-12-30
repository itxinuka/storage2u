import { describe, expect, it } from "vitest"

import type { BookingBlock } from "@/lib/booking-availability"
import {
  canRequestDelivery,
  deliveryToday,
  firstDeliveryDate,
  validateDeliveryRequest,
} from "@/lib/delivery-request"

const today = "2026-12-30"
const valid = {
  date: "2027-01-01",
  timeWindow: "Morning (8–11 AM)",
  address: "12 Sample Street",
}

function block(timeWindowId: BookingBlock["timeWindowId"]): BookingBlock {
  return {
    id: "b1",
    blockDate: "2027-01-01",
    timeWindowId,
    reason: null,
    createdAt: "2026-12-01T00:00:00Z",
  }
}

describe("delivery requests", () => {
  it("uses the Newfoundland date when UTC is already on the next day", () => {
    expect(deliveryToday(new Date("2026-12-31T01:00:00Z"))).toBe("2026-12-30")
    expect(firstDeliveryDate(today)).toBe("2027-01-01")
  })

  it("opens once items are collected or a paid pickup day has passed", () => {
    const can = (
      status: Parameters<typeof canRequestDelivery>[0]["status"],
      pickupDate: string | null
    ) => canRequestDelivery({ status, pickupDate }, today)

    expect(can("picked_up", "2026-12-30")).toBe(true)
    expect(can("in_storage", null)).toBe(true)
    expect(can("scheduled", "2026-07-10")).toBe(true)
    expect(can("scheduled", "2026-12-30")).toBe(false)
    expect(can("scheduled", "2027-01-05")).toBe(false)
    expect(can("scheduled", null)).toBe(false)
    expect(can("pending_payment", "2026-07-10")).toBe(false)
    expect(can("delivered", "2026-07-10")).toBe(false)
    expect(can("cancelled", "2026-07-10")).toBe(false)
  })

  it("accepts the first available day and trims the address", () => {
    expect(
      validateDeliveryRequest(
        { ...valid, address: "  12 Sample Street " },
        [],
        today
      )
    ).toEqual({ ok: true, details: valid })
  })

  it("rejects short notice, bad dates, missing windows and blank addresses", () => {
    const ok = (change: Partial<typeof valid>) =>
      validateDeliveryRequest({ ...valid, ...change }, [], today).ok

    expect(ok({ date: "2026-12-31" })).toBe(false)
    expect(ok({ date: "" })).toBe(false)
    expect(ok({ date: "2027-02-31" })).toBe(false)
    expect(ok({ timeWindow: "" })).toBe(false)
    expect(ok({ timeWindow: "Midnight" })).toBe(false)
    expect(ok({ address: "   " })).toBe(false)
  })

  it("respects days and windows blocked by the team", () => {
    expect(validateDeliveryRequest(valid, [block(null)], today).ok).toBe(false)
    expect(validateDeliveryRequest(valid, [block("morning")], today).ok).toBe(
      false
    )
    expect(validateDeliveryRequest(valid, [block("evening")], today).ok).toBe(
      true
    )
  })
})
