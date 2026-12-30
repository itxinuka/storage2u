"use client"

import { useEffect, useId, useRef, useState, useTransition } from "react"
import { toast } from "sonner"

import { requestDelivery } from "@/app/dashboard/actions"
import { StoreCalendar } from "@/components/booking/date-field"
import { Button } from "@/components/ui/button"
import {
  isDateFullyBlocked,
  isTimeWindowBlocked,
  isTimeWindowLabelBlocked,
  timeWindowLabel,
  type BookingBlock,
} from "@/lib/booking-availability"
import { TIME_WINDOWS } from "@/lib/booking-catalog"
import { formatTripDate } from "@/lib/booking-trip"
import {
  DELIVERY_LEAD_DAYS,
  firstDeliveryDate,
  validateDeliveryRequest,
} from "@/lib/delivery-request"

type DeliveryRequestFormProps = {
  bookingId: string
  pickupAddress: string
  bookingBlocks: BookingBlock[]
  onClose: () => void
}

export function DeliveryRequestForm({
  bookingId,
  pickupAddress,
  bookingBlocks,
  onClose,
}: DeliveryRequestFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [date, setDate] = useState("")
  const [timeWindow, setTimeWindow] = useState("")
  const [address, setAddress] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const pickDate = (iso: string) => {
    setDate(iso)
    if (timeWindow && isTimeWindowLabelBlocked(iso, timeWindow, bookingBlocks)) {
      setTimeWindow("")
    }
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (pending) return

    const checked = validateDeliveryRequest(
      { date, timeWindow, address },
      bookingBlocks
    )
    if (!checked.ok) {
      setError(checked.error)
      return
    }

    setError(null)
    startTransition(async () => {
      try {
        const result = await requestDelivery({ bookingId, ...checked.details })
        if (!result.success) {
          setError(result.error)
          return
        }
        toast.success(
          `Delivery requested for ${formatTripDate(checked.details.date)}, ${checked.details.timeWindow}.`
        )
        dialogRef.current?.close()
      } catch {
        setError("Could not request delivery. Try again.")
      }
    })
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet dlv"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <h2 id={`${id}-title`}>Request a delivery</h2>
        <p>
          {`We need at least ${DELIVERY_LEAD_DAYS} days' notice to bring your things back.`}
        </p>

        <h3>Delivery day</h3>
        <StoreCalendar
          value={date || null}
          min={firstDeliveryDate()}
          onPick={pickDate}
          isDisabled={(iso) => isDateFullyBlocked(iso, bookingBlocks)}
        />

        <h3>Time window</h3>
        <div className="opts" role="group" aria-label="Time window">
          {TIME_WINDOWS.map((window) => {
            const label = timeWindowLabel(window.id)
            return (
              <button
                key={window.id}
                type="button"
                aria-pressed={timeWindow === label}
                disabled={
                  date !== "" &&
                  isTimeWindowBlocked(date, window.id, bookingBlocks)
                }
                onClick={() => setTimeWindow(label)}
              >
                {window.label}
                <small>{window.hours}</small>
              </button>
            )
          })}
        </div>

        <div className="form">
          <div className="field full">
            <label htmlFor={`${id}-address`}>Delivery address</label>
            <input
              id={`${id}-address`}
              autoComplete="street-address"
              placeholder="Unit, street, town"
              maxLength={300}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
            <button
              type="button"
              className="linkish"
              onClick={() => setAddress(pickupAddress)}
            >
              Use my pickup address
            </button>
          </div>
        </div>

        {error ? (
          <p className="field-err" role="alert">
            {error}
          </p>
        ) : null}

        <div className="dlv-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Requesting…" : "Request delivery"}
          </Button>
        </div>
      </form>
    </dialog>
  )
}
