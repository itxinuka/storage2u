// Storage2U: shared site chrome for every public page. Exposes window.SiteNav,
// window.SiteFooter and window.PageBand.
(function () {
  const { Button, Logo } = window.Storage2UDesignSystem_694705;
  const Icon = window.Icon;
  const D = window.S2U;
  const BOOK = "booking.html?mode=pickup";
  const go = (url) => () => { window.S2Ugo(url); };
  const LINKS = D.navLinks.map((l) => [l, l === "Help" ? "contact.html" : "index.html#" + l.split(" ")[0].toLowerCase()]);

  // On the home page pass `home` so section links scroll instead of reloading.
  function SiteNav({ home = false, accent = "lime" }) {
    const [open, setOpen] = React.useState(false);
    const url = (h) => (home ? h.replace("index.html#", "#") : h);
    const cta = accent === "purple" ? { style: { background: "#fff", color: "var(--brand-primary)" } } : { variant: "secondary" };
    return (
      <header className="nav">
        <div className="wrap nav-in">
          <a className="nav-logo" href="index.html" aria-label="Storage2U home"><Logo size={36} onColor /></a>
          <nav className="nav-links" aria-label="Main">
            {LINKS.map(([l, h]) => <a key={l} href={url(h)}>{l}</a>)}
          </nav>
          <div className="nav-act">
            <a className="nav-sign" href="dashboard.html">Sign in</a>
            <Button size="sm" {...cta} onClick={go(BOOK)}>Book a Pickup</Button>
            <button type="button" className="nav-burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
              <Icon name={open ? "x" : "menu"} size={24} />
            </button>
          </div>
        </div>
        {open && (
          <nav className="nav-menu wrap" aria-label="Menu">
            {LINKS.map(([l, h]) => <a key={l} href={url(h)} onClick={() => setOpen(false)}>{l}</a>)}
            <a href="dashboard.html">Sign in</a>
          </nav>
        )}
      </header>
    );
  }

  // Purple title band for sub-pages, with artwork standing on its lower edge.
  function PageBand({ title, children, art }) {
    return (
      <section className="band">
        <div className="wrap band-in">
          <div className="band-copy"><h1>{title}</h1><p>{children}</p></div>
          <div className="band-art">{art}</div>
        </div>
      </section>
    );
  }

  function SiteFooter() {
    const cols = [
      ["Product", [["How it works", "index.html#how"], ["Compare", "index.html#compare"], ["Move-in service", "booking.html?mode=delivery"], ["Book a pickup", BOOK]]],
      ["Company", [["About us", "#"], ["Careers", "#"], ["Blog", "blog.html"], ["Contact", "contact.html"]]],
      ["Support", [["Help centre", "contact.html"], ["Track a delivery", "dashboard.html"], ["Staff login", "ops.html"], ["Terms", "#"]]],
    ];
    return (
      <footer className="foot">
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <Logo size={44} onColor />
              <p>On-demand storage for Canadian students. We pick up, you relax.</p>
            </div>
            {cols.map(([title, links]) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>{links.map(([l, href]) => <li key={l}><a href={href}>{l}</a></li>)}</ul>
              </div>
            ))}
          </div>
          <div className="foot-end">
            <p>© 2026 Storage2U Technologies Inc. Made in Canada.</p>
            <p>Privacy · Terms · Cookies</p>
          </div>
        </div>
      </footer>
    );
  }

  Object.assign(window, { SiteNav, SiteFooter, PageBand });
})();
