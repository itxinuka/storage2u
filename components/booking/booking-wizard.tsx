"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useAuth, useClerk, useUser } from "@clerk/nextjs"
import { ArrowRight, Check, ChevronDown, ChevronLeft, Plus } from "lucide-react"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { createBooking, createCheckoutSession } from "@/app/book/actions"
import { BookingShell } from "@/components/booking/booking-chrome"
import { BookingTicket } from "@/components/booking/booking-ticket"
import { BoxSchedule } from "@/components/booking/box-schedule"
import { CampusPicker } from "@/components/booking/campus-picker"
import { StoreCalendar } from "@/components/booking/date-field"
import { ItemSelectionGrid } from "@/components/booking/item-selection-grid"
import { Button } from "@/components/ui/button"
import {
  BOOKING_CATALOG,
  BOOKING_MODES,
  RESIDENCES,
  TIME_WINDOWS,
  computeSelectionTotals,
  formatSelectionCounts,
  type SelectionMap,
} from "@/lib/booking-catalog"
import {
  isDateFullyBlocked,
  isTimeWindowBlocked,
  isTimeWindowLabelBlocked,
  parseTimeWindowId,
  timeWindowLabel,
  type BookingBlock,
} from "@/lib/booking-availability"
import {
  needsBoxDrop,
  validateBoxDelivery,
} from "@/lib/box-delivery"
import {
  campusIdFromUniversityName,
  campusStorageName,
  formatTripDate,
  loadTrip,
  tripFromSearchParams,
} from "@/lib/booking-trip"
import {
  BOOKING_DRAFT_KEY,
  clearPendingCheckout,
  formFingerprint,
  readPendingCheckout,
  writePendingCheckout,
} from "@/lib/booking-checkout-state"
import {
  campusFromStorageUniversity,
  isBookableStorageUniversity,
} from "@/lib/campuses"
import {
  formatProtectionLimit,
  monthlyTotalWithProtection,
  PLUS_FEE_MONTHLY,
  PLUS_LIMIT,
  STANDARD_LIMIT,
} from "@/lib/protection-plan"

type BookingWizardProps = {
  bookingBlocks?: BookingBlock[]
  modeToggle?: ReactNode
}

type FormState = {
  selection: SelectionMap
  university: string
  residence: string
  address: string
  fullName: string
  phone: string
  scheduledDate: string
  timeWindow: string
  deliveryDate: string
  protectionPlan: boolean
  ownBoxes: boolean
  boxDeliveryDate: string
  boxDeliveryAddress: string | null
}

const defaultSelection: SelectionMap = { large_box: 0 }
const LAST_STEP = 3

type BookingDraft = {
  step: number
  form: FormState
}

function defaultFormState(): FormState {
  return {
    selection: { ...defaultSelection },
    university: "",
    residence: RESIDENCES[0],
    address: "",
    fullName: "",
    phone: "",
    scheduledDate: "",
    timeWindow: "Afternoon (12–4 PM)",
    deliveryDate: "",
    protectionPlan: false,
    ownBoxes: false,
    boxDeliveryDate: "",
    boxDeliveryAddress: null,
  }
}

function createDefaultDraft(): BookingDraft {
  return {
    step: 0,
    form: defaultFormState(),
  }
}

function checkoutFingerprint(form: FormState) {
  return formFingerprint({
    selection: Object.fromEntries(
      Object.entries(form.selection).sort(([left], [right]) =>
        left.localeCompare(right)
      )
    ),
    university: form.university,
    residence: form.residence,
    address: form.address,
    fullName: form.fullName,
    phone: form.phone,
    scheduledDate: form.scheduledDate,
    timeWindow: form.timeWindow,
    deliveryDate: form.deliveryDate,
    protectionPlan: form.protectionPlan,
    ownBoxes: form.ownBoxes,
    boxDeliveryDate: form.boxDeliveryDate,
    boxDeliveryAddress: form.boxDeliveryAddress,
  })
}

function readStoredBookingDraft(): BookingDraft {
  const fallback = createDefaultDraft()
  if (typeof window === "undefined") return fallback
  try {
    const raw = sessionStorage.getItem(BOOKING_DRAFT_KEY)
    if (!raw) return fallback
    const draft = JSON.parse(raw) as BookingDraft
    return {
      step: Math.min(Math.max(Number(draft.step) || 0, 0), LAST_STEP),
      form: {
        ...defaultFormState(),
        ...draft.form,
        university: isBookableStorageUniversity(draft.form?.university ?? "")
          ? draft.form!.university
          : "",
        selection: draft.form?.selection ?? defaultSelection,
      },
    }
  } catch {
    return fallback
  }
}

