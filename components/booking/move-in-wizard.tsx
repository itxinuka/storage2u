"use client"

import { useAuth, useClerk, useUser } from "@clerk/nextjs"
import { ArrowRight, ChevronDown, ChevronLeft } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"

import {
  calculateMoveInQuote,
  createMoveInCheckout,
  submitMoveInQuoteRequest,
  verifyMoveInAddress,
  type MoveInQuoteResult,
} from "@/app/book/move-in-actions"
import { BookingShell } from "@/components/booking/booking-chrome"
import { BookingTicket } from "@/components/booking/booking-ticket"
import { CampusPicker } from "@/components/booking/campus-picker"
import { formatDisplayDate, formatMoney } from "@/components/booking/booking-form-parts"
import { ItemSelectionGrid } from "@/components/booking/item-selection-grid"
import { MoveInQuoteMap } from "@/components/booking/move-in-quote-map"
import { Button } from "@/components/ui/button"
import {
  type AddressFieldErrors,
  CANADIAN_PROVINCES,
  normalizePostalCode,
  validateAddressFields,
} from "@/lib/address-validation"
import {
  computeSelectionTotals,
  formatSelectionCounts,
  type SelectionMap,
} from "@/lib/booking-catalog"
import {
  getCampusesForUniversity,
  MOVE_IN_PROVINCE_LABELS,
  MOVE_IN_UNIVERSITIES,
} from "@/lib/move-in-campuses"
import { formatTripDate, loadTrip, tripFromSearchParams } from "@/lib/booking-trip"
import {
  campusFromMoveInUniversityId,
  isBookableMoveInUniversityId,
} from "@/lib/campuses"
import {
  BASE_FEE,
  EXTRA_ITEM_FEE,
  FREE_ZONE_KM,
  INCLUDED_BOXES,
  LARGE_BOX_CATALOG_ID,
  PER_KM_RATE,
  buildMoveInSummaryLines,
  computeMoveInPartialTotal,
} from "@/lib/move-in-pricing"
import type { HomeAddress } from "@/lib/mapbox"

const STEPS = ["Pickup", "Items", "Your quote", "Review"] as const

const MOVE_IN_DRAFT_KEY = "s2u-move-in-draft"

type MoveInFormState = {
  universityId: string
  campusId: string
  street: string
  city: string
  province: string
  postalCode: string
  moveInDate: string
  fullName: string
  phone: string
  email: string
  selection: SelectionMap
}

type MoveInWizardProps = {
  modeToggle: ReactNode
}

const BOOKABLE_MOVE_IN_UNIVERSITIES = MOVE_IN_UNIVERSITIES.filter((university) =>
  isBookableMoveInUniversityId(university.id)
)

function defaultFormState(): MoveInFormState {
  const firstUniversity = BOOKABLE_MOVE_IN_UNIVERSITIES[0]
  const campuses = getCampusesForUniversity(firstUniversity?.id ?? "")
  return {
    universityId: firstUniversity?.id ?? "",
    campusId: campuses[0]?.id ?? "",
    street: "",
    city: "",
    province: "",
    postalCode: "",
    moveInDate: "",
    fullName: "",
    phone: "",
    email: "",
    selection: { [LARGE_BOX_CATALOG_ID]: INCLUDED_BOXES },
  }
}

