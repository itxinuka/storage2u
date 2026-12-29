# Storage2U design: Cursor handoff

This folder is the approved design for the Storage2U public site, as working HTML/React pages.
Treat it as the visual and interaction spec. **Do not ship this code as it is**: it runs React from a
CDN and compiles in the browser. Port it into the real app one piece at a time.

If this file and `README.md` disagree, this file wins.

## Look at it first
- Run `npx serve .` in this folder and open the address it prints. (Opening the files directly will not work.)
- Or look in `screenshots/`, which has every page at desktop and phone size.

## How to use it with Cursor
1. Copy this folder into your repo as `/design`. Exclude it from the build, lint and type check.
2. Paste the prompts below one at a time. Check each result against the matching screenshot, then commit.

## Rules for every prompt
- Check `package.json` first and use the stack that is there. Do not add React from a CDN, Babel, or `window.*` globals.
- Match layout, spacing, copy, colours and breakpoints. This is a port, not a redesign.
- Colours, radius, type and shadows come from `_ds/*/tokens/*.css`. Map them into the app's theme once and reuse them.
- Reuse the app's existing auth, database, payment, email and distance-pricing code. Do not replace any of it.
- Keep the accessibility: real buttons and labels, visible focus, reduced-motion support, the marquee pause button.

## Where things are
| File | What it holds |
|---|---|
| `app/data.js` | All copy, prices, campuses (`full: true` means fully booked). Ignore `ops` and `driver`: sample data |
| `app/trip.js` | The booking in progress, shared by the home card and the wizard |
| `app/Planner.jsx` | Home booking card, university picker, calendar, box counter |
| `app/Landing.jsx` | Home page sections, top to bottom in `Landing()` |
| `app/Booking.jsx` | 5-step wizard, pickup and move-in modes (see `MODES`) |
| `app/Chrome.jsx` | Shared nav and footer |
| `app/Dashboard.jsx`, `Contact.jsx`, `Blog.jsx` | The other public pages |
| `app/pop.css` | Styles for all public pages. Phone and tablet rules are at the end |
| `app/img/` | Photos, box pictures, campus logos |
| `ops.html`, `app/Ops*.jsx`, `app/site.css` | Staff console. It has its own guide: `OPS_HANDOFF.md` |

`app/tweaks-panel.jsx` is a design-time tool. Do not port it.
The four `image-slot` rules in `site.css` are leftovers.
`index.html` renders the home page with `stories={false} altStats`: no testimonials, and the "Free / $20 / 8" stats.

## Behaviour to keep
- **One box size:** Large box, 18 × 18 × 16 in, $20 a month. All prices are in `boxes` and `items` in `app/data.js`.
- **Two modes.** "Store my stuff" goes campus to warehouse. "University move-in" goes home address to campus.
  `/booking?mode=delivery` opens move-in directly.
- **The home address is personal data.** Never put it in a URL, analytics event or log.
- **Fully booked campuses** show in the picker and the campus list but cannot be chosen when booking. Enforce this on the
  server too. The contact form still allows them.
- **"Add other items"** (the fourth cell on the home card) opens booking scrolled to "Common items", with the current choices carried over.
- **Nothing picked yet:** pressing Book shows an error and opens the campus list, or focuses the address in move-in mode.
- **Empty boxes come first.** On the Schedule step, anyone storing boxes picks two days on one calendar: the day their free
  boxes and tape arrive (`drop`), then the pickup or move-in day (`date`). `drop` must be at least `boxDrop.lead` days from today
  (2, in `app/data.js`) and at least one day before `date`. "No, I have my own" (`own`) skips the box delivery, and so does a booking with no
  boxes. Boxes go to the pickup address (home address for move-in) unless the customer enters another one. The box address is
  personal data too. Check all of this on the server.
- **Progress bar:** finished steps are buttons that go back to that step.

## Prompts

### 1. Tokens
```
Read design/CURSOR_HANDOFF.md and the token files in design/_ds. Add these colours, radii, shadows and the
Plus Jakarta Sans font to our theme. Change no pages yet. Show me the mapping first.
```
### 2. Nav and footer
```
Port the nav and footer from design/app/Chrome.jsx and design/app/pop.css into our layout, including the phone
menu. Keep our existing sign-in state and routes.
```
### 3. Content
```
Move the public content in design/app/data.js (boxes, items, campuses, steps, stats, compare, contact) into a typed
module. If our app or database already holds prices or campuses, keep that as the source and list any differences.
Do not copy the ops or driver sample data.
```
### 4. Booking card
```
Port the home booking card: design/app/Planner.jsx plus the state in design/app/trip.js. Include the university picker
with fully booked campuses, the calendar, the box counters, both modes and the home address tile. Connect it to our
existing booking state. Never put the home address in the URL.
```
### 5. Home page
```
Port the rest of the home page from design/app/Landing.jsx, in the same order and with the same props as
design/index.html. Use our image component. Compare with design/screenshots/home-desktop.jpg and home-phone.jpg.
```
### 6. Booking wizard
```
Restyle our booking flow to match design/app/Booking.jsx: photo header, icon progress bar, white form card and price
summary, in both modes. Keep our real payment, auth and pricing logic. Use Stripe's own fields for the card step and never
handle card numbers ourselves. For move-in, use our existing distance pricing on the server.
```
### 7. Box delivery day
```
Add the empty-box delivery to our booking flow, following "Empty boxes come first" in design/CURSOR_HANDOFF.md and StepWhen
in design/app/Booking.jsx. Store the delivery date, address and own-boxes choice with the booking, and validate the dates on
the server. Show it in the summary, review, confirmation email, My Storage and the staff console as its own stop, separate
from the pickup. Show me the database change before you run it.
```
### 8. Address lookup
```
Add address autocomplete to the move-in home address, on the home card and in booking, using the map service we already
have. Save a validated address and show a clear message when it is outside our service area.
```
### 9. My Storage, contact, blog
```
Port design/app/Dashboard.jsx, Contact.jsx and Blog.jsx one at a time, using our real data. Stop after each for review.
```
### 10. Final check
```
Compare every public page with design/screenshots at 1440px and 390px wide. List the differences before fixing them.
Then check keyboard use, focus, contrast, reduced motion and image sizes.
```

## Decide before launch
- **Extra charges and minimum term.** Box and item prices were matched to two competitors on Dec 26, 2026, but both also charge
  for things this design does not (protection or insurance, minimum term). The design promises free campus pickup, $500 of cover
  and no lock-in.
- **Box delivery rules:** the 2-day notice, which days you deliver, whether someone must be there, and what happens to boxes that
  are never returned. The design says box delivery is free and unused boxes can be handed back at no cost.
- **TV / Monitor** is still $16. Neither competitor lists a price for it.
- The home page promises a **one-hour pickup window**. The booking page offers longer ones.
- **Move-in pricing:** the design shows only the monthly rate, with no charge for collecting from home.
- **Head office** says Toronto, Ontario. **Support email and hours** need confirming.
- The box in `room-delivery.webp` says **Storage2U.com**, but the email uses **storage2u.ca**.
- **AI-generated photos:** `team`, `warehouse`, `move-day` and the hand in `book-phone`. `move-in-family` is an AI edit, and a
  shirt in it shows another company's brand. Replace with real photos where they imply your own team or building.
- **Campus logos** are trademarks. Get each school's permission.
- Blog posts, My Storage data and everything in the staff console are **sample data**.