function formatDisplayDate(iso: string) {
  if (!iso) return ""
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })
}

export function BookingWizard({
  bookingBlocks = [],
  modeToggle = null,
}: BookingWizardProps) {
  const { isSignedIn } = useAuth()
  const { user } = useUser()
  const { openSignIn } = useClerk()
  const searchParams = useSearchParams()

  const defaultDraft = useMemo(() => createDefaultDraft(), [])
  const [step, setStep] = useState(defaultDraft.step)
  const [submitting, setSubmitting] = useState(false)
  const [pendingSubmit, setPendingSubmit] = useState(false)
  const [pendingStep, setPendingStep] = useState<number | null>(null)
  const [draftHydrated, setDraftHydrated] = useState(false)
  const [form, setForm] = useState<FormState>(defaultDraft.form)

  const M = BOOKING_MODES.pickup
  const totals = computeSelectionTotals(form.selection)
  const monthlyTotal = monthlyTotalWithProtection(totals.total, form.protectionPlan)
  const campus = campusFromStorageUniversity(form.university)
  const campusId = campusIdFromUniversityName(form.university)

  const updateSelection = (id: string, qty: number) => {
    setForm((prev) => ({
      ...prev,
      selection: { ...prev.selection, [id]: qty },
    }))
  }

  const redirectToCheckout = useCallback(
    async (bookingId: string) => {
      const checkout = await createCheckoutSession(bookingId)
      if ("url" in checkout && checkout.url) {
        setPendingSubmit(false)
        window.location.href = checkout.url
        return { ok: true as const }
      }

      if ("code" in checkout && checkout.code === "auth") {
        setPendingSubmit(true)
        openSignIn({
          forceRedirectUrl: "/book",
          fallbackRedirectUrl: "/book",
        })
        return { ok: true as const }
      }

      return {
        ok: false as const,
        error:
          ("error" in checkout && checkout.error) ||
          "Could not start checkout. Please refresh and try again.",
        retryable: "code" in checkout && checkout.code === "validation",
      }
    },
    [openSignIn]
  )

  const submitBooking = useCallback(async () => {
    setSubmitting(true)
    try {
      const pending = readPendingCheckout()
      if (pending && pending.fingerprint === checkoutFingerprint(form)) {
        const reused = await redirectToCheckout(pending.bookingId)
        if (reused.ok) return
        if (!reused.retryable) {
          setPendingSubmit(false)
          console.error("[booking] createCheckoutSession failed", reused)
          toast.error(reused.error)
          return
        }
        clearPendingCheckout()
      }

      const result = await createBooking({
        mode: "pickup",
        selection: form.selection,
        university: form.university,
        residence: form.residence,
        address: form.address,
        fullName: form.fullName,
        phone: form.phone,
        scheduledDate: form.scheduledDate,
        timeWindow: form.timeWindow,
        deliveryDate: form.deliveryDate || null,
        notes: null,
        protectionPlan: form.protectionPlan,
        ownBoxes: form.ownBoxes,
        boxDeliveryDate: form.boxDeliveryDate || null,
        boxDeliveryAddress: form.boxDeliveryAddress,
      })

      if (!result.success) {
        if (result.code === "auth") {
          setPendingSubmit(true)
          openSignIn({
            forceRedirectUrl: "/book",
            fallbackRedirectUrl: "/book",
          })
          return
        }
        setPendingSubmit(false)
        console.error("[booking] createBooking failed", result)
        toast.error(
          result.error ?? "Could not save your booking. Please try again."
        )
        return
      }

      writePendingCheckout(result.bookingId, checkoutFingerprint(form))
      const checkout = await redirectToCheckout(result.bookingId)
      if (checkout.ok) return

      setPendingSubmit(false)
      console.error("[booking] createCheckoutSession failed", checkout)
      toast.error(checkout.error)
    } catch (err) {
      setPendingSubmit(false)
      console.error("[booking] submitBooking threw", err)
      toast.error("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }, [form, openSignIn, redirectToCheckout])

  useEffect(() => {
    if (searchParams.get("checkout") === "cancelled") {
      toast.error("Payment cancelled. Your booking is saved — complete checkout when ready.")
      setStep(LAST_STEP)
    }
  }, [searchParams])

  useEffect(() => {
    const stored = readStoredBookingDraft()
    const trip = tripFromSearchParams(searchParams, loadTrip())
    const university =
      campusStorageName(trip.campus) ??
      (isBookableStorageUniversity(stored.form.university)
        ? stored.form.university
        : "")
    const hasTripCounts = Object.values(trip.counts).some((qty) => qty > 0)
    setStep(searchParams.get("add") === "items" ? 0 : stored.step)
    setForm({
      ...stored.form,
      university,
      scheduledDate: trip.date ?? stored.form.scheduledDate,
      deliveryDate: trip.back ?? stored.form.deliveryDate,
      selection: hasTripCounts ? { ...defaultSelection, ...trip.counts } : stored.form.selection,
      ownBoxes: trip.own || stored.form.ownBoxes,
      boxDeliveryDate: trip.drop ?? stored.form.boxDeliveryDate,
    })
    setDraftHydrated(true)
  }, [searchParams])

  useEffect(() => {
    if (!draftHydrated || searchParams.get("add") !== "items") return
    const target = document.getElementById("bk-items")
    target?.scrollIntoView({ block: "start" })
    target?.focus()
  }, [draftHydrated, searchParams])

  useEffect(() => {
    if (pendingSubmit && isSignedIn) {
      void submitBooking()
    }
  }, [pendingSubmit, isSignedIn, submitBooking])

  useEffect(() => {
    if (pendingStep !== null && isSignedIn) {
      setStep(pendingStep)
      setPendingStep(null)
    }
  }, [pendingStep, isSignedIn])

  useEffect(() => {
    if (!draftHydrated) return
    sessionStorage.setItem(
      BOOKING_DRAFT_KEY,
      JSON.stringify({ step, form } satisfies BookingDraft)
    )
  }, [draftHydrated, step, form])

  useEffect(() => {
    if (!isSignedIn || !user) return
    const phone = user.primaryPhoneNumber?.phoneNumber
    const name =
      user.fullName ??
      [user.firstName, user.lastName].filter(Boolean).join(" ")
    setForm((prev) => {
      let next = prev
      if (phone && !prev.phone.trim()) {
        next = { ...next, phone }
      }
      if (name && !prev.fullName.trim()) {
        next = { ...next, fullName: name }
      }
      return next
    })
  }, [isSignedIn, user])

  useEffect(() => {
    if (!form.scheduledDate) return
    if (isDateFullyBlocked(form.scheduledDate, bookingBlocks)) {
      setForm((prev) => ({ ...prev, scheduledDate: "", timeWindow: "" }))
      return
    }
    if (
      form.timeWindow &&
      isTimeWindowLabelBlocked(form.scheduledDate, form.timeWindow, bookingBlocks)
    ) {
      const firstAvailable = TIME_WINDOWS.find(
        (w) => !isTimeWindowBlocked(form.scheduledDate, w.id, bookingBlocks)
      )
      setForm((prev) => ({
        ...prev,
        timeWindow: firstAvailable ? timeWindowLabel(firstAvailable.id) : "",
      }))
    }
  }, [bookingBlocks, form.scheduledDate, form.timeWindow])

  const canContinue = useMemo(() => {
    if (step === 0) return totals.count > 0
    if (step === 1)
      return (
        isBookableStorageUniversity(form.university) &&
        form.address.trim().length > 0 &&
        form.fullName.trim().length > 0 &&
        form.phone.trim().length > 0
      )
    if (step === 2) {
      if (!form.scheduledDate || !form.timeWindow) return false
      if (isDateFullyBlocked(form.scheduledDate, bookingBlocks)) return false
      const windowId = parseTimeWindowId(form.timeWindow)
      if (!windowId) return false
      if (isTimeWindowBlocked(form.scheduledDate, windowId, bookingBlocks)) {
        return false
      }
      const boxes = validateBoxDelivery({
        boxCount: totals.boxCount,
        ownBoxes: form.ownBoxes,
        boxDeliveryDate: form.boxDeliveryDate,
        boxDeliveryAddress: form.boxDeliveryAddress,
        serviceDate: form.scheduledDate,
        defaultAddress: [form.address, form.residence].filter(Boolean).join(", "),
      })
      return boxes.ok
    }
    return true
  }, [step, totals.count, totals.boxCount, form, bookingBlocks])

  const goto = (next: number) => {
    setStep(next)
    window.scrollTo(0, 0)
  }

  const handleNext = () => {
    if (step < LAST_STEP) {
      if (!canContinue) {
        toast.error("Please complete the required fields.")
        return
      }
      const nextStep = step + 1
      if (nextStep === 3 && !isSignedIn) {
        setPendingStep(3)
        openSignIn({
          forceRedirectUrl: "/book",
          fallbackRedirectUrl: "/book",
        })
        toast.info("Sign in to review and confirm your booking")
        return
      }
      goto(nextStep)
      return
    }
    if (!isSignedIn) {
      setPendingSubmit(true)
      openSignIn({
        forceRedirectUrl: "/book",
        fallbackRedirectUrl: "/book",
      })
      toast.info("Sign in to review and confirm your booking")
      return
    }
    void submitBooking()
  }

  const selectionSummary = Object.entries(form.selection)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const entry = BOOKING_CATALOG.find((x) => x.id === id)
      return entry ? `${qty} ${entry.name.toLowerCase()}` : null
    })
    .filter(Boolean)
    .join(" · ")

  const heads: [string, string][] = [
    [M.s1Title, M.s1Sub],
    [M.s2Title, M.s2Sub],
    needsBoxDrop(totals.boxCount, form.ownBoxes)
      ? [M.dropTitle, M.dropSub]
      : [M.s3Title, M.s3Sub],
    ["Review your booking", M.reviewSub],
  ]
  const [title, sub] = heads[step] ?? heads[0]

  const ticketLines = BOOKING_CATALOG.flatMap((entry) => {
    const qty = form.selection[entry.id] ?? 0
    if (!qty) return []
    return [{ label: `${qty} × ${entry.name}`, value: `$${entry.price * qty}` }]
  })
  if (form.protectionPlan) {
    ticketLines.push({
      label: "Protection Plan",
      value: `$${PLUS_FEE_MONTHLY}`,
    })
  }

  const whenLines = []
  if (needsBoxDrop(totals.boxCount, form.ownBoxes) && form.boxDeliveryDate) {
    whenLines.push({
      label: "Empty boxes arrive",
      value: formatTripDate(form.boxDeliveryDate),
    })
  }
  if (form.scheduledDate) {
    whenLines.push({
      label: M.whenLabel,
      value: `${formatTripDate(form.scheduledDate)}, ${form.timeWindow.split(" ")[0]?.toLowerCase() ?? ""}`.trim(),
    })
  }
  if (form.deliveryDate) {
    whenLines.push({
      label: "Bring it back",
      value: formatTripDate(form.deliveryDate),
    })
  }

  const ticket = (
    <BookingTicket
      title={M.summaryTitle}
      from={campus?.short ?? "?"}
      to="2U"
      place={campus?.name ?? "No university picked yet"}
      lines={ticketLines}
      whenLines={whenLines}
      tally={formatSelectionCounts(form.selection)}
      total={`$${monthlyTotal}`}
      totalSuffix="a month"
      foot="Free pickup and delivery on campus."
    />
  )

  const nav = (
    <>
      {step > 0 ? (
        <Button variant="ghost" onClick={() => goto(step - 1)}>
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
      ) : (
        <span />
      )}
      {step < LAST_STEP ? (
        <Button onClick={handleNext} disabled={!canContinue}>
          Continue
          <ArrowRight className="h-4 w-4" />
        </Button>
      ) : (
        <Button variant="secondary" onClick={handleNext} disabled={submitting}>
          {submitting ? "Redirecting…" : M.payCta}
        </Button>
      )}
    </>
  )

  return (
    <BookingShell
      title={title}
      sub={sub}
      steps={M.steps}
      step={step}
      onGoto={goto}
      ticket={ticket}
      nav={nav}
    >
      {step === 0 ? (
        <div>
          {modeToggle}
          <ItemSelectionGrid
            selection={form.selection}
            onChange={updateSelection}
          />
        </div>
      ) : null}

      {step === 1 ? (
        <div className="form">
          <div className="field full">
            <label htmlFor="bk-campus">University</label>
            <CampusPicker
              id="bk-campus"
              value={campusId}
              onChange={(id) =>
                setForm((prev) => ({
                  ...prev,
                  university: campusStorageName(id) ?? prev.university,
                }))
              }
            />
          </div>
          <div className="field">
            <label htmlFor="bk-res">Residence type</label>
            <span className="sel">
              <select
                id="bk-res"
                value={form.residence}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, residence: e.target.value }))
                }
              >
                {RESIDENCES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} color="var(--text-muted)" />
            </span>
          </div>
          <div className="field">
            <label htmlFor="bk-tel">Phone number</label>
            <input
              id="bk-tel"
              type="tel"
              autoComplete="tel"
              placeholder="(709) 555-0148"
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: e.target.value }))
              }
            />
          </div>
          <div className="field full">
            <label htmlFor="bk-name">Full name</label>
            <input
              id="bk-name"
              autoComplete="name"
              placeholder="Alex Chen"
              value={form.fullName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, fullName: e.target.value }))
              }
            />
          </div>
          <div className="field full">
            <label htmlFor="bk-addr">{M.addrLabel}</label>
            <input
              id="bk-addr"
              autoComplete="street-address"
              placeholder="Room 412, 89 College St"
              value={form.address}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, address: e.target.value }))
              }
            />
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div>
          {totals.boxCount > 0 ? (
            <BoxSchedule
              boxCount={totals.boxCount}
              ownBoxes={form.ownBoxes}
              dropDate={form.boxDeliveryDate}
              serviceDate={form.scheduledDate}
              serviceLabel={M.serviceDay}
              sameAddressLabel={M.sameAddress}
              sameAddress={[form.address, form.residence].filter(Boolean).join(", ")}
              customAddress={form.boxDeliveryAddress}
              handBack={M.handBack}
              onOwnBoxes={(own) =>
                setForm((prev) => ({
                  ...prev,
                  ownBoxes: own,
                  boxDeliveryDate: own ? "" : prev.boxDeliveryDate,
                  boxDeliveryAddress: own ? null : prev.boxDeliveryAddress,
                }))
              }
              onDropDate={(iso) =>
                setForm((prev) => ({ ...prev, boxDeliveryDate: iso }))
              }
              onServiceDate={(iso) =>
                setForm((prev) => {
                  const next = { ...prev, scheduledDate: iso }
                  if (
                    iso &&
                    prev.timeWindow &&
                    isTimeWindowLabelBlocked(iso, prev.timeWindow, bookingBlocks)
                  ) {
                    const firstAvailable = TIME_WINDOWS.find(
                      (w) => !isTimeWindowBlocked(iso, w.id, bookingBlocks)
                    )
                    next.timeWindow = firstAvailable
                      ? timeWindowLabel(firstAvailable.id)
                      : ""
                  }
                  return next
                })
              }
              onCustomAddress={(value) =>
                setForm((prev) => ({ ...prev, boxDeliveryAddress: value }))
              }
              isServiceDateDisabled={(iso) =>
                isDateFullyBlocked(iso, bookingBlocks)
              }
            />
          ) : (
            <div className="bk-cal">
              <StoreCalendar
                value={form.scheduledDate || null}
                onPick={(iso) =>
                  setForm((prev) => {
                    const next = { ...prev, scheduledDate: iso }
                    if (
                      prev.timeWindow &&
                      isTimeWindowLabelBlocked(iso, prev.timeWindow, bookingBlocks)
                    ) {
                      const firstAvailable = TIME_WINDOWS.find(
                        (w) => !isTimeWindowBlocked(iso, w.id, bookingBlocks)
                      )
                      next.timeWindow = firstAvailable
                        ? timeWindowLabel(firstAvailable.id)
                        : ""
                    }
                    return next
                  })
                }
                isDisabled={(iso) => isDateFullyBlocked(iso, bookingBlocks)}
              />
            </div>
          )}
          <h2>{M.schedLabel}</h2>
          <div className="opts">
            {TIME_WINDOWS.map((window) => {
              const label = timeWindowLabel(window.id)
              const blocked =
                form.scheduledDate.length > 0 &&
                isTimeWindowBlocked(form.scheduledDate, window.id, bookingBlocks)
              return (
                <button
                  key={window.id}
                  type="button"
                  aria-pressed={form.timeWindow === label}
                  disabled={blocked}
                  onClick={() =>
                    setForm((prev) => ({ ...prev, timeWindow: label }))
                  }
                >
                  {window.label}
                  <small>{window.hours}</small>
                </button>
              )
            })}
          </div>
          {M.showPlanned ? (
            <div className="form" style={{ marginTop: 24 }}>
              <div className="field full">
                <label htmlFor="bk-back">Planned delivery (optional)</label>
                <input
                  id="bk-back"
                  type="date"
                  value={form.deliveryDate}
                  min={form.scheduledDate || undefined}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, deliveryDate: e.target.value }))
                  }
                />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {step === 3 ? (
        <div>
          <dl className="review">
            <div>
              <dt>{M.storeLabel}</dt>
              <dd>
                {formatSelectionCounts(form.selection)}
                <small>{selectionSummary}</small>
              </dd>
              <button type="button" className="linkish" onClick={() => goto(0)}>
                Edit
              </button>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>
                {form.fullName}
                <small>{form.phone}</small>
              </dd>
              <button type="button" className="linkish" onClick={() => goto(1)}>
                Edit
              </button>
            </div>
            <div>
              <dt>{M.whereLabel}</dt>
              <dd>
                {form.university}
                <small>
                  {[form.address, form.residence].filter(Boolean).join(", ")}
                </small>
              </dd>
              <button type="button" className="linkish" onClick={() => goto(1)}>
                Edit
              </button>
            </div>
            {needsBoxDrop(totals.boxCount, form.ownBoxes) ? (
              <div>
                <dt>Empty boxes</dt>
                <dd>
                  {formatDisplayDate(form.boxDeliveryDate)}
                  <small>
                    {totals.boxCount} large {totals.boxCount === 1 ? "box" : "boxes"} and
                    tape, free, to{" "}
                    {form.boxDeliveryAddress?.trim() ||
                      [form.address, form.residence].filter(Boolean).join(", ")}
                  </small>
                </dd>
                <button type="button" className="linkish" onClick={() => goto(2)}>
                  Edit
                </button>
              </div>
            ) : totals.boxCount > 0 ? (
              <div>
                <dt>Empty boxes</dt>
                <dd>
                  Using your own
                  <small>No box delivery</small>
                </dd>
                <button type="button" className="linkish" onClick={() => goto(2)}>
                  Edit
                </button>
              </div>
            ) : null}
            <div>
              <dt>{M.whenLabel}</dt>
              <dd>
                {formatDisplayDate(form.scheduledDate)}
                <small>{form.timeWindow}</small>
              </dd>
              <button type="button" className="linkish" onClick={() => goto(2)}>
                Edit
              </button>
            </div>
            {M.showPlanned ? (
              <div>
                <dt>Planned delivery</dt>
                <dd>
                  {form.deliveryDate
                    ? formatDisplayDate(form.deliveryDate)
                    : "Whenever you're ready"}
                  <small>Reschedule any time from your dashboard</small>
                </dd>
                <button type="button" className="linkish" onClick={() => goto(2)}>
                  Edit
                </button>
              </div>
            ) : null}
          </dl>
          <div className="bk-protect">
            <button
              type="button"
              aria-pressed={form.protectionPlan}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  protectionPlan: !prev.protectionPlan,
                }))
              }
            >
              <span className="bk-protect-plus" aria-hidden="true">
                <Plus size={18} strokeWidth={2.6} />
              </span>
              <span className="bk-protect-copy">
                <b>Add Protection Plan</b>
                <small>
                  {formatProtectionLimit(PLUS_FEE_MONTHLY)}/mo · cover up to{" "}
                  {formatProtectionLimit(PLUS_LIMIT)} per booking
                </small>
                <small>
                  Standard Protection ({formatProtectionLimit(STANDARD_LIMIT)}{" "}
                  included).{" "}
                  <Link
                    href="/terms#protection-plan"
                    className="font-semibold text-primary underline-offset-4 hover:underline"
                    onClick={(event) => event.stopPropagation()}
                  >
                    View terms
                  </Link>
                </small>
              </span>
              <span
                className="bk-protect-check"
                aria-hidden="true"
              >
                {form.protectionPlan ? <Check size={14} strokeWidth={3} /> : null}
              </span>
            </button>
          </div>
        </div>
      ) : null}
    </BookingShell>
  )
}
