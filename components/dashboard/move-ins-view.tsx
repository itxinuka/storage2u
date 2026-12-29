"use client"

import Link from "next/link"
import { Plus } from "lucide-react"

import { MoveInOrders } from "@/components/dashboard/move-in-orders"
import { Button } from "@/components/ui/button"
import type { MoveInDashboardOrder } from "@/lib/move-in-display"

type MoveInsViewProps = {
  activeMoveIns: MoveInDashboardOrder[]
  pastMoveIns: MoveInDashboardOrder[]
}

export function MoveInsView({ activeMoveIns, pastMoveIns }: MoveInsViewProps) {
  return (
    <>
      <div className="ds-hi mb-8">
        <div>
          <h1>Move-ins</h1>
          <p>University move-in bookings, payment, and past moves.</p>
        </div>
        <Button variant="secondary" render={<Link href="/book?mode=delivery" />}>
          <Plus size={18} />
          Book a move-in
        </Button>
      </div>
      <MoveInOrders activeOrders={activeMoveIns} pastOrders={pastMoveIns} />
    </>
  )
}
