// Storage2U: university picker, calendar, box stepper and the home page booking
// card. The picker and calendar are reused by the wizard and contact form.
// Exposes window.CampusPicker, DateField, BoxStepper, Planner, SwapIcon.
(function () {
  const { Button } = window.Storage2UDesignSystem_694705;
  const Icon = window.Icon;
  const D = window.S2U;
  const T = window.S2UTrip;

  const Chevron = ({ size = 18, color = "currentColor" }) => <Icon name="chevron-right" size={size} color={color} style={{ transform: "rotate(90deg)" }} />;
  const SwapIcon = ({ size = 22 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8h15" /><path d="m15 4 4 4-4 4" /><path d="M20 16H5" /><path d="m9 12-4 4 4 4" />
    </svg>
  );

  // Close a popover on outside press or Escape.
  function useDismiss(open, close) {
    const ref = React.useRef(null);
    React.useEffect(() => {
      if (!open) return undefined;
      const down = (e) => { if (ref.current && !ref.current.contains(e.target)) close(); };
      const key = (e) => {
        if (e.key !== "Escape") return;
        close();
        const b = ref.current && ref.current.querySelector("[data-trigger]");
        if (b) b.focus();
      };
      document.addEventListener("pointerdown", down);
      document.addEventListener("keydown", key);
      return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
    }, [open]);
    return ref;
  }

  // Popovers open upward when the space below the trigger is too short.
  function useDropUp(open, ref, need) {
    const [up, setUp] = React.useState(false);
    React.useLayoutEffect(() => {
      const b = open && ref.current && ref.current.querySelector("[data-trigger]");
      if (!b) return;
      const r = b.getBoundingClientRect();
      setUp(window.innerHeight - r.bottom < need && r.top - 76 > need);
    }, [open]);
    return up ? " up" : "";
  }

  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "");

  // allowFull lets a fully booked campus be picked (the contact form).
  // variant "tile" is the big home page tile, "field" is a form field.
  function CampusPicker({ value, onChange, variant = "field", label, id = "campus", open: openProp, setOpen: setOpenProp, error, allowFull }) {
    const [openOwn, setOpenOwn] = React.useState(false);
    const open = openProp === undefined ? openOwn : openProp;
    const setOpen = setOpenProp || setOpenOwn;
    const [q, setQ] = React.useState("");
    const [at, setAt] = React.useState(0);
    const ref = useDismiss(open, () => setOpen(false));
    const input = React.useRef(null);
    const up = useDropUp(open, ref, 450);
    const list = React.useRef(null);
    const picked = T.campus(value);
    const hits = D.campuses.filter((c) => plain([c.short, c.name, c.city].join(" ")).includes(plain(q).trim()));

    React.useEffect(() => {
      if (!open) return;
      setQ("");
      setAt(Math.max(0, D.campuses.findIndex((c) => c.id === value)));
      if (input.current) input.current.focus({ preventScroll: true });
    }, [open]);
    React.useEffect(() => {
      const box = list.current, el = box && box.querySelector("[aria-selected=true]");
      if (el) box.scrollTop = Math.max(0, el.offsetTop - box.clientHeight / 2);
    }, [at, open]);

    const isFull = (c) => !!c.full && !allowFull;
    const choose = (c) => {
      if (isFull(c)) return;
      onChange(c.id); setOpen(false);
      const b = ref.current && ref.current.querySelector("[data-trigger]");
      if (b) b.focus({ preventScroll: true });
    };
    const onKey = (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, hits.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
      else if (e.key === "Enter") { e.preventDefault(); if (hits[at]) choose(hits[at]); }
      else if (e.key === "Tab") setOpen(false);
    };

    return (
      <div className={"cp cp-" + variant + (open ? " is-open" : "") + (error ? " has-error" : "")} ref={ref}>
        {variant === "tile" ? (
          <button type="button" data-trigger className="tile tile-campus" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span className="tile-label">{label}</span>
            {picked
              ? <span className={"tile-code" + (picked.short.length > 7 ? " xs" : picked.short.length > 5 ? " sm" : "")} key={picked.id}>{picked.short}</span>
              : <span className="tile-empty">Choose your university</span>}
            {picked && <span className="tile-sub">{picked.name}</span>}
            <span className="tile-chev"><Chevron size={20} /></span>
          </button>
        ) : (
          <button type="button" data-trigger id={id} className="field-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon name="graduation-cap" size={19} color="var(--brand-primary)" />
            <span className={picked ? "" : "ph"}>{picked ? picked.name : "Choose your university"}</span>
            <Chevron color="var(--text-muted)" />
          </button>
        )}
        {open && (
          <div className={"pop cp-pop" + up}>
            <div className="cp-search">
              <Icon name="search" size={18} color="var(--text-muted)" />
              <input ref={input} type="text" role="combobox" aria-expanded="true" aria-controls={id + "-list"} aria-label="Search universities"
                aria-activedescendant={hits[at] ? id + "-" + hits[at].id : undefined} autoComplete="off"
                placeholder="Search by name or city" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={onKey} />
            </div>
            <ul role="listbox" id={id + "-list"} ref={list} aria-label="Universities">
              {hits.map((c, i) => (
                <React.Fragment key={c.id}>
                  {(i === 0 || hits[i - 1].region !== c.region) && <li role="presentation" className="cp-region">{c.region}</li>}
                  <li role="option" id={id + "-" + c.id} aria-selected={i === at} aria-disabled={isFull(c) || undefined} className={"cp-opt" + (c.id === value ? " is-picked" : "") + (isFull(c) ? " is-full" : "")}
                    onPointerMove={() => i !== at && setAt(i)} onClick={() => choose(c)}>
                    <span className="cp-code">{c.short}</span>
                    <span className="cp-name">{c.name}<small>{c.city}</small></span>
                    {isFull(c) && <span className="tag-full">Fully booked</span>}
                    {c.id === value && <Icon name="check" size={18} color="var(--brand-primary)" strokeWidth={3} />}
                  </li>
                </React.Fragment>
              ))}
            </ul>
            {!hits.length && <p className="cp-none">We're not at that campus yet.</p>}
            <a className="cp-foot" href="contact.html">Don't see your campus? Tell us where to go next.</a>
          </div>
        )}
      </div>
    );
  }

  function Calendar({ value, start, end, min, onPick }) {
    const today = T.iso(new Date());
    const floor = min && min > today ? min : today;
    const base = T.parse(value || start || floor);
    const [m, setM] = React.useState(new Date(base.getFullYear(), base.getMonth(), 1));
    const first = m.getDay();
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const step = (n) => setM(new Date(m.getFullYear(), m.getMonth() + n, 1));
    const atFloor = T.iso(m) <= floor.slice(0, 8) + "01";
    return (
      <div className="cal">
        <div className="cal-head">
          <button type="button" aria-label="Previous month" disabled={atFloor} onClick={() => step(-1)}><Icon name="chevron-left" size={18} /></button>
          <strong aria-live="polite">{m.toLocaleDateString("en-CA", { month: "long", year: "numeric" })}</strong>
          <button type="button" aria-label="Next month" onClick={() => step(1)}><Icon name="chevron-right" size={18} /></button>
        </div>
        <div className="cal-grid">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <span key={d} className="cal-dow">{d}</span>)}
          {Array.from({ length: days }).map((_, i) => {
            const d = T.iso(new Date(m.getFullYear(), m.getMonth(), i + 1));
            const on = d === start || d === end || d === value;
            const mid = start && end && d > start && d < end;
            return (
              <button key={d} type="button" disabled={d < floor} aria-pressed={on} aria-label={T.fmt(d, true)}
                className={"cal-day" + (on ? " on" : "") + (mid ? " mid" : "")} style={i === 0 ? { gridColumnStart: first + 1 } : undefined}
                onClick={() => onPick(d)}>{i + 1}</button>
            );
          })}
        </div>
      </div>
    );
  }

  function DateField({ label, value, placeholder, min, start, end, onChange, clearLabel, align }) {
    const [open, setOpen] = React.useState(false);
    const ref = useDismiss(open, () => setOpen(false));
    const up = useDropUp(open, ref, clearLabel ? 480 : 425);
    const pick = (d) => {
      onChange(d); setOpen(false);
      const b = ref.current && ref.current.querySelector("[data-trigger]");
      if (b) b.focus({ preventScroll: true });
    };
    return (
      <div className={"df" + (open ? " is-open" : "") + (align === "end" ? " df-end" : "")} ref={ref}>
        <button type="button" data-trigger className="cell cell-btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name="calendar" size={20} color="var(--brand-primary)" />
          <span className="cell-txt"><small>{label}</small><b className={value ? "" : "ph"}>{value ? T.fmt(value) : placeholder}</b></span>
        </button>
        {open && (
          <div className={"pop df-pop" + up} role="dialog" aria-label={label}>
            <Calendar value={value} start={start} end={end} min={min} onPick={pick} />
            {clearLabel && <button type="button" className="df-clear" onClick={() => pick(null)}>{clearLabel}</button>}
          </div>
        )}
      </div>
    );
  }

  function BoxStepper({ name, value, onChange }) {
    return (
      <span className="stp">
        <button type="button" aria-label={"Remove one " + name} disabled={value <= 0} onClick={() => onChange(value - 1)}><Icon name="minus" size={16} strokeWidth={2.75} /></button>
        <output aria-label={name}>{value}</output>
        <button type="button" aria-label={"Add one " + name} disabled={value >= 40} onClick={() => onChange(value + 1)}><Icon name="plus" size={16} strokeWidth={2.75} /></button>
      </span>
    );
  }

  // Lucide paths for catalog items the bundled icon set doesn't carry.
  const ITEM_PATHS = {
    mattress: ["M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8", "M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4", "M12 4v6", "M2 18h20"],
    fridge: ["M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z", "M5 10h14", "M9 6v1", "M9 14v3"],
    bike: [[18.5, 17.5, 3.5], [5.5, 17.5, 3.5], [15, 5, 1], "M12 17.5V14l-3-3 4-3 2 3h2"],
    suitcase: ["M6 6h12a2 2 0 0 1 2 2v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a2 2 0 0 1 2-2z", "M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2", "M9 11v6", "M15 11v6"],
    backpack: ["M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z", "M9 6V5a3 3 0 0 1 6 0v1", "M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4", "M8 10h8"],
    monitor: ["M4 3h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", "M8 21h8", "M12 17v4"],
  };
  const ItemIcon = ({ name, size = 30, color = "var(--brand-primary)" }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(ITEM_PATHS[name] || []).map((p, i) => (Array.isArray(p) ? <circle key={i} cx={p[0]} cy={p[1]} r={p[2]} /> : <path key={i} d={p} />))}
    </svg>
  );

  // ── Home page booking card ────────────────────────────────────────
  function Planner({ trip, update, accent }) {
    const [open, setOpen] = React.useState(false);
    const [error, setError] = React.useState("");
    const homeRef = React.useRef(null);
    const delivery = trip.mode === "delivery";
    // The address box grows with its text, so the words sit on the tile's bottom edge.
    React.useLayoutEffect(() => {
      const el = homeRef.current;
      if (!el) return undefined;
      const fit = () => { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; };
      fit();
      window.addEventListener("resize", fit);
      if (document.fonts) document.fonts.ready.then(fit);
      return () => window.removeEventListener("resize", fit);
    }, [trip.home, delivery]);
    const setCount = (id, n) => { setError(""); update({ counts: { ...trip.counts, [id]: n } }); };
    const setCampus = (id) => { setError(""); update({ campus: id }); };
    const { boxes, items, text } = T.tally(trip);
    const sum = T.total(trip);

    const submit = (e) => {
      e.preventDefault();
      if (delivery && !trip.home.trim()) { setError("Add your home address first."); if (homeRef.current) homeRef.current.focus(); return; }
      if (!trip.campus) { setError("Choose your university first."); setOpen(true); return; }
      if (!boxes && !items) { setError("Add at least one box or item."); return; }
      window.S2Ugo(T.href(trip));
    };

    const campusTile = (
      <CampusPicker key="campus" variant="tile" id="hero-campus" value={trip.campus} onChange={setCampus} open={open} setOpen={setOpen}
        error={!!error && !trip.campus && (!delivery || !!trip.home.trim())} label={delivery ? "Deliver to" : "Pick up from"} />
    );
    // Move-in runs from the student's home to campus, so the first tile is typed into.
    const homeTile = (
      <label key="home" className={"tile tile-hub tile-home" + (error && !trip.home.trim() ? " has-error" : "")}>
        <span className="tile-label">We collect from your door</span>
        <span className="tile-chev" aria-hidden="true"><Icon name="map-pin" size={18} /></span>
        <textarea ref={homeRef} rows={1} maxLength={160} autoComplete="street-address" placeholder="Your home address" aria-label="Your home address"
          className={trip.home.length > 52 ? "xs" : trip.home.length > 26 ? "sm" : ""}
          value={trip.home} onChange={(e) => { setError(""); update({ home: e.target.value.replace(/\n/g, " ") }); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (trip.home.trim() && !trip.campus) setOpen(true); } }} />
      </label>
    );
    const hubTile = (
      <div key="hub" className="tile tile-hub">
        <span className="tile-label">Stored at</span>
        <span className="tile-code">2U</span>
        <span className="tile-sub">Our secure warehouse</span>
      </div>
    );

    return (
      <form className="plan" id="book" onSubmit={submit} noValidate aria-label="Book storage">
        <div className="plan-top">
          <div className="seg" role="group" aria-label="What do you need?">
            {[["pickup", "Store my stuff", "package"], ["delivery", "University move-in", "truck"]].map(([m, l, ic]) => (
              <button key={m} type="button" aria-pressed={trip.mode === m} onClick={() => { setError(""); setOpen(false); update({ mode: m, back: null }); }}><Icon name={ic} size={18} />{l}</button>
            ))}
          </div>
        </div>

        <div className="plan-main">
          <div className={"route" + (delivery ? " is-move" : "")}>
            {delivery ? [homeTile, campusTile] : [campusTile, hubTile]}
            <button type="button" className="swap" aria-label={delivery ? "Switch to storing my stuff" : "Switch to move-in delivery"}
              onClick={() => { setError(""); setOpen(false); update({ mode: delivery ? "pickup" : "delivery", back: null }); }}><SwapIcon /></button>
          </div>
          <div className="plan-fields">
            <DateField label={delivery ? "Move-in day" : "Pickup date"} value={trip.date} placeholder="Add a date" start={trip.date} end={trip.back}
              onChange={(d) => update({ date: d, back: trip.back && d && trip.back <= d ? null : trip.back })} />
            {delivery ? (
              <div className="cell cell-note"><Icon name="circle-check" size={20} color="var(--brand-primary)" /><span className="cell-txt"><small>Delivery</small><b>To your room</b></span></div>
            ) : (
              <DateField label="Bring it back" value={trip.back} placeholder="Decide later" min={trip.date} start={trip.date} end={trip.back} align="end"
                clearLabel="Decide later" onChange={(d) => update({ back: d })} />
            )}
            {D.boxes.map((b) => (
              <div className="cell cell-count" key={b.id}>
                <span className="cell-txt"><small>${b.price} a month</small><b>{b.name}</b></span>
                <BoxStepper name={b.name.toLowerCase()} value={trip.counts[b.id] || 0} onChange={(n) => setCount(b.id, n)} />
              </div>
            ))}
            <button type="button" className="cell cell-btn cell-more" onClick={() => window.S2Ugo(T.href(trip) + "&add=items")}>
              <span className="cell-txt"><small>Suitcase, bike, mattress</small><b>{items ? "Other items: " + items : "Add other items"}</b></span>
              <Icon name="plus" size={20} color="var(--brand-primary)" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div className="plan-foot">
          <p className={"plan-msg" + (error ? " is-error" : "")} role={error ? "alert" : undefined}>
            {error}
          </p>
          <p className="plan-price" aria-live="polite"><b>${sum}</b><span>/month</span></p>
          <Button type="submit" size="lg" variant={accent === "purple" ? "primary" : "secondary"} iconRight={<Icon name="arrow-right" size={18} />}>
            {delivery ? "Book a delivery" : "Book a pickup"}
          </Button>
        </div>
      </form>
    );
  }

  Object.assign(window, { ItemIcon, CampusPicker, DateField, StoreCalendar: Calendar, BoxStepper, Planner, SwapIcon });
})();
