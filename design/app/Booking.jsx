// Storage2U: booking wizard. Exposes window.Booking. Starts from whatever was
// picked on the home page card (see trip.js).
(function () {
  const { Button, Input, Logo } = window.Storage2UDesignSystem_694705;
  const Icon = window.Icon;
  const D = window.S2U;
  const T = window.S2UTrip;
  const Art = window.Art;
  const BOXES = D.boxes;
  const WINDOWS = [["Morning", "8–11 AM"], ["Afternoon", "12–4 PM"], ["Evening", "5–8 PM"]];

  // Two directions, one wizard: move-out pickup and move-in delivery.
  const MODES = {
    pickup: {
      steps: ["Items", "Pickup", "Schedule", "Review", "Payment"],
      s1: ["What are you storing?", "Add boxes and any bigger items. We'll do a final count at pickup — you only pay for what you store."],
      note: "Storing something else — surfboard, instrument, monitor? Add a note at pickup and we'll price it on the spot.",
      s2: ["Where should we pick up?", "We'll come straight to your door on pickup day — no hauling across campus."],
      addr: "Room or unit, and address",
      s3: ["Pick a pickup date and time", "Choose a day and a window. You can reschedule any time before pickup."],
      sched: "Pickup time", drop: ["Schedule your boxes and pickup", "First we bring your empty boxes. Once you've packed them, we come back and pick them up."],
      leg: "Pickup day", pickNext: "Now choose the day we pick everything up.", same: "My pickup address", handBack: "at pickup", review: "Quick once-over before we confirm your pickup.",
      store: "Storing", where: "Pickup from", when: "Pickup", title: "Your pickup",
      pay: "Pay and book pickup", done: "You're all booked!", verb: "Our team will be at",
    },
    delivery: {
      steps: ["Items", "Addresses", "Schedule", "Review", "Payment"],
      s1: ["What's coming with you?", "Add boxes and any bigger items. We'll collect them from home and bring them to your new room."],
      note: "Bringing something else, like a surfboard or an instrument? Add a note and we'll plan for it.",
      s2: ["Where from, and where to?", "We collect from your home and deliver straight to your dorm or apartment on move-in day."],
      addr: "New room or unit, and address",
      s3: ["Pick your move-in day", "Choose the day you're arriving and an arrival window. Reschedule any time before then."],
      sched: "Arrival time", drop: ["Schedule your boxes and move-in", "First we bring empty boxes to your home. Once you've packed them, we take them to your new room."],
      leg: "Move-in day", pickNext: "Now choose your move-in day.", same: "My home address", handBack: "when we collect", review: "Quick once-over before we confirm your move-in delivery.",
      store: "Moving", where: "Deliver to", when: "Move-in day", title: "Your move-in",
      pay: "Pay and book delivery", done: "Move-in booked!", verb: "We'll deliver everything to",
    },
  };

  const ItemIcon = window.ItemIcon;

  // Title and line of copy for each step, shown over the photo header.
  const headOf = (M, step, trip) => [M.s1, M.s2, T.needsDrop(trip) ? M.drop : M.s3, ["Review your booking", M.review],
    ["Add a payment method", "You're billed today, then monthly for the boxes you store. Cancel anytime — no penalties."]][step];

  const STEP_ICONS = [
    <Icon name="package" size={26} />, <Icon name="map-pin" size={26} />, <Icon name="calendar-days" size={26} />,
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 3h6v4H9z" /><path d="M15 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></svg>,
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /><path d="M6 15h3" /></svg>,
  ];

  // Finished steps are buttons, so people can go back to one directly.
  function Progress({ steps, step, goto }) {
    return (
      <ol className="prog" aria-label="Booking progress">
        {steps.map((label, i) => {
          const inner = <><span className="prog-dot">{STEP_ICONS[i]}</span><span className="prog-label">{label}</span></>;
          return (
            <li key={i} className={i < step ? "is-done" : i === step ? "is-now" : ""} aria-current={i === step ? "step" : undefined}>
              {i < step ? <button type="button" aria-label={"Back to " + label.toLowerCase()} onClick={() => goto(i)}>{inner}</button> : <div>{inner}</div>}
            </li>
          );
        })}
      </ol>
    );
  }
  const Field = ({ id, label, full, children }) => <div className={"field" + (full ? " full" : "")}><label htmlFor={id}>{label}</label>{children}</div>;
  const nameOf = (id) => ([...D.boxes, ...D.items].find((x) => x.id === id) || {}).name;

  function Ticket({ M, trip, form }) {
    const campus = T.campus(trip.campus);
    const code = campus ? campus.short : "?";
    const place = <b key="c" className={code.length > 5 ? "sm" : ""}>{code}</b>;
    const move = trip.mode === "delivery";
    const hub = <b key="h" className={"hub" + (move ? " sm" : "")}>{move ? "Home" : "2U"}</b>;
    return (
      <aside className="tkt" aria-label="Booking summary">
        <div className="tkt-top">
          <h2>{M.title}</h2>
          <div className="tkt-route">{trip.mode === "delivery" ? [hub, <i key="i" />, place] : [place, <i key="i" />, hub]}</div>
          <p className="tkt-place">{move && trip.home.trim() ? trip.home.trim() + " to " : ""}{campus ? campus.name : "No university picked yet"}</p>
        </div>
        <div className="tkt-body">
          <dl className="tkt-lines">
            {Object.entries(trip.counts).filter(([, n]) => n > 0).map(([id, n]) => (
              <div key={id}><dt>{n} × {nameOf(id)}</dt><dd>${T.price(id) * n}</dd></div>
            ))}
          </dl>
          {(trip.date || trip.back || (T.needsDrop(trip) && trip.drop)) && (
            <dl className="tkt-lines">
              {T.needsDrop(trip) && trip.drop && <div><dt>Empty boxes arrive</dt><dd>{T.fmt(trip.drop)}</dd></div>}
              {trip.date && <div><dt>{M.when}</dt><dd>{T.fmt(trip.date)}, {form.window.toLowerCase()}</dd></div>}
              {trip.back && <div><dt>Bring it back</dt><dd>{T.fmt(trip.back)}</dd></div>}
            </dl>
          )}
          <p className="tkt-sum"><span>{T.tally(trip).text}</span><b>${T.total(trip)}<small> a month</small></b></p>
          <p className="tkt-foot">{move ? "" : "Free pickup and delivery on campus. "}Everything insured up to $500, cancel anytime.</p>
        </div>
      </aside>
    );
  }

  // Roll of packing tape, shaded to sit beside the rendered boxes.
  function TapeRoll() {
    return (
      <svg className="bk-deal-tape" viewBox="0 0 120 86" aria-hidden="true">
        <defs>
          <linearGradient id="tape-side" x1="0" x2="1"><stop offset="0" stopColor="#4a22ab" /><stop offset="0.4" stopColor="#7a52e0" /><stop offset="1" stopColor="#4319a0" /></linearGradient>
          <linearGradient id="tape-core" x1="0" x2="1"><stop offset="0" stopColor="#8a5f3c" /><stop offset="1" stopColor="#c99a6b" /></linearGradient>
          <clipPath id="tape-hole"><ellipse cx="58" cy="24" rx="29" ry="11" /></clipPath>
        </defs>
        <ellipse cx="64" cy="64" rx="55" ry="19" fill="#1b1445" opacity="0.2" />
        <path d="M4 24v36a54 21 0 0 0 108 0V24z" fill="url(#tape-side)" />
        <path d="M84 42.5v36.2l17-5.6V36.8z" fill="#9a78f0" />
        <ellipse cx="58" cy="24" rx="54" ry="21" fill="#8f6aec" />
        <g fill="none" stroke="#6d44d3" strokeWidth="0.9"><ellipse cx="58" cy="24" rx="48" ry="18.6" /><ellipse cx="58" cy="24" rx="41.5" ry="16" /></g>
        <ellipse cx="58" cy="24" rx="34" ry="13" fill="#d9ab7a" />
        <g clipPath="url(#tape-hole)"><rect x="29" y="13" width="58" height="22" fill="url(#tape-core)" /><ellipse cx="58" cy="42" rx="29" ry="11" fill="#5b3b24" /></g>
      </svg>
    );
  }

  function StepItems({ M, trip, update }) {
    const set = (id) => (n) => update({ counts: { ...trip.counts, [id]: n } });
    const s = D.supplies;
    const [lead, ...rest] = s.title.split(" "); // "Free" is set large
    const itemRow = (it) => {
      const n = trip.counts[it.id] || 0;
      return (
        <div key={it.id} className={"pick-row" + (n ? " on" : "")}>
          <ItemIcon name={it.icon} />
          <div className="pick-txt"><b>{it.name}</b><small><em>${it.price} a month</em></small></div>
          <window.BoxStepper name={it.name.toLowerCase()} value={n} onChange={set(it.id)} />
        </div>
      );
    };
    return (
      <div>
        <div className="seg" role="group" aria-label="What do you need?">
          {[["pickup", "Store my stuff", "package"], ["delivery", "University move-in", "truck"]].map(([m, l, ic]) => (
            <button key={m} type="button" aria-pressed={trip.mode === m} onClick={() => update({ mode: m, back: null })}><Icon name={ic} size={18} />{l}</button>
          ))}
        </div>
        <div className="bk-deal">
          <p><b><em>{lead}</em> {rest.join(" ")}</b>{s.body}</p>
          <div className="bk-deal-art">
            {Art.real ? <Art.Photo name="box-large" /> : <Art.Svg box="0 0 124 100"><Art.Crate x={0} y={100} w={124} h={100} tone="white" /></Art.Svg>}
            <TapeRoll />
          </div>
        </div>
        <h2>Boxes</h2>
        <div className="pick">
          {BOXES.map((b) => {
            const n = trip.counts[b.id] || 0;
            return (
              <div key={b.id} className={"pick-row" + (n ? " on" : "")}>
                <Art.Photo name="box-large" className="pick-photo" />
                <div className="pick-txt"><b>{b.name}</b><small><em>${b.price} a month.</em> {b.dims}. {b.blurb}</small></div>
                <window.BoxStepper name={b.name.toLowerCase()} value={n} onChange={set(b.id)} />
              </div>
            );
          })}
        </div>
        <h2 id="bk-items" tabIndex={-1}>Common items</h2>
        <div className="pick pick-2">{D.items.filter((it) => !it.group).map(itemRow)}</div>
        <h2>Mattresses</h2>
        <p className="bk-sub">Every mattress goes in a sealed bag. We can bring one if you need it.</p>
        <div className="pick pick-2">{D.items.filter((it) => it.group === "mattress").map(itemRow)}</div>
        <p className="bk-note">{M.note}</p>
      </div>
    );
  }

  function StepPlace({ M, trip, update, form, setForm, error }) {
    const on = (k) => (e) => setForm({ ...form, [k]: e.target.value });
    const needCampus = !!error && !trip.campus && (trip.mode !== "delivery" || !!trip.home.trim());
    return (
      <div>
        <div className="form">
          {trip.mode === "delivery" && (
            <Field id="bk-home" label="Home address" full>
              <Input id="bk-home" autoComplete="street-address" placeholder="Street, town, province" value={trip.home} onChange={(e) => update({ home: e.target.value })} />
              {error && !trip.home.trim() && <span className="field-err" role="alert">{error}</span>}
            </Field>
          )}
          <Field id="bk-campus" label="University" full>
            <window.CampusPicker id="bk-campus" value={trip.campus} onChange={(id) => update({ campus: id })} error={needCampus} />
            {needCampus && <span className="field-err" role="alert">{error}</span>}
          </Field>
          <Field id="bk-res" label="Residence type">
            <span className="sel"><select id="bk-res" value={form.residence} onChange={on("residence")}>{D.residences.map((r) => <option key={r}>{r}</option>)}</select><Icon name="chevron-right" size={18} color="var(--text-muted)" style={{ transform: "rotate(90deg)" }} /></span>
          </Field>
          <Field id="bk-tel" label="Phone number"><Input id="bk-tel" type="tel" autoComplete="tel" placeholder="(709) 555-0148" value={form.phone} onChange={on("phone")} /></Field>
          <Field id="bk-addr" label={M.addr} full><Input id="bk-addr" autoComplete="street-address" placeholder="Room 412, 89 College St" value={form.address} onChange={on("address")} />
            {error && trip.mode === "pickup" && trip.campus && !form.address.trim() && <span className="field-err" role="alert">{error}</span>}
          </Field>
        </div>
      </div>
    );
  }

  // Empty boxes go to the pickup address (or home, for a move-in) unless the
  // customer gives another one.
  const boxAddress = (trip, form) => (form.boxTo !== null ? form.boxTo : trip.mode === "delivery" ? trip.home : form.address).trim();
  const boxCount = (trip) => { const n = T.tally(trip).boxes; return n + (n === 1 ? " large box" : " large boxes"); };

  function StepWhen({ M, trip, update, form, setForm, error }) {
    const boxes = T.tally(trip).boxes;
    const drops = T.needsDrop(trip);
    const [leg, setLeg] = React.useState("drop");
    const onDrop = drops && leg === "drop";
    const first = T.firstDrop();
    const tooSoon = drops && trip.date && trip.date <= first;
    const pickDate = (d) => update({ date: d, back: trip.back && trip.back <= d ? null : trip.back });
    const pickDrop = (d) => {
      const clash = !trip.date || trip.date <= d;
      update(clash ? { drop: d, date: null } : { drop: d });
      if (clash) setLeg("date");
    };
    const gap = trip.drop && trip.date ? T.daysBetween(trip.drop, trip.date) : 0;
    const say = tooSoon ? M.when + " on " + T.fmt(trip.date, true) + " is too soon for us to get boxes to you first. Pick a later day, or use your own boxes."
      : !trip.drop ? "Choose the day your empty boxes arrive."
      : !trip.date ? M.pickNext
      : "You'll have " + gap + (gap === 1 ? " day" : " days") + " to pack.";
    const legs = [["drop", "Boxes arrive", trip.drop], ["date", M.leg, trip.date]];
    return (
      <div>
        {boxes > 0 && (
          <>
            <h2>Do you need boxes?</h2>
            <div className="opts opts-2">
              <button type="button" aria-pressed={!trip.own} onClick={() => { update({ own: false, drop: trip.date && trip.drop >= trip.date ? null : trip.drop }); setLeg("drop"); }}>Yes, send me boxes<small>Free boxes and tape, brought to you</small></button>
              <button type="button" aria-pressed={trip.own} onClick={() => update({ own: true })}>No, I have my own<small>We'll skip the box delivery</small></button>
            </div>
          </>
        )}
        {boxes > 0 && <h2>{drops ? "Pick your two days" : M.leg}</h2>}
        <div className="bk-cal">
          {drops && (
            <div className="legs" role="group" aria-label="Which day are you picking?">
              {legs.map(([id, label, d], i) => (
                <button key={id} type="button" aria-pressed={leg === id} onClick={() => setLeg(id)}>
                  <i>{i + 1}</i><span><small>{label}</small><b className={d ? "" : "ph"}>{d ? T.fmt(d) : "Pick a day"}</b></span>
                </button>
              ))}
            </div>
          )}
          {drops
            ? <window.StoreCalendar key={leg} value={onDrop ? trip.drop : trip.date || trip.drop} start={trip.drop} end={trip.date} min={onDrop ? first : T.addDays(trip.drop || first, 1)} onPick={onDrop ? pickDrop : pickDate} />
            : <window.StoreCalendar key="one" value={trip.date} start={trip.date} end={trip.back} onPick={pickDate} />}
          {drops && <p className={"legs-say" + (tooSoon ? " is-bad" : "")} role="status">{say}</p>}
        </div>
        {error && !tooSoon && (!trip.date || (drops && !trip.drop)) && <p className="field-err" role="alert" style={{ marginTop: 12 }}>{error}</p>}
        {drops && (
          <>
            <h2>Where should the boxes go?</h2>
            <div className="opts opts-2">
              <button type="button" aria-pressed={form.boxTo === null} onClick={() => setForm({ ...form, boxTo: null })}>{M.same}<small>{trip.mode === "delivery" ? trip.home : form.address}</small></button>
              <button type="button" aria-pressed={form.boxTo !== null} onClick={() => setForm({ ...form, boxTo: form.boxTo || "" })}>Somewhere else<small>A friend's place, work, home</small></button>
            </div>
            {form.boxTo !== null && (
              <div className="form" style={{ marginTop: 14 }}>
                <Field id="bk-boxto" label="Address for the empty boxes" full>
                  <Input id="bk-boxto" autoComplete="off" placeholder="Unit, street, town" value={form.boxTo} onChange={(e) => setForm({ ...form, boxTo: e.target.value })} />
                  {error && !form.boxTo.trim() && <span className="field-err" role="alert">{error}</span>}
                </Field>
              </div>
            )}
            <p className="bk-note">We'll bring {boxCount(trip)} and tape. Not sure how many you need? Hand back any you don't use {M.handBack}, and you won't pay for them.</p>
          </>
        )}
        <h2>{M.sched}</h2>
        <div className="opts">
          {WINDOWS.map(([t, h]) => <button key={t} type="button" aria-pressed={form.window === t} onClick={() => setForm({ ...form, window: t })}>{t}<small>{h}</small></button>)}
        </div>
      </div>
    );
  }

  function StepReview({ M, trip, form, goto }) {
    const campus = T.campus(trip.campus);
    const items = Object.entries(trip.counts).filter(([, n]) => n > 0).map(([id, n]) => n + " × " + nameOf(id).toLowerCase()).join(", ");
    const hours = (WINDOWS.find(([t]) => t === form.window) || [])[1];
    const rows = [
      [M.store, T.tally(trip).text, items, 0],
      ...(trip.mode === "delivery" ? [["Collect from", trip.home.trim() || "Not set", "Home", 1]] : []),
      [M.where, campus ? campus.name : "Not set", [form.address, form.residence].filter(Boolean).join(", "), 1],
      ...(T.needsDrop(trip) ? [["Empty boxes", trip.drop ? T.fmt(trip.drop, true) : "Not set", boxCount(trip) + " and tape, free, to " + boxAddress(trip, form), 2]] : []),
      ...(trip.own && T.tally(trip).boxes ? [["Empty boxes", "Using your own", "No box delivery", 2]] : []),
      [M.when, trip.date ? T.fmt(trip.date, true) : "Not set", form.window + ", " + hours, 2],
    ];
    return (
      <div>
        <dl className="review">
          {rows.map(([k, v, sub, step]) => (
            <div key={k}><dt>{k}</dt><dd>{v}<small>{sub}</small></dd><button type="button" className="linkish" aria-label={"Edit " + k.toLowerCase()} onClick={() => goto(step)}>Edit</button></div>
          ))}
          {trip.mode === "pickup" && <div><dt>Planned delivery</dt><dd>{trip.back ? T.fmt(trip.back, true) : "Whenever you're ready"}<small>Reschedule any time from your dashboard</small></dd></div>}
        </dl>
      </div>
    );
  }

  function StepPay() {
    const [how, setHow] = React.useState("Card");
    return (
      <div>
        <div className="opts" style={{ marginBottom: 28 }}>
          {["Card", "Apple Pay", "Google Pay"].map((t) => <button key={t} type="button" aria-pressed={how === t} onClick={() => setHow(t)}>{t}</button>)}
        </div>
        {how === "Card" && (
          <div className="form">
            <Field id="pay-num" label="Card number" full><Input id="pay-num" inputMode="numeric" autoComplete="cc-number" placeholder="1234 1234 1234 1234" /></Field>
            <Field id="pay-exp" label="Expiry"><Input id="pay-exp" autoComplete="cc-exp" placeholder="MM / YY" /></Field>
            <Field id="pay-cvc" label="CVC"><Input id="pay-cvc" inputMode="numeric" autoComplete="cc-csc" placeholder="123" /></Field>
            <Field id="pay-name" label="Name on card" full><Input id="pay-name" autoComplete="cc-name" placeholder="Jordan Tremblay" /></Field>
          </div>
        )}
        <p className="bk-note">Payments secured and encrypted. We never store your full card number.</p>
      </div>
    );
  }

  function Booking() {
    const [trip, update] = T.useTrip();
    const [form, setForm] = React.useState({ residence: D.residences[0], address: "", phone: "", window: "Afternoon", boxTo: null });
    const [step, setStep] = React.useState(0); // 0..4 steps, 5 = confirmation
    const [error, setError] = React.useState("");
    // "Add other items" on the home page lands on the items list, not the top.
    React.useEffect(() => {
      if (new URLSearchParams(window.location.search).get("add") !== "items") return undefined;
      const go = () => { const el = document.getElementById("bk-items"); if (el) { el.focus({ preventScroll: true }); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 32); } };
      const t = setTimeout(go, 150);
      return () => clearTimeout(t);
    }, []);
    const M = MODES[trip.mode];
    const { boxes, items } = T.tally(trip);

    const goto = (n) => { setError(""); setStep(n); window.scrollTo(0, 0); };
    const next = () => {
      if (step === 0 && !(boxes + items)) return setError("Add at least one box or item.");
      if (step === 1 && trip.mode === "delivery" && !trip.home.trim()) return setError("Add your home address.");
      if (step === 1 && !trip.campus) return setError("Choose your university.");
      if (step === 1 && trip.mode === "pickup" && !form.address.trim()) return setError("Add the address we're picking up from.");
      if (step === 2 && T.needsDrop(trip)) {
        if (!trip.drop) return setError("Pick the day your empty boxes arrive.");
        if (trip.date && trip.date <= trip.drop) return setError("Pick a day after your boxes arrive.");
        if (trip.date && !boxAddress(trip, form)) return setError("Add an address for the empty boxes.");
      }
      if (step === 2 && !trip.date) return setError("Pick a date first.");
      return goto(step + 1);
    };
    const p = { M, trip, update, form, setForm, error, goto };
    const Body = [StepItems, StepPlace, StepWhen, StepReview, StepPay][step];

    return (
      <div>
        <header className={"on-dark" + (step < 5 ? " bk-hero" : "")}>
          <div className="bk-top"><div className="wrap">
            <a href="index.html" aria-label="Storage2U home"><Logo size={36} onColor /></a>
            <a className="bk-exit" href="index.html">Exit</a>
          </div></div>
          {step < 5 && (
            <div className="wrap">
              <div className="bk-head"><h1>{headOf(M, step, trip)[0]}</h1><p>{headOf(M, step, trip)[1]}</p></div>
              <Progress steps={M.steps} step={step} goto={goto} />
            </div>
          )}
        </header>
        {step === 5 ? (
          <main className="wrap done">
            <div>
              <h1>{M.done}</h1>
              <p>We've emailed your confirmation. {T.needsDrop(trip) ? "Your empty boxes arrive on " + T.fmt(trip.drop, true) + ". " : ""}{M.verb} {form.address || T.campus(trip.campus).name} on {T.fmt(trip.date, true)}.</p>
              <div className="done-act">
                <Button size="lg" onClick={() => { window.S2Ugo("dashboard.html"); }} iconRight={<Icon name="arrow-right" size={18} />}>Go to My Storage</Button>
                <Button size="lg" variant="outline">Add to calendar</Button>
              </div>
            </div>
            <Ticket {...p} />
          </main>
        ) : (
          <main className="wrap bk">
            <div className="bk-card">
              <Body {...p} />
              {step === 0 && error && <p className="field-err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
              <div className="bk-nav">
                {step > 0 && <Button variant="ghost" onClick={() => goto(step - 1)} iconLeft={<Icon name="chevron-left" size={18} />}>Back</Button>}
                {step < 4
                  ? <Button onClick={next} iconRight={<Icon name="arrow-right" size={18} />}>Continue</Button>
                  : <Button variant="secondary" onClick={next}>{M.pay}</Button>}
              </div>
            </div>
            <Ticket {...p} />
          </main>
        )}
      </div>
    );
  }

  window.Booking = Booking;
})();
