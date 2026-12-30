"use client"

import { CalendarDays, CircleCheck, Undo2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { setBoxesDelivered } from "@/app/ops/actions"
import { PageHead } from "@/components/ops/page-head"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { BoxDrop, BoxDropGroups } from "@/lib/ops/box-drops"

function formatDay(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
}

function formatDelivered(timestamp: string): string {
  return new Date(timestamp).toLocaleString("en-CA", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/St_Johns",
  })
}

function boxLabel(count: number): string {
  return `${count} ${count === 1 ? "box" : "boxes"}`
}

function DropCard({
  drop,
  overdue,
  pending,
  onChange,
}: {
  drop: BoxDrop
  overdue?: boolean
  pending: boolean
  onChange: (drop: BoxDrop, delivered: boolean) => void
}) {
  return (
    <Card className="py-4">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span className="text-[15px] font-extrabold text-foreground">
            {formatDay(drop.date)} · {boxLabel(drop.boxes)}
          </span>
          {overdue ? (
            <Badge className="rounded-full border-transparent bg-[var(--danger-bg)] font-bold text-[var(--danger-fg)]">
              Overdue
            </Badge>
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[15px] font-bold text-foreground">{drop.customer}</span>
            <span className="text-[12.5px] text-muted-foreground">#{drop.orderId}</span>
          </div>
          <p className="mt-1 text-[13.5px] leading-snug text-muted-foreground">
            <span className="font-bold text-foreground">
              {drop.kind === "move_in" ? "Move-in" : (drop.university ?? "—")}
            </span>
            {" · "}
            {drop.address}
          </p>
          {drop.phone ? (
            <a href={`tel:${drop.phone}`} className="mt-1 inline-block text-[13.5px] font-semibold text-primary">
              {drop.phone}
            </a>
          ) : null}
        </div>

        {drop.deliveredAt ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] text-muted-foreground">
              Delivered {formatDelivered(drop.deliveredAt)}
              {drop.deliveredBy ? ` · marked by ${drop.deliveredBy}` : ""}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => onChange(drop, false)}
            >
              <Undo2 className="size-3.5" />
              Undo
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] text-muted-foreground">
              {drop.van ? `Driver: ${drop.van}` : "No driver assigned"}
            </span>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                render={<Link href={`/ops/schedule?date=${drop.date}`} />}
              >
                <CalendarDays className="size-3.5" />
                Open day
              </Button>
              <Button size="sm" disabled={pending} onClick={() => onChange(drop, true)}>
                <CircleCheck className="size-3.5" />
                Boxes delivered
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function BoxesView({ groups }: { groups: BoxDropGroups }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handleChange(drop: BoxDrop, delivered: boolean) {
    startTransition(async () => {
      const result = await setBoxesDelivered(drop.stopKey, delivered)
      if (!result.success) {
        toast.error(result.error ?? "Could not update the boxes")
        return
      }
      toast.success(delivered ? "Boxes marked as delivered" : "Moved back to not delivered")
      router.refresh()
    })
  }

  const open = [...groups.overdue, ...groups.upcoming]
  const boxesToDeliver = open.reduce((sum, drop) => sum + drop.boxes, 0)

  const sections = [
    { title: "Overdue", drops: groups.overdue, empty: null },
    { title: "Coming up", drops: groups.upcoming, empty: "No empty boxes to deliver." },
    { title: "Delivered", drops: groups.delivered, empty: "Nothing delivered yet." },
  ]

  return (
    <div>
      <PageHead
        title="Empty boxes"
        sub={
          open.length > 0
            ? `${boxLabel(boxesToDeliver)} to deliver to ${open.length} ${open.length === 1 ? "customer" : "customers"}`
            : "Nothing to deliver right now"
        }
      />

      {sections.map(({ title, drops, empty }) =>
        drops.length === 0 && !empty ? null : (
          <section key={title} className="mb-9">
            <h2 className="mb-4 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              {title} ({drops.length})
            </h2>
            {drops.length === 0 ? (
              <Card className="py-5">
                <CardContent className="text-center text-sm text-muted-foreground">
                  {empty}
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col gap-3">
                {drops.map((drop) => (
                  <DropCard
                    key={drop.stopKey}
                    drop={drop}
                    overdue={title === "Overdue"}
                    pending={pending}
                    onChange={handleChange}
                  />
                ))}
              </div>
            )}
          </section>
        )
      )}
    </div>
  )
}
