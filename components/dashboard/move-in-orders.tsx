"use client"

import Image from "next/image"
import Link from "next/link"
import { useClerk } from "@clerk/nextjs"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { createMoveInCheckout } from "@/app/book/move-in-actions"
import { StorageStatusBadge } from "@/components/dashboard/storage-status-badge"
import type { StorageStatus } from "@/components/dashboard/storage-status-badge"
import { Button } from "@/components/ui/button"
import type { MoveInDashboardOrder } from "@/lib/move-in-display"

function moveInStatus(status: MoveInDashboardOrder["status"]): StorageStatus {
  if (status === "pending_payment") return "pending_payment"
  if (status === "cancelled") return "cancelled"
  return "scheduled"
}

function MoveInCard({
  order,
  pending,
  onCompletePayment,
}: {
  order: MoveInDashboardOrder
  pending: boolean
  onCompletePayment: (bookingId: string) => void
}) {
  const showPaymentCta = order.status === "pending_payment"

  return (
    <article className="ds-card">
      <div className="ds-pic">
        <StorageStatusBadge status={moveInStatus(order.status)} />
        <Image
          className="photo"
          src="/design/img/stack-few.webp"
          alt=""
          width={220}
          height={126}
          sizes="180px"
        />
      </div>
      <div className="ds-info">
        <h3>{order.title}</h3>
        <p>
          {order.itemsLabel}, {order.totalLabel} one-time
        </p>
        <dl>
          <dt>Move-in date</dt>
          <dd>{order.moveInDate}</dd>
          {order.boxDeliveryDate ? (
            <>
              <dt>{order.boxDelivered ? "Empty boxes" : "Empty boxes arrive"}</dt>
              <dd>{order.boxDeliveryDate}</dd>
            </>
          ) : null}
          <dt>Pickup address</dt>
          <dd>{order.address}</dd>
          <dt>Campus</dt>
          <dd>{order.campus}</dd>
        </dl>
        {showPaymentCta ? (
          <Button
            className="w-full"
            disabled={pending}
            onClick={() => onCompletePayment(order.id)}
          >
            {pending ? "Redirecting…" : "Complete payment"}
          </Button>
        ) : null}
      </div>
    </article>
  )
}

export function MoveInOrders({
  activeOrders,
  pastOrders = [],
}: {
  activeOrders: MoveInDashboardOrder[]
  pastOrders?: MoveInDashboardOrder[]
}) {
  const { openSignIn } = useClerk()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const handleCompletePayment = (bookingId: string) => {
    if (pendingId) return
    setPendingId(bookingId)

    startTransition(async () => {
      try {
        const checkout = await createMoveInCheckout(bookingId)
        if ("url" in checkout && checkout.url) {
          window.location.href = checkout.url
          return
        }
        if ("code" in checkout && checkout.code === "auth") {
          openSignIn({
            forceRedirectUrl: "/dashboard/move-ins",
            fallbackRedirectUrl: "/dashboard/move-ins",
          })
          return
        }
        if ("code" in checkout && checkout.code === "price_changed") {
          toast.error(
            "Move-in pricing changed. Start a new booking to review the updated total."
          )
          return
        }
        toast.error(
          ("error" in checkout && checkout.error) ||
            "Could not start checkout. Please try again."
        )
      } finally {
        setPendingId(null)
      }
    })
  }

  if (activeOrders.length === 0 && pastOrders.length === 0) {
    return (
      <div className="ds-empty">
        <p>No move-ins yet</p>
        <p>
          Book a university move-in and we&apos;ll bring empty boxes, then move
          you to campus.
        </p>
        <Button render={<Link href="/book?mode=delivery" />}>
          Book a move-in
        </Button>
      </div>
    )
  }

  return (
    <>
      {activeOrders.length > 0 ? (
        <section>
          <h2>University move-in</h2>
          <div className="ds-cards">
            {activeOrders.map((order) => (
              <MoveInCard
                key={order.id}
                order={order}
                pending={pendingId === order.id}
                onCompletePayment={handleCompletePayment}
              />
            ))}
          </div>
        </section>
      ) : null}
      {pastOrders.length > 0 ? (
        <section>
          <h2>Past move-ins</h2>
          <div className="ds-cards">
            {pastOrders.map((order) => (
              <MoveInCard
                key={order.id}
                order={order}
                pending={false}
                onCompletePayment={handleCompletePayment}
              />
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
