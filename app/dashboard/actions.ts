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
import type { BookingBlock } from "@/lib/booking-availability"
import {
  BOOKING_PAUSED_MESSAGE,
  isBookingPaused,
} from "@/lib/booking-pause"
import { formatTripDate } from "@/lib/booking-trip"
import {
  canRequestDelivery,
  deliveryToday,
  validateDeliveryRequest,
  type DeliveryRequestDetails,
} from "@/lib/delivery-request"
import { OPEN_DELIVERY_STATUSES } from "@/lib/delivery-statuses"
import { sendDeliveryRequestEmail } from "@/lib/email"
import { getBookingBlocks } from "@/lib/ops/availability-data"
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
 * Records a delivery request for one of the signed-in user's bookings and
 * emails the team. An older request that never had a date is filled in rather
 * than duplicated.
 */
export async function requestDelivery(
  input: DeliveryRequestDetails & { bookingId: string }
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
    .select("id, full_name, email, phone")
    .eq("clerk_user_id", userId)
    .maybeSingle()

  if (!profile) {
    return { success: false, error: "We couldn't find your account." }
  }

  const { data: booking } = await supabase
    .from("bookings")
    .select(
      "id, profile_id, status, pickup_date, contact_phone, booking_items(name, qty)"
    )
    .eq("id", input.bookingId)
    .maybeSingle()

  if (!booking || booking.profile_id !== profile.id) {
    return { success: false, error: "We couldn't find that booking." }
  }

  if (
    !canRequestDelivery({
      status: booking.status,
      pickupDate: booking.pickup_date,
    })
  ) {
    return {
      success: false,
      error: "You can request a delivery once we've picked up your things.",
    }
  }

  let blocks: BookingBlock[]
  try {
    blocks = await getBookingBlocks(deliveryToday())
  } catch (error) {
    console.error("[delivery] availability lookup failed:", error)
    return { success: false, error: "Could not check that day. Try again." }
  }

  const checked = validateDeliveryRequest(input, blocks)
  if (!checked.ok) return { success: false, error: checked.error }
  const { date, timeWindow, address } = checked.details

  const { data: openRequests, error: openError } = await supabase
    .from("delivery_requests")
    .select("id, status, requested_date")
    .eq("booking_id", booking.id)
    .in("status", [...OPEN_DELIVERY_STATUSES])

  if (openError) {
    return { success: false, error: "Could not request delivery. Try again." }
  }

  const undated = openRequests.find(
    (request) => request.status === "pending" && request.requested_date === null
  )
  if (openRequests.length > 0 && !undated) {
    return {
      success: false,
      error: "You've already requested a delivery for this booking.",
    }
  }

  const details = {
    delivery_address: address,
    requested_date: date,
    time_window: timeWindow,
  }
  const { data: saved, error } = undated
    ? await supabase
        .from("delivery_requests")
        .update(details)
        .eq("id", undated.id)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("delivery_requests")
        .insert({
          ...details,
          booking_id: booking.id,
          profile_id: profile.id,
          status: "pending",
        })
        .select("id")
        .maybeSingle()

  if (error || !saved) {
    return { success: false, error: "Could not request delivery. Try again." }
  }

  // The request is saved and visible to staff even if this email fails.
  await sendDeliveryRequestEmail({
    bookingRef: booking.id.slice(0, 8).toUpperCase(),
    name: profile.full_name,
    email: profile.email,
    phone: booking.contact_phone ?? profile.phone,
    date: formatTripDate(date, true),
    timeWindow,
    address,
    itemsSummary: booking.booking_items
      .filter((item) => item.qty > 0)
      .map((item) => `${item.qty} × ${item.name}`)
      .join(", "),
  })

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
