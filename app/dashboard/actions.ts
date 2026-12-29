"use server"

import { auth, clerkClient, currentUser } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

import {
  splitFullName,
  validateAccountName,
  validateAccountPhone,
} from "@/lib/account-profile"
import {
  ensureLinkedBillingCustomer,
  verifiedPrimaryEmail,
} from "@/lib/billing-customer"
import {
  BOOKING_PAUSED_MESSAGE,
  isBookingPaused,
} from "@/lib/booking-pause"
import { OPEN_DELIVERY_STATUSES } from "@/lib/delivery-statuses"
import {
  createBillingPortalUrl,
  updateStripeCustomerEmail,
} from "@/lib/stripe"
import { createClient } from "@/lib/server"

const DASHBOARD_PATHS = [
  "/dashboard",
  "/dashboard/move-ins",
  "/dashboard/deliveries",
  "/dashboard/account",
  "/dashboard/billing",
] as const

function revalidateDashboard() {
  for (const path of DASHBOARD_PATHS) {
    revalidatePath(path)
  }
}

export type RequestDeliveryResult =
  | { success: true }
  | { success: false; error: string }

/**
 * Records a delivery request for one of the signed-in user's bookings. The
 * booking visually flips to "out for delivery" via the active delivery_requests
 * lookup in the dashboard query.
 */
export async function requestDelivery(
  bookingId: string
): Promise<RequestDeliveryResult> {
  if (isBookingPaused()) {
    return { success: false, error: BOOKING_PAUSED_MESSAGE }
  }

  const { userId } = await auth()
  if (!userId) {
    return { success: false, error: "Please sign in to request a delivery." }
  }

  const supabase = await createClient()

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("clerk_user_id", userId)
    .maybeSingle()

  if (!profile) {
    return { success: false, error: "We couldn't find your account." }
  }

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, profile_id, pickup_address")
    .eq("id", bookingId)
    .maybeSingle()

  if (!booking || booking.profile_id !== profile.id) {
    return { success: false, error: "We couldn't find that booking." }
  }

  const { data: existing } = await supabase
    .from("delivery_requests")
    .select("id")
    .eq("booking_id", bookingId)
    .in("status", [...OPEN_DELIVERY_STATUSES])
    .maybeSingle()

  if (existing) {
    return { success: false, error: "A delivery is already on its way." }
  }

  const { error } = await supabase.from("delivery_requests").insert({
    booking_id: bookingId,
    profile_id: profile.id,
    delivery_address: booking.pickup_address,
    status: "pending",
  })

  if (error) {
    return { success: false, error: "Could not request delivery. Try again." }
  }

  revalidateDashboard()
  return { success: true }
}

export type BillingPortalResult =
  | { url: string }
  | { error: string }

/** Opens the Stripe customer portal for the signed-in user, when configured. */
export async function openBillingPortal(): Promise<BillingPortalResult> {
  const { userId } = await auth()
  if (!userId) {
    return { error: "Please sign in to manage billing." }
  }

  const user = await currentUser()
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, stripe_customer_id")
    .eq("clerk_user_id", userId)
    .maybeSingle()

  const lookupEmail = verifiedPrimaryEmail(user) ?? profile?.email ?? null
  const customerId = await ensureLinkedBillingCustomer({
    clerkUserId: userId,
    profileId: profile?.id,
    storedCustomerId: profile?.stripe_customer_id,
    lookupEmail,
  })

  if (!customerId) {
    return {
      error: "Billing isn't set up yet. Reach out to hello@storage2u.ca.",
    }
  }

  const headerList = await headers()
  const host = headerList.get("host")
  const proto = headerList.get("x-forwarded-proto") ?? "https"
  const origin = headerList.get("origin") ?? (host ? `${proto}://${host}` : "")

  const url = await createBillingPortalUrl(
    customerId,
    `${origin}/dashboard/billing`
  )

  if (!url) {
    return {
      error: "Billing isn't set up yet. Reach out to hello@storage2u.ca.",
    }
  }

  return { url }
}

export type AccountUpdateResult =
  | { success: true }
  | { success: false; error: string }

export async function updateAccountProfile(input: {
  fullName: string
  phone: string
}): Promise<AccountUpdateResult> {
  const { userId } = await auth()
  if (!userId) {
    return { success: false, error: "Please sign in to update your account." }
  }

  const nameError = validateAccountName(input.fullName)
  if (nameError) return { success: false, error: nameError }

  const phoneError = validateAccountPhone(input.phone)
  if (phoneError) return { success: false, error: phoneError }

  const fullName = input.fullName.trim()
  const phone = input.phone.trim() || null
  const { firstName, lastName } = splitFullName(fullName)

  try {
    const client = await clerkClient()
    await client.users.updateUser(userId, { firstName, lastName })
  } catch (error) {
    console.error("[account] Clerk name update failed:", error)
    return {
      success: false,
      error: "Could not update your name. Please try again.",
    }
  }

  const user = await currentUser()
  const verifiedEmail = verifiedPrimaryEmail(user)
  const supabase = await createClient()
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("clerk_user_id", userId)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        phone,
        ...(existing.email || !verifiedEmail ? {} : { email: verifiedEmail }),
      })
      .eq("id", existing.id)

    if (error) {
      return { success: false, error: "Could not save your details. Try again." }
    }
  } else {
    const { error } = await supabase.from("profiles").insert({
      clerk_user_id: userId,
      full_name: fullName,
      phone,
      email: verifiedEmail,
    })

    if (error) {
      return { success: false, error: "Could not save your details. Try again." }
    }
  }

  revalidateDashboard()
  return { success: true }
}

export async function syncVerifiedAccountEmail(): Promise<AccountUpdateResult> {
  const { userId } = await auth()
  if (!userId) {
    return { success: false, error: "Please sign in to update your email." }
  }

  const user = await currentUser()
  const verifiedEmail = verifiedPrimaryEmail(user)
  if (!verifiedEmail) {
    return {
      success: false,
      error: "Verify the new email before we can save it.",
    }
  }

  const supabase = await createClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, stripe_customer_id")
    .eq("clerk_user_id", userId)
    .maybeSingle()

  const previousEmail =
    profile?.email &&
    profile.email.toLowerCase() !== verifiedEmail.toLowerCase()
      ? profile.email
      : null
  const customerId = await ensureLinkedBillingCustomer({
    clerkUserId: userId,
    profileId: profile?.id,
    storedCustomerId: profile?.stripe_customer_id,
    lookupEmail: previousEmail,
  })

  if (profile) {
    const { error } = await supabase
      .from("profiles")
      .update({ email: verifiedEmail })
      .eq("id", profile.id)

    if (error) {
      return {
        success: false,
        error: "Email verified, but we could not save it. Try again.",
      }
    }
  } else {
    const { error } = await supabase.from("profiles").insert({
      clerk_user_id: userId,
      email: verifiedEmail,
      full_name:
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") || null,
    })

    if (error) {
      return {
        success: false,
        error: "Email verified, but we could not save it. Try again.",
      }
    }
  }

  if (customerId) {
    const updated = await updateStripeCustomerEmail(customerId, verifiedEmail)
    if (!updated) {
      return {
        success: false,
        error:
          "Email verified, but billing could not be updated. Try saving again.",
      }
    }
  }

  revalidateDashboard()
  return { success: true }
}
