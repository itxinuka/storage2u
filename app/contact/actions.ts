"use server"

import { sendContactMessageEmail } from "@/lib/email"
import { getCampusById, isCampusId } from "@/lib/campuses"

export type ContactFormResult =
  | { success: true }
  | { success: false; error: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function clip(value: FormDataEntryValue | null, max: number): string {
  if (typeof value !== "string") return ""
  return value.trim().slice(0, max)
}

export async function submitContactMessage(
  formData: FormData
): Promise<ContactFormResult> {
  const firstName = clip(formData.get("firstName"), 80)
  const lastName = clip(formData.get("lastName"), 80)
  const email = clip(formData.get("email"), 160)
  const message = clip(formData.get("message"), 4000)
  const campusId = clip(formData.get("campus"), 32)

  if (!EMAIL_RE.test(email)) {
    return { success: false, error: "Enter a valid email address." }
  }
  if (message.length < 8) {
    return { success: false, error: "Tell us a bit more about how we can help." }
  }
  if (campusId && !isCampusId(campusId)) {
    return { success: false, error: "Choose a university from the list." }
  }

  const campus = campusId ? getCampusById(campusId) : null
  const sent = await sendContactMessageEmail({
    firstName,
    lastName,
    email,
    campusName: campus?.name ?? "",
    message,
  })

  if (!sent) {
    return {
      success: false,
      error: "We couldn't send that just now. Email hello@storage2u.ca instead.",
    }
  }

  return { success: true }
}
