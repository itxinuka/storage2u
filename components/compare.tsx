"use client"

import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"
import { siteContent } from "@/lib/site-content"

export function Compare({ onBook }: { onBook: () => void }) {
  const us = (value: true | string) => (value === true ? "Included" : value)

  return (
    <section className="sec" id="compare">
      <div className="wrap">
        <div className="sec-head">
          <h2>Storage2U vs. renting a unit</h2>
          <p>
            Traditional self-storage means a van, a contract, and a half-empty
            locker across town. We come to you and you pay for the boxes you
            actually have.
          </p>
        </div>
        <table className="cmp">
          <thead>
            <tr>
              <td />
              <th scope="col" className="us">
                Storage2U
              </th>
              <th scope="col">Self-storage unit</th>
            </tr>
          </thead>
          <tbody>
            {siteContent.compare.map(([feature, value]) => (
              <tr key={feature}>
                <th scope="row">{feature}</th>
                <td className="us">
                  <span>
                    <Check size={18} color="var(--brand-accent)" strokeWidth={3.5} />
                    {us(value.us)}
                  </span>
                </td>
                <td className="them">
                  <span className="cmp-who">Self-storage: </span>
                  {value.them}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td />
              <td className="us">
                <Button variant="secondary" className="w-full" onClick={onBook}>
                  Book a Pickup
                </Button>
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}
