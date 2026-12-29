import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getCampusById, type CampusId } from "@/lib/campuses"

export function CtaBand({
  campus,
  onBook,
}: {
  campus: CampusId | null
  onBook: () => void
}) {
  const picked = getCampusById(campus)
  return (
    <section className="closing">
      <div className="wrap closing-in">
        <div>
          <h2>Ready to clear out your room?</h2>
          <p>
            {`Book a pickup${picked ? ` at ${picked.short}` : ""} in two minutes.`}
            We&apos;ll grab your boxes, store them safely, and bring them back
            whenever you need them.
          </p>
          <div className="closing-act">
            <Button variant="secondary" size="lg" onClick={onBook}>
              Book a Pickup
              <ArrowRight size={18} />
            </Button>
            <Link href="/dashboard">See my storage</Link>
          </div>
        </div>
        <Image
          className="photo closing-photo"
          src="/design/img/stack-whole.webp"
          alt=""
          width={640}
          height={460}
          sizes="(max-width: 900px) 100vw, 640px"
        />
      </div>
    </section>
  )
}
