"use server"

import { sendBookingReopenSignupEmail } from "@/lib/email"
import { createServiceRoleClient } from "@/lib/supabase/service"

export type JoinBookingReopenListResult =
  | { success: true; alreadyJoined?: boolean }
  | { success: false; error: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function joinBookingReopenList(
  rawEmail: string
): Promise<JoinBookingReopenListResult> {
  const email = rawEmail.trim().toLowerCase()

  if (!email || !EMAIL_RE.test(email)) {
    return { success: false, error: "Enter a valid email address." }
  }

  try {
    const supabase = createServiceRoleClient()

    const { data: existing } = await supabase
      .from("booking_reopen_signups")
      .select("id")
      .eq("email", email)
      .maybeSingle()

    if (existing) {
      return { success: true, alreadyJoined: true }
    }

    const { error } = await supabase.from("booking_reopen_signups").insert({
      email,
    })

    if (error) {
      if (error.code === "23505") {
        return { success: true, alreadyJoined: true }
      }
      console.error("[booking-pause] signup insert failed:", error.message)
      return {
        success: false,
        error: "Could not save your email. Please try again.",
      }
    }

    await sendBookingReopenSignupEmail(email)
    return { success: true }
  } catch (err) {
    console.error(
      "[booking-pause] signup failed:",
      err instanceof Error ? err.message : err
    )
    return {
      success: false,
      error: "Could not save your email. Please try again.",
    }
  }
}
