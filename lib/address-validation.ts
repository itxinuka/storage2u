import type { HomeAddress } from "@/lib/mapbox"

export type CanadianProvinceCode =
  | "AB"
  | "BC"
  | "MB"
  | "NB"
  | "NL"
  | "NS"
  | "NT"
  | "NU"
  | "ON"
  | "PE"
  | "QC"
  | "SK"
  | "YT"

export type CanadianProvince = {
  code: CanadianProvinceCode
  label: string
}

/** All Canadian provinces and territories (not just the NL/NS service area). */
export const CANADIAN_PROVINCES: readonly CanadianProvince[] = [
  { code: "AB", label: "Alberta" },
  { code: "BC", label: "British Columbia" },
  { code: "MB", label: "Manitoba" },
  { code: "NB", label: "New Brunswick" },
  { code: "NL", label: "Newfoundland and Labrador" },
  { code: "NS", label: "Nova Scotia" },
  { code: "NT", label: "Northwest Territories" },
  { code: "NU", label: "Nunavut" },
  { code: "ON", label: "Ontario" },
  { code: "PE", label: "Prince Edward Island" },
  { code: "QC", label: "Quebec" },
  { code: "SK", label: "Saskatchewan" },
  { code: "YT", label: "Yukon" },
] as const

const PROVINCE_CODES = new Set<string>(
  CANADIAN_PROVINCES.map((p) => p.code)
)

/**
 * Canadian postal code: A1A 1A1 (optional space or hyphen).
 * First letter excludes D, F, I, O, Q, U, W, Z.
 */
export const POSTAL_CODE_REGEX =
  /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d$/i

export type AddressFieldErrors = Partial<Record<keyof HomeAddress, string>>

/** Normalize to uppercase `A1A 1A1` form. Returns the trimmed input if invalid. */
export function normalizePostalCode(input: string): string {
  const compact = input.replace(/[\s-]/g, "").toUpperCase()
  if (compact.length !== 6) return input.trim()
  if (!POSTAL_CODE_REGEX.test(`${compact.slice(0, 3)} ${compact.slice(3)}`)) {
    return input.trim()
  }
  return `${compact.slice(0, 3)} ${compact.slice(3)}`
}

export function isValidCanadianPostalCode(input: string): boolean {
  return POSTAL_CODE_REGEX.test(input.trim())
}

export function isKnownProvinceCode(input: string): boolean {
  return PROVINCE_CODES.has(input.trim().toUpperCase())
}

/**
 * Client/server field validation for a structured home address.
 * Returns null when every field is valid; otherwise a map of field → message.
 */
export function validateAddressFields(
  address: HomeAddress
): AddressFieldErrors | null {
  const errors: AddressFieldErrors = {}

  const street = address.street.trim()
  if (street.length < 4) {
    errors.street = "Enter a street address (at least 4 characters)."
  } else if (!/\d/.test(street)) {
    errors.street = "Street address should include a number."
  }

  const city = address.city.trim()
  if (city.length < 2 || !/[a-zA-Z]{2,}/.test(city)) {
    errors.city = "Enter a valid city name."
  }

  const province = address.province.trim().toUpperCase()
  if (!province) {
    errors.province = "Province is required."
  } else if (!PROVINCE_CODES.has(province)) {
    errors.province = "Select a Canadian province or territory."
  }

  const postalCode = address.postalCode.trim()
  if (!postalCode) {
    errors.postalCode = "Postal code is required."
  } else if (!POSTAL_CODE_REGEX.test(postalCode)) {
    errors.postalCode = "Enter a valid Canadian postal code (e.g. A1A 1A1)."
  }

  return Object.keys(errors).length > 0 ? errors : null
}
