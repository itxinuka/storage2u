export type StorageStatus =
  | "in_storage"
  | "picked_up"
  | "delivered"
  | "pending"
  | "pending_payment"
  | "scheduled"
  | "cancelled"
  | "delivery_requested"
  | "out_for_delivery"

const config: Record<StorageStatus, { label: string; bg: string; fg: string }> = {
  in_storage: {
    label: "In Storage",
    bg: "var(--purple-100)",
    fg: "var(--purple-700)",
  },
  picked_up: {
    label: "Picked Up",
    bg: "var(--surface-muted)",
    fg: "var(--text-body)",
  },
  delivery_requested: {
    label: "Delivery Requested",
    bg: "#fff3d6",
    fg: "#7a4b00",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    bg: "var(--purple-100)",
    fg: "var(--purple-700)",
  },
  delivered: {
    label: "Delivered",
    bg: "var(--lime-200)",
    fg: "var(--lime-ink-strong)",
  },
  pending: {
    label: "Pending",
    bg: "#fff3d6",
    fg: "#7a4b00",
  },
  pending_payment: {
    label: "Payment pending",
    bg: "#fff3d6",
    fg: "#7a4b00",
  },
  scheduled: {
    label: "Scheduled",
    bg: "#fff3d6",
    fg: "#7a4b00",
  },
  cancelled: {
    label: "Cancelled",
    bg: "var(--danger-bg)",
    fg: "var(--danger-fg)",
  },
}

export function StorageStatusBadge({ status }: { status: StorageStatus }) {
  const cfg = config[status] ?? config.pending
  return (
    <span
      className="st-badge"
      style={{ background: cfg.bg, color: cfg.fg }}
    >
      <i style={{ background: cfg.fg }} />
      {cfg.label}
    </span>
  )
}
