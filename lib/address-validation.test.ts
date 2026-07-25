import { describe, expect, it } from "vitest"

import {
  isKnownProvinceCode,
  isValidCanadianPostalCode,
  normalizePostalCode,
  validateAddressFields,
} from "@/lib/address-validation"

describe("normalizePostalCode", () => {
  it("formats compact codes as A1A 1A1", () => {
    expect(normalizePostalCode("a1a1a1")).toBe("A1A 1A1")
    expect(normalizePostalCode("A1A-1A1")).toBe("A1A 1A1")
    expect(normalizePostalCode("A1A 1A1")).toBe("A1A 1A1")
  })

  it("returns trimmed input when invalid", () => {
    expect(normalizePostalCode("  not-a-code  ")).toBe("not-a-code")
    expect(normalizePostalCode("12345")).toBe("12345")
  })
})

describe("isValidCanadianPostalCode", () => {
  it("accepts valid formats", () => {
    expect(isValidCanadianPostalCode("A1A 1A1")).toBe(true)
    expect(isValidCanadianPostalCode("a1a1a1")).toBe(true)
    expect(isValidCanadianPostalCode("B2C-3E4")).toBe(true)
  })

  it("rejects invalid formats", () => {
    expect(isValidCanadianPostalCode("")).toBe(false)
    expect(isValidCanadianPostalCode("12345")).toBe(false)
    expect(isValidCanadianPostalCode("D1A 1A1")).toBe(false)
    expect(isValidCanadianPostalCode("A1A 1A")).toBe(false)
  })
})

describe("isKnownProvinceCode", () => {
  it("accepts all Canadian province codes", () => {
    expect(isKnownProvinceCode("NL")).toBe(true)
    expect(isKnownProvinceCode("ns")).toBe(true)
    expect(isKnownProvinceCode("ON")).toBe(true)
    expect(isKnownProvinceCode("YT")).toBe(true)
  })

  it("rejects unknown codes", () => {
    expect(isKnownProvinceCode("XX")).toBe(false)
    expect(isKnownProvinceCode("")).toBe(false)
    expect(isKnownProvinceCode("Newfoundland")).toBe(false)
  })
})

describe("validateAddressFields", () => {
  const valid = {
    street: "123 Main Street",
    city: "St. John's",
    province: "NL",
    postalCode: "A1A 1A1",
  }

  it("returns null for a valid address", () => {
    expect(validateAddressFields(valid)).toBeNull()
  })

  it("requires a street with a number and enough length", () => {
    expect(validateAddressFields({ ...valid, street: "ab" })?.street).toBeTruthy()
    expect(
      validateAddressFields({ ...valid, street: "Main Street" })?.street
    ).toBeTruthy()
  })

  it("requires a city with letters", () => {
    expect(validateAddressFields({ ...valid, city: "x" })?.city).toBeTruthy()
    expect(validateAddressFields({ ...valid, city: "12" })?.city).toBeTruthy()
  })

  it("requires a known province code", () => {
    expect(
      validateAddressFields({ ...valid, province: "Newfoundland" })?.province
    ).toBeTruthy()
    expect(validateAddressFields({ ...valid, province: "" })?.province).toBeTruthy()
  })

  it("requires a valid postal code", () => {
    expect(
      validateAddressFields({ ...valid, postalCode: "12345" })?.postalCode
    ).toBeTruthy()
  })
})
