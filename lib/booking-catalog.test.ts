import { describe, expect, it } from "vitest"

import {
  BOOKING_BOXES,
  BOOKING_CATALOG,
  bookingSelectionError,
  computeSelectionTotals,
  selectionToLineItems,
} from "@/lib/booking-catalog"

describe("new-booking catalogue", () => {
  it("offers one large box size at $20 a month", () => {
    expect(BOOKING_BOXES).toHaveLength(1)
    expect(BOOKING_BOXES[0]).toMatchObject({
      id: "large_box",
      name: "Large box",
      price: 20,
    })
  })

  it("uses the Stage 1 monthly prices", () => {
    const prices = Object.fromEntries(
      BOOKING_CATALOG.map((entry) => [entry.id, entry.price])
    )
    expect(prices).toEqual({
      large_box: 20,
      backpack: 5,
      carry_on: 20,
      check_in: 30,
      fridge: 25,
      bike: 40,
      monitor: 16,
      twin_mattress: 50,
      full_mattress: 55,
      queen_mattress: 60,
      king_mattress: 80,
    })
  })

  it("calculates monthly totals from the catalogue, not from the client", () => {
    expect(
      computeSelectionTotals({
        large_box: 4,
        bike: 1,
        monitor: 1,
      }).total
    ).toBe(4 * 20 + 40 + 16)
  })

  it("rejects retired catalogue items on new bookings", () => {
    expect(bookingSelectionError({ large_box: 1, mirror: 1 })).toBe(
      "One or more selected items are no longer available for new bookings."
    )
  })

  it("writes server line items from catalogue prices", () => {
    expect(selectionToLineItems({ monitor: 2 })).toEqual([
      {
        catalog_id: "monitor",
        name: "TV / Monitor",
        kind: "item",
        qty: 2,
        unit_price_cents: 1600,
      },
    ])
  })
})
