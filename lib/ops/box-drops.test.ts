import { describe, expect, it } from "vitest"

import {
  boxDropStopKey,
  groupBoxDrops,
  parseBoxDropStopKey,
  type BoxDrop,
} from "@/lib/ops/box-drops"

function drop(id: string, overrides: Partial<BoxDrop> = {}): BoxDrop {
  return {
    id,
    kind: "storage",
    stopKey: boxDropStopKey("storage", id),
    orderId: id,
    customer: "Test",
    phone: null,
    university: null,
    address: "1 Test St",
    boxes: 4,
    date: "2027-01-08",
    shiftAssignmentId: null,
    van: null,
    deliveredAt: null,
    deliveredBy: null,
    needsBoxes: true,
    ...overrides,
  }
}

describe("box drop stop keys", () => {
  it("round-trips both booking kinds", () => {
    expect(parseBoxDropStopKey(boxDropStopKey("storage", "a"))).toEqual({
      kind: "storage",
      id: "a",
    })
    expect(parseBoxDropStopKey(boxDropStopKey("move_in", "b"))).toEqual({
      kind: "move_in",
      id: "b",
    })
  })

  it.each(["pickup:a", "delivery:a", "box:", "box", ""])("rejects %j", (key) => {
    expect(parseBoxDropStopKey(key)).toBeNull()
  })
})

describe("groupBoxDrops", () => {
  const ids = (drops: BoxDrop[]) => drops.map((item) => item.id)

  it("splits by date, with today counted as coming up", () => {
    const groups = groupBoxDrops(
      [
        drop("later", { date: "2027-01-12" }),
        drop("today", { date: "2027-01-10" }),
        drop("late", { date: "2027-01-09" }),
      ],
      "2027-01-10"
    )
    expect(ids(groups.overdue)).toEqual(["late"])
    expect(ids(groups.upcoming)).toEqual(["today", "later"])
    expect(groups.delivered).toEqual([])
  })

  it("moves delivered drops out of overdue, newest first", () => {
    const groups = groupBoxDrops(
      [
        drop("old", { date: "2027-01-02", deliveredAt: "2027-01-02T15:00:00Z" }),
        drop("new", { date: "2027-01-05", deliveredAt: "2027-01-05T15:00:00Z" }),
      ],
      "2027-01-10"
    )
    expect(groups.overdue).toEqual([])
    expect(ids(groups.delivered)).toEqual(["new", "old"])
  })

  it("stops chasing boxes once the pickup has happened", () => {
    const groups = groupBoxDrops(
      [drop("done", { date: "2027-01-02", needsBoxes: false })],
      "2027-01-10"
    )
    expect(groups).toEqual({ overdue: [], upcoming: [], delivered: [] })
  })
})
