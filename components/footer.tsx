import Link from "next/link"

import { Logo } from "@/components/logo"

const columns = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/#how" },
      { label: "Compare", href: "/#compare" },
      { label: "Move-in service", href: "/book?mode=delivery" },
      { label: "Book a pickup", href: "/book" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help centre", href: "/contact" },
      { label: "Track a delivery", href: "/dashboard" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Logo onColor size="lg" />
            <p>On-demand storage for Canadian students. We pick up, you relax.</p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="foot-end">
          <p>&copy; {new Date().getFullYear()} Storage2U. Made in Canada.</p>
          <p>
            <Link href="/privacy">Privacy</Link>
            {" · "}
            <Link href="/terms">Terms</Link>
            {" · "}
            Cookies
          </p>
        </div>
      </div>
    </footer>
  )
}
