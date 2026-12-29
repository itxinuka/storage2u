"use client"

import { useUser, useReverification } from "@clerk/nextjs"
import { isClerkAPIResponseError } from "@clerk/nextjs/errors"
import type { EmailAddressResource } from "@clerk/nextjs/types"
import {
  Bell,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"
import { toast } from "sonner"

import {
  syncVerifiedAccountEmail,
  updateAccountProfile,
} from "@/app/dashboard/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  validateAccountEmail,
  validateAccountName,
  validateAccountPhone,
} from "@/lib/account-profile"
import type { AccountAddress, ProfileRow } from "@/lib/dashboard-data"

type AccountViewProps = {
  profile: ProfileRow | null
  defaultAddress: AccountAddress | null
  bookingCount: number
}

function InfoRow({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof User
  label: string
  value: string
  sub?: string
}) {
  return (
    <div className="flex items-start gap-3.5 border-b border-border py-4 last:border-b-0">
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-soft text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="mt-0.5 text-sm font-semibold text-foreground">{value}</p>
        {sub ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
      </div>
    </div>
  )
}

function formatMemberSince(createdAt: string | null | undefined): string {
  if (!createdAt) return "—"
  return new Date(createdAt).toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
  })
}

function clerkErrorMessage(error: unknown, fallback: string): string {
  if (isClerkAPIResponseError(error)) {
    return error.errors[0]?.longMessage ?? error.errors[0]?.message ?? fallback
  }
  return error instanceof Error ? error.message : fallback
}

