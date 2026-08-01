import { describe, expect, it } from "vitest"

import {
  BASE_FEE,
  buildMoveInSummaryLines,
  computeMoveInPartialTotal,
  computeMoveInPrice,
  effectiveIncludedBoxes,
  INCLUDED_BOXES,
  LARGE_BOX_CATALOG_ID,
  largeBoxIncludedLabel,
  moveInExtraItemLabel,
  moveInLargeBoxLineCharge,
  moveInOtherItemLineCharge,
  normalizeProvinceCode,
  provincesMatch,
  SUMMER_SALE_ACTIVE,
  SUMMER_SALE_FREE_LARGE_BOXES,
  summerSaleExtraBoxesLine,
  summerSalePromoLine,
} from "@/lib/move-in-pricing"

describe("normalizeProvinceCode", () => {
  it("maps NL aliases", () => {
    expect(normalizeProvinceCode("NL")).toBe("NL")
    expect(normalizeProvinceCode("nl")).toBe("NL")
    expect(normalizeProvinceCode("Newfoundland")).toBe("NL")
    expect(normalizeProvinceCode("Newfoundland and Labrador")).toBe("NL")
    expect(normalizeProvinceCode("Newfoundland & Labrador")).toBe("NL")
  })

  it("maps NS aliases", () => {
    expect(normalizeProvinceCode("NS")).toBe("NS")
    expect(normalizeProvinceCode("Nova Scotia")).toBe("NS")
    expect(normalizeProvinceCode("nova scotia")).toBe("NS")
  })

  it("returns null for unknown provinces", () => {
    expect(normalizeProvinceCode("ON")).toBeNull()
    expect(normalizeProvinceCode("Ontario")).toBeNull()
    expect(normalizeProvinceCode("")).toBeNull()
  })
})

describe("provincesMatch", () => {
  it("matches Nova Scotia aliases to NS campus", () => {
    expect(provincesMatch("Nova Scotia", "NS")).toBe(true)
    expect(provincesMatch("NS", "NS")).toBe(true)
  })

  it("rejects out-of-province homes", () => {
    expect(provincesMatch("ON", "NS")).toBe(false)
    expect(provincesMatch("NL", "NS")).toBe(false)
  })
})

describe("effectiveIncludedBoxes", () => {
  it("adds summer sale free large boxes when active", () => {
    expect(INCLUDED_BOXES).toBe(4)
    expect(SUMMER_SALE_FREE_LARGE_BOXES).toBe(2)
    expect(effectiveIncludedBoxes()).toBe(
      INCLUDED_BOXES + (SUMMER_SALE_ACTIVE ? SUMMER_SALE_FREE_LARGE_BOXES : 0)
    )
  })
})

describe("summer sale copy", () => {
  it("uses the large-box banner headline", () => {
    expect(summerSalePromoLine()).toBe("4 large boxes included + 2 large boxes")
  })

  it("explains the extra large-box threshold", () => {
    expect(summerSaleExtraBoxesLine()).toBe(
      "Extra large boxes after 6 are $4 each"
    )
  })
})

describe("move-in item card pricing helpers", () => {
  it("labels the large-box inclusion", () => {
    expect(largeBoxIncludedLabel()).toBe("4 large boxes included")
  })

  it("labels extra item charges", () => {
    expect(moveInExtraItemLabel()).toBe("+$4 each")
  })

  it("charges only large boxes beyond the included allowance", () => {
    expect(moveInLargeBoxLineCharge(4)).toBe(0)
    expect(moveInLargeBoxLineCharge(6)).toBe(0)
    expect(moveInLargeBoxLineCharge(8)).toBe(8)
  })

  it("charges every non-box item", () => {
    expect(moveInOtherItemLineCharge(0)).toBe(0)
    expect(moveInOtherItemLineCharge(3)).toBe(12)
  })
})

