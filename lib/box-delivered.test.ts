import { describe, expect, it } from "vitest"

import { formatBoxDelivered } from "@/lib/box-delivered"

describe("formatBoxDelivered", () => {
  it("uses the Newfoundland date, not UTC", () => {
    // 1:30am UTC on Jan 9 is still the evening of Jan 8 in St. John's.
    expect(formatBoxDelivered("2027-01-09T01:30:00.000Z")).toBe("Delivered Jan 8")
  })
})
