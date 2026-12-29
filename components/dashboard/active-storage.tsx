"use client"

import Image from "next/image"
import Link from "next/link"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { requestDelivery } from "@/app/dashboard/actions"
import { StorageStatusBadge } from "@/components/dashboard/storage-status-badge"
import type { StorageStatus } from "@/components/dashboard/storage-status-badge"
import { Button } from "@/components/ui/button"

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
  monthlyCost?: string
}

interface ActiveStorageProps {
  bookings: ActiveBooking[]
}

function cardPhoto(booking: ActiveBooking, out: boolean) {
  if (out) return "stack-half"
  return booking.boxes > 2 ? "stack-few" : "box-large"
}

function monthlyLine(booking: ActiveBooking) {
  const cost = booking.monthlyCost?.replace("/mo", " a month")
  return cost ? `${booking.boxesLabel}, ${cost}` : booking.boxesLabel
}

function ActiveCard({
  booking,
  requested,
  pending,
  onRequest,
}: {
  booking: ActiveBooking
  requested: boolean
  pending: boolean
  onRequest: (id: string) => void
}) {
  const status: StorageStatus = requested ? "out_for_delivery" : booking.status
  const isOut = status === "out_for_delivery"
  const photo = cardPhoto(booking, isOut)

  return (
    <article className={`ds-card${isOut ? " out" : ""}`}>
      <div className="ds-pic">
        <StorageStatusBadge status={status} />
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
        </dl>
        {isOut ? (
          <Button
            variant="outline"
            className="w-full"
            render={<Link href="/dashboard/deliveries" />}
          >
            Track delivery
          </Button>
        ) : (
          <Button
            className="w-full"
            disabled={pending}
            onClick={() => onRequest(booking.id)}
          >
            {pending ? "Requesting…" : "Request delivery"}
          </Button>
        )}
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

export function ActiveStorage({ bookings }: ActiveStorageProps) {
  const [requested, setRequested] = useState<Record<string, boolean>>({})
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const handleRequest = (id: string) => {
    if (pendingId) return
    setPendingId(id)
    setRequested((current) => ({ ...current, [id]: true }))

    startTransition(async () => {
      const result = await requestDelivery(id)
      if (result.success) {
        toast.success("Delivery requested — we'll text you when it's close.")
      } else {
        setRequested((current) => {
          const next = { ...current }
          delete next[id]
          return next
        })
        toast.error(result.error)
      }
      setPendingId(null)
    })
  }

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
              requested={Boolean(requested[booking.id])}
              pending={pendingId === booking.id}
              onRequest={handleRequest}
            />
          ))}
        </div>
      )}
    </section>
  )
}
