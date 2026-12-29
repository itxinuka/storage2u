// Storage2U: marketing landing page. Exposes window.Landing.
(function () {
  const { Button, Avatar } = window.Storage2UDesignSystem_694705;
  const Icon = window.Icon;
  const D = window.S2U;
  const T = window.S2UTrip;
  const Art = window.Art;
  const Arrow = () => <Icon name="arrow-right" size={18} />;

  const HEADLINES = {
    worries: ["Storage worries,", "gone."],
    simple: ["Storage made simple —", "we pick up, you relax."],
    room: ["Out of room?", "We'll take it from here."],
  };
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toCard = () => {
    const el = document.getElementById("book");
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 110, behavior: calm() ? "auto" : "smooth" });
  };

  function Hero({ layout, headlineKey, accent, trip, update }) {
    const [a, b] = HEADLINES[headlineKey] || HEADLINES.simple;
    const campus = T.campus(trip.campus);
    return (
      <section className={"hero hero-" + layout}>
        <div className="wrap">
          <div className="hero-top">
            <div className="hero-copy">
              <h1>{a} <em>{b}</em></h1>
              <p>Tell us your campus and how many boxes you've got. We grab them from your dorm, store them safely, and bring them back when you need them.</p>
            </div>
            {Art.real
              ? <Art.HeroStack boxes={trip.counts.large || 0} code={campus ? campus.short : "2U"} />
              : <Art.Campus className="hero-art" sign={campus ? campus.short : "Campus"} flip={trip.mode === "delivery"} />}
          </div>
          <window.Planner trip={trip} update={update} accent={accent} />
        </div>
      </section>
    );
  }

  // Moving strip of campus logos (files in app/img/logos/, sizes in data.js).
  // A campus with no logo shows its name instead.
  function CampusStrip() {
    const [paused, setPaused] = React.useState(false);
    const row = (copy) => (
      <ul key={copy} aria-hidden={copy ? true : undefined}>
        {D.campuses.map((c) => (
          <li key={c.id}>{c.logo ? <img src={"app/img/logos/" + c.logo} alt={c.name} width={c.w} height={c.h} /> : <><b>{c.short}</b><span>{c.name}</span></>}</li>
        ))}
      </ul>
    );
    return (
      <section className={"strip" + (paused ? " is-paused" : "")} aria-label="Universities we serve">
        <div className="wrap strip-head">
          <h2>Universities we serve</h2>
          <button type="button" aria-label={paused ? "Play the moving list" : "Pause the moving list"} onClick={() => setPaused(!paused)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">{paused ? <path d="M3 1.5v11l9-5.500z" /> : <path d="M2.500 1.500h3v11h-3zM8.500 1.500h3v11h-3z" />}</svg>
          </button>
        </div>
        <div className="strip-view"><div className="strip-track">{[0, 1, 2, 3].map(row)}</div></div>
      </section>
    );
  }

  function HowItWorks() {
    const art = Art.real
      ? [<Art.Photo name="book-phone" alt="Hand holding a phone open on the Storage2U booking page" />, <Art.Photo name="warehouse" alt="Warehouse aisle with boxes and suitcases on racking" />, <Art.Photo name="room-delivery" alt="Student carrying a Storage2U box into her residence room" />]
      : [<Art.BookIt />, <Art.Shelves />, <Art.Doorstep />];
    return (
      <section className="sec" id="how">
        <div className="wrap">
          <div className="sec-head">
            <h2>Storage worries gone in three steps</h2>
            <p>We handle the heavy lifting — literally — so you can focus on exams, summer plans, and actually moving out.</p>
          </div>
          <ol className="steps">
            {D.steps.map((s, i) => (
              <li key={s.n} className={"step step-" + (i + 1)}>
                <div className="step-txt"><h3>{i + 1}. {s.title}</h3><p>{s.body}</p></div>
                {art[i]}
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  function Why({ alt = false }) {
    const figure = alt ? D.whyStats.map((s) => s.figure) : ["$0", "$500", "$" + T.price("large"), "0"];
    const unit = alt ? D.whyStats.map((s) => s.unit) : ["to pick up or drop off", "of cover on every box", "a month for a large box", "months of lock-in"];
    const facts = alt ? D.whyStats.map((s) => ({ title: s.unit, body: s.body })) : D.why;
    return (
      <section className="why" id="why">
        <div className="why-photo">
          <img src="app/img/move-day.webp" alt="Movers carrying boxes from a university residence to a van with a student" loading="lazy" />
          <div className="wrap">
            <h2>Built for student life</h2>
            <p>No vans to rent, no contracts to sign, no locker you outgrow or half-fill. Just the boxes you have, stored for as long as you need.</p>
          </div>
        </div>
        <div className="wrap">
          <dl className={"facts" + (facts.length === 3 ? " facts-3" : "")}>
            {facts.map((w, i) => (
              <div key={w.title}>
                <dt><b>{figure[i]}</b> {unit[i]}</dt>
                <dd>{w.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    );
  }

  function Comparison({ onBook }) {
    const us = (x) => (x === true ? "Included" : x);
    const them = (x) => (x === false ? "Not included" : x);
    return (
      <section className="sec" id="compare">
        <div className="wrap">
          <div className="sec-head">
            <h2>Storage2U vs. renting a unit</h2>
            <p>Traditional self-storage means a van, a contract, and a half-empty locker across town. We come to you and you pay for the boxes you actually have.</p>
          </div>
          <table className="cmp">
            <thead>
              <tr><td></td><th scope="col" className="us">Storage2U</th><th scope="col">Self-storage unit</th></tr>
            </thead>
            <tbody>
              {D.compare.map(([f, val]) => (
                <tr key={f}>
                  <th scope="row">{f}</th>
                  <td className="us"><span><Icon name="check" size={18} color="var(--brand-accent)" strokeWidth={3.5} />{us(val.us)}</span></td>
                  <td className="them"><span className="cmp-who">Self-storage: </span>{them(val.them)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td></td><td className="us"><Button variant="secondary" fullWidth onClick={onBook}>Book a Pickup</Button></td><td></td></tr></tfoot>
          </table>
        </div>
      </section>
    );
  }

  function MoveIn({ campus }) {
    return (
      <section className="movein" id="movein">
        <div className="movein-art">{Art.real ? <Art.Photo name="move-in-family" alt="A student and his parents outside residence with moving boxes, bags and a suitcase" /> : <Art.Room flag={campus ? campus.short : "2U"} />}</div>
        <div className="movein-copy">
          <h2>Not just <span className="nb">move-out</span> — we handle <span className="nb">move-in</span></h2>
          <p className="lead">Same service, other direction. Storing over the summer? We'll deliver everything to your new room on move-in day. New to campus? Ship your boxes ahead and we'll have them waiting.</p>
          <ul>
            {D.moveIn.map((m) => (
              <li key={m.title}><Icon name={m.icon} size={24} color="var(--brand-primary)" /><div><h3>{m.title}</h3><p>{m.body}</p></div></li>
            ))}
          </ul>
          <Button size="lg" onClick={() => { window.S2Ugo("booking.html?mode=delivery"); }} iconRight={<Arrow />}>Book a move-in delivery</Button>
        </div>
      </section>
    );
  }

  function Universities({ trip, update }) {
    const regions = [...new Set(D.campuses.map((c) => c.region))];
    return (
      <section className="sec" id="universities">
        <div className="wrap">
          <div className="sec-head">
            <h2>We serve your university</h2>
            <p>{T.anyFull ? <>We're booking at <b>{T.openCampuses.map((c) => c.name).join(" and ").replace("College", "the College")}</b> right now. Our other campuses are fully booked for the time being.</> : <>Storage2U runs at {D.campuses.length} campuses across Atlantic Canada. Pick yours to start a booking.</>}</p>
          </div>
          <div className="board">
            {regions.map((r) => (
              <div className="board-region" key={r}>
                <h3>{r}</h3>
                {D.campuses.filter((c) => c.region === r).map((c) => (c.full ? (
                  <div className="board-full" key={c.id}>
                    <b>{c.short}</b>
                    <span>{c.name}<small>{c.city}</small></span>
                    <em className="tag-full">Fully booked</em>
                  </div>
                ) : (
                  <button type="button" key={c.id} aria-pressed={trip.campus === c.id} onClick={() => { update({ campus: c.id }); toCard(); }}>
                    <b>{c.short}</b>
                    <span>{c.name}<small>{c.city}</small>{T.anyFull && <em className="tag-open">Booking open</em>}</span>
                    <Icon name={trip.campus === c.id ? "check" : "arrow-right"} size={18} strokeWidth={trip.campus === c.id ? 3 : 2} />
                  </button>
                )))}
                {r === regions[regions.length - 1] && <a href="contact.html">Somewhere else? Tell us where to go next.</a>}
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  function Testimonials() {
    const tones = ["lime", "purple", "soft"];
    return (
      <section className="sec sec-stories">
        <div className="wrap">
          <div className="sec-head"><h2>Moving out, minus the stress</h2></div>
          <div className="quotes">
            {D.testimonials.map((t, i) => (
              <figure key={t.name} className={"quote quote-" + (i + 1)}>
                <blockquote>“{t.quote}”</blockquote>
                <figcaption><Avatar name={t.name} size={48} tone={tones[i % 3]} /><span><b>{t.name}</b>{t.meta}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    );
  }

  function Closing({ onBook, campus }) {
    return (
      <section className="closing">
        <div className="wrap closing-in">
          <div>
            <h2>Ready to clear out your room?</h2>
            <p>Book a pickup{campus ? " at " + campus.short : ""} in two minutes. We'll grab your boxes, store them safely, and bring them back whenever you need them.</p>
            <div className="closing-act">
              <Button variant="secondary" size="lg" onClick={onBook} iconRight={<Arrow />}>Book a Pickup</Button>
              <a href="dashboard.html">See my storage</a>
            </div>
          </div>
          {Art.real ? <Art.Photo name="stack-whole" className="closing-photo" /> : <Art.Street className="closing-art" />}
        </div>
      </section>
    );
  }

  // Help strip above the footer. The logo is printed on the shirt in the photo.
  function Questions() {
    const mail = D.contactChannels[0].value;
    return (
      <section className="ask" aria-labelledby="ask-h">
        <div className="wrap ask-in">
          <Art.Photo name="team" className="ask-photo" width="700" height="1070" loading="lazy" alt="Smiling Storage2U team member in a white Storage2U T-shirt" />
          <div className="ask-copy">
            <h2 id="ask-h">Questions?</h2>
            <p>Our team is here to help. <span style={{ whiteSpace: "nowrap" }}>{D.contactChannels[1].value}</span></p>
            <div className="ask-links">
              <a href={"mailto:" + mail}>{mail}</a>
              <a href="contact.html">Send us a message</a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const TWEAKS = /*EDITMODE-BEGIN*/{
    "heroLayout": "split",
    "headline": "simple",
    "corners": "round",
    "accent": "lime"
  }/*EDITMODE-END*/;

  function Landing({ stories = true, altStats = false }) {
    const [t, setTweak] = window.useTweaks(TWEAKS);
    const [trip, update] = T.useTrip();
    const campus = T.campus(trip.campus);
    React.useEffect(() => { document.documentElement.setAttribute("data-round", t.corners); }, [t.corners]);
    // With a campus already picked go straight to booking, otherwise back to the card.
    const book = () => { if (trip.campus) window.S2Ugo(T.href({ ...trip, mode: "pickup" })); else toCard(); };
    const headlineOpts = [
      { value: "worries", label: "Storage worries, gone." },
      { value: "simple", label: "Storage made simple…" },
      { value: "room", label: "We'll take it from here." },
    ];
    return (
      <div>
        <window.SiteNav home accent={t.accent} />
        <main>
          <Hero layout={t.heroLayout} headlineKey={t.headline} accent={t.accent} trip={trip} update={update} />
          <CampusStrip />
          <HowItWorks />
          <Why alt={altStats} />
          <Comparison onBook={book} />
          <MoveIn campus={campus} />
          <Universities trip={trip} update={update} />
          {stories && <Testimonials />}
          <Closing onBook={book} campus={campus} />
          <Questions />
        </main>
        <window.SiteFooter />

        <window.TweaksPanel title="Tweaks">
          <window.TweakSection label="Hero" />
          <window.TweakRadio label="Layout" value={t.heroLayout}
            options={[{ value: "split", label: "Split" }, { value: "centered", label: "Centered" }]}
            onChange={(v) => setTweak("heroLayout", v)} />
          <window.TweakSelect label="Headline" value={t.headline} options={headlineOpts}
            onChange={(v) => setTweak("headline", v)} />
          <window.TweakSection label="Style" />
          <window.TweakRadio label="Corners" value={t.corners}
            options={[{ value: "round", label: "Round" }, { value: "soft", label: "Soft" }, { value: "sharp", label: "Sharp" }]}
            onChange={(v) => setTweak("corners", v)} />
          <window.TweakRadio label="Accent" value={t.accent}
            options={[{ value: "lime", label: "Lime" }, { value: "purple", label: "Purple" }]}
            onChange={(v) => setTweak("accent", v)} />
        </window.TweaksPanel>
      </div>
    );
  }

  window.Landing = Landing;
})();
