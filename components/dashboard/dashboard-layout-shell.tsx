"use client"

import { usePathname } from "next/navigation"

import {
  DashboardBottomNav,
  DashboardMobileHeader,
  DashboardSidebar,
} from "@/components/dashboard/dashboard-shell"
import { getActiveNavId } from "@/lib/dashboard-nav"

export function DashboardLayoutShell({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const pathname = usePathname()
  const active = getActiveNavId(pathname)

  return (
    <div className="ds">
      <DashboardSidebar active={active} />
      <div>
        <DashboardMobileHeader />
        <main className="ds-main">{children}</main>
      </div>
      <DashboardBottomNav active={active} />
    </div>
  )
}
