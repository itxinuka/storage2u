import { describe, expect, it } from "vitest"

import {
  preservedProfileEmail,
  splitFullName,
  validateAccountEmail,
  validateAccountName,
  validateAccountPhone,
} from "@/lib/account-profile"

describe("account profile validation", () => {
  it("splits a full name into first and last", () => {
    expect(splitFullName("Inuka Perera")).toEqual({
      firstName: "Inuka",
      lastName: "Perera",
    })
    expect(splitFullName("Inuka")).toEqual({ firstName: "Inuka", lastName: "" })
  })

  it("rejects empty or oversized names", () => {
    expect(validateAccountName("")).toBe("Full name is required.")
    expect(validateAccountName("A")).toBe("Enter your full name.")
    expect(validateAccountName("Inuka Perera")).toBeNull()
  })

  it("allows a blank phone and rejects invalid numbers", () => {
    expect(validateAccountPhone("")).toBeNull()
    expect(validateAccountPhone("(709) 555-0148")).toBeNull()
    expect(validateAccountPhone("123")).toBe("Enter a valid phone number.")
    expect(validateAccountPhone("call me")).toBe("Enter a valid phone number.")
  })

  it("validates email addresses", () => {
    expect(validateAccountEmail("")).toBe("Email is required.")
    expect(validateAccountEmail("not-an-email")).toBe(
      "Enter a valid email address."
    )
    expect(validateAccountEmail("student@mun.ca")).toBeNull()
  })

  it("does not overwrite a verified profile email", () => {
    expect(preservedProfileEmail("kept@mun.ca", "booking@mun.ca")).toBe(
      "kept@mun.ca"
    )
    expect(preservedProfileEmail(null, "booking@mun.ca")).toBe("booking@mun.ca")
  })
})
