/** "Delivered Dec 30" in Newfoundland time, for the customer dashboard. */
export function formatBoxDelivered(deliveredAt: string): string {
  const day = new Date(deliveredAt).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    timeZone: "America/St_Johns",
  })
  return `Delivered ${day}`
}
