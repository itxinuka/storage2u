"use client"

import Link from "next/link"
import {
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  MapPin,
  Minus,
  Package,
  Plus,
} from "lucide-react"
import type { CSSProperties, ReactNode } from "react"

import { Logo } from "@/components/logo"

const STEP_ICONS = [
  Package,
  MapPin,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
] as const

type BookingProgressProps = {
  steps: readonly string[]
  step: number
  onGoto: (step: number) => void
}

export function BookingProgress({ steps, step, onGoto }: BookingProgressProps) {
  return (
    <ol
      className="prog"
      aria-label="Booking progress"
      style={{ "--bk-steps": steps.length } as CSSProperties}
    >
      {steps.map((label, index) => {
        const Icon = STEP_ICONS[index] ?? Package
        const inner = (
          <>
            <span className="prog-dot">
              <Icon size={26} />
            </span>
            <span className="prog-label">{label}</span>
          </>
        )
        const state = index < step ? "is-done" : index === step ? "is-now" : ""
        return (
          <li
            key={label}
            className={state}
            aria-current={index === step ? "step" : undefined}
          >
            {index < step ? (
              <button
                type="button"
                aria-label={`Back to ${label.toLowerCase()}`}
                onClick={() => onGoto(index)}
              >
                {inner}
              </button>
            ) : (
              <div>{inner}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export function BoxStepper({
  name,
  value,
  min = 0,
  max = 40,
  onChange,
}: {
  name: string
  value: number
  min?: number
  max?: number
  onChange: (next: number) => void
}) {
  return (
    <span className="stp">
      <button
        type="button"
        aria-label={`Remove one ${name}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus size={16} strokeWidth={2.75} />
      </button>
      <output aria-label={name}>{value}</output>
      <button
        type="button"
        aria-label={`Add one ${name}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus size={16} strokeWidth={2.75} />
      </button>
    </span>
  )
}

export function TapeRoll() {
  return (
    <svg className="bk-deal-tape" viewBox="0 0 120 86" aria-hidden="true">
      <defs>
        <linearGradient id="tape-side" x1="0" x2="1">
          <stop offset="0" stopColor="#4a22ab" />
          <stop offset="0.4" stopColor="#7a52e0" />
          <stop offset="1" stopColor="#4319a0" />
        </linearGradient>
        <linearGradient id="tape-core" x1="0" x2="1">
          <stop offset="0" stopColor="#8a5f3c" />
          <stop offset="1" stopColor="#c99a6b" />
        </linearGradient>
        <clipPath id="tape-hole">
          <ellipse cx="58" cy="24" rx="29" ry="11" />
        </clipPath>
      </defs>
      <ellipse cx="64" cy="64" rx="55" ry="19" fill="#1b1445" opacity="0.2" />
      <path d="M4 24v36a54 21 0 0 0 108 0V24z" fill="url(#tape-side)" />
      <path d="M84 42.5v36.2l17-5.6V36.8z" fill="#9a78f0" />
      <ellipse cx="58" cy="24" rx="54" ry="21" fill="#8f6aec" />
      <g fill="none" stroke="#6d44d3" strokeWidth="0.9">
        <ellipse cx="58" cy="24" rx="48" ry="18.6" />
        <ellipse cx="58" cy="24" rx="41.5" ry="16" />
      </g>
      <ellipse cx="58" cy="24" rx="34" ry="13" fill="#d9ab7a" />
      <g clipPath="url(#tape-hole)">
        <rect x="29" y="13" width="58" height="22" fill="url(#tape-core)" />
        <ellipse cx="58" cy="42" rx="29" ry="11" fill="#5b3b24" />
      </g>
    </svg>
  )
}

export function SuppliesBanner() {
  return (
    <div className="bk-deal">
      <p>
        <b>
          <em>Free</em> packaging supplies
        </b>
        Included with every booking, so there&apos;s nothing extra to buy.
      </p>
      <div className="bk-deal-art">
        {/* Design photos are served from /public/design. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="photo" src="/design/img/box-large.webp" alt="" />
        <TapeRoll />
      </div>
    </div>
  )
}

type BookingShellProps = {
  title: string
  sub: string
  steps: readonly string[]
  step: number
  onGoto: (step: number) => void
  children: ReactNode
  ticket: ReactNode
  nav: ReactNode
}

export function BookingShell({
  title,
  sub,
  steps,
  step,
  onGoto,
  children,
  ticket,
  nav,
}: BookingShellProps) {
  return (
    <div>
      <header className="bk-hero">
        <div className="bk-top">
          <div className="wrap">
            <Logo size="lg" onColor />
            <Link className="bk-exit" href="/">
              Exit
            </Link>
          </div>
        </div>
        <div className="wrap">
          <div className="bk-head">
            <h1>{title}</h1>
            <p>{sub}</p>
          </div>
          <BookingProgress steps={steps} step={step} onGoto={onGoto} />
        </div>
      </header>
      <main className="wrap bk">
        <div className="bk-card">
          <div>{children}</div>
          <div className="bk-nav">{nav}</div>
        </div>
        {ticket}
      </main>
    </div>
  )
}