describe("buildMoveInSummaryLines", () => {
  it("marks 6 large boxes as included during summer sale", () => {
    const lines = buildMoveInSummaryLines({ [LARGE_BOX_CATALOG_ID]: 6 })
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({
      catalogId: LARGE_BOX_CATALOG_ID,
      qty: 6,
      charge: 0,
      chargeLabel: "Included",
    })
  })

  it("charges extras beyond included large boxes", () => {
    const lines = buildMoveInSummaryLines({ [LARGE_BOX_CATALOG_ID]: 8 })
    expect(lines[0]?.charge).toBe(8)
    expect(lines[0]?.chargeLabel).toBe("$8")
  })

  it("includes other item charges alongside boxes", () => {
    const lines = buildMoveInSummaryLines({
      [LARGE_BOX_CATALOG_ID]: 4,
      mirror: 2,
    })
    expect(lines).toHaveLength(2)
    expect(lines.find((l) => l.catalogId === LARGE_BOX_CATALOG_ID)?.chargeLabel).toBe(
      "Included"
    )
    expect(lines.find((l) => l.catalogId === "mirror")).toMatchObject({
      qty: 2,
      charge: 8,
      chargeLabel: "$8",
    })
  })
})

describe("computeMoveInPartialTotal", () => {
  it("adds base fee to item charges without distance", () => {
    expect(
      computeMoveInPartialTotal({
        [LARGE_BOX_CATALOG_ID]: 6,
        mirror: 2,
      })
    ).toBe(BASE_FEE + 8)
  })
})

describe("computeMoveInPrice", () => {
  const included = effectiveIncludedBoxes()

  it(`includes up to ${included} large boxes in the base fee (${included} boxes / 20 km → $99)`, () => {
    const result = computeMoveInPrice(20, included, 0, "NL", "NL")
    expect(result).toEqual({
      overCap: false,
      baseFee: 99,
      itemCharge: 0,
      extraItemCount: 0,
      extraBoxCount: 0,
      extraOtherItemCount: 0,
      distanceCharge: 0,
      total: 99,
      billableKm: 0,
    })
  })

  it(`charges $4 for each large box beyond ${included} (${included + 2} boxes / 20 km → $107)`, () => {
    const result = computeMoveInPrice(20, included + 2, 0, "NL", "NL")
    expect(result).toEqual({
      overCap: false,
      baseFee: 99,
      itemCharge: 8,
      extraItemCount: 2,
      extraBoxCount: 2,
      extraOtherItemCount: 0,
      distanceCharge: 0,
      total: 107,
      billableKm: 0,
    })
  })

  it("charges $4 for each non-box item even when boxes are within the included limit", () => {
    const result = computeMoveInPrice(20, included, 2, "NL", "NL")
    expect(result).toEqual({
      overCap: false,
      baseFee: 99,
      itemCharge: 8,
      extraItemCount: 2,
      extraBoxCount: 0,
      extraOtherItemCount: 2,
      distanceCharge: 0,
      total: 107,
      billableKm: 0,
    })
  })

  it(`combines box and distance charges (${included + 2} boxes / 60 km → $160)`, () => {
    const result = computeMoveInPrice(60, included + 2, 0, "NS", "NS")
    expect(result).toEqual({
      overCap: false,
      baseFee: 99,
      itemCharge: 8,
      extraItemCount: 2,
      extraBoxCount: 2,
      extraOtherItemCount: 0,
      distanceCharge: 52.5,
      total: 160,
      billableKm: 35,
    })
  })

  it("returns overCap distance beyond max auto distance (151 km)", () => {
    expect(computeMoveInPrice(151, included, 0, "NL", "NL")).toEqual({
      overCap: true,
      overCapReason: "distance",
    })
  })

  it("returns overCap out_of_province even when under 150 km", () => {
    expect(computeMoveInPrice(20, included, 0, "ON", "NL")).toEqual({
      overCap: true,
      overCapReason: "out_of_province",
    })
    expect(computeMoveInPrice(20, included, 0, "NL", "NS")).toEqual({
      overCap: true,
      overCapReason: "out_of_province",
    })
  })

  it("accepts province aliases for in-province pricing", () => {
    const result = computeMoveInPrice(20, included, 0, "Nova Scotia", "NS")
    expect(result.overCap).toBe(false)
  })

  it("prefers out_of_province over distance when both would apply", () => {
    expect(computeMoveInPrice(200, included, 0, "ON", "NS")).toEqual({
      overCap: true,
      overCapReason: "out_of_province",
    })
  })
})
