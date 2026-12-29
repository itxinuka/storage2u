import { describe, expect, it } from "vitest"

import {
  CAMPUSES,
  FULLY_BOOKED_MESSAGE,
  OPEN_CAMPUSES,
  isBookableCampusId,
  isBookableMoveInUniversityId,
  isBookableStorageUniversity,
} from "@/lib/campuses"

describe("campus booking rules", () => {
  it("lists eight Atlantic campuses and opens only Memorial and CNA", () => {
    expect(CAMPUSES).toHaveLength(8)
    expect(OPEN_CAMPUSES.map((campus) => campus.id)).toEqual(["mun", "cna"])
    expect(CAMPUSES.filter((campus) => campus.full).map((campus) => campus.id)).toEqual([
      "dal",
      "stfx",
      "acadia",
      "kings",
      "unb",
      "mta",
    ])
  })

  it("rejects fully booked campuses for storage and move-in", () => {
    expect(isBookableCampusId("mun")).toBe(true)
    expect(isBookableCampusId("dal")).toBe(false)
    expect(isBookableStorageUniversity("Memorial University")).toBe(true)
    expect(isBookableStorageUniversity("Dalhousie University")).toBe(false)
    expect(isBookableMoveInUniversityId("memorial")).toBe(true)
    expect(isBookableMoveInUniversityId("cna")).toBe(true)
    expect(isBookableMoveInUniversityId("stfx")).toBe(false)
    expect(FULLY_BOOKED_MESSAGE).toMatch(/Memorial and CNA/)
  })
})
