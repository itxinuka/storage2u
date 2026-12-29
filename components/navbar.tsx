"use client"

import Link from "next/link"
import { Menu, X } from "lucide-react"
import { useState } from "react"
import { Show, SignInButton, UserButton } from "@clerk/nextjs"

import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { siteContent } from "@/lib/site-content"

type NavbarProps = {
  home?: boolean
}

export function Navbar({ home = false }: NavbarProps) {
  const [open, setOpen] = useState(false)
  const hrefFor = (href: string) =>
    home ? href.replace("/#", "#") : href

  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Logo size="lg" onColor className="nav-logo" />
        <nav className="nav-links" aria-label="Main">
          {siteContent.navLinks.map((link) => (
            <a key={link.href} href={hrefFor(link.href)}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="nav-act">
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button type="button" className="nav-sign">
                Sign in
              </button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <Link href="/dashboard" className="nav-dash">
              Dashboard
            </Link>
            <UserButton />
          </Show>
          <Button size="sm" variant="secondary" render={<Link href="/book" />}>
            Book a Pickup
          </Button>
          <button
            type="button"
            className="nav-burger"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      {open ? (
        <nav className="nav-menu wrap" aria-label="Menu">
          {siteContent.navLinks.map((link) => (
            <a
              key={link.href}
              href={hrefFor(link.href)}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button type="button" className="nav-sign" onClick={() => setOpen(false)}>
                Sign in
              </button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <Link href="/dashboard" onClick={() => setOpen(false)}>
              Dashboard
            </Link>
          </Show>
        </nav>
      ) : null}
    </header>
  )
}
