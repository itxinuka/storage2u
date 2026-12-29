"use client"

import { useEffect } from "react"

import { clearBookingCheckoutState } from "@/lib/booking-checkout-state"

export function ClearBookingCheckoutState() {
  useEffect(() => {
    clearBookingCheckoutState()
  }, [])

  return null
}
