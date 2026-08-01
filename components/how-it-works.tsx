import Image from "next/image"
import {
  CalendarCheck,
  ShieldCheck,
  Truck,
  type LucideIcon,
} from "lucide-react"

import { IconTile, SectionHeader } from "@/components/section-header"
import { siteContent } from "@/lib/site-content"

const icons: Record<string, LucideIcon> = {
  "calendar-check": CalendarCheck,
  "shield-check": ShieldCheck,
  truck: Truck,
}

export function HowItWorks() {
  return (
    <section id="how" className="bg-background py-20 md:py-24 lg:py-[100px]">
      <div className="mx-auto max-w-[1180px] px-6 lg:px-7">
        <SectionHeader
          eyebrow="Simple process"
          title="Storage worries gone in three steps"
          description="Book, store, and get it back — we handle the heavy lifting."
        />

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {siteContent.steps.map((step) => {
            const Icon = icons[step.icon] ?? CalendarCheck
            return (
              <article
                key={step.n}
                className="group relative overflow-hidden rounded-3xl shadow-brand transition-transform hover:-translate-y-0.5 hover:shadow-brand-lg"
              >
                <div className="relative aspect-[4/5] min-h-[300px] w-full sm:min-h-[320px]">
                  <Image
                    src={step.image}
                    alt=""
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/10"
                  />
                  <div className="absolute inset-0 flex flex-col justify-end p-6 text-white sm:p-7">
                    <span className="text-[44px] font-extrabold leading-none text-white/25">
                      {step.n}
                    </span>
                    <IconTile className="mt-3 h-[52px] w-[52px] border-white/20 bg-white/15 text-white backdrop-blur-sm">
                      <Icon className="h-6 w-6" />
                    </IconTile>
                    <h3 className="mt-4 text-lg font-bold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/85">
                      {step.body}
                    </p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
