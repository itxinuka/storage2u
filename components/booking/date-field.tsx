"use client"

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import {
  formatTripDate,
  parseIsoDate,
  todayIso,
} from "@/lib/booking-trip"

type DateFieldProps = {
  label: string
  value: string | null
  placeholder: string
  min?: string | null
  start?: string | null
  end?: string | null
  onChange: (value: string | null) => void
  clearLabel?: string
  align?: "end"
}

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close()
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      close()
      ref.current?.querySelector<HTMLElement>("[data-trigger]")?.focus()
    }
    document.addEventListener("pointerdown", down)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", down)
      document.removeEventListener("keydown", key)
    }
  }, [open, close])
  return ref
}

export function StoreCalendar({
  value,
  start,
  end,
  min,
  onPick,
  isDisabled,
}: {
  value: string | null
  start?: string | null
  end?: string | null
  min?: string | null
  onPick: (value: string) => void
  isDisabled?: (iso: string) => boolean
}) {
  const today = todayIso()
  const floor = min && min > today ? min : today
  const base = parseIsoDate(value || start || floor)
  const [month, setMonth] = useState(
    () => new Date(base.getFullYear(), base.getMonth(), 1)
  )
  const first = month.getDay()
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const monthIso = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`
  const atFloor = monthIso <= `${floor.slice(0, 8)}01`

  return (
    <div className="cal">
      <div className="cal-head">
        <button
          type="button"
          aria-label="Previous month"
          disabled={atFloor}
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
          }
        >
          <ChevronLeft size={18} />
        </button>
        <strong aria-live="polite">
          {month.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}
        </strong>
        <button
          type="button"
          aria-label="Next month"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
          }
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="cal-grid">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
          <span key={day} className="cal-dow">
            {day}
          </span>
        ))}
        {Array.from({ length: days }).map((_, index) => {
          const iso = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`
          const on = iso === start || iso === end || iso === value
          const mid = Boolean(start && end && iso > start && iso < end)
          const disabled = iso < floor || Boolean(isDisabled?.(iso))
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              aria-pressed={on}
              aria-label={formatTripDate(iso, true)}
              className={`cal-day${on ? " on" : ""}${mid ? " mid" : ""}`}
              style={index === 0 ? { gridColumnStart: first + 1 } : undefined}
              onClick={() => onPick(iso)}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function DateField({
  label,
  value,
  placeholder,
  min,
  start,
  end,
  onChange,
  clearLabel,
  align,
}: DateFieldProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const ref = useDismiss(open, close)
  const [up, setUp] = useState(false)

  useLayoutEffect(() => {
    const trigger = open ? ref.current?.querySelector("[data-trigger]") : null
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const need = clearLabel ? 480 : 425
    setUp(window.innerHeight - rect.bottom < need && rect.top - 76 > need)
  }, [open, clearLabel, ref])

  const pick = (next: string | null) => {
    onChange(next)
    setOpen(false)
    ref.current?.querySelector<HTMLElement>("[data-trigger]")?.focus({
      preventScroll: true,
    })
  }

  return (
    <div
      className={`df${open ? " is-open" : ""}${align === "end" ? " df-end" : ""}`}
      ref={ref}
    >
      <button
        type="button"
        data-trigger
        className="cell cell-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <CalendarDays size={20} color="var(--brand-primary)" />
        <span className="cell-txt">
          <small>{label}</small>
          <b className={value ? "" : "ph"}>{value ? formatTripDate(value) : placeholder}</b>
        </span>
      </button>
      {open ? (
        <div className={`pop df-pop${up ? " up" : ""}`} role="dialog" aria-label={label}>
          <StoreCalendar
            value={value}
            start={start}
            end={end}
            min={min}
            onPick={(next) => pick(next)}
          />
          {clearLabel ? (
            <button type="button" className="df-clear" onClick={() => pick(null)}>
              {clearLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