function MoveInTicket({
  selection,
  quote,
  step,
  campusShort,
  campusName,
  home,
  moveInDate,
}: {
  selection: SelectionMap
  quote: MoveInQuoteResult | null
  step: number
  campusShort: string
  campusName: string
  home: string
  moveInDate: string
}) {
  const lines = buildMoveInSummaryLines(selection)
  const partialTotal = computeMoveInPartialTotal(selection)
  const hasQuote =
    quote?.success === true && quote.overCap === false && step >= 2
  const displayTotal = hasQuote ? quote.total : partialTotal
  const ticketLines = lines.map((line) => ({
    label: `${line.qty} × ${line.name}`,
    value: line.chargeLabel,
  }))
  ticketLines.push({
    label: "Base fee",
    value: formatMoney(BASE_FEE * 100),
  })
  if (hasQuote) {
    ticketLines.push({
      label: "Distance",
      value: formatMoney(Math.round(quote.distanceCharge * 100)),
    })
  }

  return (
    <BookingTicket
      title="Your move-in"
      from="Home"
      to={campusShort || "?"}
      place={
        home.trim()
          ? `${home.trim()} to ${campusName || "your campus"}`
          : campusName || "No university picked yet"
      }
      lines={ticketLines}
      whenLines={
        moveInDate ? [{ label: "Move-in day", value: formatTripDate(moveInDate) }] : []
      }
      tally={formatSelectionCounts(selection)}
      total={formatMoney(displayTotal * 100)}
      centeredTotal
      totalSuffix={hasQuote ? "one-time" : "one-time, before distance"}
      foot="You pack your own boxes. Includes loading, transport and unloading."
    />
  )
}

