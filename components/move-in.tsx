import Image from "next/image"
import Link from "next/link"
import { ArrowRight, CalendarCheck, PackageCheck, Truck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { siteContent } from "@/lib/site-content"

const icons = {
  "calendar-check": CalendarCheck,
  truck: Truck,
  "package-check": PackageCheck,
} as const

export function MoveIn() {
  return (
    <section className="movein" id="movein">
      <div className="movein-art">
        <Image
          className="photo"
          src="/design/img/move-in-family.webp"
          alt="A student and his parents outside residence with moving boxes, bags and a suitcase"
          fill
          sizes="(max-width: 900px) 100vw, 50vw"
        />
      </div>
      <div className="movein-copy">
        <h2>
          Not just <span className="nb">move-out</span> — we handle{" "}
          <span className="nb">move-in</span>
        </h2>
        <p className="lead">
          Same service, other direction. Storing over the summer? We&apos;ll deliver
          everything to your new room on move-in day. New to campus? Ship your
          boxes ahead and we&apos;ll have them waiting.
        </p>
        <ul>
          {siteContent.moveIn.map((item) => {
            const Icon = icons[item.icon] ?? Truck
            return (
              <li key={item.title}>
                <Icon size={24} color="var(--brand-primary)" />
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </li>
            )
          })}
        </ul>
        <Button size="lg" render={<Link href="/book?mode=delivery" />}>
          Book a move-in delivery
          <ArrowRight size={18} />
        </Button>
      </div>
    </section>
  )
}
