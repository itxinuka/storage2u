"use client"

import Image from "next/image"
import Link from "next/link"
import { useUser } from "@clerk/nextjs"
import { Plus } from "lucide-react"

import { ActiveStorage } from "@/components/dashboard/active-storage"
import type { ActiveBooking } from "@/components/dashboard/active-storage"
import { PastBookings } from "@/components/dashboard/past-bookings"
import type { PastBooking } from "@/components/dashboard/past-bookings"
import { Button } from "@/components/ui/button"
import type { BookingBlock } from "@/lib/booking-availability"
import { computeDashboardStats } from "@/lib/booking-display"
import { siteContent } from "@/lib/site-content"

type DashboardViewProps = {
  activeBookings: ActiveBooking[]
  pastBookings: PastBooking[]
  university?: string | null
  monthlyTotalCents?: number | null
  nextDeliveryDate?: string | null
  nextDeliveryBoxes?: number | null
  nextDeliveryInTransit?: boolean
  bookingBlocks: BookingBlock[]
}

export function DashboardView({
  activeBookings,
  pastBookings,
  monthlyTotalCents,
  nextDeliveryDate,
  nextDeliveryBoxes,
  nextDeliveryInTransit,
  bookingBlocks,
}: DashboardViewProps) {
  const { user } = useUser()
  const firstName = user?.firstName ?? "there"
  const stats = computeDashboardStats(activeBookings, pastBookings, {
    monthlyTotalCentsOverride: monthlyTotalCents,
    nextDeliveryDate,
    nextDeliveryBoxes,
    nextDeliveryInTransit,
  })

  return (
    <>
      <div className="ds-hi">
        <div>
          <h1>Hi, {firstName}</h1>
          <p>{siteContent.dashboard.greeting}</p>
        </div>
        <Button variant="secondary" render={<Link href="/book" />}>
          <Plus size={18} />
          Book a pickup
        </Button>
      </div>
      <dl className="ds-sum">
        <div>
          <dt>Boxes stored</dt>
          <dd>
            <b>{stats.boxesStored}</b>
            {stats.boxesSub}
          </dd>
        </div>
        <div>
          <dt>Monthly total</dt>
          <dd>
            <b>{stats.monthlyTotal}</b>
            {stats.monthlySub}
          </dd>
        </div>
        <div>
          <dt>Next delivery</dt>
          <dd>
            <b>{stats.nextDelivery}</b>
            {stats.nextDeliverySub}
          </dd>
        </div>
        <Image
          className="photo"
          src="/design/img/stack-whole.webp"
          alt=""
          width={330}
          height={220}
          sizes="(max-width: 620px) 100vw, 330px"
        />
      </dl>
      <ActiveStorage bookings={activeBookings} bookingBlocks={bookingBlocks} />
      <PastBookings bookings={pastBookings} />
    </>
  )
}
