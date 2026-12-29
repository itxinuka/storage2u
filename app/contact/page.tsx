import Link from "next/link"
import { ArrowRight, DollarSign, GraduationCap, Package } from "lucide-react"

import { ContactForm } from "@/components/contact-form"
import { Footer } from "@/components/footer"
import { Navbar } from "@/components/navbar"
import { PageBand } from "@/components/page-band"
import { Button } from "@/components/ui/button"
import { siteContent } from "@/lib/site-content"

const reasonIcons = {
  package: Package,
  "dollar-sign": DollarSign,
  "graduation-cap": GraduationCap,
} as const

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main>
        <PageBand
          title="Get in touch"
          photo="/design/img/stack-half.webp"
          photoWidth={470}
          photoHeight={338}
        >
          Questions about a pickup, your bill, or bringing Storage2U to your
          campus? Drop us a line — a real person will get back to you fast.
        </PageBand>
        <section className="sec">
          <div className="wrap contact">
            <ContactForm />
            <div>
              <dl className="channels">
                {siteContent.contactChannels.map((channel) => (
                  <div key={channel.label}>
                    <dt>{channel.label}</dt>
                    <dd>
                      {channel.label === "Email us" ? (
                        <a href={`mailto:${channel.value}`}>{channel.value}</a>
                      ) : (
                        channel.value
                      )}
                      <small>{channel.note}</small>
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="nudge">
                <h3>Already a customer?</h3>
                <p>
                  Manage pickups, request deliveries, and track your boxes from
                  your dashboard.
                </p>
                <Button render={<Link href="/dashboard" />}>
                  Go to My Storage
                  <ArrowRight size={18} />
                </Button>
              </div>
            </div>
          </div>
        </section>
        <section className="reasons">
          <div className="wrap">
            <div className="sec-head">
              <h2>Reach the right team</h2>
            </div>
            <ul>
              {siteContent.contactReasons.map((reason) => {
                const Icon = reasonIcons[reason.icon] ?? Package
                return (
                  <li key={reason.title}>
                    <Icon size={34} color="var(--brand-primary)" />
                    <h3>{reason.title}</h3>
                    <p>{reason.body}</p>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
