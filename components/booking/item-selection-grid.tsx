"use client"

import Image from "next/image"

import { BoxStepper, SuppliesBanner } from "@/components/booking/booking-chrome"
import { ItemIcon } from "@/components/booking/item-icon"
import {
  BOOKING_BOXES,
  BOOKING_ITEMS,
  type SelectionMap,
} from "@/lib/booking-catalog"
import {
  LARGE_BOX_CATALOG_ID,
  largeBoxIncludedLabel,
  moveInExtraItemLabel,
} from "@/lib/move-in-pricing"

type ItemSelectionGridProps = {
  selection: SelectionMap
  onChange: (catalogId: string, qty: number) => void
  pricingMode?: "storage" | "move-in"
  note?: string
  showSupplies?: boolean
}

const COMMON_ITEMS = BOOKING_ITEMS.filter((item) => item.icon !== "mattress")
const MATTRESS_ITEMS = BOOKING_ITEMS.filter((item) => item.icon === "mattress")

export function ItemSelectionGrid({
  selection,
  onChange,
  pricingMode = "storage",
  note,
  showSupplies = true,
}: ItemSelectionGridProps) {
  const isMoveIn = pricingMode === "move-in"

  const itemPrice = (price: number) =>
    isMoveIn ? moveInExtraItemLabel() : `$${price} a month`

  return (
    <div>
      {showSupplies ? <SuppliesBanner /> : null}
      <h2>Boxes</h2>
      <div className="pick">
        {BOOKING_BOXES.map((box) => {
          const n = selection[box.id] ?? 0
          const isLargeBox = box.id === LARGE_BOX_CATALOG_ID
          return (
            <div key={box.id} className={`pick-row${n ? " on" : ""}`}>
              <Image
                className="pick-photo"
                src="/design/img/box-large.webp"
                alt=""
                width={68}
                height={68}
              />
              <div className="pick-txt">
                <b>{box.name}</b>
                <small>
                  <em>
                    {isMoveIn && isLargeBox
                      ? largeBoxIncludedLabel()
                      : `$${box.price} a month.`}
                  </em>{" "}
                  {box.dims}
                  {box.blurb ? `. ${box.blurb}` : ""}
                </small>
              </div>
              <BoxStepper
                name={box.name.toLowerCase()}
                value={n}
                onChange={(qty) => onChange(box.id, qty)}
              />
            </div>
          )
        })}
      </div>
      <h2 id="bk-items" tabIndex={-1}>
        Common items
      </h2>
      <div className="pick pick-2">
        {COMMON_ITEMS.map((item) => {
          const n = selection[item.id] ?? 0
          return (
            <div key={item.id} className={`pick-row${n ? " on" : ""}`}>
              <ItemIcon name={item.icon ?? "box"} size={30} />
              <div className="pick-txt">
                <b>{item.name}</b>
                <small>
                  <em>{itemPrice(item.price)}</em>
                </small>
              </div>
              <BoxStepper
                name={item.name.toLowerCase()}
                value={n}
                onChange={(qty) => onChange(item.id, qty)}
              />
            </div>
          )
        })}
      </div>
      <h2>Mattresses</h2>
      <div className="pick pick-2">
        {MATTRESS_ITEMS.map((item) => {
          const n = selection[item.id] ?? 0
          return (
            <div key={item.id} className={`pick-row${n ? " on" : ""}`}>
              <ItemIcon name={item.icon ?? "mattress"} size={30} />
              <div className="pick-txt">
                <b>{item.name}</b>
                <small>
                  <em>{itemPrice(item.price)}</em>
                </small>
              </div>
              <BoxStepper
                name={item.name.toLowerCase()}
                value={n}
                onChange={(qty) => onChange(item.id, qty)}
              />
            </div>
          )
        })}
      </div>
      {note ? <p className="bk-note">{note}</p> : null}
    </div>
  )
}
