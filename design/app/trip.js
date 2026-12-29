// Storage2U: the booking a visitor is building. The home page card, the booking
// wizard and the campus list all read and write this one object, so a campus
// picked on the home page is still picked at checkout. Exposes window.S2UTrip.
(function () {
  const D = window.S2U;
  const KEY = "s2u-trip";
  const EMPTY = { mode: "pickup", campus: null, home: "", counts: { large: 4 }, date: null, back: null, drop: null, own: false };
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const okDate = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || "") && s >= iso(new Date()) ? s : null);
  const addDays = (s, n) => { const d = parse(s); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  // First day empty boxes can arrive.
  const firstDrop = () => addDays(iso(new Date()), D.boxDrop.lead);
  const catalog = [...D.boxes, ...D.items];
  const price = (id) => (catalog.find((x) => x.id === id) || {}).price || 0;
  const campus = (id) => D.campuses.find((c) => c.id === id) || null;
  const openCampuses = D.campuses.filter((c) => !c.full);
  const anyFull = openCampuses.length < D.campuses.length;
  const openText = openCampuses.map((c) => c.short).join(" and ");

  function clean(t) {
    const counts = {};
    // Bookings saved before there was one box size counted medium boxes too.
    if (t.counts && t.counts.medium) t = { ...t, counts: { ...t.counts, large: (Number(t.counts.large) || 0) + (Number(t.counts.medium) || 0) } };
    Object.entries(t.counts || {}).forEach(([id, n]) => {
      const v = Math.max(0, Math.min(40, Math.floor(Number(n) || 0)));
      if (v && price(id)) counts[id] = v;
    });
    const date = okDate(t.date);
    const back = okDate(t.back);
    const drop = okDate(t.drop);
    return {
      mode: t.mode === "delivery" ? "delivery" : "pickup",
      campus: campus(t.campus) && !campus(t.campus).full ? t.campus : null,
      home: String(t.home || "").slice(0, 160),
      counts, date, back: back && (!date || back > date) ? back : null,
      drop: drop && drop >= firstDrop() && (!date || drop < date) ? drop : null, // day the empty boxes arrive
      own: t.own === true, // packing in their own boxes, so no drop-off
    };
  }
  function load() {
    let t = EMPTY;
    try { t = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { /* storage blocked */ }
    const q = new URLSearchParams(window.location.search);
    if (q.get("mode")) t = { ...t, mode: q.get("mode") };
    if (q.get("campus")) {
      t = { ...t, campus: q.get("campus"), date: q.get("date"), back: q.get("back"),
        counts: { ...t.counts, large: q.get("large") } };
      D.items.forEach((it) => { if (q.has(it.id)) t.counts[it.id] = q.get(it.id); });
    }
    return clean(t);
  }
  function save(t) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) { /* storage blocked */ } }
  // The home address stays in storage and is never put in the link.
  function href(t) {
    const q = new URLSearchParams({ mode: t.mode });
    if (t.campus) {
      q.set("campus", t.campus); q.set("large", t.counts.large || 0);
      D.items.forEach((it) => q.set(it.id, t.counts[it.id] || 0));
      if (t.date) q.set("date", t.date);
      if (t.back) q.set("back", t.back);
    }
    return "booking.html?" + q.toString();
  }
  const total = (t) => Object.entries(t.counts).reduce((s, [id, n]) => s + price(id) * n, 0);
  const tally = (t) => {
    const boxIds = D.boxes.map((b) => b.id);
    let boxes = 0, items = 0;
    Object.entries(t.counts).forEach(([id, n]) => { if (boxIds.includes(id)) boxes += n; else items += n; });
    const say = (n, one, many) => n + " " + (n === 1 ? one : many);
    return { boxes, items, text: [boxes || !items ? say(boxes, "box", "boxes") : null, items ? say(items, "item", "items") : null].filter(Boolean).join(", ") };
  };
  const needsDrop = (t) => !t.own && tally(t).boxes > 0;
  const fmt = (s, long) => parse(s).toLocaleDateString("en-CA", long
    ? { weekday: "long", month: "long", day: "numeric" }
    : { weekday: "short", month: "short", day: "numeric" });

  function useTrip() {
    const [trip, setTrip] = React.useState(load);
    const update = (patch) => setTrip((t) => {
      const next = { ...t, ...patch };
      save(next);
      return next;
    });
    return [trip, update];
  }
  window.S2UTrip = { useTrip, load, save, href, total, tally, fmt, price, campus, openCampuses, anyFull, openText, iso, parse, addDays, daysBetween, firstDrop, needsDrop };
})();
