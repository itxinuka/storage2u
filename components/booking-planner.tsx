"use client"

import { useRouter } from "next/navigation"
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Minus,
  Package,
  Plus,
  Truck,
} from "lucide-react"
import { useLayoutEffect, useRef, useState, type FormEvent } from "react"

import { CampusPicker } from "@/components/booking/campus-picker"
import { DateField } from "@/components/booking/date-field"
import { Button } from "@/components/ui/button"
import { BOOKING_BOXES } from "@/lib/booking-catalog"
import {
  saveTrip,
  tripBookHref,
  tripTotals,
  type BookingTrip,
} from "@/lib/booking-trip"
import type { CampusId } from "@/lib/campuses"
import {
  computeMoveInPartialTotal,
  INCLUDED_BOXES,
} from "@/lib/move-in-pricing"

type BookingPlannerProps = {
  trip: BookingTrip
  update: (patch: Partial<BookingTrip>) => void
}

export function BookingPlanner({ trip, update }: BookingPlannerProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const homeRef = useRef<HTMLTextAreaElement>(null)
  const delivery = trip.mode === "delivery"
  const totals = tripTotals(trip)

  useLayoutEffect(() => {
    const el = homeRef.current
    if (!el) return
    const fit = () => {
      el.style.height = "auto"
      el.style.height = `${el.scrollHeight}px`
    }
    fit()
    window.addEventListener("resize", fit)
    void document.fonts?.ready.then(fit)
    return () => window.removeEventListener("resize", fit)
  }, [trip.home, delivery])

  const persist = (next: BookingTrip) => {
    saveTrip(next)
    return next
  }

  const setCount = (id: string, n: number) => {
    setError("")
    update({ counts: { ...trip.counts, [id]: n } })
  }

  const switchMode = (mode: BookingTrip["mode"]) => {
    setError("")
    setOpen(false)
    const onlyBoxes = Object.entries(trip.counts).every(
      ([id, qty]) => id === "large_box" || !qty
    )
    const boxCount = trip.counts.large_box ?? 0
    if (mode === "delivery" && trip.mode !== "delivery" && onlyBoxes && boxCount === 4) {
      update({ mode, counts: { ...trip.counts, large_box: INCLUDED_BOXES } })
      return
    }
    if (mode === "pickup" && trip.mode !== "pickup" && onlyBoxes && boxCount === INCLUDED_BOXES) {
      update({ mode, counts: { ...trip.counts, large_box: 4 } })
      return
    }
    update({ mode })
  }

  const goBook = (addItems = false) => {
    const next = persist(trip)
    router.push(tripBookHref(next, { addItems }))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (delivery && !trip.home.trim()) {
      setError("Add your home address first.")
      homeRef.current?.focus()
      return
    }
    if (!trip.campus) {
      setError("Choose your university first.")
      setOpen(true)
      return
    }
    if (!totals.boxCount && !totals.itemCount) {
      setError("Add at least one box or item.")
      return
    }
    goBook(false)
  }

  const campusTile = (
    <CampusPicker
      key="campus"
      variant="tile"
      id="hero-campus"
      value={trip.campus}
      onChange={(id: CampusId) => {
        setError("")
        update({ campus: id })
      }}
      open={open}
      setOpen={setOpen}
      error={Boolean(error && !trip.campus && (!delivery || trip.home.trim()))}
      label={delivery ? "Deliver to" : "Pick up from"}
    />
  )

  const homeTile = (
    <label
      key="home"
      className={`tile tile-hub tile-home${error && !trip.home.trim() ? " has-error" : ""}`}
    >
      <span className="tile-label">We collect from your door</span>
      <span className="tile-chev" aria-hidden="true">
        <MapPin size={18} />
      </span>
      <textarea
        ref={homeRef}
        rows={1}
        maxLength={160}
        autoComplete="street-address"
        placeholder="Your home address"
        aria-label="Your home address"
        className={trip.home.length > 52 ? "xs" : trip.home.length > 26 ? "sm" : ""}
        value={trip.home}
        onChange={(event) => {
          setError("")
          update({ home: event.target.value.replace(/\n/g, " ") })
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            if (trip.home.trim() && !trip.campus) setOpen(true)
          }
        }}
      />
    </label>
  )

  const hubTile = (
    <div key="hub" className="tile tile-hub">
      <span className="tile-label">Stored at</span>
      <span className="tile-code">2U</span>
      <span className="tile-sub">Our secure warehouse</span>
    </div>
  )

  const storageTotal = totals.total
  const moveInTotal = computeMoveInPartialTotal(trip.counts)

  return (
    <form className="plan" id="book" onSubmit={submit} noValidate aria-label="Book storage">
      <div className="plan-top">
        <div className="seg" role="group" aria-label="What do you need?">
          <button
            type="button"
            aria-pressed={!delivery}
            onClick={() => switchMode("pickup")}
          >
            <Package size={18} />
            Store my stuff
          </button>
          <button
            type="button"
            aria-pressed={delivery}
            onClick={() => switchMode("delivery")}
          >
            <Truck size={18} />
            University move-in
          </button>
        </div>
      </div>

      <div className="plan-main">
        <div className={`route${delivery ? " is-move" : ""}`}>
          {delivery ? (
            <>
              {homeTile}
              {campusTile}
            </>
          ) : (
            <>
              {campusTile}
              {hubTile}
            </>
          )}
          <button
            type="button"
            className="swap"
            aria-label={
              delivery ? "Switch to storing my stuff" : "Switch to move-in delivery"
            }
            onClick={() => switchMode(delivery ? "pickup" : "delivery")}
          >
            <ArrowLeftRight size={22} />
          </button>
        </div>
        <div className="plan-fields">
          <DateField
            label={delivery ? "Move-in day" : "Pickup date"}
            value={trip.date}
            placeholder="Add a date"
            start={trip.date}
            end={trip.back}
            onChange={(date) =>
              update({
                date,
                back: trip.back && date && trip.back <= date ? null : trip.back,
              })
            }
          />
          {delivery ? (
            <div className="cell cell-note">
              <CheckCircle2 size={20} color="var(--brand-primary)" />
              <span className="cell-txt">
                <small>Delivery</small>
                <b>To your room</b>
              </span>
            </div>
          ) : (
            <DateField
              label="Bring it back"
              value={trip.back}
              placeholder="Decide later"
              min={trip.date}
              start={trip.date}
              end={trip.back}
              align="end"
              clearLabel="Decide later"
              onChange={(back) => update({ back })}
            />
          )}
          {BOOKING_BOXES.map((box) => (
            <div className="cell cell-count" key={box.id}>
              <span className="cell-txt">
                <small>
                  {delivery
                    ? "First transport included"
                    : `$${box.price} a month`}
                </small>
                <b>{box.name}</b>
              </span>
              <span className="stp">
                <button
                  type="button"
                  aria-label={`Remove one ${box.name.toLowerCase()}`}
                  disabled={(trip.counts[box.id] ?? 0) <= 0}
                  onClick={() => setCount(box.id, (trip.counts[box.id] ?? 0) - 1)}
                >
                  <Minus size={16} strokeWidth={2.75} />
                </button>
                <output aria-label={box.name}>{trip.counts[box.id] ?? 0}</output>
                <button
                  type="button"
                  aria-label={`Add one ${box.name.toLowerCase()}`}
                  disabled={(trip.counts[box.id] ?? 0) >= 40}
                  onClick={() => setCount(box.id, (trip.counts[box.id] ?? 0) + 1)}
                >
                  <Plus size={16} strokeWidth={2.75} />
                </button>
              </span>
            </div>
          ))}
          <button
            type="button"
            className="cell cell-btn cell-more"
            onClick={() => {
              persist(trip)
              router.push(tripBookHref(trip, { addItems: true }))
            }}
          >
            <span className="cell-txt">
              <small>Suitcase, bike, mattress</small>
              <b>
                {totals.itemCount
                  ? `Other items: ${totals.itemCount}`
                  : "Add other items"}
              </b>
            </span>
            <Plus size={20} color="var(--brand-primary)" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="plan-foot">
        <p className={`plan-msg${error ? " is-error" : ""}`} role={error ? "alert" : undefined}>
          {error}
        </p>
        <p className="plan-price" aria-live="polite">
          <b>${delivery ? moveInTotal : storageTotal}</b>
          <span>{delivery ? "one-time, before distance" : "/month"}</span>
        </p>
        <Button type="submit" size="lg" variant="secondary">
          {delivery ? "Book a delivery" : "Book a pickup"}
          <ArrowRight size={18} />
        </Button>
      </div>
    </form>
  )
}
