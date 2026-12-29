"use client"

import { Package, Truck } from "lucide-react"

export type BookFlowMode = "pickup" | "delivery"

export function ModeToggle({
  mode,
  onChange,
}: {
  mode: BookFlowMode
  onChange: (mode: BookFlowMode) => void
}) {
  const opts: { id: BookFlowMode; label: string; icon: typeof Package }[] = [
    { id: "pickup", label: "Store my stuff", icon: Package },
    { id: "delivery", label: "University move-in", icon: Truck },
  ]

  return (
    <div className="seg" role="group" aria-label="What do you need?">
      {opts.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={mode === id}
          onClick={() => onChange(id)}
        >
          <Icon size={18} />
          {label}
        </button>
      ))}
    </div>
  )
}
