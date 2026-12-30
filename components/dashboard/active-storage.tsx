"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"

import { DeliveryRequestForm } from "@/components/dashboard/delivery-request-form"
import { StorageStatusBadge } from "@/components/dashboard/storage-status-badge"
import type { StorageStatus } from "@/components/dashboard/storage-status-badge"
import { Button } from "@/components/ui/button"
import type { BookingBlock } from "@/lib/booking-availability"

export interface ActiveBooking {
  id: string
  title: string
  pickupDate: string
  boxDeliveryDate?: string | null
  address: string
  city: string
  university: string
  boxes: number
  boxesLabel: string
  plan: string
  status: StorageStatus
  delivery: { dateLabel: string | null; timeWindow: string | null } | null
  unpaid: boolean
  canRequestDelivery: boolean
  monthlyCost?: string
}

interface ActiveStorageProps {
  bookings: ActiveBooking[]
  bookingBlocks: BookingBlock[]
}

function cardPhoto(booking: ActiveBooking, out: boolean) {
  if (out) return "stack-half"
  return booking.boxes > 2 ? "stack-few" : "box-large"
}

function monthlyLine(booking: ActiveBooking) {
  const cost = booking.monthlyCost?.replace("/mo", " a month")
  return cost ? `${booking.boxesLabel}, ${cost}` : booking.boxesLabel
}

function CardAction({
  booking,
  onRequest,
}: {
  booking: ActiveBooking
  onRequest: () => void
}) {
  if (booking.canRequestDelivery) {
    return (
      <Button className="w-full" onClick={onRequest}>
        {booking.delivery ? "Choose a delivery day" : "Request delivery"}
      </Button>
    )
  }

  if (booking.delivery) {
    return (
      <Button
        variant="outline"
        className="w-full"
        render={<Link href="/dashboard/deliveries" />}
      >
        {booking.status === "out_for_delivery" ? "Track delivery" : "View delivery"}
      </Button>
    )
  }

  return (
    <p className="ds-wait">
      {booking.unpaid
        ? "You can request a delivery once this booking is paid and picked up."
        : "You can request a delivery once we've picked up your things."}
    </p>
  )
}

function ActiveCard({
  booking,
  onRequest,
}: {
  booking: ActiveBooking
  onRequest: () => void
}) {
  const isOut = booking.status === "out_for_delivery"
  const photo = cardPhoto(booking, isOut)

  return (
    <article className={`ds-card${isOut ? " out" : ""}`}>
      <div className="ds-pic">
        <StorageStatusBadge status={booking.status} />
        <Image
          className="photo"
          src={`/design/img/${photo}.webp`}
          alt=""
          width={220}
          height={126}
          sizes="180px"
        />
      </div>
      <div className="ds-info">
        <h3>{booking.title}</h3>
        <p>{monthlyLine(booking)}</p>
        <dl>
          <dt>Stored since</dt>
          <dd>{booking.pickupDate}</dd>
          {booking.boxDeliveryDate ? (
            <>
              <dt>Empty boxes</dt>
              <dd>{booking.boxDeliveryDate}</dd>
            </>
          ) : null}
          <dt>Pickup address</dt>
          <dd>{booking.address}</dd>
          {booking.delivery ? (
            <>
              <dt>Delivery</dt>
              <dd>
                {booking.delivery.dateLabel
                  ? [booking.delivery.dateLabel, booking.delivery.timeWindow]
                      .filter(Boolean)
                      .join(", ")
                  : "No day chosen yet"}
              </dd>
            </>
          ) : null}
        </dl>
        <CardAction booking={booking} onRequest={onRequest} />
      </div>
    </article>
  )
}

function EmptyActiveState() {
  return (
    <div className="ds-empty">
      <p>No storage yet</p>
      <p>Nothing stored with us right now. Book a pickup and we&apos;ll grab your boxes.</p>
      <Button render={<Link href="/book" />}>Book a pickup</Button>
    </div>
  )
}

export function ActiveStorage({ bookings, bookingBlocks }: ActiveStorageProps) {
  const [requestId, setRequestId] = useState<string | null>(null)
  const requesting = bookings.find((booking) => booking.id === requestId)

  return (
    <section>
      <h2>Active storage</h2>
      {bookings.length === 0 ? (
        <EmptyActiveState />
      ) : (
        <div className="ds-cards">
          {bookings.map((booking) => (
            <ActiveCard
              key={booking.id}
              booking={booking}
              onRequest={() => setRequestId(booking.id)}
            />
          ))}
        </div>
      )}
      {requesting ? (
        <DeliveryRequestForm
          key={requesting.id}
          bookingId={requesting.id}
          pickupAddress={requesting.address}
          bookingBlocks={bookingBlocks}
          onClose={() => setRequestId(null)}
        />
      ) : null}
    </section>
  )
}
