"use client"

import {
  Box,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Plus,
  ScanLine,
  Trash2,
  Truck,
  Users,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import type { CreateOrderResult } from "@/app/ops/actions"
import {
  addStaffToShift,
  assignStopToDriver,
  deleteScheduledStop,
  removeStaffFromShift,
  setBoxesDelivered,
  unassignStopFromDriver,
  updateDeliveryProgress,
} from "@/app/ops/actions"
import { ConfirmDialog } from "@/components/ops/confirm-dialog"
import { CreateOrderModal } from "@/components/ops/create-order-modal"
import { CreateStaffModal } from "@/components/ops/create-staff-modal"
import { FilterTabs, Modal, PageHead } from "@/components/ops"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type {
  SchedulePageData,
  ScheduleStat,
  ScheduleStop,
  ShiftDriver,
  StaffRosterMember,
} from "@/lib/ops/dispatch-types"
import { addDays, getOpsToday } from "@/lib/ops/schedule-data"
import { cn } from "@/lib/utils"

const statIcons = {
  "calendar-check": CalendarCheck,
  truck: Truck,
  box: Box,
  users: Users,
} as const

function StatTile({ stat }: { stat: ScheduleStat }) {
  const Icon = statIcons[stat.icon]
  return (
    <Card className="py-5">
      <CardContent className="flex flex-col gap-1.5">
        <span className="flex items-center gap-2 text-[12.5px] font-bold tracking-wide text-muted-foreground uppercase">
          <Icon className="size-[15px] text-primary" />
          {stat.key}
        </span>
        <span className="text-[34px] leading-none font-extrabold tracking-tight text-foreground">
          {stat.value}
        </span>
        <span className="text-[13px] text-muted-foreground">{stat.sub}</span>
      </CardContent>
    </Card>
  )
}

function TypeBadge({ type }: { type: ScheduleStop["type"] }) {
  if (type === "pickup") {
    return (
      <Badge className="rounded-full border-transparent bg-purple-soft font-bold text-primary">
        Pickup
      </Badge>
    )
  }
  if (type === "box") {
    return (
      <Badge className="rounded-full border-transparent bg-purple-soft font-bold text-primary">
        Empty boxes
      </Badge>
    )
  }
  return (
    <Badge className="rounded-full border-transparent bg-lime-soft font-bold text-accent-foreground">
      Delivery
    </Badge>
  )
}

function DispatchStatusBadge({
  status,
  variance,
}: {
  status: ScheduleStop["status"]
  variance?: ScheduleStop["pickupVariance"]
}) {
  if (status === "done") {
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Badge className="rounded-full border-transparent bg-lime-soft font-bold text-accent-foreground">
          <CircleCheck className="size-3" />
          Completed
        </Badge>
        {variance && variance !== "exact" ? (
          <Badge
            className={cn(
              "rounded-full border-transparent font-bold",
              variance === "short" || variance === "mixed"
                ? "bg-[var(--danger-bg)] text-[var(--danger-fg)]"
                : "bg-purple-soft text-primary"
            )}
          >
            {variance === "short"
              ? "Short"
              : variance === "over"
                ? "Over"
                : "Mixed"}
          </Badge>
        ) : null}
      </div>
    )
  }
  if (status === "out") {
    return (
      <Badge className="rounded-full border-transparent bg-primary font-bold text-primary-foreground">
        Out for delivery
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      className="rounded-full border-transparent bg-muted font-bold text-muted-foreground"
    >
      Scheduled
    </Badge>
  )
}

function DriverStatusBadge({ status }: { status: ShiftDriver["status"] }) {
  if (status === "on_route") {
    return (
      <Badge className="rounded-full border-transparent bg-primary font-bold text-primary-foreground">
        On route
      </Badge>
    )
  }
  if (status === "loading") {
    return (
      <Badge
        variant="outline"
        className="rounded-full border-transparent bg-muted font-bold text-muted-foreground"
      >
        Loading
      </Badge>
    )
  }
  return (
    <Badge className="rounded-full border-transparent bg-lime-soft font-bold text-accent-foreground">
      Available
    </Badge>
  )
}

function DriverAvatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <span className="inline-flex size-[42px] shrink-0 items-center justify-center rounded-full bg-purple-soft text-sm font-bold text-primary">
      {initials || "?"}
    </span>
  )
}

