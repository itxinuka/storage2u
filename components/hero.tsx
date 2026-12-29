"use client"

import { BookingPlanner } from "@/components/booking-planner"
import { HeroStack } from "@/components/hero-stack"
import type { BookingTrip } from "@/lib/booking-trip"
import { getCampusById } from "@/lib/campuses"

type HeroProps = {
  trip: BookingTrip
  update: (patch: Partial<BookingTrip>) => void
}

export function Hero({ trip, update }: HeroProps) {
  const campus = getCampusById(trip.campus)
  return (
    <section className="hero hero-split">
      <div className="wrap">
        <div className="hero-top">
          <div className="hero-copy">
            <h1>
              Storage made simple — <em>we pick up, you relax.</em>
            </h1>
            <p>
              Tell us your campus and how many boxes you&apos;ve got. We grab them
              from your dorm, store them safely, and bring them back when you
              need them.
            </p>
          </div>
          <HeroStack
            boxes={trip.counts.large_box || 0}
            code={campus ? campus.short : "2U"}
          />
        </div>
        <BookingPlanner trip={trip} update={update} />
      </div>
    </section>
  )
}
