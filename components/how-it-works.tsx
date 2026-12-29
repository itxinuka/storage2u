import Image from "next/image"

import { siteContent } from "@/lib/site-content"

const art = [
  {
    src: "/design/img/book-phone.webp",
    alt: "Hand holding a phone open on the Storage2U booking page",
  },
  {
    src: "/design/img/warehouse.webp",
    alt: "Warehouse aisle with boxes and suitcases on racking",
  },
  {
    src: "/design/img/room-delivery.webp",
    alt: "Student carrying a Storage2U box into her residence room",
  },
]

export function HowItWorks() {
  return (
    <section className="sec" id="how">
      <div className="wrap">
        <div className="sec-head">
          <h2>Storage worries gone in three steps</h2>
          <p>
            We handle the heavy lifting — literally — so you can focus on exams,
            summer plans, and actually moving out.
          </p>
        </div>
        <ol className="steps">
          {siteContent.steps.map((step, index) => (
            <li key={step.n} className={`step step-${index + 1}`}>
              <div className="step-txt">
                <h3>
                  {index + 1}. {step.title}
                </h3>
                <p>{step.body}</p>
              </div>
              <Image
                className="photo"
                src={art[index].src}
                alt={art[index].alt}
                width={720}
                height={554}
                sizes="(max-width: 900px) 100vw, 400px"
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
