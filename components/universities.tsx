"use client"

import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"

import {
  CAMPUS_REGIONS,
  CAMPUSES,
  OPEN_CAMPUSES,
  openCampusNames,
  type CampusId,
} from "@/lib/campuses"

export function Universities({
  campus,
  onPick,
}: {
  campus: CampusId | null
  onPick: (id: CampusId) => void
}) {
  const anyFull = OPEN_CAMPUSES.length < CAMPUSES.length

  return (
    <section className="sec" id="universities">
      <div className="wrap">
        <div className="sec-head">
          <h2>We serve your university</h2>
          <p>
            {anyFull ? (
              <>
                We&apos;re booking at <b>{openCampusNames()}</b> right now. Our other
                campuses are fully booked for the time being.
              </>
            ) : (
              <>
                Storage2U runs at {CAMPUSES.length} campuses across Atlantic
                Canada. Pick yours to start a booking.
              </>
            )}
          </p>
        </div>
        <div className="board">
          {CAMPUS_REGIONS.map((region, regionIndex) => (
            <div className="board-region" key={region}>
              <h3>{region}</h3>
              {CAMPUSES.filter((item) => item.region === region).map((item) =>
                item.full ? (
                  <div className="board-full" key={item.id}>
                    <b>{item.short}</b>
                    <span>
                      {item.name}
                      <small>{item.city}</small>
                    </span>
                    <em className="tag-full">Fully booked</em>
                  </div>
                ) : (
                  <button
                    type="button"
                    key={item.id}
                    aria-pressed={campus === item.id}
                    onClick={() => onPick(item.id)}
                  >
                    <b>{item.short}</b>
                    <span>
                      {item.name}
                      <small>{item.city}</small>
                      {anyFull ? <em className="tag-open">Booking open</em> : null}
                    </span>
                    {campus === item.id ? (
                      <Check size={18} strokeWidth={3} />
                    ) : (
                      <ArrowRight size={18} />
                    )}
                  </button>
                )
              )}
              {regionIndex === CAMPUS_REGIONS.length - 1 ? (
                <Link href="/contact">Somewhere else? Tell us where to go next.</Link>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
