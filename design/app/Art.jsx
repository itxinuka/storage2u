// Storage2U: brand illustrations, drawn in flat SVG from the design-system
// palette. Every scene is built from the same crates, truck and residence.
// Exposes window.Art.
(function () {
  const v = (n) => "var(--" + n + ")";
  const C = {
    p7: v("purple-700"), p6: v("purple-600"), p5: v("purple-500"), p3: v("purple-300"), p1: v("purple-100"), p0: v("purple-50"),
    l6: v("lime-600"), l5: v("lime-500"), l4: v("lime-400"), l2: v("lime-200"), li: v("lime-ink"),
    ink: v("indigo-900"), ink2: v("indigo-700"), w: "#fff", a2: v("lavender-200"), a3: v("lavender-300"), a5: v("lavender-500"),
  };
  const FONT = { fontFamily: "var(--font-sans)", fontWeight: 800, letterSpacing: "-0.03em" };
  const TONES = {
    lime: [C.l5, C.l6, C.l2, C.li], purple: [C.p5, C.p7, C.p3, C.p1], lav: [C.a5, C.p3, C.w, C.p6],
    white: [C.w, C.a3, C.p3, C.p3], ink: [C.ink2, C.ink, C.p5, C.p3],
  };

  // A crate stands on (x, y): y is its base.
  function Crate({ x = 0, y = 0, w = 72, h = 56, tone = "lime" }) {
    const [face, lid, tape, mark] = TONES[tone];
    const r = Math.min(8, h * 0.14), t = h * 0.27;
    return (
      <g transform={`translate(${x} ${y - h})`}>
        <rect width={w} height={h} rx={r} fill={face} />
        <path d={`M0 ${t}V${r}a${r} ${r} 0 0 1 ${r} ${-r}H${w - r}a${r} ${r} 0 0 1 ${r} ${r}V${t}Z`} fill={lid} />
        <rect x={w * 0.41} width={w * 0.18} height={h * 0.46} rx={2} fill={tape} />
        <rect x={w * 0.1} y={h * 0.7} width={w * 0.24} height={h * 0.07} rx={h * 0.035} fill={mark} />
        <rect x={w * 0.1} y={h * 0.82} width={w * 0.15} height={h * 0.07} rx={h * 0.035} fill={mark} />
      </g>
    );
  }

  // 312 wide, 160 tall, standing on (x, y). Faces right unless flipped.
  function Truck({ x = 0, y = 0, s = 1, flip = false }) {
    const t = flip ? `translate(${x + 312 * s} ${y}) scale(${-s} ${s})` : `translate(${x} ${y}) scale(${s})`;
    return (
      <g transform={t}>
        <path d="M212-30v-84a14 14 0 0 1 14-14h32c11 0 18 5 23 14l19 34c4 6 5 10 5 17v33Z" fill={C.l5} />
        <path d="M230-78v-28a6 6 0 0 1 6-6h20c6 0 10 2 13 7l14 27Z" fill={C.ink} />
        <path d="M238-78l15-34h12l-15 34Z" fill={C.ink2} />
        <rect x="232" y="-66" width="17" height="6" rx="3" fill={C.li} />
        <rect x="292" y="-58" width="13" height="13" rx="4" fill={C.w} />
        <rect x="6" y="-36" width="306" height="13" rx="6.5" fill={C.ink} />
        <path d="M0-32v-114a14 14 0 0 1 14-14h176a14 14 0 0 1 14 14v114Z" fill={C.w} />
        <rect y="-58" width="204" height="26" fill={C.p3} />
        <g transform={flip ? "translate(204 0) scale(-1 1)" : undefined}>
          <text x="102" y="-91" textAnchor="middle" fontSize="33" style={FONT} fill={C.ink}>Storage<tspan fill={C.p6}>2U</tspan></text>
        </g>
        {[56, 254].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="-25" r="25" fill={C.ink} />
            <circle cx={cx} cy="-25" r="11" fill={C.a5} />
            <circle cx={cx} cy="-25" r="4" fill={C.p6} />
          </g>
        ))}
      </g>
    );
  }

  function Tree({ x, y, s = 1, tone = "lime" }) {
    const [a, b] = tone === "lime" ? [C.l6, C.l5] : [C.p7, C.p5];
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x="-5" y="-60" width="10" height="60" rx="4" fill={C.ink2} />
        <circle cx="0" cy="-88" r="42" fill={a} />
        <circle cx="-12" cy="-98" r="24" fill={b} />
      </g>
    );
  }

  // Residence hall with a rooftop sign that carries the chosen campus.
  function Residence({ x, y, sign }) {
    const lit = [1, 4, 6, 11];
    const size = sign.length > 7 ? 25 : sign.length > 5 ? 31 : 39;
    return (
      <g transform={`translate(${x} ${y})`}>
        <rect x="58" y="-312" width="8" height="34" fill={C.ink2} /><rect x="180" y="-312" width="8" height="34" fill={C.ink2} />
        <rect y="-286" width="246" height="286" rx="16" fill={C.a3} />
        <rect x="-9" y="-292" width="264" height="20" rx="10" fill={C.w} />
        {Array.from({ length: 12 }).map((_, i) => {
          const cx = 24 + (i % 4) * 54, cy = -250 + Math.floor(i / 4) * 58;
          const on = lit.includes(i);
          return (
            <g key={i}>
              <rect x={cx} y={cy} width="36" height="40" rx="8" fill={on ? C.l5 : C.p6} />
              <rect x={cx + 16} y={cy} width="4" height="40" fill={C.a3} />
            </g>
          );
        })}
        <path d="M94 0v-52a14 14 0 0 1 14-14h30a14 14 0 0 1 14 14V0Z" fill={C.ink} />
        <circle cx="140" cy="-30" r="3.5" fill={C.l5} />
        <rect x="80" y="-76" width="86" height="15" rx="7.5" fill={C.p6} />
        <g className="art-sign" key={sign}>
          <rect x="33" y="-366" width="180" height="62" rx="18" fill={C.l5} />
          <text x="123" y={-335 + size * 0.36} textAnchor="middle" fontSize={size} style={FONT} fill={C.ink}>{sign}</text>
        </g>
      </g>
    );
  }

  const Svg = ({ box, children, className, align = "xMidYMax meet" }) => (
    <svg viewBox={box} className={"art " + (className || "")} preserveAspectRatio={align} aria-hidden="true" focusable="false">{children}</svg>
  );

  // ── Scenes ────────────────────────────────────────────────────────
  function Campus({ sign = "Campus", flip = false, className }) {
    return (
      <Svg box="0 0 740 420" className={className}>
        <circle cx="428" cy="262" r="244" fill={C.p5} />
        <rect x="22" y="150" width="130" height="300" rx="14" fill={C.p7} />
        {[0, 1, 2, 3].map((r) => [0, 1].map((c) => <rect key={r + "-" + c} x={44 + c * 34} y={178 + r * 54} width="18" height="30" rx="5" fill={C.p6} />))}
        <Tree x={46} y={420} s={0.95} />
        <Residence x={92} y={420} sign={sign} />
        <Tree x={372} y={420} s={1.25} tone="purple" />
        <g className="art-drive" key={String(flip)}><Truck x={424} y={420} flip={flip} /></g>
        <Crate x={330} y={420} w={78} h={60} tone="lime" />
        <Crate x={340} y={360} w={62} h={48} tone="white" />
      </Svg>
    );
  }

  function BookIt() {
    return (
      <Svg box="0 0 380 230">
        <Crate x={28} y={230} w={112} h={86} tone="purple" />
        <Crate x={40} y={144} w={86} h={62} tone="lime" />
        <g transform="translate(168 26)">
          <rect width="184" height="204" rx="22" fill={C.w} />
          <path d="M0 52V22A22 22 0 0 1 22 0h140a22 22 0 0 1 22 22v30Z" fill={C.p6} />
          <rect x="44" y="-12" width="12" height="32" rx="6" fill={C.ink} /><rect x="128" y="-12" width="12" height="32" rx="6" fill={C.ink} />
          {Array.from({ length: 16 }).map((_, i) => {
            const x = 20 + (i % 4) * 38, y = 70 + Math.floor(i / 4) * 32;
            return i === 9
              ? <g key={i}><rect x={x - 5} y={y - 5} width="40" height="32" rx="10" fill={C.l5} /><path d={`M${x + 7} ${y + 11}l6 6 11-12`} fill="none" stroke={C.ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></g>
              : <rect key={i} x={x} y={y} width="30" height="22" rx="7" fill={C.a3} />;
          })}
        </g>
      </Svg>
    );
  }

  function Shelves({ frame = C.ink, className }) {
    const rows = [
      [[30, 74, 52, "lime"], [112, 60, 44, "white"], [180, 84, 58, "lav"], [272, 72, 46, "lime"]],
      [[34, 88, 58, "white"], [130, 70, 50, "lav"], [208, 62, 44, "lime"], [278, 68, 56, "white"]],
    ];
    return (
      <Svg box="0 0 380 230" className={className}>
        {rows.map((r, i) => r.map(([x, w, h, t]) => <Crate key={i + "-" + x} x={x} y={i ? 210 : 104} w={w} h={h} tone={t} />))}
        {[104, 210].map((y) => <rect key={y} x="14" y={y} width="352" height="12" rx="6" fill={frame} />)}
        {[14, 354].map((x) => <rect key={x} x={x} y="16" width="12" height="214" rx="6" fill={frame} />)}
      </Svg>
    );
  }

  function Doorstep() {
    return (
      <Svg box="0 0 380 230">
        <path d="M18 230V58a18 18 0 0 1 18-18h76a18 18 0 0 1 18 18v172Z" fill={C.w} />
        <path d="M32 230V68a14 14 0 0 1 14-14h56a14 14 0 0 1 14 14v162Z" fill={C.p6} />
        <circle cx="102" cy="148" r="5" fill={C.l5} />
        <rect x="52" y="78" width="44" height="30" rx="9" fill={C.p3} />
        <Crate x={118} y={230} w={52} h={40} tone="purple" />
        <Truck x={180} y={230} s={0.62} flip />
      </Svg>
    );
  }

  function Room({ flag = "2U" }) {
    const size = flag.length > 7 ? 21 : flag.length > 5 ? 26 : 34;
    return (
      <Svg box="0 -190 620 650">
        <rect y="386" width="620" height="74" fill={C.p6} />
        <g transform="translate(330 -112)">
          <rect width="244" height="262" rx="28" fill={C.w} />
          <rect x="16" y="16" width="212" height="230" rx="16" fill={C.ink} />
          <circle cx="172" cy="76" r="25" fill={C.l5} />
          <path d="M16 246v-46h36v-34h44v52h30v-30h50v40h52v2a16 16 0 0 1-16 16Z" fill={C.p7} />
          <rect x="115" y="16" width="14" height="230" fill={C.w} />
        </g>
        <g transform="translate(-26 -102) scale(1.18)"><g key={flag} className="art-sign">
          <path d="M58 78l218 46-218 46Z" fill={C.p6} />
          <rect x="52" y="70" width="10" height="108" rx="5" fill={C.ink} />
          <text x="78" y={124 + size * 0.36} fontSize={size} style={FONT} fill={C.w}>{flag}</text>
        </g></g>
        <rect x="34" y="236" width="20" height="172" rx="10" fill={C.ink} />
        <rect x="334" y="304" width="16" height="104" rx="8" fill={C.ink} />
        <rect x="42" y="340" width="302" height="38" rx="10" fill={C.ink2} />
        <rect x="52" y="296" width="288" height="50" rx="18" fill={C.w} />
        <rect x="62" y="268" width="88" height="42" rx="20" fill={C.a3} />
        <path d="M150 284h168a24 24 0 0 1 24 24v44H150Z" fill={C.l5} /><rect x="150" y="284" width="26" height="68" fill={C.l6} />
        <Crate x={392} y={420} w={122} h={92} tone="lime" />
        <Crate x={408} y={328} w={92} h={68} tone="white" />
        <Crate x={506} y={430} w={86} h={64} tone="purple" />
      </Svg>
    );
  }

  // Low street strip that stands on the edge below it.
  function Street({ className }) {
    return (
      <Svg box="0 0 900 210" className={className} align="xMaxYMax meet">
        <Tree x={70} y={210} s={1.1} tone="purple" />
        <Crate x={130} y={210} w={104} h={78} tone="purple" />
        <Crate x={142} y={132} w={76} h={56} tone="lime" />
        <Crate x={240} y={210} w={86} h={64} tone="white" />
        <Truck x={360} y={210} s={1.12} />
        <Tree x={788} y={210} s={1.3} /><Tree x={858} y={210} s={0.9} tone="purple" />
      </Svg>
    );
  }

  function Stack({ className }) {
    return (
      <Svg box="0 0 420 260" className={className}>
        <circle cx="216" cy="196" r="164" fill={C.p5} />
        <Crate x={52} y={260} w={132} h={98} tone="white" />
        <Crate x={190} y={260} w={150} h={112} tone="lime" />
        <Crate x={82} y={162} w={92} h={66} tone="lime" />
        <Crate x={206} y={148} w={112} h={80} tone="lav" />
        <Crate x={226} y={68} w={70} h={50} tone="white" />
        <Tree x={376} y={260} s={0.9} />
      </Svg>
    );
  }

  // ── Renders ───────────────────────────────────────────────────────
  // The main (pop) pages use 3D renders of real boxes from app/img in place of
  // the drawings above. Set real to false to go back to the drawings.
  const real = true;
  const Photo = ({ name, alt = "", className = "", ...rest }) => <img className={"photo " + className} src={"app/img/" + name + ".webp"} alt={alt} {...rest} />;

  // Hero stack. It grows with the number of boxes on the booking card, and the
  // chosen campus is printed on the shipping label of the front box.
  function HeroStack({ boxes = 4, code = "2U" }) {
    const now = boxes <= 3 ? "few" : boxes <= 8 ? "half" : "whole";
    const size = Math.min(330, 1080 / (code.length * 0.64));
    return (
      <div className="hero-art stack">
        {["few", "half", "whole"].map((n) => (
          <Photo key={n} name={"stack-" + n} className={n === now ? "is-on" : ""} alt={n === now ? "Storage2U moving boxes, taped and labelled" : ""} />
        ))}
        <svg viewBox="0 0 1000 720" aria-hidden="true" focusable="false">
          <g transform="matrix(.0718 -.01358 .0008 .0836 417.4 458.8)">
            <text key={code} x="62" y={345 + size * 0.36} fontSize={size} style={FONT} fill={C.ink}>{code}</text>
          </g>
        </svg>
      </div>
    );
  }

  window.Art = { Crate, Truck, Campus, BookIt, Shelves, Doorstep, Room, Street, Stack, Svg, C, real, Photo, HeroStack };
})();
