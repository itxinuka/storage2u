// Storage2U: blog index page. Exposes window.BlogPage.
(function () {
  const { Button, Input } = window.Storage2UDesignSystem_694705;
  const Icon = window.Icon;
  const D = window.S2U;
  const Art = window.Art;

  // Each category has its own drawing; colours follow the post's tone.
  const CAT_ART = {
    "Moving out": () => <Art.Svg box="0 0 320 170"><Art.Truck x={4} y={170} /></Art.Svg>,
    "Packing tips": ({ tone }) => (
      <Art.Svg box="0 0 320 170">
        <Art.Crate x={30} y={170} w={124} h={94} tone={tone === "lime" ? "purple" : "lime"} /><Art.Crate x={164} y={170} w={126} h={104} tone="white" /><Art.Crate x={52} y={76} w={84} h={60} tone={tone === "lime" ? "white" : "purple"} />
      </Art.Svg>
    ),
    "Campus life": () => <Art.Doorstep />,
    "Big items": () => <Art.Shelves />,
  };

  // Photo for each category on the main site.
  const CAT_PHOTO = { "Moving out": "hall", "Campus life": "pick", "Big items": "aisle" };
  const photoFor = (p) => CAT_PHOTO[p.cat] || (p.tone === "lime" ? "four-medium" : "two-large");

  function BlogPage() {
    const feature = D.blog.find((p) => p.feature) || D.blog[0];
    return (
      <div>
        <window.SiteNav />
        <main>
          <window.PageBand title="Move-out tips, minus the stress" art={Art.real ? <Art.Photo name="stack-half" /> : <Art.Stack />}>
            Packing hacks, move-in guides, and the occasional behind-the-scenes from the warehouse — written for students, by people who haul boxes for a living.
          </window.PageBand>
          <section className="sec">
            <div className="wrap">
              <article className="feature">
                <div className="feature-copy">
                  <p className="meta">Featured. {feature.cat}, {feature.read} read</p>
                  <h2>{feature.title}</h2>
                  <p>{feature.excerpt}</p>
                  <Button iconRight={<Icon name="arrow-right" size={18} />}>Read the guide</Button>
                </div>
                <div className="feature-art">{Art.real ? <Art.Photo name="stack-few" /> : <Art.BookIt />}</div>
              </article>
              <div className="posts">
                {D.blog.filter((p) => p !== feature).map((p) => {
                  const Pic = CAT_ART[p.cat] || CAT_ART["Packing tips"];
                  return (
                    <article className="post" key={p.id}>
                      <div className={"post-art " + p.tone}>{Art.real ? <Art.Photo name={photoFor(p)} className={/medium|large/.test(photoFor(p)) ? "is-cut" : ""} /> : <Pic tone={p.tone} />}</div>
                      <p className="meta">{p.cat}, {p.read} read</p>
                      <h2>{p.title}</h2>
                      <p>{p.excerpt}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
          <section className="closing">
            <div className="wrap letter">
              <div><h2>Storage tips in your inbox</h2><p>One short email a month — move-out reminders, packing tricks, and student deals. No spam, unsubscribe anytime.</p></div>
              <form onSubmit={(e) => e.preventDefault()}>
                <Input size="lg" type="email" aria-label="Email address" autoComplete="email" placeholder="you@school.ca" />
                <Button size="lg" type="submit" variant="secondary">Subscribe</Button>
              </form>
            </div>
          </section>
        </main>
        <window.SiteFooter />
      </div>
    );
  }

  window.BlogPage = BlogPage;
})();
