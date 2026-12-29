// Storage2U: contact page. Exposes window.ContactPage.
(function () {
  const { Button, Input } = window.Storage2UDesignSystem_694705;
  const Icon = window.Icon;
  const D = window.S2U;
  const Art = window.Art;
  const Field = ({ id, label, full, children }) => <div className={"field" + (full ? " full" : "")}><label htmlFor={id}>{label}</label>{children}</div>;

  function ContactForm() {
    const [sent, setSent] = React.useState(false);
    const [campus, setCampus] = React.useState(null);
    if (sent) {
      return (
        <div className="sheet sent" role="status">
          <Icon name="circle-check" size={64} color="var(--brand-primary)" />
          <h2>Message sent!</h2>
          <p>Thanks for reaching out — we'll get back to you within a few hours.</p>
          <Button variant="outline" onClick={() => setSent(false)}>Send another</Button>
        </div>
      );
    }
    return (
      <div className="sheet">
        <h2>Send us a message</h2>
        <form className="form" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <Field id="c-first" label="First name"><Input id="c-first" autoComplete="given-name" placeholder="Jordan" /></Field>
          <Field id="c-last" label="Last name"><Input id="c-last" autoComplete="family-name" placeholder="Tremblay" /></Field>
          <Field id="c-mail" label="Email" full><Input id="c-mail" type="email" required autoComplete="email" placeholder="you@school.ca" /></Field>
          <Field id="c-campus" label="University" full><window.CampusPicker id="c-campus" allowFull value={campus} onChange={setCampus} /></Field>
          <Field id="c-msg" label="What's up?" full><textarea id="c-msg" required placeholder="Tell us how we can help — pickup question, billing, campus partnership…" /></Field>
          <div className="full form-end">
            <span>We'll only use this to reply to you.</span>
            <Button type="submit" iconRight={<Icon name="arrow-right" size={18} />}>Send message</Button>
          </div>
        </form>
      </div>
    );
  }

  function ContactPage() {
    return (
      <div>
        <window.SiteNav />
        <main>
          <window.PageBand title="Get in touch" art={Art.real ? <Art.Photo name="stack-half" /> : <Art.Stack />}>
            Questions about a pickup, your bill, or bringing Storage2U to your campus? Drop us a line — a real person will get back to you fast.
          </window.PageBand>
          <section className="sec">
            <div className="wrap contact">
              <ContactForm />
              <div>
                <dl className="channels">
                  {D.contactChannels.map((c) => <div key={c.label}><dt>{c.label}</dt><dd>{c.value}<small>{c.note}</small></dd></div>)}
                </dl>
                <div className="nudge">
                  <h3>Already a customer?</h3>
                  <p>Manage pickups, request deliveries, and track your boxes from your dashboard.</p>
                  <Button onClick={() => { window.S2Ugo("dashboard.html"); }} iconRight={<Icon name="arrow-right" size={18} />}>Go to My Storage</Button>
                </div>
              </div>
            </div>
          </section>
          <section className="reasons">
            <div className="wrap">
              <div className="sec-head"><h2>Reach the right team</h2></div>
              <ul>
                {D.contactReasons.map((r) => <li key={r.title}><Icon name={r.icon} size={34} color="var(--brand-primary)" /><h3>{r.title}</h3><p>{r.body}</p></li>)}
              </ul>
            </div>
          </section>
        </main>
        <window.SiteFooter />
      </div>
    );
  }

  window.ContactPage = ContactPage;
})();
