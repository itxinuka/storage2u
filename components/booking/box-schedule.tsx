"use client"

import { useState } from "react"

import { StoreCalendar } from "@/components/booking/date-field"
import {
  addIsoDays,
  boxCountLabel,
  daysBetween,
  firstBoxDropDate,
  needsBoxDrop,
} from "@/lib/box-delivery"
import { formatTripDate } from "@/lib/booking-trip"

type BoxScheduleProps = {
  boxCount: number
  ownBoxes: boolean
  dropDate: string
  serviceDate: string
  serviceLabel: string
  sameAddressLabel: string
  sameAddress: string
  customAddress: string | null
  handBack: string
  onOwnBoxes: (own: boolean) => void
  onDropDate: (iso: string) => void
  onServiceDate: (iso: string) => void
  onCustomAddress: (value: string | null) => void
  isServiceDateDisabled?: (iso: string) => boolean
}

export function BoxSchedule({
  boxCount,
  ownBoxes,
  dropDate,
  serviceDate,
  serviceLabel,
  sameAddressLabel,
  sameAddress,
  customAddress,
  handBack,
  onOwnBoxes,
  onDropDate,
  onServiceDate,
  onCustomAddress,
  isServiceDateDisabled,
}: BoxScheduleProps) {
  const drops = needsBoxDrop(boxCount, ownBoxes)
  const [leg, setLeg] = useState<"drop" | "date">(drops ? "drop" : "date")
  const first = firstBoxDropDate()
  const tooSoon = drops && Boolean(serviceDate) && serviceDate <= first
  const onDrop = drops && leg === "drop"
  const gap = dropDate && serviceDate ? daysBetween(dropDate, serviceDate) : 0
  const say = tooSoon
    ? `${serviceLabel} on ${formatTripDate(serviceDate, true)} is too soon for us to get boxes to you first. Pick a later day, or use your own boxes.`
    : !dropDate
      ? "Choose the day your empty boxes arrive."
      : !serviceDate
        ? `Now choose your ${serviceLabel.toLowerCase()}.`
        : `You'll have ${gap} ${gap === 1 ? "day" : "days"} to pack.`

  if (boxCount <= 0) return null

  return (
    <div>
      <h2>Do you need boxes?</h2>
      <div className="opts opts-2">
        <button
          type="button"
          aria-pressed={!ownBoxes}
          onClick={() => {
            onOwnBoxes(false)
            setLeg("drop")
          }}
        >
          Yes, send me boxes
          <small>Free boxes and tape, brought to you</small>
        </button>
        <button
          type="button"
          aria-pressed={ownBoxes}
          onClick={() => onOwnBoxes(true)}
        >
          No, I have my own
          <small>We&apos;ll skip the box delivery</small>
        </button>
      </div>

      <h2>{drops ? "Pick your two days" : serviceLabel}</h2>
      <div className="bk-cal">
        {drops ? (
          <div className="legs" role="group" aria-label="Which day are you picking?">
            <button
              type="button"
              aria-pressed={leg === "drop"}
              onClick={() => setLeg("drop")}
            >
              <i>1</i>
              <span>
                <small>Boxes arrive</small>
                <b className={dropDate ? "" : "ph"}>
                  {dropDate ? formatTripDate(dropDate) : "Pick a day"}
                </b>
              </span>
            </button>
            <button
              type="button"
              aria-pressed={leg === "date"}
              onClick={() => setLeg("date")}
            >
              <i>2</i>
              <span>
                <small>{serviceLabel}</small>
                <b className={serviceDate ? "" : "ph"}>
                  {serviceDate ? formatTripDate(serviceDate) : "Pick a day"}
                </b>
              </span>
            </button>
          </div>
        ) : null}
        {drops ? (
          <StoreCalendar
            key={leg}
            value={onDrop ? dropDate || null : serviceDate || dropDate || null}
            start={dropDate || null}
            end={serviceDate || null}
            min={onDrop ? first : addIsoDays(dropDate || first, 1)}
            onPick={(iso) => {
              if (onDrop) {
                onDropDate(iso)
                if (!serviceDate || serviceDate <= iso) {
                  onServiceDate("")
                  setLeg("date")
                }
                return
              }
              onServiceDate(iso)
            }}
            isDisabled={
              onDrop
                ? undefined
                : (iso) =>
                    Boolean(isServiceDateDisabled?.(iso)) ||
                    Boolean(dropDate && iso <= dropDate)
            }
          />
        ) : (
          <StoreCalendar
            key="one"
            value={serviceDate || null}
            onPick={onServiceDate}
            isDisabled={isServiceDateDisabled}
          />
        )}
        {drops ? (
          <p className={`legs-say${tooSoon ? " is-bad" : ""}`} role="status">
            {say}
          </p>
        ) : null}
      </div>

      {drops ? (
        <>
          <h2>Where should the boxes go?</h2>
          <div className="opts opts-2">
            <button
              type="button"
              aria-pressed={customAddress === null}
              onClick={() => onCustomAddress(null)}
            >
              {sameAddressLabel}
              <small>{sameAddress || "Same as the pickup address"}</small>
            </button>
            <button
              type="button"
              aria-pressed={customAddress !== null}
              onClick={() => onCustomAddress(customAddress || "")}
            >
              Somewhere else
              <small>A friend&apos;s place, work, home</small>
            </button>
          </div>
          {customAddress !== null ? (
            <div className="form" style={{ marginTop: 14 }}>
              <div className="field full">
                <label htmlFor="bk-boxto">Address for the empty boxes</label>
                <input
                  id="bk-boxto"
                  autoComplete="off"
                  placeholder="Unit, street, town"
                  value={customAddress}
                  onChange={(event) => onCustomAddress(event.target.value)}
                />
              </div>
            </div>
          ) : null}
          <p className="bk-note">
            We&apos;ll bring {boxCountLabel(boxCount)} and tape. Not sure how
            many you need? Hand back any you don&apos;t use {handBack} and you
            won&apos;t pay for them.
          </p>
        </>
      ) : null}
    </div>
  )
}