function DriverBadge({
  stop,
  canMutate,
  pending,
  onAssign,
}: {
  stop: ScheduleStop
  canMutate: boolean
  pending: boolean
  onAssign: (stop: ScheduleStop) => void
}) {
  const canReassign = canMutate && stop.status !== "done"

  if (!stop.driver) {
    if (!canReassign) {
      return <span className="text-[12.5px] text-muted-foreground">Unassigned</span>
    }
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => onAssign(stop)}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 bg-purple-50 px-3 py-1.5 text-[12.5px] font-bold text-primary"
      >
        <Plus className="size-3.5" />
        Assign
      </button>
    )
  }

  if (!canReassign) {
    return (
      <Badge
        variant="outline"
        className="rounded-full border-transparent bg-muted font-bold text-muted-foreground"
      >
        <Truck className="size-3" />
        {stop.driver}
      </Badge>
    )
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => onAssign(stop)}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 bg-muted px-3 py-1.5 text-[12.5px] font-bold text-muted-foreground transition-colors hover:bg-purple-50 hover:text-primary"
    >
      <Truck className="size-3.5" />
      {stop.driver}
    </button>
  )
}

type ScheduleViewProps = SchedulePageData

export function ScheduleView({
  selectedDate,
  dateLabel,
  isPastDate,
  isToday,
  hub,
  stats,
  schedule,
  drivers,
  staffRoster,
  upcoming,
}: ScheduleViewProps) {
  const router = useRouter()
  const [filter, setFilter] = useState("all")
  const [assignStop, setAssignStop] = useState<ScheduleStop | null>(null)
  const [addShiftOpen, setAddShiftOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [createStaffOpen, setCreateStaffOpen] = useState(false)
  const [deleteStop, setDeleteStop] = useState<ScheduleStop | null>(null)
  const [removeDriver, setRemoveDriver] = useState<ShiftDriver | null>(null)
  const [deliveredStop, setDeliveredStop] = useState<ScheduleStop | null>(null)
  const [optimisticSchedule, setOptimisticSchedule] = useState<ScheduleStop[] | null>(
    null
  )
  const [pending, startTransition] = useTransition()

  const canMutate = !isPastDate
  const canUpdateDelivery = isToday || isPastDate
  const scheduleTitle = isToday
    ? "Today's schedule"
    : isPastDate
      ? `Schedule for ${dateLabel} (past)`
      : `Schedule for ${dateLabel}`
  const emptyStateMessage = isToday
    ? "No stops scheduled for today."
    : "No stops scheduled for this date."

  useEffect(() => {
    setOptimisticSchedule(null)
  }, [schedule])

  const activeSchedule = optimisticSchedule ?? schedule

  const rows = useMemo(
    () =>
      activeSchedule.filter((stop) =>
        filter === "all" ? true : stop.type === filter
      ),
    [filter, activeSchedule]
  )

  const assignableDrivers = drivers.filter((driver) => driver.van !== "—")

  function navigateToDate(date: string) {
    router.push(`/ops/schedule?date=${date}`)
  }

  function refresh() {
    router.refresh()
  }

  function handleAssign(shiftAssignmentId: string) {
    if (!assignStop) return
    startTransition(async () => {
      const result = await assignStopToDriver({
        stopKey: assignStop.stopKey,
        shiftAssignmentId,
        shiftDate: selectedDate,
      })
      if (!result.success) {
        toast.error(result.error ?? "Could not assign driver")
        return
      }
      toast.success("Driver assigned")
      setAssignStop(null)
      refresh()
    })
  }

  function handleAddToShift(staff: StaffRosterMember) {
    startTransition(async () => {
      const result = await addStaffToShift(staff.id, selectedDate)
      if (!result.success) {
        toast.error(result.error ?? "Could not add to shift")
        return
      }
      toast.success(`${staff.name} added to shift`)
      setAddShiftOpen(false)
      refresh()
    })
  }

  function handleOrderCreated(result: Extract<CreateOrderResult, { success: true }>) {
    if (result.stop) {
      setOptimisticSchedule((current) => {
        const base = current ?? schedule
        return [...base, result.stop as ScheduleStop].sort((a, b) =>
          a.time.localeCompare(b.time)
        )
      })
    }
    refresh()
  }

  function handleUnassign() {
    if (!assignStop) return
    const stopKey = assignStop.stopKey
    startTransition(async () => {
      const result = await unassignStopFromDriver(stopKey, selectedDate)
      if (!result.success) {
        toast.error(result.error ?? "Could not unassign driver")
        return
      }
      toast.success("Driver unassigned")
      setAssignStop(null)
      refresh()
    })
  }

  function handleRemoveFromShift() {
    if (!removeDriver) return
    const driver = removeDriver
    setRemoveDriver(null)
    startTransition(async () => {
      const result = await removeStaffFromShift(driver.id, selectedDate)
      if (!result.success) {
        toast.error(result.error ?? "Could not remove from shift")
        return
      }
      const suffix =
        result.unassignedStops && result.unassignedStops > 0
          ? ` · ${result.unassignedStops} stop${result.unassignedStops === 1 ? "" : "s"} unassigned`
          : ""
      toast.success(`${driver.name === "—" ? driver.van : driver.name} removed from shift${suffix}`)
      refresh()
    })
  }

  function handleDeliveryProgress(
    stop: ScheduleStop,
    progress: "out_for_delivery" | "delivered"
  ) {
    startTransition(async () => {
      const result = await updateDeliveryProgress(stop.id, progress)
      if (!result.success) {
        toast.error(result.error ?? "Could not update delivery")
        return
      }
      toast.success(
        progress === "delivered" ? "Marked as delivered" : "Marked as out for delivery"
      )
      setDeliveredStop(null)
      refresh()
    })
  }

  function handleBoxesDelivered(stop: ScheduleStop) {
    startTransition(async () => {
      const result = await setBoxesDelivered(stop.stopKey, true)
      if (!result.success) {
        toast.error(result.error ?? "Could not update the boxes")
        return
      }
      toast.success("Boxes marked as delivered")
      refresh()
    })
  }

  function handleDeleteStop() {
    if (!deleteStop) return
    const stopKey = deleteStop.stopKey
    const previous = optimisticSchedule ?? schedule

    setOptimisticSchedule(previous.filter((stop) => stop.stopKey !== stopKey))
    setDeleteStop(null)

    startTransition(async () => {
      const result = await deleteScheduledStop(stopKey, selectedDate)
      if (!result.success) {
        toast.error(result.error ?? "Could not remove stop")
        setOptimisticSchedule(null)
        refresh()
        return
      }
      toast.success("Scheduled stop removed")
      refresh()
    })
  }

  return (
    <div>
      <PageHead title="Operations" sub={`${dateLabel} · ${hub}`}>
        {canMutate ? (
          <Button variant="outline" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            New order
          </Button>
        ) : null}
      </PageHead>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous day"
          onClick={() => navigateToDate(addDays(selectedDate, -1))}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <input
          type="date"
          value={selectedDate}
          onChange={(event) => navigateToDate(event.target.value)}
          className="h-9 rounded-full border border-border bg-card px-3 text-sm font-medium text-foreground"
        />
        <Button
          variant="outline"
          size="icon"
          aria-label="Next day"
          onClick={() => navigateToDate(addDays(selectedDate, 1))}
        >
          <ChevronRight className="size-4" />
        </Button>
        {!isToday ? (
          <Button variant="outline" size="sm" onClick={() => navigateToDate(getOpsToday())}>
            Today
          </Button>
        ) : null}
        {isPastDate ? (
          <span className="text-sm text-muted-foreground">View only — past date</span>
        ) : null}
      </div>

      <div className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatTile key={stat.key} stat={stat} />
        ))}
      </div>

      <section className="mb-11">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
            {scheduleTitle}
          </h2>
          <FilterTabs
            value={filter}
            onChange={setFilter}
            options={[
              ["all", "All"],
              ["pickup", "Pickups"],
              ["box", "Empty boxes"],
              ["delivery", "Deliveries"],
            ]}
          />
        </div>

        {rows.length === 0 ? (
          <Card className="py-5">
            <CardContent className="text-center text-sm text-muted-foreground">
              {emptyStateMessage}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {rows.map((stop) => (
              <Card key={stop.stopKey} className="py-4">
                <CardContent className="flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="text-[15px] font-extrabold text-foreground">
                      {stop.time}
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <TypeBadge type={stop.type} />
                      <DispatchStatusBadge
                        status={stop.status}
                        variance={stop.pickupVariance}
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-[15px] font-bold text-foreground">
                        {stop.customer}
                      </span>
                      <span className="text-[12.5px] text-muted-foreground">
                        #{stop.orderId}
                      </span>
                    </div>
                    <p className="mt-1 text-[13.5px] leading-snug text-muted-foreground">
                      <span className="font-bold text-foreground">
                        {stop.university}
                      </span>
                      {" · "}
                      {stop.address}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[13.5px] font-semibold text-foreground">
                        {stop.boxes} {stop.boxes === 1 ? "box" : "boxes"}
                      </span>
                      <DriverBadge
                        stop={stop}
                        canMutate={canMutate}
                        pending={pending}
                        onAssign={setAssignStop}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canMutate &&
                      stop.type === "pickup" &&
                      stop.status !== "done" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          render={
                            <Link href={`/ops/schedule/${stop.id}/pickup`} />
                          }
                        >
                          <ScanLine className="size-3.5" />
                          Start pickup
                        </Button>
                      ) : null}
                      {canUpdateDelivery &&
                      stop.type === "box" &&
                      stop.status !== "done" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => handleBoxesDelivered(stop)}
                        >
                          <CircleCheck className="size-3.5" />
                          Boxes delivered
                        </Button>
                      ) : null}
                      {canUpdateDelivery &&
                      stop.type === "delivery" &&
                      stop.status === "scheduled" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => handleDeliveryProgress(stop, "out_for_delivery")}
                        >
                          <Truck className="size-3.5" />
                          Out for delivery
                        </Button>
                      ) : null}
                      {canUpdateDelivery &&
                      stop.type === "delivery" &&
                      stop.status !== "done" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => setDeliveredStop(stop)}
                        >
                          <CircleCheck className="size-3.5" />
                          Delivered
                        </Button>
                      ) : null}
                      {canMutate && stop.type !== "box" ? (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => setDeleteStop(stop)}
                          aria-label="Remove scheduled stop"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--danger-bg)] text-[var(--danger-fg)] transition-colors hover:brightness-95 disabled:opacity-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="grid items-start gap-7 xl:grid-cols-2">
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              Drivers on shift ({drivers.length})
            </h2>
            {canMutate ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateStaffOpen(true)}
                >
                  <Plus className="size-3.5" />
                  Add driver
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending || staffRoster.length === 0}
                  onClick={() => setAddShiftOpen(true)}
                >
                  <Plus className="size-3.5" />
                  Add to shift
                </Button>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-3">
            {drivers.length === 0 ? (
              <Card className="py-5">
                <CardContent className="text-sm text-muted-foreground">
                  No drivers on shift yet. Add staff from the roster.
                </CardContent>
              </Card>
            ) : (
              drivers.map((driver) => {
                const pct = driver.stops
                  ? Math.round((driver.done / driver.stops) * 100)
                  : 0
                return (
                  <Card key={driver.id} className="py-4">
                    <CardContent className="flex items-center gap-3.5">
                      <DriverAvatar name={driver.name === "—" ? driver.van : driver.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14.5px] font-bold whitespace-nowrap text-foreground">
                            {driver.van}
                          </span>
                          <DriverStatusBadge status={driver.status} />
                        </div>
                        <div className="mt-0.5 text-[12.5px] text-muted-foreground">
                          {driver.name === "—" ? "Unassigned" : driver.name}
                          {driver.stops > 0
                            ? ` · ${driver.done}/${driver.stops} stops`
                            : ""}
                        </div>
                        {driver.stops > 0 ? (
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        ) : null}
                      </div>
                      {canMutate ? (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => setRemoveDriver(driver)}
                          aria-label="Remove from shift"
                          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--danger-bg)] text-[var(--danger-fg)] transition-colors hover:brightness-95 disabled:opacity-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      ) : null}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
            Next few days
          </h2>
          <Card className="overflow-hidden py-0">
            {upcoming.map((day, index) => (
              <button
                key={day.date}
                type="button"
                onClick={() => navigateToDate(day.date)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3.5 px-5 py-4 text-left transition-colors hover:bg-muted/50",
                  index > 0 && "border-t border-border",
                  day.date === selectedDate && "bg-purple-soft/40"
                )}
              >
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-purple-soft text-primary">
                  <CalendarDays className="size-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-foreground">
                    {day.dateLabel}
                  </div>
                  <div className="text-[12.5px] text-muted-foreground">
                    {day.pickups} pickups · {day.deliveries} deliveries · {day.boxDrops} box
                    {day.boxDrops === 1 ? "drop-off" : "drop-offs"}
                  </div>
                </div>
                <span className="text-[13px] font-bold text-primary">
                  {day.boxes} boxes
                </span>
              </button>
            ))}
          </Card>

          <Card className="mt-3 border-primary bg-primary py-5 text-primary-foreground">
            <CardContent className="flex flex-col gap-2">
              <span className="text-[14.5px] font-extrabold">
                Move-out week is busy
              </span>
              <span className="text-[12.5px] leading-relaxed text-primary-foreground/80">
                {upcoming[0]
                  ? `${upcoming[0].boxes} boxes booked tomorrow. Consider scheduling a 4th van.`
                  : "Review upcoming volume and schedule extra vans if needed."}
              </span>
            </CardContent>
          </Card>
        </section>
      </div>

      <Modal
        open={!!assignStop}
        onClose={() => setAssignStop(null)}
        title={assignStop?.driver ? "Reassign driver" : "Assign driver"}
        subtitle={
          assignStop
            ? `#${assignStop.orderId} · ${assignStop.customer} · ${assignStop.time}`
            : undefined
        }
      >
        <div className="flex flex-col gap-2.5">
          {assignStop?.driver ? (
            <Button
              variant="outline"
              disabled={pending}
              onClick={handleUnassign}
              className="w-full"
            >
              Unassign driver
            </Button>
          ) : null}
          {assignableDrivers.length === 0 ? (
            <p className="py-2 text-center text-sm text-muted-foreground">
              {isToday
                ? "Add a driver to today's shift first."
                : "Add a driver to this day's shift first."}
            </p>
          ) : (
            assignableDrivers.map((driver) => {
              const isCurrent = driver.id === assignStop?.driverAssignmentId
              return (
                <button
                  key={driver.id}
                  type="button"
                  disabled={pending || isCurrent}
                  onClick={() => handleAssign(driver.id)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-2xl border-0 bg-card p-3.5 text-left shadow-brand",
                    isCurrent && "ring-2 ring-primary/30"
                  )}
                >
                  <DriverAvatar name={driver.name === "—" ? driver.van : driver.name} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-foreground">
                      {driver.van}
                      {isCurrent ? (
                        <span className="ml-2 text-[11px] font-bold text-primary">
                          Current
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[12.5px] text-muted-foreground">
                      {driver.name === "—" ? "Unassigned" : driver.name}
                      {driver.stops
                        ? ` · ${driver.stops - driver.done} stops left`
                        : " · available"}
                    </div>
                  </div>
                  <DriverStatusBadge status={driver.status} />
                </button>
              )
            })
          )}
        </div>
      </Modal>

      <Modal
        open={addShiftOpen}
        onClose={() => setAddShiftOpen(false)}
        title={isToday ? "Add to today's shift" : "Add to shift"}
        subtitle="Put a driver or mover on shift and give them a van."
      >
        <div className="flex flex-col gap-2.5">
          {staffRoster.length === 0 ? (
            <p className="py-2 text-center text-sm text-muted-foreground">
              Everyone&apos;s already on shift.
            </p>
          ) : (
            staffRoster.map((staff) => (
              <div
                key={staff.id}
                className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-brand"
              >
                <DriverAvatar name={staff.name} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-foreground">
                    {staff.name}
                  </div>
                  <div className="text-[12.5px] text-muted-foreground">
                    {staff.role}
                    {staff.phone ? ` · ${staff.phone}` : ""}
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={pending}
                  onClick={() => handleAddToShift(staff)}
                >
                  <Plus className="size-3.5" />
                  Add
                </Button>
              </div>
            ))
          )}
        </div>
      </Modal>

      <CreateStaffModal
        open={createStaffOpen}
        onClose={() => setCreateStaffOpen(false)}
        onCreated={refresh}
      />

      <CreateOrderModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleOrderCreated}
        defaultDate={selectedDate}
        viewDate={selectedDate}
      />

      <Modal
        open={!!deliveredStop}
        onClose={() => setDeliveredStop(null)}
        title="Mark as delivered?"
        width={420}
        footer={
          <div className="flex gap-2.5">
            <Button
              variant="outline"
              className="flex-1"
              disabled={pending}
              onClick={() => setDeliveredStop(null)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              disabled={pending}
              onClick={() => {
                if (deliveredStop) handleDeliveryProgress(deliveredStop, "delivered")
              }}
            >
              Mark delivered
            </Button>
          </div>
        }
      >
        {deliveredStop ? (
          <p className="text-[14.5px] leading-relaxed text-muted-foreground">
            Order #{deliveredStop.orderId} for <strong>{deliveredStop.customer}</strong>{" "}
            will move to the customer&apos;s past bookings. This doesn&apos;t stop their
            monthly billing.
          </p>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={!!deleteStop}
        onClose={() => setDeleteStop(null)}
        onConfirm={handleDeleteStop}
        title="Remove this stop?"
        description={
          deleteStop ? (
            <>
              The scheduled {deleteStop.type} for <strong>{deleteStop.customer}</strong>{" "}
              will be removed from the schedule. The order itself will stay in the system.
            </>
          ) : null
        }
        confirmLabel="Remove stop"
        pending={pending}
      />

      <ConfirmDialog
        open={!!removeDriver}
        onClose={() => setRemoveDriver(null)}
        onConfirm={handleRemoveFromShift}
        title="Remove from shift?"
        description={
          removeDriver ? (
            <>
              Remove{" "}
              <strong>
                {removeDriver.name === "—" ? removeDriver.van : removeDriver.name}
              </strong>{" "}
              ({removeDriver.van}) from this shift?
              {removeDriver.stops > 0 ? (
                <>
                  {" "}
                  {removeDriver.stops} assigned stop
                  {removeDriver.stops === 1 ? "" : "s"} will become unassigned.
                </>
              ) : null}
            </>
          ) : null
        }
        confirmLabel="Remove from shift"
        pending={pending}
      />
    </div>
  )
}
