"use client"

import { useState, useTransition } from "react"
import { Check, Mail } from "lucide-react"

import { joinBookingReopenList } from "@/app/book/reopen-actions"
import { Footer } from "@/components/footer"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export function BookingPaused() {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState(false)
  const [alreadyJoined, setAlreadyJoined] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await joinBookingReopenList(email)
      if (!result.success) {
        setError(result.error)
        return
      }
      setAlreadyJoined(Boolean(result.alreadyJoined))
      setDone(true)
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <Card className="w-full max-w-lg gap-0 border-0 py-0 shadow-brand">
          <CardContent className="p-8 sm:p-10">
            {done ? (
              <div className="text-center">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-accent shadow-brand">
                  <Check className="h-7 w-7 text-accent-foreground" strokeWidth={3} />
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                  {alreadyJoined ? "You're already on the list" : "You're on the list"}
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                  {alreadyJoined
                    ? "We'll email you at that address when booking opens again."
                    : "We'll email you when booking is back in a few weeks."}
                </p>
              </div>
            ) : (
              <>
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-soft">
                  <Mail className="h-6 w-6 text-primary" />
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Booking will be back in a few weeks
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                  We&apos;re pausing new pickups and university move-ins for a short
                  stretch. Leave your email and we&apos;ll let you know as soon as
                  booking opens again.
                </p>
                <form onSubmit={handleSubmit} className="mt-7 space-y-3">
                  <Input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    placeholder="you@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 px-3.5 text-base"
                    aria-invalid={error ? true : undefined}
                  />
                  {error ? (
                    <p className="text-sm text-destructive" role="alert">
                      {error}
                    </p>
                  ) : null}
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending ? "Saving..." : "Notify me when we're back"}
                  </Button>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  )
}
