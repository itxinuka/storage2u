import { StorageStatusBadge } from "@/components/dashboard/storage-status-badge"
import type { StorageStatus } from "@/components/dashboard/storage-status-badge"

export interface PastBooking {
  id: string
  title: string
  pickupDate: string
  deliveredDate: string
  address: string
  university: string
  boxes: number
  boxesLabel: string
  plan: string
  status: StorageStatus
  total: string
  monthlyCost?: string
}

function rateLabel(booking: PastBooking) {
  if (booking.monthlyCost) return booking.monthlyCost
  if (booking.total === "—") return "—"
  if (booking.status === "cancelled") return "$0"
  return booking.total.includes("/") ? booking.total : `${booking.total}/mo`
}

export function PastBookings({ bookings }: { bookings: PastBooking[] }) {
  return (
    <section>
      <h2>Past bookings</h2>
      {bookings.length === 0 ? (
        <div className="ds-empty">
          <p>No past bookings</p>
          <p>Your booking history will appear here.</p>
        </div>
      ) : (
        <table className="ds-tbl">
          <thead>
            <tr>
              <th scope="col">Booking</th>
              <th scope="col">Pickup</th>
              <th scope="col">Delivered</th>
              <th scope="col">Boxes</th>
              <th scope="col">Rate</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>
                  <b>{booking.title}</b>
                  <small>{booking.address}</small>
                </td>
                <td className="hide">{booking.pickupDate}</td>
                <td className="hide">{booking.deliveredDate}</td>
                <td className="hide">{booking.boxesLabel}</td>
                <td className="hide">{rateLabel(booking)}</td>
                <td>
                  <StorageStatusBadge status={booking.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
