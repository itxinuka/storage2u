export const opsNavPaths = {
  schedule: "/ops/schedule",
  orders: "/ops/orders",
  boxes: "/ops/boxes",
  customers: "/ops/customers",
  warehouses: "/ops/warehouses",
  availability: "/ops/availability",
} as const

export type OpsNavId = keyof typeof opsNavPaths

export function getActiveOpsNavId(pathname: string): OpsNavId {
  if (pathname.startsWith("/ops/orders")) return "orders"
  if (pathname.startsWith("/ops/boxes")) return "boxes"
  if (pathname.startsWith("/ops/customers")) return "customers"
  if (pathname.startsWith("/ops/warehouses")) return "warehouses"
  if (pathname.startsWith("/ops/availability")) return "availability"
  return "schedule"
}

export const opsNavItems = [
  { id: "schedule" as const, label: "Schedule", icon: "calendar-days" },
  { id: "orders" as const, label: "Orders", icon: "inbox" },
  { id: "boxes" as const, label: "Boxes", icon: "package-open" },
  { id: "customers" as const, label: "Customers", icon: "users" },
  { id: "warehouses" as const, label: "Warehouses", icon: "archive" },
  { id: "availability" as const, label: "Availability", icon: "calendar-off" },
] as const
