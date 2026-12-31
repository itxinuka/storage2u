import "server-only"

import type Stripe from "stripe"

import { findCustomerId, getStripe } from "@/lib/stripe"
import { createServiceRoleClient } from "@/lib/supabase/service"

async function customerIsActive(
  stripe: Stripe,
  customerId: string
): Promise<boolean> {
  try {
    const customer = await stripe.customers.retrieve(customerId)
    return !customer.deleted
  } catch {
    return false
  }
}

async function findCustomerByClerkUserId(
  stripe: Stripe,
  clerkUserId: string
): Promise<string | null> {
  try {
    const result = await stripe.customers.search({
      query: `metadata['clerk_user_id']:'${clerkUserId}'`,
      limit: 1,
    })
    return result.data[0]?.id ?? null
  } catch {
    return null
  }
}

/**
 * Resolves the Stripe customer for a signed-in user.
 * Prefer the stored ID, then a previously verified lookup email, then Clerk
 * metadata. Never pass a newly entered, unverified address as lookupEmail.
 */
export async function resolveLinkedStripeCustomerId(input: {
  storedCustomerId?: string | null
  lookupEmail?: string | null
  clerkUserId: string
}): Promise<string | null> {
  const stripe = getStripe()
  if (!stripe) return input.storedCustomerId ?? null

  if (
    input.storedCustomerId &&
    (await customerIsActive(stripe, input.storedCustomerId))
  ) {
    return input.storedCustomerId
  }

  if (input.lookupEmail) {
    const byEmail = await findCustomerId(stripe, input.lookupEmail)
    if (byEmail) return byEmail
  }

  return findCustomerByClerkUserId(stripe, input.clerkUserId)
}

export async function persistStripeCustomerId(
  profileId: string,
  customerId: string
): Promise<void> {
  // Customers cannot write stripe_customer_id themselves.
  const supabase = createServiceRoleClient()
  const { error } = await supabase
    .from("profiles")
    .update({ stripe_customer_id: customerId })
    .eq("id", profileId)

  if (error) {
    console.error("[billing] failed to persist stripe customer:", error.message)
  }
}

export async function ensureLinkedBillingCustomer(options: {
  clerkUserId: string
  profileId?: string | null
  storedCustomerId?: string | null
  lookupEmail?: string | null
}): Promise<string | null> {
  const customerId = await resolveLinkedStripeCustomerId({
    storedCustomerId: options.storedCustomerId,
    lookupEmail: options.lookupEmail,
    clerkUserId: options.clerkUserId,
  })

  if (
    customerId &&
    options.profileId &&
    customerId !== options.storedCustomerId
  ) {
    await persistStripeCustomerId(options.profileId, customerId)
  }

  return customerId
}

export function verifiedPrimaryEmail(user: {
  primaryEmailAddress?: {
    emailAddress: string
    verification?: { status?: string | null } | null
  } | null
  emailAddresses?: Array<{
    emailAddress: string
    verification?: { status?: string | null } | null
  }>
} | null): string | null {
  const primary = user?.primaryEmailAddress
  if (primary?.emailAddress && primary.verification?.status === "verified") {
    return primary.emailAddress
  }
  return null
}
