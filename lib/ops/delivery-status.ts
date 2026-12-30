import { OPEN_DELIVERY_STATUSES } from "@/lib/delivery-statuses"
import type { createServiceRoleClient } from "@/lib/supabase/service"

export type DeliveryProgress = "out_for_delivery" | "delivered"

export function isDeliveryProgress(value: string): value is DeliveryProgress {
  return value === "out_for_delivery" || value === "delivered"
}

export async function setDeliveryProgress(
  supabase: ReturnType<typeof createServiceRoleClient>,
  deliveryRequestId: string,
  progress: DeliveryProgress
): Promise<{ success: boolean; error?: string }> {
  const { data: request, error } = await supabase
    .from("delivery_requests")
    .select("id, booking_id, status")
    .eq("id", deliveryRequestId)
    .maybeSingle()

  if (error || !request) {
    return { success: false, error: error?.message ?? "Delivery not found" }
  }

  if (!(OPEN_DELIVERY_STATUSES as readonly string[]).includes(request.status)) {
    return { success: false, error: `This delivery is already ${request.status}` }
  }

  // The booking goes first: if the second update fails, the request is still
  // open and staff can press the button again.
  if (progress === "delivered") {
    const { error: bookingError } = await supabase
      .from("bookings")
      .update({ status: "delivered" })
      .eq("id", request.booking_id)

    if (bookingError) return { success: false, error: bookingError.message }
  }

  const { error: requestError } = await supabase
    .from("delivery_requests")
    .update({ status: progress === "delivered" ? "delivered" : "in_transit" })
    .eq("id", request.id)

  if (requestError) return { success: false, error: requestError.message }
  return { success: true }
}
