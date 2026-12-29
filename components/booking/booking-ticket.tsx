import { Truck, Warehouse } from "lucide-react"

type TicketLine = {
  label: string
  value: string
}

type BookingTicketProps = {
  title: string
  from: string
  to: string
  place: string
  lines: TicketLine[]
  whenLines?: TicketLine[]
  tally: string
  total: string
  totalSuffix?: string
  centeredTotal?: boolean
  foot: string
}

export function BookingTicket({
  title,
  from,
  to,
  place,
  lines,
  whenLines,
  tally,
  total,
  totalSuffix,
  centeredTotal = false,
  foot,
}: BookingTicketProps) {
  return (
    <aside className="tkt" aria-label="Booking summary">
      <div className="tkt-top">
        <h2>{title}</h2>
        <div className="tkt-route">
          <b className={from.length > 5 ? "sm" : ""}>{from}</b>
          <span className="tkt-track" aria-hidden="true">
            <Truck className="tkt-truck" size={22} strokeWidth={2.4} />
          </span>
          {to === "2U" ? (
            <span className="tkt-hub" aria-label="Storage2U warehouse">
              <Warehouse size={40} strokeWidth={2.2} />
            </span>
          ) : (
            <b className={`hub${to.length > 5 ? " sm" : ""}`}>{to}</b>
          )}
        </div>
        <p className="tkt-place">{place}</p>
      </div>
      <div className="tkt-body">
        {lines.length > 0 ? (
          <dl className="tkt-lines">
            {lines.map((line) => (
              <div key={line.label}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {whenLines && whenLines.length > 0 ? (
          <dl className="tkt-lines">
            {whenLines.map((line) => (
              <div key={line.label}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p className={centeredTotal ? "tkt-sum tkt-sum-centered" : "tkt-sum"}>
          <span>{tally}</span>
          <b>
            {total}
            {totalSuffix ? <small> {totalSuffix}</small> : null}
          </b>
        </p>
        <p className="tkt-foot">{foot}</p>
      </div>
    </aside>
  )
}
