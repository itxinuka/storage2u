"use client"

import { useRouter } from "next/navigation"
import { useSyncExternalStore } from "react"

import { CampusStrip } from "@/components/campus-strip"
import { Compare } from "@/components/compare"
import { CtaBand } from "@/components/cta-band"
import { Footer } from "@/components/footer"
import { Hero } from "@/components/hero"
import { HowItWorks } from "@/components/how-it-works"
import { MoveIn } from "@/components/move-in"
import { Navbar } from "@/components/navbar"
import { Questions } from "@/components/questions"
import { Universities } from "@/components/universities"
import { Why } from "@/components/why"
import {
  getBookingTripServerSnapshot,
  getBookingTripSnapshot,
  saveTrip,
  subscribeBookingTrip,
  tripBookHref,
  type BookingTrip,
} from "@/lib/booking-trip"
import type { CampusId } from "@/lib/campuses"

function toCard() {
  const el = document.getElementById("book")
  if (!el) return
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  window.scrollTo({
    top: el.getBoundingClientRect().top + window.scrollY - 110,
    behavior: reduce ? "auto" : "smooth",
  })
}

export function HomeLanding() {
  const router = useRouter()
  const trip = useSyncExternalStore(
    subscribeBookingTrip,
    getBookingTripSnapshot,
    getBookingTripServerSnapshot
  )

  const update = (patch: Partial<BookingTrip>) => {
    const next = { ...trip, ...patch }
    if (patch.counts) next.counts = patch.counts
    saveTrip(next)
  }

  const book = () => {
    if (trip.campus) {
      saveTrip({ ...trip, mode: "pickup" })
      router.push(tripBookHref({ ...trip, mode: "pickup" }))
      return
    }
    toCard()
  }

  const pickCampus = (id: CampusId) => {
    update({ campus: id })
    toCard()
  }

  return (
    <>
      <Navbar home />
      <main>
        <Hero trip={trip} update={update} />
        <CampusStrip />
        <HowItWorks />
        <Why />
        <Compare onBook={book} />
        <MoveIn />
        <Universities campus={trip.campus} onPick={pickCampus} />
        <CtaBand campus={trip.campus} onBook={book} />
        <Questions />
      </main>
      <Footer />
    </>
  )
}
