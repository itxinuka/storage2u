"use client"

import Image from "next/image"
import Link from "next/link"
import { useClerk, useUser } from "@clerk/nextjs"
import {
  DollarSign,
  Home,
  LogOut,
  Package,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react"

import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { dashboardNavPaths, type DashboardNavId } from "@/lib/dashboard-nav"
import { siteContent } from "@/lib/site-content"

const navIcons: Record<string, LucideIcon> = {
  package: Package,
  home: Home,
  truck: Truck,
  "dollar-sign": DollarSign,
  users: Users,
}

type DashboardNavProps = {
  active: DashboardNavId
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

function Avatar({
  name,
  imageUrl,
  size,
}: {
  name: string
  imageUrl?: string | null
  size: number
}) {
  if (imageUrl) {
    return (
      <Image
        src={imageUrl}
        alt={name}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
      />
    )
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-accent font-bold text-accent-foreground"
      style={{ height: size, width: size, fontSize: size * 0.35 }}
    >
      {getInitials(name)}
    </span>
  )
}

export function DashboardSidebar({ active }: DashboardNavProps) {
  const { signOut } = useClerk()

  return (
    <aside className="ds-side">
      <Logo size="md" onColor className="ds-brand" />
      {siteContent.dashboard.nav.map((item) => {
        const Icon = navIcons[item.icon] ?? Package
        const href = dashboardNavPaths[item.id as DashboardNavId]
        return (
          <Link
            key={item.id}
            href={href}
            className="ds-nav"
            aria-current={active === item.id ? "page" : undefined}
          >
            <Icon size={20} /> {item.label}
          </Link>
        )
      })}
      <div className="ds-more">
        <b>{siteContent.dashboard.sidebarCta.title}</b>
        <p>{siteContent.dashboard.sidebarCta.body}</p>
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          render={<Link href="/book" />}
        >
          {siteContent.dashboard.sidebarCta.btn}
        </Button>
      </div>
      <button
        type="button"
        className="ds-nav"
        onClick={() => signOut({ redirectUrl: "/" })}
      >
        <LogOut size={20} /> Sign out
      </button>
    </aside>
  )
}

export function DashboardBottomNav({ active }: DashboardNavProps) {
  return (
    <nav className="ds-tabs" aria-label="My Storage">
      {siteContent.dashboard.nav.map((item) => {
        const Icon = navIcons[item.icon] ?? Package
        const href = dashboardNavPaths[item.id as DashboardNavId]
        return (
          <Link
            key={item.id}
            href={href}
            aria-current={active === item.id ? "page" : undefined}
          >
            <Icon size={21} />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

export function DashboardMobileHeader() {
  const { user } = useUser()

  return (
    <header className="ds-bar">
      <Logo size="md" onColor />
      <Avatar name={user?.fullName ?? "Student"} imageUrl={user?.imageUrl} size={38} />
    </header>
  )
}