export function MoveInWizard({ modeToggle }: MoveInWizardProps) {
  const { isSignedIn } = useAuth()
  const { user } = useUser()
  const { openSignIn } = useClerk()

  const [step, setStep] = useState(0)
  const [form, setForm] = useState<MoveInFormState>(defaultFormState)
  const [quote, setQuote] = useState<MoveInQuoteResult | null>(null)
  const [bookingId, setBookingId] = useState<string | null>(null)
  const [quoting, setQuoting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<AddressFieldErrors>({})
  const [addressVerifyError, setAddressVerifyError] = useState<string | null>(
    null
  )
  const [quoteRequestSent, setQuoteRequestSent] = useState(false)
  const [pendingCheckout, setPendingCheckout] = useState(false)
  const lastQuoteKeyRef = useRef<string | null>(null)

  const campuses = useMemo(
    () => getCampusesForUniversity(form.universityId),
    [form.universityId]
  )

  const totals = computeSelectionTotals(form.selection)

  const homeAddress: HomeAddress = useMemo(
    () => ({
      street: form.street,
      city: form.city,
      province: form.province,
      postalCode: form.postalCode,
    }),
    [form.street, form.city, form.province, form.postalCode]
  )

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const raw = sessionStorage.getItem(MOVE_IN_DRAFT_KEY)
      if (!raw) return
      const draft = JSON.parse(raw) as {
        step?: number
        form?: Partial<MoveInFormState>
      }
      // Never restore onto the quote/review steps — quote is not persisted.
      setStep(Math.min(Math.max(Number(draft.step) || 0, 0), 1))
      setForm((prev) => {
        const restoredSelection = draft.form?.selection ?? prev.selection
        const universityId = isBookableMoveInUniversityId(draft.form?.universityId ?? "")
          ? draft.form!.universityId!
          : prev.universityId
        return {
          ...prev,
          universityId,
          campusId: isBookableMoveInUniversityId(universityId)
            ? draft.form?.campusId || getCampusesForUniversity(universityId)[0]?.id || ""
            : prev.campusId,
          street: draft.form?.street ?? prev.street,
          city: draft.form?.city ?? prev.city,
          province: draft.form?.province ?? prev.province,
          postalCode: draft.form?.postalCode ?? prev.postalCode,
          moveInDate: draft.form?.moveInDate ?? prev.moveInDate,
          fullName: draft.form?.fullName ?? prev.fullName,
          phone: draft.form?.phone ?? prev.phone,
          email: draft.form?.email ?? prev.email,
          selection: restoredSelection,
        }
      })
    } catch {
      // ignore
    }

    const params = new URLSearchParams(window.location.search)
    const trip = tripFromSearchParams(params, loadTrip())
    const campus = campusFromMoveInUniversityId(trip.campus ?? "")
    setForm((prev) => {
      const universityId =
        campus?.moveInUniversityId && isBookableMoveInUniversityId(campus.moveInUniversityId)
          ? campus.moveInUniversityId
          : prev.universityId
      const nextCampuses = getCampusesForUniversity(universityId)
      const hasTripCounts = Object.values(trip.counts).some((qty) => qty > 0)
      const onlyStorageDefault =
        (trip.counts.large_box ?? 0) === 4 &&
        Object.entries(trip.counts).every(([id, qty]) => id === "large_box" || !qty)
      return {
        ...prev,
        universityId,
        campusId: nextCampuses.some((item) => item.id === prev.campusId)
          ? prev.campusId
          : nextCampuses[0]?.id ?? "",
        street: prev.street || trip.home,
        moveInDate: trip.date ?? prev.moveInDate,
        selection: hasTripCounts
          ? onlyStorageDefault && trip.mode !== "delivery"
            ? { [LARGE_BOX_CATALOG_ID]: INCLUDED_BOXES }
            : trip.counts
          : prev.selection,
      }
    })
    if (params.get("add") === "items") {
      setStep(1)
      window.setTimeout(() => {
        const target = document.getElementById("bk-items")
        target?.scrollIntoView({ block: "start" })
        target?.focus()
      }, 50)
    }
  }, [])

  useEffect(() => {
    sessionStorage.setItem(MOVE_IN_DRAFT_KEY, JSON.stringify({ step, form }))
  }, [step, form])

  useEffect(() => {
    if (!isSignedIn || !user) return
    const phone = user.primaryPhoneNumber?.phoneNumber
    const name =
      user.fullName ?? [user.firstName, user.lastName].filter(Boolean).join(" ")
    const email =
      user.primaryEmailAddress?.emailAddress ??
      user.emailAddresses[0]?.emailAddress ??
      ""
    setForm((prev) => ({
      ...prev,
      phone: prev.phone || phone || "",
      fullName: prev.fullName || name || "",
      email: prev.email || email,
    }))
  }, [isSignedIn, user])

  const canContinueStep0 =
    form.universityId &&
    form.campusId &&
    form.street.trim() &&
    form.city.trim() &&
    form.province.trim() &&
    form.postalCode.trim() &&
    form.moveInDate &&
    form.fullName.trim() &&
    form.phone.trim()

  const canContinueStep1 = totals.count > 0

  const quoteKey = useMemo(
    () =>
      JSON.stringify({
        universityId: form.universityId,
        campusId: form.campusId,
        homeAddress,
        moveInDate: form.moveInDate,
        selection: form.selection,
      }),
    [
      form.universityId,
      form.campusId,
      form.moveInDate,
      form.selection,
      homeAddress,
    ]
  )

  const fetchQuote = useCallback(async () => {
    setQuoting(true)
    setQuoteRequestSent(false)
    lastQuoteKeyRef.current = quoteKey
    try {
      const result = await calculateMoveInQuote({
        universityId: form.universityId,
        campusId: form.campusId,
        homeAddress,
        moveInDate: form.moveInDate,
        selection: form.selection,
        contactName: form.fullName,
        contactEmail: form.email,
        contactPhone: form.phone,
      })
      setQuote(result)
      if (result.success && !result.overCap) {
        setBookingId(result.bookingId)
      } else {
        setBookingId(null)
      }
      return result
    } catch {
      setQuote({
        success: false,
        error: "Something went wrong calculating your quote.",
        code: "validation",
      })
      setBookingId(null)
      return null
    } finally {
      setQuoting(false)
    }
  }, [form, homeAddress, quoteKey])

  useEffect(() => {
    if (step !== 2 || quoting) return
    if (lastQuoteKeyRef.current === quoteKey) return
    void fetchQuote()
  }, [step, quoting, quoteKey, fetchQuote])

  const retryQuote = () => {
    lastQuoteKeyRef.current = null
    setQuote(null)
    setBookingId(null)
    void fetchQuote()
  }

  const submitQuoteRequest = async () => {
    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim()) {
      toast.error("Name, email, and phone are required.")
      return
    }

    setSubmitting(true)
    try {
      const distanceKm =
        quote?.success === true && quote.overCap ? quote.distanceKm : null
      const result = await submitMoveInQuoteRequest({
        universityId: form.universityId,
        campusId: form.campusId,
        homeAddress,
        moveInDate: form.moveInDate,
        selection: form.selection,
        name: form.fullName,
        email: form.email,
        phone: form.phone,
        distanceKm,
      })
      if (!result.success) {
        toast.error(result.error)
        return
      }
      setQuoteRequestSent(true)
      toast.success("Quote request sent! We'll be in touch soon.")
    } finally {
      setSubmitting(false)
    }
  }

  const startCheckout = useCallback(async () => {
    if (!bookingId) {
      toast.error("No payable quote found. Go back and recalculate your quote.")
      return
    }

    setSubmitting(true)
    try {
      const checkout = await createMoveInCheckout(bookingId)
      if ("url" in checkout && checkout.url) {
        setPendingCheckout(false)
        sessionStorage.removeItem(MOVE_IN_DRAFT_KEY)
        window.location.href = checkout.url
        return
      }
      setPendingCheckout(false)
      if ("code" in checkout && checkout.code === "auth") {
        openSignIn({
          forceRedirectUrl: "/book?mode=delivery",
          fallbackRedirectUrl: "/book?mode=delivery",
        })
        return
      }
      if ("code" in checkout && checkout.code === "price_changed") {
        lastQuoteKeyRef.current = null
        setQuote(null)
        setBookingId(null)
        setStep(2)
        toast.error(
          checkout.error ||
            "Your move-in total changed. Review the updated price before paying."
        )
        return
      }
      toast.error(
        ("error" in checkout && checkout.error) ||
          "Could not start checkout. Please try again."
      )
    } finally {
      setSubmitting(false)
    }
  }, [bookingId, openSignIn])

  useEffect(() => {
    if (pendingCheckout && isSignedIn) {
      void startCheckout()
    }
  }, [pendingCheckout, isSignedIn, startCheckout])

  const handleNext = async () => {
    if (step === 0) {
      if (!canContinueStep0) {
        toast.error("Please complete all required fields.")
        return
      }

      const formatErrors = validateAddressFields(homeAddress)
      if (formatErrors) {
        setFieldErrors(formatErrors)
        setAddressVerifyError(null)
        toast.error("Please fix the highlighted address fields.")
        return
      }

      setFieldErrors({})
      setAddressVerifyError(null)
      setVerifying(true)
      try {
        const verified = await verifyMoveInAddress({
          street: form.street.trim(),
          city: form.city.trim(),
          province: form.province.trim().toUpperCase(),
          postalCode: normalizePostalCode(form.postalCode),
        })
        if (!verified.ok) {
          if (verified.fieldErrors) {
            setFieldErrors(verified.fieldErrors)
          }
          setAddressVerifyError(verified.error)
          toast.error(verified.error)
          return
        }
        setForm((prev) => ({
          ...prev,
          province: prev.province.trim().toUpperCase(),
          postalCode: normalizePostalCode(prev.postalCode),
        }))
        setStep(1)
      } finally {
        setVerifying(false)
      }
      return
    }

    if (step === 1) {
      if (!canContinueStep1) {
        toast.error("Add at least one box or item.")
        return
      }
      lastQuoteKeyRef.current = null
      setQuote(null)
      setBookingId(null)
      setStep(2)
      return
    }

    if (step === 2) {
      if (!quote?.success) {
        toast.error("We couldn't verify that address.")
        return
      }
      if (quote.overCap) {
        return
      }
      if (!isSignedIn) {
        setPendingCheckout(false)
        openSignIn({
          forceRedirectUrl: "/book?mode=delivery",
          fallbackRedirectUrl: "/book?mode=delivery",
        })
        toast.info("Sign in to review and pay")
        return
      }
      setStep(3)
      return
    }

    if (!isSignedIn) {
      setPendingCheckout(true)
      openSignIn({
        forceRedirectUrl: "/book?mode=delivery",
        fallbackRedirectUrl: "/book?mode=delivery",
      })
      return
    }

    void startCheckout()
  }

  const university = MOVE_IN_UNIVERSITIES.find((u) => u.id === form.universityId)
  const campus = campuses.find((c) => c.id === form.campusId)
  const addressLine = [form.street, form.city, form.province, form.postalCode]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ")

  const quoteBlocked =
    quote?.success === false && quote.code === "address"

  const canContinue =
    step === 0
      ? Boolean(canContinueStep0)
      : step === 1
        ? canContinueStep1
        : step === 2
          ? quote?.success === true &&
            !quote.overCap &&
            !quoteBlocked &&
            !quoting
          : Boolean(bookingId)

  const publicCampus = campusFromMoveInUniversityId(form.universityId)
  const heads: [string, string][] = [
    [
      "Where are we picking up?",
      "Tell us your home address and where you're moving to on campus.",
    ],
    [
      "What are we moving?",
      `$${BASE_FEE} covers transport of your first packed box. Each extra box and every other item is $${EXTRA_ITEM_FEE}. You supply and pack your own boxes.`,
    ],
    [
      "Your quote",
      "Driving distance from your home to campus determines the one-time fee.",
    ],
    ["Review and pay", "Confirm your move-in details before checkout."],
  ]
  const [title, sub] = heads[step] ?? heads[0]
  const goto = (next: number) => {
    setStep(next)
    window.scrollTo(0, 0)
  }

  return (
    <BookingShell
      title={title}
      sub={sub}
      steps={STEPS}
      step={step}
      onGoto={goto}
      ticket={
        <MoveInTicket
          selection={form.selection}
          quote={quote}
          step={step}
          campusShort={publicCampus?.short ?? "?"}
          campusName={university?.name ?? ""}
          home={form.street ? addressLine : ""}
          moveInDate={form.moveInDate}
        />
      }
      nav={
        <>
          {step > 0 ? (
            <Button variant="ghost" onClick={() => goto(step - 1)}>
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 3 && !(step === 2 && quote?.success === true && quote.overCap) ? (
            <Button
              onClick={() => void handleNext()}
              disabled={!canContinue || quoting || verifying}
            >
              {verifying
                ? "Checking address…"
                : quoting
                  ? "Calculating…"
                  : "Continue"}
              {!verifying && !quoting ? (
                <ArrowRight className="h-4 w-4" />
              ) : null}
            </Button>
          ) : step === 3 ? (
            <Button
              variant="secondary"
              onClick={() => void handleNext()}
              disabled={submitting || !bookingId}
            >
              {submitting ? "Redirecting…" : "Pay now"}
            </Button>
          ) : null}
        </>
      }
    >
      {step === 0 ? (
        <div>
          {modeToggle}
          <div className="form">
            <div className="field full">
              <label htmlFor="mi-campus">University</label>
              <CampusPicker
                id="mi-campus"
                value={publicCampus?.id ?? null}
                onChange={(id) => {
                  const nextCampus = campusFromMoveInUniversityId(id)
                  const universityId = nextCampus?.moveInUniversityId ?? ""
                  const nextCampuses = getCampusesForUniversity(universityId)
                  setForm((prev) => ({
                    ...prev,
                    universityId,
                    campusId: nextCampuses[0]?.id ?? "",
                  }))
                }}
              />
            </div>
            <div className="field full">
              <label htmlFor="mi-location">Campus / location</label>
              <span className="sel">
                <select
                  id="mi-location"
                  value={form.campusId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, campusId: e.target.value }))
                  }
                >
                  {campuses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={18} color="var(--text-muted)" />
              </span>
            </div>
            <div className="field full">
              <label htmlFor="mi-street">Street address</label>
              <input
                id="mi-street"
                value={form.street}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, street: undefined }))
                  setAddressVerifyError(null)
                  setForm((prev) => ({ ...prev, street: e.target.value }))
                }}
                placeholder="123 Main Street"
                autoComplete="street-address"
                aria-invalid={Boolean(fieldErrors.street)}
              />
              {fieldErrors.street ? (
                <span className="field-err" role="alert">
                  {fieldErrors.street}
                </span>
              ) : null}
            </div>
            <div className="field">
              <label htmlFor="mi-city">City</label>
              <input
                id="mi-city"
                value={form.city}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, city: undefined }))
                  setAddressVerifyError(null)
                  setForm((prev) => ({ ...prev, city: e.target.value }))
                }}
                autoComplete="address-level2"
                aria-invalid={Boolean(fieldErrors.city)}
              />
              {fieldErrors.city ? (
                <span className="field-err" role="alert">
                  {fieldErrors.city}
                </span>
              ) : null}
            </div>
            <div className="field">
              <label htmlFor="mi-province">Province</label>
              <span className="sel">
                <select
                  id="mi-province"
                  value={form.province}
                  onChange={(e) => {
                    setFieldErrors((prev) => ({
                      ...prev,
                      province: undefined,
                    }))
                    setAddressVerifyError(null)
                    setForm((prev) => ({
                      ...prev,
                      province: e.target.value,
                    }))
                  }}
                  aria-invalid={Boolean(fieldErrors.province)}
                >
                  <option value="">Select province</option>
                  {CANADIAN_PROVINCES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={18} color="var(--text-muted)" />
              </span>
              {fieldErrors.province ? (
                <span className="field-err" role="alert">
                  {fieldErrors.province}
                </span>
              ) : null}
            </div>
            <div className="field">
              <label htmlFor="mi-postal">Postal code</label>
              <input
                id="mi-postal"
                value={form.postalCode}
                onChange={(e) => {
                  setFieldErrors((prev) => ({
                    ...prev,
                    postalCode: undefined,
                  }))
                  setAddressVerifyError(null)
                  setForm((prev) => ({
                    ...prev,
                    postalCode: e.target.value,
                  }))
                }}
                onBlur={() =>
                  setForm((prev) => ({
                    ...prev,
                    postalCode: normalizePostalCode(prev.postalCode),
                  }))
                }
                placeholder="A1A 1A1"
                autoComplete="postal-code"
                aria-invalid={Boolean(fieldErrors.postalCode)}
              />
              {fieldErrors.postalCode ? (
                <span className="field-err" role="alert">
                  {fieldErrors.postalCode}
                </span>
              ) : null}
            </div>
            <div className="field">
              <label htmlFor="mi-date">Move-in date</label>
              <input
                id="mi-date"
                type="date"
                value={form.moveInDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, moveInDate: e.target.value }))
                }
              />
            </div>
            {addressVerifyError ? (
              <p className="field-err full" role="alert">
                {addressVerifyError}
              </p>
            ) : null}
            <div className="field">
              <label htmlFor="mi-name">Full name</label>
              <input
                id="mi-name"
                value={form.fullName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fullName: e.target.value }))
                }
                autoComplete="name"
              />
            </div>
            <div className="field">
              <label htmlFor="mi-phone">Phone</label>
              <input
                id="mi-phone"
                type="tel"
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                autoComplete="tel"
              />
            </div>
            <div className="field full">
              <label htmlFor="mi-email">Email</label>
              <input
                id="mi-email"
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                }
                autoComplete="email"
              />
            </div>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div>
          <ItemSelectionGrid
            selection={form.selection}
            pricingMode="move-in"
            showSupplies={false}
            onChange={(id, qty) =>
              setForm((prev) => ({
                ...prev,
                selection: {
                  ...prev.selection,
                  [id]: qty,
                },
              }))
            }
            note="Pack your own boxes. We'll collect what you list and deliver it to campus."
          />
        </div>
      ) : null}

      {step === 2 ? (
        <div>
          {quoting ? (
            <p>Calculating your quote…</p>
          ) : quote?.success === false && quote.code === "address" ? (
            <div>
              <p>
                <b>We couldn&apos;t verify that address</b>
              </p>
              <p className="bk-note">
                {quote.error} Go back and check your home address, or try again.
              </p>
              <Button variant="outline" onClick={retryQuote}>
                Try again
              </Button>
            </div>
          ) : quote?.success === true && quote.overCap ? (
            <div>
              <MoveInQuoteMap
                home={quote.home}
                campus={quote.campus}
                route={quote.route}
              />
              <p>
                <b>Custom quote required</b>
              </p>
              <p className="bk-note">
                {quote.overCapReason === "out_of_province" ? (
                  <>
                    We currently auto-book move-ins within{" "}
                    {MOVE_IN_PROVINCE_LABELS[quote.campusProvince]} only. Request
                    a custom quote and we&apos;ll get back to you.
                  </>
                ) : (
                  <>
                    Your home is about {quote.distanceKm.toFixed(0)} km from
                    campus — beyond our online booking limit. Request a custom
                    quote and we&apos;ll get back to you.
                  </>
                )}
              </p>
              {quoteRequestSent ? (
                <p>Request sent! We&apos;ll email you with a custom quote.</p>
              ) : (
                <Button
                  onClick={() => void submitQuoteRequest()}
                  disabled={submitting}
                >
                  Request a custom quote
                </Button>
              )}
            </div>
          ) : quote?.success === true && !quote.overCap ? (
            <div>
              <MoveInQuoteMap
                home={quote.home}
                campus={quote.campus}
                route={quote.route}
              />
              <dl className="review">
                <div>
                  <dt>Base fee</dt>
                  <dd>{formatMoney(BASE_FEE * 100)}</dd>
                </div>
                <div>
                  <dt>Included transport</dt>
                  <dd>
                    {totals.boxCount > 0
                      ? "First packed box"
                      : "No box in this move"}
                  </dd>
                </div>
                {quote.extraItemCount > 0 ? (
                  <div>
                    <dt>Extra items</dt>
                    <dd>
                      {quote.extraItemCount} × ${EXTRA_ITEM_FEE}
                      <small>{formatMoney(quote.itemCharge * 100)}</small>
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt>Distance</dt>
                  <dd>
                    {formatMoney(Math.round(quote.distanceCharge * 100))}
                    <small>
                      {quote.billableKm.toFixed(0)} km beyond {FREE_ZONE_KM} km
                      free zone × ${PER_KM_RATE.toFixed(2)}
                    </small>
                  </dd>
                </div>
                <div>
                  <dt>One-time total</dt>
                  <dd>
                    {formatMoney(quote.total * 100)}
                    <small>
                      {quote.distanceKm.toFixed(1)} km driving distance to campus
                    </small>
                  </dd>
                </div>
              </dl>
            </div>
          ) : quote?.success === false ? (
            <div>
              <p className="field-err">{quote.error}</p>
              <Button variant="outline" onClick={retryQuote}>
                Try again
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {step === 3 ? (
        <div>
          <dl className="review">
            <div>
              <dt>Items</dt>
              <dd>{formatSelectionCounts(form.selection)}</dd>
              <button type="button" className="linkish" onClick={() => goto(1)}>
                Edit
              </button>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>
                {form.fullName}
                <small>
                  {form.phone}
                  {form.email ? ` · ${form.email}` : ""}
                </small>
              </dd>
              <button type="button" className="linkish" onClick={() => goto(0)}>
                Edit
              </button>
            </div>
            <div>
              <dt>Campus</dt>
              <dd>
                {university?.name ?? ""}
                <small>{campus?.name}</small>
              </dd>
              <button type="button" className="linkish" onClick={() => goto(0)}>
                Edit
              </button>
            </div>
            <div>
              <dt>Pickup address</dt>
              <dd>{addressLine}</dd>
              <button type="button" className="linkish" onClick={() => goto(0)}>
                Edit
              </button>
            </div>
            <div>
              <dt>Move-in date</dt>
              <dd>{formatDisplayDate(form.moveInDate)}</dd>
              <button type="button" className="linkish" onClick={() => goto(0)}>
                Edit
              </button>
            </div>
          </dl>
          <div className="bk-pay">
            <p>
              You&apos;ll finish payment on Stripe&apos;s secure checkout. We
              never see or store your full card number.
            </p>
            {quote?.success === true && !quote.overCap ? (
              <p>
                One-time total: <b>{formatMoney(quote.total * 100)}</b>
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </BookingShell>
  )
}
