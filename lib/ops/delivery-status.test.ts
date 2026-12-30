import { describe, expect, it } from "vitest"

import { setDeliveryProgress } from "@/lib/ops/delivery-status"

type Client = Parameters<typeof setDeliveryProgress>[0]

function fakeClient(status: string | null, failOn?: string) {
  const updates: Array<[string, string, string]> = []
  const client = {
    from: (table: string) => ({
      select: () => ({
        eq: (_column: string, id: string) => ({
          maybeSingle: async () => ({
            data: status ? { id, booking_id: "booking-1", status } : null,
            error: null,
          }),
        }),
      }),
      update: (values: { status: string }) => ({
        eq: async (_column: string, id: string) => {
          if (table === failOn) return { error: { message: "update failed" } }
          updates.push([table, id, values.status])
          return { error: null }
        },
      }),
    }),
  }
  return { client: client as unknown as Client, updates }
}

describe("setDeliveryProgress", () => {
  it("marks a pending request in transit without touching the booking", async () => {
    const { client, updates } = fakeClient("pending")
    expect(await setDeliveryProgress(client, "req-1", "out_for_delivery")).toEqual({
      success: true,
    })
    expect(updates).toEqual([["delivery_requests", "req-1", "in_transit"]])
  })

  it("closes the booking when the delivery is done", async () => {
    const { client, updates } = fakeClient("in_transit")
    expect(await setDeliveryProgress(client, "req-1", "delivered")).toEqual({
      success: true,
    })
    expect(updates).toEqual([
      ["bookings", "booking-1", "delivered"],
      ["delivery_requests", "req-1", "delivered"],
    ])
  })

  it("leaves the request open when the booking update fails", async () => {
    const { client, updates } = fakeClient("in_transit", "bookings")
    expect((await setDeliveryProgress(client, "req-1", "delivered")).success).toBe(false)
    expect(updates).toEqual([])
  })

  it.each(["delivered", "cancelled", null])("changes nothing when the request is %s", async (status) => {
    const { client, updates } = fakeClient(status)
    expect((await setDeliveryProgress(client, "req-1", "delivered")).success).toBe(false)
    expect(updates).toEqual([])
  })
})
