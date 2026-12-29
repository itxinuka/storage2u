"use client"

import Image from "next/image"
import { useState } from "react"

import { CAMPUSES } from "@/lib/campuses"

export function CampusStrip() {
  const [paused, setPaused] = useState(false)

  const row = (copy: number) => (
    <ul key={copy} aria-hidden={copy > 0 ? true : undefined}>
      {CAMPUSES.map((campus) => (
        <li key={`${copy}-${campus.id}`}>
          <Image
            src={campus.logo}
            alt={copy > 0 ? "" : campus.name}
            width={campus.w}
            height={campus.h}
            sizes={`${campus.w}px`}
            style={{ width: campus.w, height: campus.h }}
          />
        </li>
      ))}
    </ul>
  )

  return (
    <section
      className={`strip${paused ? " is-paused" : ""}`}
      aria-label="Universities we serve"
    >
      <div className="wrap strip-head">
        <h2>Universities we serve</h2>
        <button
          type="button"
          aria-label={paused ? "Play the moving list" : "Pause the moving list"}
          onClick={() => setPaused((value) => !value)}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
            {paused ? (
              <path d="M3 1.5v11l9-5.500z" />
            ) : (
              <path d="M2.500 1.500h3v11h-3zM8.500 1.500h3v11h-3z" />
            )}
          </svg>
        </button>
      </div>
      <div className="strip-view">
        <div className="strip-track">{[0, 1, 2, 3].map((copy) => row(copy))}</div>
      </div>
    </section>
  )
}
