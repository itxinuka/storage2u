export function splitFullName(fullName: string): {
  firstName: string
  lastName: string
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: "", lastName: "" }
  if (parts.length === 1) return { firstName: parts[0] ?? "", lastName: "" }
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  }
}

export function validateAccountName(fullName: string): string | null {
  const trimmed = fullName.trim()
  if (!trimmed) return "Full name is required."
  if (trimmed.length < 2) return "Enter your full name."
  if (trimmed.length > 80) return "Name is too long."
  return null
}

export function validateAccountPhone(phone: string): string | null {
  const trimmed = phone.trim()
  if (!trimmed) return null
  if (!/^[+\d\s().-]+$/.test(trimmed)) return "Enter a valid phone number."
  const digits = trimmed.replace(/\D/g, "")
  if (digits.length < 7 || digits.length > 15) {
    return "Enter a valid phone number."
  }
  return null
}

export function validateAccountEmail(email: string): string | null {
  const trimmed = email.trim()
  if (!trimmed) return "Email is required."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address."
  }
  return null
}

/** Keep a verified profile email when a booking tries to overwrite it. */
export function preservedProfileEmail(
  existingEmail: string | null | undefined,
  fallbackEmail: string | null
): string | null {
  const existing = existingEmail?.trim()
  if (existing) return existing
  return fallbackEmail
}
