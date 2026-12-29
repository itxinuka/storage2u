import Image from "next/image"

import { siteContent } from "@/lib/site-content"

export function Why() {
  return (
    <section className="why" id="why">
      <div className="why-photo">
        <Image
          src="/design/img/move-day.webp"
          alt="Movers carrying boxes from a university residence to a van with a student"
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div className="wrap">
          <h2>Built for student life</h2>
          <p>
            No vans to rent, no contracts to sign, no locker you outgrow or
            half-fill. Just the boxes you have, stored for as long as you need.
          </p>
        </div>
      </div>
      <div className="wrap">
        <dl className="facts facts-3">
          {siteContent.whyStats.map((stat) => (
            <div key={stat.unit}>
              <dt>
                <b>{stat.figure}</b> {stat.unit}
              </dt>
              <dd>{stat.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
