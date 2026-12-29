import { describe, expect, it } from "vitest"

import {
  firstBoxDropDate,
  needsBoxDrop,
  validateBoxDelivery,
} from "@/lib/box-delivery"

const today = "2026-12-27"

describe("box delivery", () => {
  it("skips a drop when the customer has their own boxes", () => {
    expect(needsBoxDrop(4, true)).toBe(false)
    const result = validateBoxDelivery({
      boxCount: 4,
      ownBoxes: true,
      boxDeliveryDate: "2026-12-29",
      boxDeliveryAddress: "12 Sample Street",
      serviceDate: "2027-01-05",
      defaultAddress: "Room 412, 89 College St",
      today,
    })
    expect(result).toEqual({
      ok: true,
      plan: {
        ownBoxes: true,
        boxDeliveryDate: null,
        boxDeliveryAddress: null,
      },
    })
  })

  it("requires two days of notice and a later pickup day", () => {
    expect(firstBoxDropDate(today)).toBe("2026-12-29")

    expect(
      validateBoxDelivery({
        boxCount: 4,
        ownBoxes: false,
        boxDeliveryDate: "2026-12-28",
        serviceDate: "2027-01-05",
        defaultAddress: "Room 412, 89 College St",
        today,
      }).ok
    ).toBe(false)

    expect(
      validateBoxDelivery({
        boxCount: 4,
        ownBoxes: false,
        boxDeliveryDate: "2026-12-31",
        serviceDate: "2026-12-31",
        defaultAddress: "Room 412, 89 College St",
        today,
      }).ok
    ).toBe(false)

    const ok = validateBoxDelivery({
      boxCount: 4,
      ownBoxes: false,
      boxDeliveryDate: "2026-12-31",
      boxDeliveryAddress: "12 Sample Street, Gander",
      serviceDate: "2027-01-05",
      defaultAddress: "Room 412, 89 College St",
      today,
    })
    expect(ok).toEqual({
      ok: true,
      plan: {
        ownBoxes: false,
        boxDeliveryDate: "2026-12-31",
        boxDeliveryAddress: "12 Sample Street, Gander",
      },
    })

    expect(
      validateBoxDelivery({
        boxCount: 4,
        ownBoxes: false,
        boxDeliveryDate: "2026-12-31",
        boxDeliveryAddress: "   ",
        serviceDate: "2027-01-05",
        defaultAddress: "Room 412, 89 College St",
        today,
      }).ok
    ).toBe(false)
  })
})
