/** Shared marketing + dashboard copy (ported from prototype app/data.js). */

import { protectionCopy } from "@/lib/protection-plan"

export const siteContent = {
  brand: {
    proofStars: 4.9,
    stats: [
      ["4", "Atlantic campuses"],
      ["Free", "pickup & delivery"],
    ] as const,
  },

  navLinks: [
    { label: "How it works", href: "/#how" },
    { label: "Compare", href: "/#compare" },
    { label: "Universities", href: "/#universities" },
    { label: "Help", href: "/contact" },
  ],

  /** Storage catalogue — prices are CAD / month. Single source of truth for UI + booking. */
  items: [
    {
      id: "large_box",
      name: "Large box",
      price: 20,
      icon: "box",
      kind: "box" as const,
      dims: '18" × 18" × 16"',
      blurb: "Clothes, books, bedding and kitchen bits.",
    },
    { id: "backpack", name: "Backpack", price: 5, icon: "backpack", kind: "item" as const },
    { id: "carry_on", name: "Carry-on suitcase", price: 20, icon: "suitcase", kind: "item" as const },
    { id: "check_in", name: "Check-in suitcase", price: 30, icon: "suitcase", kind: "item" as const },
    { id: "fridge", name: "Mini-fridge", price: 25, icon: "fridge", kind: "item" as const },
    { id: "bike", name: "Bicycle", price: 40, icon: "bike", kind: "item" as const },
    { id: "monitor", name: "TV / Monitor", price: 16, icon: "monitor", kind: "item" as const },
    { id: "twin_mattress", name: "Twin mattress", price: 50, icon: "mattress", kind: "item" as const },
    { id: "full_mattress", name: "Full mattress", price: 55, icon: "mattress", kind: "item" as const },
    { id: "queen_mattress", name: "Queen mattress", price: 60, icon: "mattress", kind: "item" as const },
    { id: "king_mattress", name: "King mattress", price: 80, icon: "mattress", kind: "item" as const },
  ],

  steps: [
    {
      icon: "calendar-check" as const,
      n: "01",
      title: "Book a pickup",
      body: "Pick your boxes and a one-hour window. We drop boxes off and haul everything away.",
      image: "/marketing/how-step-1-book.png",
    },
    {
      icon: "shield-check" as const,
      n: "02",
      title: "We store it safely",
      body: "Climate-controlled storage — every box catalogued and photographed.",
      image: "/marketing/how-step-2-warehouse.png",
    },
    {
      icon: "truck" as const,
      n: "03",
      title: "We deliver it back",
      body: "Need it back? Request a delivery and we bring it to your door.",
      image: "/marketing/how-step-3-delivery.png",
    },
  ],

  why: [
    { icon: "truck" as const, title: "Free campus pickup & delivery", body: "We come to you. No moving truck, no bribing a friend with a car." },
    { icon: "shield-check" as const, title: protectionCopy.whyTitle, body: protectionCopy.whyBody },
    { icon: "dollar-sign" as const, title: "Pay per item, monthly", body: "Only pay for what you actually store. No oversized locker you half-fill." },
    { icon: "circle-check" as const, title: "Cancel anytime", body: "Month-to-month, no lock-in. Get your stuff back whenever you need it." },
  ],

  whyStats: [
    { figure: "Free", unit: "packaging supplies", body: "Packing supplies come free with every booking, so there's nothing extra to buy." },
    { figure: "$20", unit: "a month per large box", body: "Books, clothes, bedding. Only pay for the boxes you actually store." },
    { figure: "8", unit: "campuses across Atlantic Canada", body: "From Memorial in St. John's to Mount Allison in Sackville." },
  ],

  universities: [
    {
      name: "Memorial University",
      short: "Memorial",
      location: "St. John's, NL",
      logo: "/marketing/logos/memorial.png",
    },
    {
      name: "St. Francis Xavier University",
      short: "StFX",
      location: "Antigonish, NS",
      logo: "/marketing/logos/stfx.png",
    },
    {
      name: "Dalhousie University",
      short: "Dalhousie",
      location: "Halifax, NS",
      logo: "/marketing/logos/dalhousie.png",
    },
    {
      name: "College of the North Atlantic",
      short: "CNA",
      location: "Newfoundland & Labrador",
      logo: "/marketing/logos/cna.png",
    },
  ] as const,

  logoStrip: [
    {
      id: "memorial",
      name: "Memorial University",
      short: "Memorial",
      logo: "/marketing/logos/memorial.png",
    },
    {
      id: "stfx",
      name: "St. Francis Xavier University",
      short: "StFX",
      logo: "/marketing/logos/stfx.png",
    },
    {
      id: "dal",
      name: "Dalhousie University",
      short: "Dalhousie",
      logo: "/marketing/logos/dalhousie.png",
    },
    {
      id: "cna",
      name: "College of the North Atlantic",
      short: "CNA",
      logo: "/marketing/logos/cna.png",
    },
  ] as const,

  testimonials: [
    { quote: "Honestly the easiest part of moving out — they showed up, grabbed my boxes, and that was it.", name: "Priya S.", meta: "2nd year · Memorial" },
    { quote: "I had six boxes, so I paid for six boxes. No giant locker I'd just half-fill all summer.", name: "Jordan T.", meta: "4th year · Dalhousie" },
    { quote: "Everything came back the morning I moved in. Zero stress during exam season — exactly what I needed.", name: "Émile R.", meta: "3rd year · StFX" },
  ],

  faqs: [
    ["How does pricing work?", "You pay a flat $20 a month for each large box you store, and a set monthly price for bigger items. No deposits, no setup fees, and pickup and delivery on campus are always free."],
    ["When can I get my stuff back?", "Anytime. Request a delivery from your dashboard and pick a window — we'll have it back at your door, usually within 48 hours."],
    [protectionCopy.faqQuestion, protectionCopy.faqAnswer],
    ["What if I'm not sure how many items I need?", "Start with your best guess — you can add or remove items anytime, and we'll only ever bill you for what you're actually storing."],
  ] as const,

  compare: [
    ["Pickup & delivery", { us: "Free, to your door", them: "You rent a van & haul it yourself" }],
    ["Pricing", { us: "Per box, monthly", them: "Fixed unit — pay for empty space" }],
    ["Contract", { us: "Month-to-month, cancel anytime", them: "Often locked into 6–12 months" }],
    ["Climate control", { us: true, them: "Extra fee, if offered" }],
    ["Moving boxes", { us: "Delivered to your door on pickup day", them: "You buy and transport them" }],
    ["Protection", { us: protectionCopy.compareUs, them: protectionCopy.compareThem }],
    ["Effort on you", { us: "Pack boxes — that's it", them: "Drive, lift, load, repeat" }],
  ] as const,

  moveIn: [
    { icon: "calendar-check" as const, title: "Book before move-in day", body: "Schedule a drop-off window and skip the chaos of arrival weekend." },
    { icon: "truck" as const, title: "We deliver to your room", body: "Your boxes arrive right at your residence door." },
    { icon: "package-check" as const, title: "Unpack and settle in", body: "Your stuff is ready when you arrive so you can settle in fast." },
  ],

  blog: [
    { id: "summer-checklist", cat: "Moving out", read: "6 min", title: "The end-of-term move-out checklist every student needs", excerpt: "Exams are done, your lease is up, and your room looks like a tornado hit it. Here's how to pack, store, and bounce in a single afternoon.", date: "Jun 12, 2026", tone: "purple" as const, feature: true },
    { id: "pack-like-pro", cat: "Packing tips", read: "4 min", title: "How to pack a box so nothing breaks in storage", excerpt: "Heavy on the bottom, fragile in the middle, label every side. The five rules that keep your mugs in one piece.", date: "Jun 3, 2026", tone: "lime" as const },
    { id: "dorm-vs-apartment", cat: "Campus life", read: "5 min", title: "Dorm or off-campus? What changes for your storage", excerpt: "Residence move-out dates, summer subleases, and why per-box storage beats a locker for both.", date: "May 21, 2026", tone: "soft" as const },
    { id: "mattress-storage", cat: "Big items", read: "3 min", title: "Yes, we'll store your mattress — here's how we keep it fresh", excerpt: "Sealed, wrapped, and stood upright in a climate-controlled bay. What happens to the bulky stuff.", date: "May 9, 2026", tone: "purple" as const },
    { id: "moving-day-hacks", cat: "Moving out", read: "4 min", title: "7 move-in day hacks for a stress-free arrival", excerpt: "Book your delivery for the morning, unpack the essentials box first, and recycle as you go.", date: "Apr 28, 2026", tone: "lime" as const },
    { id: "what-to-store", cat: "Packing tips", read: "5 min", title: "What's actually worth storing over the summer", excerpt: "Winter coats, textbooks, and the mini-fridge: yes. That broken desk lamp: maybe let it go.", date: "Apr 15, 2026", tone: "soft" as const },
  ],

  contactReasons: [
    { icon: "package" as const, title: "Book or change a pickup", body: "Questions about scheduling, box counts, or rescheduling a delivery." },
    { icon: "dollar-sign" as const, title: "Billing & pricing", body: "Anything about monthly charges, receipts, or your payment method." },
    { icon: "graduation-cap" as const, title: "Campus partnerships", body: "Bringing Storage2U to your residence, student union, or society." },
  ],

  contactChannels: [
    { icon: "inbox" as const, label: "Email us", value: "hello@storage2u.ca", note: "We reply within a few hours" },
    { icon: "clock" as const, label: "Support hours", value: "Mon–Sat, 8 AM – 8 PM ET", note: "Extended during move-out season" },
    { icon: "map-pin" as const, label: "Head office", value: "St. John's, NL", note: "Serving Memorial, StFX, Dalhousie & CNA" },
  ],

  dashboard: {
    greeting: "Here's everything you've got stored with us.",
    nav: [
      { id: "storage", label: "My Storage", icon: "package" as const },
      { id: "move-ins", label: "Move-ins", icon: "home" as const },
      { id: "deliveries", label: "Deliveries", icon: "truck" as const },
      { id: "billing", label: "Billing", icon: "dollar-sign" as const },
      { id: "account", label: "Account", icon: "users" as const },
    ],
    sidebarCta: {
      title: "Need to store more?",
      body: "Add boxes any time — we'll pick them up.",
      btn: "Book a pickup",
    },
    placeholders: {
      deliveries: {
        title: "Deliveries",
        body: "Track upcoming drop-offs and request new ones from your active storage cards.",
      },
      billing: {
        title: "Billing",
        body: "Your monthly per-box charges, receipts, and payment method will live here.",
      },
      account: {
        title: "Account",
        body: "Update your campus, contact info, and notification preferences.",
      },
    },
  },
} as const
