// Storage2U — customer dashboard (My Storage). Exposes window.S2UDashboard.
(function () {
  const DS = window.Storage2UDesignSystem_694705;
  const { Button, StorageStatusBadge, Logo, Avatar } = DS;
  const Icon = window.Icon;
  const Art = window.Art;

  const USER = { name: "Jordan Tremblay", email: "jordan.t@mail.utoronto.ca", first: "Jordan" };

  const ACTIVE = [
    { id: "a1", title: "Move-out boxes", boxes: "6 boxes", since: "Sep 19, 2026", addr: "89 Chestnut St, Room 412", cost: 120, status: "in_storage" },
    { id: "a2", title: "Textbooks & winter gear", boxes: "3 boxes", since: "Sep 19, 2026", addr: "89 Chestnut St, Room 412", cost: 60, status: "in_storage" },
    { id: "a3", title: "Summer overflow", boxes: "2 boxes", since: "May 4, 2026", addr: "1 King's College Cir", cost: 40, status: "out_for_delivery" },
  ];

  const PAST = [
    { id: "p1", title: "Summer 2025 storage", addr: "89 Chestnut St", pickup: "May 10, 2025", delivered: "Aug 28, 2025", boxes: "8 boxes", status: "delivered", total: "$160/mo" },
    { id: "p2", title: "Reading week", addr: "Chestnut Residence", pickup: "Feb 16, 2025", delivered: "Feb 24, 2025", boxes: "3 boxes", status: "delivered", total: "$60/mo" },
    { id: "p3", title: "Winter 2024", addr: "705 Spadina Ave", pickup: "Dec 15, 2024", delivered: "—", boxes: "5 boxes", status: "cancelled", total: "$0" },
  ];

  const NAV = [
    { id: "storage", label: "My Storage", icon: "package" },
    { id: "deliveries", label: "Deliveries", icon: "truck" },
    { id: "billing", label: "Billing", icon: "dollar-sign" },
    { id: "account", label: "Account", icon: "users" },
  ];

  const book = () => { window.S2Ugo("booking.html?mode=pickup"); };

  function Sidebar({ active, setActive }) {
    return (
      <aside className="ds-side">
        <a href="index.html" aria-label="Storage2U home"><Logo size={36} onColor /></a>
        {NAV.map((n) => (
          <button type="button" key={n.id} className="ds-nav" aria-current={active === n.id ? "page" : undefined} onClick={() => setActive(n.id)}>
            <Icon name={n.icon} size={20} /> {n.label}
          </button>
        ))}
        <div className="ds-more">
          <b>Need to store more?</b>
          <p>Add boxes any time — we'll pick them up.</p>
          <Button variant="secondary" size="sm" fullWidth onClick={book}>Book a pickup</Button>
        </div>
        <button type="button" className="ds-nav" onClick={() => { window.S2Ugo("index.html"); }}><Icon name="log-out" size={20} /> Sign out</button>
      </aside>
    );
  }

  function ActiveCard({ b, requested, onRequest }) {
    const status = requested ? "out_for_delivery" : b.status;
    const out = status === "out_for_delivery";
    const n = Math.min(3, parseInt(b.boxes, 10));
    return (
      <article className={"ds-card" + (out ? " out" : "")}>
        <div className="ds-pic">
          <StorageStatusBadge status={status} />
          {Art.real ? <Art.Photo name={out ? "stack-half" : n > 2 ? "stack-few" : "box-large"} /> : out
            ? <Art.Svg box="0 0 316 162" align="xMaxYMax meet"><Art.Truck x={2} y={162} /></Art.Svg>
            : <Art.Svg box="0 0 130 104" align="xMaxYMax meet"><Art.Crate x={0} y={104} w={62} h={48} tone="purple" /><Art.Crate x={66} y={104} w={64} h={52} tone="white" />{n > 2 && <Art.Crate x={24} y={52} w={56} h={44} tone="lime" />}</Art.Svg>}
        </div>
        <div className="ds-info">
          <h3>{b.title}</h3>
          <p>{b.boxes}, ${b.cost} a month</p>
          <dl><dt>Stored since</dt><dd>{b.since}</dd><dt>Pickup address</dt><dd>{b.addr}</dd></dl>
          {out
            ? <Button variant="outline" fullWidth>Track delivery</Button>
            : <Button fullWidth onClick={() => onRequest(b.id)}>Request delivery</Button>}
        </div>
      </article>
    );
  }

  function Content() {
    const [requested, setRequested] = React.useState({});
    const onRequest = (id) => setRequested((r) => ({ ...r, [id]: true }));
    const stats = [["Boxes stored", "11", "across 3 pickups"], ["Monthly total", "$220", "billed on the 1st"], ["Next delivery", "Jan 4", "2 boxes, out for delivery"]];
    return (
      <main className="ds-main">
        <div className="ds-hi">
          <div><h1>Hi, {USER.first}</h1><p>Here's everything you've got stored with us.</p></div>
          <Button variant="secondary" onClick={book} iconLeft={<Icon name="plus" size={18} />}>Book a pickup</Button>
        </div>
        <dl className="ds-sum">
          {stats.map(([k, v, s]) => <div key={k}><dt>{k}</dt><dd><b>{v}</b>{s}</dd></div>)}
          {Art.real ? <Art.Photo name="stack-whole" /> : <Art.Shelves frame="var(--purple-700)" />}
        </dl>
        <h2>Active storage</h2>
        <div className="ds-cards">{ACTIVE.map((b) => <ActiveCard key={b.id} b={b} requested={requested[b.id]} onRequest={onRequest} />)}</div>
        <h2>Past bookings</h2>
        <table className="ds-tbl">
          <thead><tr><th scope="col">Booking</th><th scope="col">Pickup</th><th scope="col">Delivered</th><th scope="col">Boxes</th><th scope="col">Rate</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {PAST.map((p) => (
              <tr key={p.id}>
                <td><b>{p.title}</b><small>{p.addr}</small></td><td className="hide">{p.pickup}</td><td className="hide">{p.delivered}</td><td className="hide">{p.boxes}</td><td className="hide">{p.total}</td>
                <td><StorageStatusBadge status={p.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    );
  }

  function S2UDashboard() {
    const [active, setActive] = React.useState("storage");
    return (
      <div className="ds">
        <Sidebar active={active} setActive={setActive} />
        <div>
          <header className="ds-bar"><a href="index.html" aria-label="Storage2U home"><Logo size={34} onColor /></a><Avatar name={USER.name} size={38} tone="lime" /></header>
          <Content />
        </div>
        <nav className="ds-tabs" aria-label="My Storage">
          {NAV.map((n) => <button type="button" key={n.id} aria-current={active === n.id ? "page" : undefined} onClick={() => setActive(n.id)}><Icon name={n.icon} size={21} />{n.label}</button>)}
        </nav>
      </div>
    );
  }

  window.S2UDashboard = S2UDashboard;
})();