export function AccountView({ profile, defaultAddress, bookingCount }: AccountViewProps) {
  const { user } = useUser()
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [pending, startTransition] = useTransition()
  const [emailPending, startEmailTransition] = useTransition()

  const currentName =
    profile?.full_name ??
    user?.fullName ??
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ??
    "Student"
  const currentEmail =
    user?.primaryEmailAddress?.emailAddress ??
    profile?.email ??
    user?.emailAddresses[0]?.emailAddress ??
    "—"
  const currentPhone = profile?.phone ?? defaultAddress?.phone ?? ""
  const university =
    profile?.university ?? defaultAddress?.university ?? "Not set — book a pickup to add yours"
  const memberSince = formatMemberSince(profile?.created_at)

  const addressLine = defaultAddress?.address ?? "No address on file yet"
  const residence = defaultAddress?.residence

  const [fullName, setFullName] = useState(currentName === "Student" ? "" : currentName)
  const [phone, setPhone] = useState(currentPhone)
  const [nameError, setNameError] = useState<string | null>(null)
  const [phoneError, setPhoneError] = useState<string | null>(null)

  const [changingEmail, setChangingEmail] = useState(false)
  const [nextEmail, setNextEmail] = useState("")
  const [emailCode, setEmailCode] = useState("")
  const [emailError, setEmailError] = useState<string | null>(null)
  const [pendingEmail, setPendingEmail] = useState<EmailAddressResource | null>(null)
  const [syncFailed, setSyncFailed] = useState(false)

  const createEmailAddress = useReverification((email: string) =>
    user?.createEmailAddress({ email })
  )

  const pendingUnverified = useMemo(() => {
    return (
      user?.emailAddresses.find(
        (address) =>
          address.id !== user.primaryEmailAddressId &&
          address.verification?.status !== "verified"
      ) ?? null
    )
  }, [user])

  const resetDetails = () => {
    setFullName(currentName === "Student" ? "" : currentName)
    setPhone(currentPhone)
    setNameError(null)
    setPhoneError(null)
    setEditing(false)
  }

  const handleSaveDetails = () => {
    const nextNameError = validateAccountName(fullName)
    const nextPhoneError = validateAccountPhone(phone)
    setNameError(nextNameError)
    setPhoneError(nextPhoneError)
    if (nextNameError || nextPhoneError) return

    startTransition(async () => {
      const result = await updateAccountProfile({ fullName, phone })
      if (!result.success) {
        toast.error(result.error)
        return
      }
      await user?.reload()
      toast.success("Account details saved.")
      setEditing(false)
      router.refresh()
    })
  }

  const finishEmailSync = async () => {
    const result = await syncVerifiedAccountEmail()
    if (!result.success) {
      setSyncFailed(true)
      setEmailError(result.error)
      toast.error(result.error)
      return false
    }
    setSyncFailed(false)
    setChangingEmail(false)
    setPendingEmail(null)
    setNextEmail("")
    setEmailCode("")
    setEmailError(null)
    toast.success("Email updated.")
    router.refresh()
    return true
  }

  const startEmailChange = () => {
    const error = validateAccountEmail(nextEmail)
    if (error) {
      setEmailError(error)
      return
    }
    if (nextEmail.trim().toLowerCase() === currentEmail.toLowerCase()) {
      setEmailError("That's already your sign-in email.")
      return
    }

    startEmailTransition(async () => {
      try {
        if (!user) return
        const trimmed = nextEmail.trim()
        const existing = user.emailAddresses.find(
          (address) => address.emailAddress.toLowerCase() === trimmed.toLowerCase()
        )

        if (existing?.verification?.status === "verified") {
          await user.update({ primaryEmailAddressId: existing.id })
          await user.reload()
          await finishEmailSync()
          return
        }

        const created = existing ?? (await createEmailAddress(trimmed))
        if (!created) {
          setEmailError("Could not start email verification.")
          return
        }
        await created.prepareVerification({ strategy: "email_code" })
        setPendingEmail(created)
        setEmailError(null)
        toast.success("Check your inbox for a verification code.")
      } catch (error) {
        setEmailError(clerkErrorMessage(error, "Could not start email verification."))
      }
    })
  }

  const verifyEmailCode = () => {
    if (!pendingEmail) return
    if (!emailCode.trim()) {
      setEmailError("Enter the verification code.")
      return
    }

    startEmailTransition(async () => {
      try {
        const attempt = await pendingEmail.attemptVerification({
          code: emailCode.trim(),
        })
        if (attempt.verification.status !== "verified") {
          setEmailError("That code didn't work. Try again.")
          return
        }
        await user?.update({ primaryEmailAddressId: pendingEmail.id })
        await user?.reload()
        await finishEmailSync()
      } catch (error) {
        setEmailError(clerkErrorMessage(error, "Could not verify that code."))
      }
    })
  }

  return (
    <>
      <header className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Account</h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Your contact details and campus info for pickups and deliveries.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="gap-0 rounded-3xl border-0 py-0 shadow-brand">
          <CardContent className="p-0 px-5">
            {editing ? (
              <div className="space-y-4 border-b border-border py-4">
                <div>
                  <label htmlFor="account-name" className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    Full name
                  </label>
                  <Input
                    id="account-name"
                    className="mt-1.5 h-11 rounded-2xl"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    autoComplete="name"
                    aria-invalid={Boolean(nameError)}
                  />
                  {nameError ? (
                    <p className="mt-1 text-xs font-semibold text-destructive">{nameError}</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="account-phone" className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    Phone
                  </label>
                  <Input
                    id="account-phone"
                    className="mt-1.5 h-11 rounded-2xl"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    autoComplete="tel"
                    placeholder="(709) 555-0148"
                    aria-invalid={Boolean(phoneError)}
                  />
                  {phoneError ? (
                    <p className="mt-1 text-xs font-semibold text-destructive">{phoneError}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={pending} onClick={handleSaveDetails}>
                    {pending ? "Saving…" : "Save"}
                  </Button>
                  <Button size="sm" variant="outline" disabled={pending} onClick={resetDetails}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <InfoRow icon={User} label="Full name" value={currentName} />
                <InfoRow
                  icon={Phone}
                  label="Phone"
                  value={currentPhone || "Not on file"}
                />
                <div className="border-b border-border py-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFullName(currentName === "Student" ? "" : currentName)
                      setPhone(currentPhone)
                      setNameError(null)
                      setPhoneError(null)
                      setEditing(true)
                    }}
                  >
                    Edit name and phone
                  </Button>
                </div>
              </>
            )}

            <div className="border-b border-border py-4">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-soft text-primary">
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    Email
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">{currentEmail}</p>
                  {syncFailed ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Your new email is verified, but we still need to finish saving it.
                    </p>
                  ) : null}
                  {pendingUnverified && !changingEmail ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Verification is still pending for {pendingUnverified.emailAddress}.
                    </p>
                  ) : null}

                  {changingEmail ? (
                    <div className="mt-3 space-y-3">
                      {pendingEmail ? (
                        <>
                          <p className="text-xs text-muted-foreground">
                            Enter the code sent to {pendingEmail.emailAddress}.
                          </p>
                          <Input
                            id="account-email-code"
                            className="h-11 rounded-2xl"
                            value={emailCode}
                            onChange={(event) => setEmailCode(event.target.value)}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="123456"
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" disabled={emailPending} onClick={verifyEmailCode}>
                              {emailPending ? "Verifying…" : "Verify email"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={emailPending}
                              onClick={() => {
                                setPendingEmail(null)
                                setEmailCode("")
                                setEmailError(null)
                              }}
                            >
                              Back
                            </Button>
                          </div>
                        </>
                      ) : (
                        <>
                          <Input
                            id="account-email"
                            className="h-11 rounded-2xl"
                            type="email"
                            value={nextEmail}
                            onChange={(event) => setNextEmail(event.target.value)}
                            autoComplete="email"
                            placeholder="you@example.com"
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" disabled={emailPending} onClick={startEmailChange}>
                              {emailPending ? "Sending…" : "Send verification code"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={emailPending}
                              onClick={() => {
                                setChangingEmail(false)
                                setNextEmail("")
                                setEmailError(null)
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </>
                      )}
                      {emailError ? (
                        <p className="text-xs font-semibold text-destructive">{emailError}</p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setChangingEmail(true)
                          setNextEmail(pendingUnverified?.emailAddress ?? "")
                          setEmailError(null)
                        }}
                      >
                        Change email
                      </Button>
                      {syncFailed ? (
                        <Button
                          size="sm"
                          disabled={emailPending}
                          onClick={() =>
                            startEmailTransition(async () => {
                              await finishEmailSync()
                            })
                          }
                        >
                          Retry save
                        </Button>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <InfoRow icon={GraduationCap} label="University" value={university} />
            <InfoRow
              icon={MapPin}
              label="Default delivery address"
              value={addressLine}
              sub={residence ? `Residence: ${residence}` : undefined}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="gap-0 rounded-3xl border-0 bg-primary py-0 text-primary-foreground shadow-brand">
            <CardContent className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-primary-foreground/70">
                Your account
              </p>
              <p className="mt-2 text-2xl font-extrabold">{bookingCount}</p>
              <p className="text-sm text-primary-foreground/75">
                {bookingCount === 1 ? "booking" : "bookings"} with Storage2U
              </p>
              <p className="mt-3 text-xs text-primary-foreground/70">
                Member since {memberSince}
              </p>
            </CardContent>
          </Card>

          <Card className="gap-0 rounded-3xl border-0 py-0 shadow-brand">
            <CardContent className="p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" />
                  <p className="text-sm font-bold text-foreground">Notifications</p>
                </div>
                <Badge variant="outline" className="rounded-full border-transparent bg-muted font-bold">
                  Coming soon
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Delivery updates and pickup reminders are sent by text and email for now.
                In-app notification preferences will be available here soon.
              </p>
            </CardContent>
          </Card>

          <Card className="gap-0 rounded-3xl border-0 py-0 shadow-brand">
            <CardContent className="p-5">
              <p className="text-sm font-bold text-foreground">Need help with your account?</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                You can update your name, phone, and sign-in email here. Campus and
                delivery address still come from your latest booking. For anything else,
                contact{" "}
                <a href="mailto:hello@storage2u.ca" className="font-semibold text-primary">
                  hello@storage2u.ca
                </a>
                .
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
