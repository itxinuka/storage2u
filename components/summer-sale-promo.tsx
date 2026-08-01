import Link from "next/link"
import { ArrowRight, Box } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  INCLUDED_BOXES,
  SUMMER_SALE_ACTIVE,
  SUMMER_SALE_ENDS_LABEL,
  SUMMER_SALE_FREE_LARGE_BOXES,
  SUMMER_SALE_VALUE_LABEL,
  summerSaleBannerBody,
  summerSaleBannerHeadline,
  summerSaleBannerSubline,
  summerSaleFullBadgeLabel,
  summerSaleFullCtaLabel,
  summerSaleFullHeadline,
} from "@/lib/move-in-pricing"
import { cn } from "@/lib/utils"

function Sparkle({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      className={className}
      fill="currentColor"
    >
      <path d="M6 0L7.2 4.8L12 6L7.2 7.2L6 12L4.8 7.2L0 6L4.8 4.8Z" />
    </svg>
  )
}

function BoxTiles({
  count,
  tone,
}: {
  count: number
  tone: "purple" | "lime"
}) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={cn(
            "inline-flex h-9 w-9 items-center justify-center rounded-xl",
            tone === "purple"
              ? "bg-purple-soft text-primary"
              : "bg-lime-soft text-[var(--purple-700)]"
          )}
        >
          <Box className="h-4 w-4" />
        </span>
      ))}
    </div>
  )
}

function OfferVisual({ compact }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-center gap-3 sm:gap-4",
        compact ? "" : "rounded-3xl bg-muted/80 px-5 py-5"
      )}
    >
      <div className="flex flex-col items-center gap-1.5">
        <BoxTiles count={INCLUDED_BOXES} tone="purple" />
        <p className="text-center text-sm font-extrabold text-foreground">
          {INCLUDED_BOXES} large boxes
        </p>
        <p className="text-center text-xs text-muted-foreground">Included</p>
      </div>
      <span className="pb-6 text-xl font-extrabold text-foreground">+</span>
      <div className="flex flex-col items-center gap-1.5">
        <BoxTiles count={SUMMER_SALE_FREE_LARGE_BOXES} tone="lime" />
        <p className="text-center text-sm font-extrabold text-foreground">
          {SUMMER_SALE_FREE_LARGE_BOXES} large boxes
        </p>
        <p className="text-center text-xs font-semibold text-primary">
          {compact ? "Summer sale" : "Free for move-in"}
        </p>
      </div>
    </div>
  )
}

function CornerBadge() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -top-3 -right-3 z-10 -rotate-6 sm:-top-4 sm:-right-4"
    >
      <div className="relative flex h-[5.25rem] w-[5.25rem] flex-col items-center justify-center rounded-full bg-[var(--purple-700)] text-center shadow-[0_6px_18px_rgba(107,56,212,0.35)] ring-[3px] ring-[var(--lime-500)]">
        <Sparkle className="absolute top-2.5 left-3 h-2 w-2 text-[var(--lime-500)]" />
        <Sparkle className="absolute top-3 right-3 h-2.5 w-2.5 text-[var(--lime-500)]" />
        <span className="text-[0.65rem] font-extrabold leading-tight text-white">
          Summer
          <br />
          Sale
        </span>
        <span className="mt-0.5 text-[0.5rem] font-bold uppercase tracking-wider text-[var(--lime-500)]">
          +2 large boxes
        </span>
      </div>
    </div>
  )
}

type SummerSalePromoProps = {
  variant: "compact" | "full"
  className?: string
}

export function SummerSalePromo({ variant, className }: SummerSalePromoProps) {
  if (!SUMMER_SALE_ACTIVE) return null

  const compactHeadline = summerSaleBannerHeadline()
  const fullHeadline = summerSaleFullHeadline()

  if (variant === "compact") {
    return (
      <div
        className={cn(
          "mb-6 overflow-hidden rounded-3xl border-2 border-[var(--lime-500)] bg-card px-5 py-4 shadow-brand",
          className
        )}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <span className="inline-flex rounded-full bg-[var(--lime-500)] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--purple-700)]">
              College move-in · Summer sale · {SUMMER_SALE_ENDS_LABEL}
            </span>
            <h3 className="mt-2 text-xl font-extrabold tracking-tight text-foreground">
              {compactHeadline}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {summerSaleBannerSubline()}
            </p>
          </div>
          <OfferVisual compact />
        </div>
      </div>
    )
  }

  return (
    <section className={cn("bg-muted py-16 md:py-20", className)}>
      <div className="mx-auto max-w-[1180px] px-6 lg:px-7">
        <div className="relative overflow-visible rounded-[32px] bg-card p-6 shadow-brand-lg sm:p-8 lg:p-10">
          <CornerBadge />
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--lime-500)] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-foreground" />
                {summerSaleFullBadgeLabel()}
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
                {fullHeadline}
              </h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
                {summerSaleBannerBody()}
              </p>
              <div className="mt-6 flex flex-col items-start gap-2">
                <Button size="lg" render={<Link href="/book?mode=delivery" />}>
                  {summerSaleFullCtaLabel()}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <p className="text-xs text-muted-foreground">
                  College move-in service only — applied automatically at checkout.
                </p>
              </div>
            </div>
            <div>
              <OfferVisual />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
