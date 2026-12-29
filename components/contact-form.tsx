"use client"

import { ArrowRight, CircleCheck } from "lucide-react"
import { useState, useTransition } from "react"

import { submitContactMessage } from "@/app/contact/actions"
import { CampusPicker } from "@/components/booking/campus-picker"
import { Button } from "@/components/ui/button"
import type { CampusId } from "@/lib/campuses"

export function ContactForm() {
  const [sent, setSent] = useState(false)
  const [campus, setCampus] = useState<CampusId | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  if (sent) {
    return (
      <div className="sheet sent" role="status">
        <CircleCheck size={64} color="var(--brand-primary)" />
        <h2>Message sent!</h2>
        <p>Thanks for reaching out — we&apos;ll get back to you within a few hours.</p>
        <Button
          variant="outline"
          onClick={() => {
            setSent(false)
            setCampus(null)
            setError(null)
          }}
        >
          Send another
        </Button>
      </div>
    )
  }

  return (
    <div className="sheet">
      <h2>Send us a message</h2>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const data = new FormData(form)
          if (campus) data.set("campus", campus)
          setError(null)
          startTransition(async () => {
            const result = await submitContactMessage(data)
            if (result.success) {
              setSent(true)
              form.reset()
              return
            }
            setError(result.error)
          })
        }}
      >
        <div className="field">
          <label htmlFor="c-first">First name</label>
          <input
            id="c-first"
            name="firstName"
            autoComplete="given-name"
            placeholder="Jordan"
          />
        </div>
        <div className="field">
          <label htmlFor="c-last">Last name</label>
          <input
            id="c-last"
            name="lastName"
            autoComplete="family-name"
            placeholder="Tremblay"
          />
        </div>
        <div className="field full">
          <label htmlFor="c-mail">Email</label>
          <input
            id="c-mail"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@school.ca"
          />
        </div>
        <div className="field full">
          <label htmlFor="c-campus">University</label>
          <CampusPicker
            id="c-campus"
            variant="field"
            allowFull
            value={campus}
            onChange={setCampus}
          />
        </div>
        <div className="field full">
          <label htmlFor="c-msg">What&apos;s up?</label>
          <textarea
            id="c-msg"
            name="message"
            required
            placeholder="Tell us how we can help — pickup question, billing, campus partnership…"
          />
        </div>
        {error ? (
          <p className="full field-err" role="alert">
            {error}
          </p>
        ) : null}
        <div className="full form-end">
          <span>We&apos;ll only use this to reply to you.</span>
          <Button type="submit" disabled={pending}>
            {pending ? "Sending…" : "Send message"}
            <ArrowRight size={18} />
          </Button>
        </div>
      </form>
    </div>
  )
}
