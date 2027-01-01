import { describe, expect, it } from "vitest"

import {
  cleanTrip,
  loadTrip,
  storedCounts,
  tripBookHref,
  tripFromSearchParams,
} from "@/lib/booking-trip"

describe("booking trip", () => {
  it("starts with one box", () => {
    expect(loadTrip().counts).toEqual({ large_box: 1 })
  })

  it("replaces the old saved default of 4 boxes but keeps other saved counts", () => {
    expect(storedCounts({ mode: "pickup", counts: { large_box: 4 } })).toEqual({ large_box: 1 })
    expect(storedCounts({ mode: "pickup", counts: { large_box: 6 } })).toEqual({ large_box: 6 })
    expect(storedCounts({ mode: "delivery", counts: { large_box: 4 } })).toEqual({ large_box: 4 })
    expect(
      storedCounts({ version: 2, mode: "pickup", counts: { large_box: 4 } })
    ).toEqual({ large_box: 4 })
  })

  it("drops a fully booked campus and keeps the home address out of the URL", () => {
    const trip = cleanTrip({
      mode: "delivery",
      campus: "dal",
      home: "12 Sample Street, Gander, NL",
      counts: { large_box: 4, backpack: 1 },
      date: "2099-09-04",
      back: null,
    })
    expect(trip.campus).toBeNull()
    const href = tripBookHref({
      ...trip,
      campus: "mun",
    })
    expect(href).toContain("campus=mun")
    expect(href).toContain("large_box=4")
    expect(href).toContain("backpack=1")
    expect(href).not.toContain("Sample")
    expect(href).not.toContain("home=")
  })

  it("reads campus, counts and dates from the booking query string", () => {
    const trip = tripFromSearchParams(
      new URLSearchParams(
        "mode=pickup&campus=cna&large_box=3&fridge=1&date=2099-05-02&back=2099-08-20"
      ),
      cleanTrip({ counts: { large_box: 4 } })
    )
    expect(trip.campus).toBe("cna")
    expect(trip.counts).toEqual({ large_box: 3, fridge: 1 })
    expect(trip.date).toBe("2099-05-02")
    expect(trip.back).toBe("2099-08-20")
  })
})
