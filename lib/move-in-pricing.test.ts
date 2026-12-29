import { describe, expect, it } from "vitest"

import {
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
  it("uses the base included large-box allowance when the summer sale is off", () => {
    expect(INCLUDED_BOXES).toBe(1)
    expect(SUMMER_SALE_ACTIVE).toBe(false)
    expect(SUMMER_SALE_FREE_LARGE_BOXES).toBe(2)
    expect(effectiveIncludedBoxes()).toBe(INCLUDED_BOXES)
  })
})

describe("summer sale copy", () => {
  it("uses the large-box banner headline", () => {
    expect(summerSalePromoLine()).toBe("1 large boxes included + 2 large boxes")
  })

  it("explains the extra large-box threshold", () => {
    expect(summerSaleExtraBoxesLine()).toBe(
      "Extra large boxes after 1 are $10 each"
    )
  })
})

describe("move-in item card pricing helpers", () => {
  it("labels the large-box inclusion", () => {
    expect(largeBoxIncludedLabel()).toBe("First box transport included")
  })

  it("labels extra item charges", () => {
    expect(moveInExtraItemLabel()).toBe("+$10 each")
  })

  it("charges only large boxes beyond the included allowance", () => {
    expect(moveInLargeBoxLineCharge(1)).toBe(0)
    expect(moveInLargeBoxLineCharge(2)).toBe(10)
    expect(moveInLargeBoxLineCharge(4)).toBe(30)
    expect(moveInLargeBoxLineCharge(22)).toBe(210)
  })

  it("charges every non-box item", () => {
    expect(moveInOtherItemLineCharge(0)).toBe(0)
    expect(moveInOtherItemLineCharge(3)).toBe(30)
  })
})

describe("buildMoveInSummaryLines", () => {
  it("marks the first large box as included", () => {
    const lines = buildMoveInSummaryLines({ [LARGE_BOX_CATALOG_ID]: 1 })
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({
      qty: 1,
      charge: 0,
      chargeLabel: "Included",
    })
  })

  it("shows the included box separately from paid extras", () => {
    const lines = buildMoveInSummaryLines({ [LARGE_BOX_CATALOG_ID]: 4 })
    expect(lines).toHaveLength(2)
    expect(lines[0]).toMatchObject({
      qty: 1,
      charge: 0,
      chargeLabel: "Included",
    })
    expect(lines[1]).toMatchObject({
      qty: 3,
      charge: 30,
      chargeLabel: "$30",
    })
  })

  it("includes other item charges alongside boxes", () => {
    const lines = buildMoveInSummaryLines({
      [LARGE_BOX_CATALOG_ID]: 2,
      backpack: 2,
    })
    expect(lines.find((l) => l.chargeLabel === "Included")).toMatchObject({
      qty: 1,
      charge: 0,
    })
    expect(lines.find((l) => l.catalogId === LARGE_BOX_CATALOG_ID)).toMatchObject({
      qty: 1,
      charge: 10,
      chargeLabel: "$10",
    })
    expect(lines.find((l) => l.catalogId === "backpack")).toMatchObject({
      qty: 2,
      charge: 20,
      chargeLabel: "$20",
    })
  })
})

describe("computeMoveInPartialTotal", () => {
  it("prices one packed box at the base fee", () => {
    expect(computeMoveInPartialTotal({ [LARGE_BOX_CATALOG_ID]: 1 })).toBe(99)
  })

  it("charges $10 for each box after the first", () => {
    expect(computeMoveInPartialTotal({ [LARGE_BOX_CATALOG_ID]: 2 })).toBe(109)
    expect(computeMoveInPartialTotal({ [LARGE_BOX_CATALOG_ID]: 4 })).toBe(129)
    expect(computeMoveInPartialTotal({ [LARGE_BOX_CATALOG_ID]: 22 })).toBe(309)
  })

  it("adds other items and allows an items-only move", () => {
    expect(
      computeMoveInPartialTotal({
        [LARGE_BOX_CATALOG_ID]: 4,
        backpack: 2,
      })
    ).toBe(149)
    expect(computeMoveInPartialTotal({ backpack: 2 })).toBe(119)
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

  it("charges $10 for each large box beyond the first (4 boxes / 20 km → $129)", () => {
    const result = computeMoveInPrice(20, 4, 0, "NL", "NL")
    expect(result).toEqual({
      overCap: false,
      baseFee: 99,
      itemCharge: 30,
      extraItemCount: 3,
      extraBoxCount: 3,
      extraOtherItemCount: 0,
      distanceCharge: 0,
      total: 129,
      billableKm: 0,
    })
  })

  it("charges $10 for each non-box item even when only the first box is included", () => {
    const result = computeMoveInPrice(20, included, 2, "NL", "NL")
    expect(result).toEqual({
      overCap: false,
      baseFee: 99,
      itemCharge: 20,
      extraItemCount: 2,
      extraBoxCount: 0,
      extraOtherItemCount: 2,
      distanceCharge: 0,
      total: 119,
      billableKm: 0,
    })
  })

  it("prices an items-only move with no included box", () => {
    const result = computeMoveInPrice(20, 0, 2, "NL", "NL")
    expect(result).toMatchObject({
      overCap: false,
      itemCharge: 20,
      extraBoxCount: 0,
      total: 119,
    })
  })

  it("keeps the free zone through 25 km and bills distance after that", () => {
    expect(computeMoveInPrice(25, 1, 0, "NL", "NL")).toMatchObject({
      overCap: false,
      distanceCharge: 0,
      billableKm: 0,
      total: 99,
    })
    expect(computeMoveInPrice(26, 1, 0, "NL", "NL")).toMatchObject({
      overCap: false,
      distanceCharge: 1.5,
      billableKm: 1,
      total: 101,
    })
    expect(computeMoveInPrice(150, 1, 0, "NL", "NL")).toMatchObject({
      overCap: false,
      billableKm: 125,
      total: 287,
    })
  })

  it("combines box and distance charges (4 boxes / 60 km → $182)", () => {
    const result = computeMoveInPrice(60, 4, 0, "NS", "NS")
    expect(result).toEqual({
      overCap: false,
      baseFee: 99,
      itemCharge: 30,
      extraItemCount: 3,
      extraBoxCount: 3,
      extraOtherItemCount: 0,
      distanceCharge: 52.5,
      total: 182,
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
