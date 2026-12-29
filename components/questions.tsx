import Image from "next/image"
import Link from "next/link"

import { siteContent } from "@/lib/site-content"

export function Questions() {
  const mail = siteContent.contactChannels[0].value
  const hours = siteContent.contactChannels[1].value

  return (
    <section className="ask" aria-labelledby="ask-h">
      <div className="wrap ask-in">
        <Image
          className="ask-photo"
          src="/design/img/team.webp"
          width={700}
          height={1070}
          alt="Smiling Storage2U team member in a white Storage2U T-shirt"
        />
        <div className="ask-copy">
          <h2 id="ask-h">Questions?</h2>
          <p>
            Our team is here to help.{" "}
            <span style={{ whiteSpace: "nowrap" }}>{hours}</span>
          </p>
          <div className="ask-links">
            <a href={`mailto:${mail}`}>{mail}</a>
            <Link href="/contact">Send us a message</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
