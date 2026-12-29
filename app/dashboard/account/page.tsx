import { auth, currentUser } from "@clerk/nextjs/server"

import { AccountView } from "@/components/dashboard/account-view"
import {
  ensureLinkedBillingCustomer,
  verifiedPrimaryEmail,
} from "@/lib/billing-customer"
import { getAccountPageData, getProfileForUser } from "@/lib/dashboard-data.server"

export default async function AccountPage() {
  const { userId } = await auth()

  if (!userId) {
    return null
  }

  const profile = await getProfileForUser(userId)
  const { defaultAddress, bookingCount } = profile
    ? await getAccountPageData(profile.id)
    : { defaultAddress: null, bookingCount: 0 }

  const user = await currentUser()
  await ensureLinkedBillingCustomer({
    clerkUserId: userId,
    profileId: profile?.id,
    storedCustomerId: profile?.stripe_customer_id,
    lookupEmail: profile?.email ?? verifiedPrimaryEmail(user),
  })

  return (
    <AccountView
      profile={profile}
      defaultAddress={defaultAddress}
      bookingCount={bookingCount}
    />
  )
}
