import type { Metadata } from "next"
import { Suspense } from "react"

import { BookFlow } from "@/components/booking/book-flow"
import { BookingPaused } from "@/components/booking/booking-paused"
import type { BookingBlock } from "@/lib/booking-availability"
import { BOOKING_PAUSED } from "@/lib/booking-pause"
import { getBookingBlocks } from "@/lib/ops/availability-data"

type BookPageProps = {
  searchParams: Promise<{ mode?: string }>
}

export const metadata: Metadata = BOOKING_PAUSED
  ? {
      title: "Book — Storage2U",
      description:
        "Storage2U student storage pickup and university move-in booking.",
      robots: { index: false, follow: false },
    }
  : {
      title: "Book — Storage2U",
      description:
        "Book Storage2U student storage pickup or university move-in delivery.",
    }

export default async function BookPage({ searchParams }: BookPageProps) {
  if (BOOKING_PAUSED) {
    return <BookingPaused />
  }

  const params = await searchParams
  const initialMode = params.mode === "delivery" ? "delivery" : "pickup"

  const today = new Date()
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`

  let bookingBlocks: BookingBlock[] = []
  try {
    bookingBlocks = await getBookingBlocks(todayIso)
  } catch {
    bookingBlocks = []
  }

  return (
    <Suspense fallback={null}>
      <BookFlow initialMode={initialMode} bookingBlocks={bookingBlocks} />
    </Suspense>
  )
}
