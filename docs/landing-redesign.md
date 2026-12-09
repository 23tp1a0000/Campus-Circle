# Landing Page Redesign — Complete Description

**Branch:** `arena/9a7ec66f-campus-circle`
**Commit:** `cd38816`
**Pull request:** [#5](https://github.com/23tp1a0000/Campus-Circle/pull/5)

---

## 1. The brief

The landing page "looked like a normal one" — a generic marketing template that
could have belonged to any SaaS product. The goal was to redesign it
**completely** so it fits what CampusCircle actually is, while:

- **reusing** the elements already on the page (sections, sprite icons, anchors,
  copy voice, brand tokens);
- reaching a **premium** visual standard;
- adding **images and an animation video that are strictly project-related**,
  not generic stock;
- and documenting the whole change clearly.

Nothing about the product changed. This is the marketing surface only.

---

## 2. What the page was before

| Aspect | Before |
|---|---|
| Hero visual | A flat vector illustration of a beige campus building with cartoon students |
| Background | Animated aurora blobs, dot grids, "cyber beams", orbital rings |
| Imagery | **One** raster asset in the whole project (`dashboard-campus.jpg`) |
| Video | None |
| Sections | Hero, About, Benefits, How It Works, Safety, FAQ, Final CTA |
| Listing content | Abstract cards with no real inventory |
| Navigation | Home / About / How It Works / Benefits / Safety |

The illustration was pleasant but generic, and there was no photography or
motion anywhere — so the page read as a template rather than as a marketplace
for calculators, textbooks and lab kits.

---

## 3. Media created for this project

All nine assets live in `client/public/landing/` and were authored specifically
for CampusCircle. Nothing is stock.

### 3.1 The ambient film

| File | Size | Role |
|---|---|---|
| `campus-ambient.webm` | 1.7 MB | Primary source (VP9) |
| `campus-ambient.mp4` | 3.1 MB | Fallback (H.264, `+faststart`) |
| `campus-ambient-poster.jpg` | 320 KB | First-frame poster so there is no flash |

**18 seconds, 1600×900, 24 fps, 432 frames.**

How it was built (`/tmp/make_video.py`, Pillow → ffmpeg raw pipe):

1. Three of the project's photographs are loaded and cover-fitted at 1.18× so
   there is room to move inside them.
2. Each shot gets a slow **Ken-Burns** move — a cosine-eased pan from the
   top-right drift to the bottom-left drift — so nothing ever sits still.
3. Shots are joined with **1.6 s cross-dissolves**.
4. A **brand-tinted gradient wash** (violet `#5B3DF5` → peach `#FFE9D2`) plus a
   drifting mint light-sweep is blended at 34 % over every frame, so three
   different photographs read as a single continuous film.
5. 26 deterministic **bokeh particles** drift and pulse on top, blurred 2.5 px.

The result is an ambient brand film rather than a slideshow. In the browser the
video is also blurred 1.6 px and covered by a readability wash, so it behaves
as atmosphere instead of competing with the headline.

### 3.2 Photography

| File | Subject | Used in |
|---|---|---|
| `hero-exchange.jpg` | Two students handing over a scientific calculator and engineering textbooks in a campus courtyard | Hero photo, "meet and exchange" step |
| `cat-calculator.jpg` | Scientific calculator + textbook edges on graph paper | Listing card, search mock, final CTA inset |
| `cat-books.jpg` | Stack of used engineering textbooks with notebooks and pens | Listing card, final CTA main photo |
| `cat-labkit.jpg` | Drafting board, compasses, set squares in an open case | Listing card, search mock, About photo |
| `cat-cycle.jpg` | Used campus bicycle with a front basket | Listing card |
| `campus-aerial.jpg` | Aerial golden-hour view of a university campus | Interactive exchange-point map |

Every subject is a thing CampusCircle students actually trade. Prices shown in
the UI (₹600, ₹850, ₹450, ₹3,200) match those items.

---

## 4. Section-by-section redesign

### 4.1 Hero

- **Ambient film background** with a left-to-right readability wash (98 %
  opaque behind the copy, 46 % on the right so the courtyard shows through),
  a faint grid, and drifting bokeh particles.
- **Cursor-tracked spotlight** — a violet radial highlight follows the pointer
  across the hero (fine pointers only).
- **Headline kept and sharpened:** "Your campus. / Your community. /
  **Your circle.**" — now three lines with the last in the brand gradient, each
  line rising in on its own delay.
- **New lead paragraph** that names the actual inventory: "A student-only
  marketplace for calculators, textbooks, lab kits and campus essentials…"
- **Two CTAs:** filled "Get started free" and glass "Browse the marketplace".
  When signed in, the primary CTA becomes "Go to dashboard".
- **Trust row:** College-ID verified students · Same-campus exchanges · Chat
  before you commit.
- **Floating product card** showing two live listings with sprite art, prices
  and a "Verified" chip; **social-proof pill** ("1,200+ trading weekly") with a
  stacked avatar cluster.
- **Count-up stat band** in a glass panel: 12,400+ items exchanged, 180+
  partner colleges, 70 % average saving, 48 h median time to sell.

### 4.2 About

- Lab-kit photography with the student quote overlaid **on** the image as a
  white card, a dark `₹2,400 saved per semester` chip, and three numbered
  pillars (Same campus / Verified people / Fair prices).

### 4.3 Marketplace — new section

The biggest addition: proof that this is a marketplace, not a brochure.

- **Four real listings** with photography, condition badges ("Like new",
  "Good"), struck-through original prices and verified-seller ticks.
- **Working category filter** (All / Academics / Books / Lab kits / Transport)
  with a live "n of 4 items" counter and `aria-pressed` state.
- **Save-to-wishlist hearts** that toggle state and fill in.
- A footer note that reinforces the real product rules: no platform cut, no
  online payments, meet and settle in person.

### 4.4 How it works

Kept the scroll-driven idea, rebuilt the execution.

- **Desktop (≥1000 px, ≥700 px tall, motion allowed):** the section becomes
  300 vh tall with a sticky viewport; vertical scroll translates a horizontal
  card track and scrubs a gradient progress bar. Cards illuminate as their
  threshold is passed.
- **Mobile / tablet / reduced motion:** the same track becomes a
  **snap-scrolling carousel** with a peek of the next card.
- **Four richer mock-ups:** a typing search field that reveals two results, a
  verified student profile with stats, a chat thread that negotiates
  ₹600 → ₹550, and a photo of the actual meetup with a location tag.

### 4.5 Benefits

Rebuilt as an **asymmetric bento grid** (6-column base):

- Two wide tiles (save money, make money) with large gradient figures
  (`70%`, `60s`).
- Three equal tiles (only your campus, talk before you commit, verified
  students only), each with a tinted icon chip and a coloured glow.
- One full-width band (fewer things thrown away) laid out horizontally.

The previous scroll-observed "brow" rows were replaced because the giant
type-on-hover pattern read as a template.

### 4.6 Safety

- Three concrete rules (inspect before you pay, meet in daylight on campus,
  keep it in chat).
- An **interactive campus map**: the aerial photograph with four clickable
  pins (Library steps, Student centre, Cafeteria forecourt, Main academic
  block). Selecting a pin moves a legend card and re-labels the location, with
  a ping animation on the active pin. Chips below mirror the same state for
  keyboard users.

### 4.7 FAQ and Final CTA

- FAQ keeps all six questions and the accordion behaviour, restyled to match
  the new card language.
- Final CTA became a **dark aurora panel**: two blurred orbs, a masked grid, a
  headline ("Somebody on your campus needs exactly what you're not using."),
  two CTAs and a no-fees note, beside two layered product photos and a
  "Listed 2 min ago" live tag.

### 4.8 Global chrome

- **Scroll-progress bar** across the top of the landing page.
- **Navigation updated** to point at the real sections: Marketplace / How It
  Works / Benefits / Safety / FAQ (Marketplace replaces the old About link;
  About is still reachable from the footer).
- **Footer Explore group** now leads with Marketplace.
- `scroll-margin-top: 88px` on every anchor so the floating header never
  covers a section heading.

---

## 5. Engineering details

### 5.1 Where the styles live

`client/src/styles/public-theme.css` is **generated** (`scripts/scope-reference-css.mjs`)
and carries a "do not edit by hand" header. All new styling therefore went into
`client/src/components/landing/landing.css`, which is imported *after* the
theme, so it deliberately overrides by specificity.

- Grew from **39 lines to ~990 lines**, all scoped under `.pub`.
- **Zero `!important`** in the new rules (the only ones in the codebase are the
  pre-existing reduced-motion resets).
- New local tokens on top of the existing ones: `--acc2`, `--acc3`, `--warm`,
  `--mint`, `--grad-brand`, `--grad-warm`, `--sh-lift`, `--sh-float`.

### 5.2 Performance and accessibility

| Concern | Handling |
|---|---|
| Video autoplay | `muted`, `playsInline`, `loop`, `preload="metadata"`; plays via a promise with a `.catch` so a rejected play is harmless |
| Reduced motion | Video is paused and `autoplay` removed; all decorative animation disabled; the scroll track degrades to the snap carousel |
| Save-Data | Video skipped entirely |
| Tab hidden | Video pauses; resumes on return |
| Images | Everything below the fold is `loading="lazy" decoding="async"` with intrinsic `width`/`height` to prevent layout shift |
| Keyboard | Pins, filter chips and save buttons are real `<button>`s with `aria-pressed`; the map legend and item counter are `aria-live="polite"` |
| Screen readers | Decorative layers are `aria-hidden`; photos carry descriptive alt text |
| CSP | `media-src 'self' blob:` already permits the film — verified by `npm run verify:csp` |

### 5.3 Files changed

```
 client/public/landing/*.jpg|mp4|webm        (9 new assets)
 client/src/components/landing/Hero.js              rewritten
 client/src/components/landing/AboutSection.js      rewritten
 client/src/components/landing/MarketplaceSection.js  NEW
 client/src/components/landing/BenefitsSection.js   rewritten
 client/src/components/landing/HowItWorksSection.js rewritten
 client/src/components/landing/SafetySection.js     rewritten
 client/src/components/landing/FinalCtaSection.js   rewritten
 client/src/components/landing/PublicHeader.js      nav links
 client/src/components/landing/PublicFooter.js      nav links
 client/src/components/landing/landing.css          39 → ~990 lines
 client/src/pages/Welcome/index.js                  composition + scroll progress
```

20 files, +1,659 / −364.

---

## 6. Verification

### 6.1 Automated gates

| Gate | Result |
|---|---|
| `ruff check .` | All checks passed |
| `black --check .` | 110 files would be left unchanged |
| `mypy src tests` | Success: no issues in 109 source files |
| `pytest` (against real Postgres) | **242 passed** in 115 s |
| `eslint src/ scripts/` | clean |
| `vitest run` | **35 / 35 passed** |
| `npm run build` | built in 2.97 s, 243 modules |
| `npm run verify:csp` | SPA CSP verified |
| `/tmp/e2e_api.py` (live API) | **42 / 42 checks passed** |
| CI on PR #5 | backend **pass** 2 m 09 s · frontend **pass** 18 s |

### 6.2 Visual verification

Headless Chromium was driven at **1440×1000** and **390×844**, screenshotting
every section anchor. Iterations fixed: headline line-breaks, floating-card
collisions with the photo caption, a clipped stat chip, an unbalanced bento
row, a clipped final-CTA tag, insufficient heading spacing, mobile hero
contrast, and inactive mobile carousel scrolling.

Behaviour confirmed in the browser:

- video `readyState 4`, `duration 18`, `paused false`, `loop true`,
  `videoWidth 1600`
- scroll-scrub translates the track (`matrix(1,0,0,1,-124.9,0)`) and advances
  the progress bar
- mobile carousel snaps with a visible peek
- zero console errors other than the sandbox's own connection-reset noise

---

## 7. Deliberate decisions

- **Kept** the brand tokens, sprite icon system, section anchors, headline and
  the six FAQ answers — the brief asked for reuse, not replacement.
- **Removed** the aurora blobs, dot grid, "cyber beams" and orbital rings from
  the hero; the photography and film now carry the atmosphere instead, which
  is what makes it read as premium rather than decorative.
- **Replaced** the giant-type benefit rows with a bento grid, because that
  pattern is the strongest "template" signal on the page.
- **Added** a real marketplace section rather than more abstract feature copy —
  the page should show inventory, since inventory is the product.
- Generated media is committed to `client/public/` because it is only 6.3 MB
  and needs to be served as a static asset; everything is excluded from
  transformation and is never imported by JS.


---

## 8. Follow-up round (review feedback)

Three issues were raised after the first review, plus a scope extension.

### 8.1 The hero film was invisible

**Reported:** "the background video animation is not clearly visible".

**Cause:** measured in the browser, the wash over the video started at
`rgba(248,248,252,.984)` and only fell to `.46` at the far right edge, and the
video itself carried a `blur(1.6px)`. The moving image was effectively fogged out.

**Fix:**
- Removed the blur; raised the grade to `saturate(1.14) contrast(1.06)`.
- The wash is now a thin directional veil (`.82 → .08`) instead of a near-opaque
  sheet, so the motion, colour and depth all read.
- Copy legibility moved to a **local scrim** that only covers the copy column
  and fades out by ~86 %, so the film is untouched across the rest of the frame.
- Added a soft white halo to the solid headline lines only. It is deliberately
  **not** applied to the gradient line, where a text-shadow paints behind a
  transparent fill and washes it out.
- Deeper gradient for the accent line (`#4322D6 → #6A34E4 → #0B6E86`), since the
  light cyan disappeared over bright frames.
- Drift animation widened and slowed to 32 s so the movement is perceptible.

**The footage itself was also replaced.** The old film was built from
`hero-exchange.jpg`, the same photo used in the hero card, so once it became
visible the page showed the same picture twice. A new two-scene film was
rendered from two new, dedicated photographs:

| Asset | Scene |
|---|---|
| `film-quad.jpg` | Students walking a sunlit campus quadrangle at golden hour |
| `film-library.jpg` | A university library reading room in warm afternoon light |

The film is now 24 s: Ken-Burns over both scenes with cross-dissolves, a
duotone violet→amber grade, vignette and drifting light leak, plus a
**ping-pong pass** (forward then reversed) so the loop point is invisible.
Poster regenerated from frame 0.

### 8.2 FAQ items vanished on click

**Reported:** "when I click on + option it is disappearing".

**Cause:** the reveal system adds an `in` class imperatively via
`useScrollReveal`. In `FaqSection` the same element's `className` is *also*
derived from React state (`fq open`), so opening any row re-rendered every row
and React rewrote `className` — dropping `in`. The reveal CSS
(`opacity: 0; transform: translateY(28px); filter: blur(6px)`) then hid the
items again. Measured before/after:

```
BEFORE: item 0 = "fq open in" (opacity 1)   item 1 = "fq in" (opacity 1)
AFTER : item 0 = "fq"         (opacity 0)   item 1 = "fq open" (opacity 0)
```

**Fix:** a new `useReveal()` hook holds the shown state in React, and the class
is composed into the same string React renders. `FaqSection` was split into an
`FaqItem` child so each row owns its own reveal. The icon also swaps to a real
minus (`i-minus`) when open rather than rotating a plus into a cross.

Verified by clicking through five rows in a row: no item ever drops to
`opacity: 0`, and the icon set tracks the open row exactly.

`FaqSection` was the only component combining a dynamic `className` with
`data-rv` (confirmed by grep), so no other section was affected.

### 8.3 Signup, login and OTP redesign

**Reference:** a glassmorphic OTP-verification animation — frosted tiles,
glowing focus, fluid transitions.

Everything is implemented in `components/auth/`, so it applies to **every**
auth screen (login, signup, OTP, password steps) because they all render
through `AuthShell`.

**Ambient layer.** A photographic backdrop (`film-quad.jpg`) under a
violet/indigo tint, with three blurred orbs drifting on long loops, so the
glass panels have real colour and motion to refract. The card itself is frosted
(`backdrop-filter: blur(40px) saturate(1.7)`) and fades up on mount.

**Per-step imagery.** `AuthShell` now maps each step to its own photograph,
kicker, headline and promise:

| Step | Photo | Headline |
|---|---|---|
| 1 — your number | `auth-portrait.jpg` | "Your campus already has what you need." |
| 2 — verification | `auth-portrait-otp.jpg` | "One code. A campus you can trust." |
| default | `film-library.jpg` | "Built for students, powered by community." |

The photo cross-fades with a slow drift on change, sits under a gradient veil,
and the panel carries step ticks along its bottom edge that light up as the
flow advances. The copy staggers in per bullet.

**The OTP field** was rebuilt as the centrepiece:

- Six frosted glass tiles with an inset highlight and soft drop shadow.
- The focused tile **lifts** (`translateY(-4px) scale(1.045)`), gains a violet
  border and runs a breathing glow animation.
- A **travelling accent bar** appears under the active tile.
- A **ripple** expands and fades from each tile as a digit lands.
- Filled tiles tint violet; once all six are present the whole row locks into a
  green **complete** state with a scale pulse.
- A thin gradient **progress meter** under the row fills as digits arrive.
- Arrow-key navigation added alongside the existing backspace and paste
  handling; every animation is disabled under `prefers-reduced-motion`.

**Inputs and buttons.** Fields are frosted panels that lift and glow on focus;
the primary button carries an animated brand gradient.

**Verification of the real flow:** driven in a headless browser against the
live API — entered a new mobile number, sent the OTP, typed the code read from
the dev OTP log, and confirmed the app advanced to `/account-setup` with zero
console errors. Mobile (390×844) re-checked after fixing a dropped
`grid-template-columns` rule that had left the card at two columns.

### 8.4 Gates re-run after this round

| Gate | Result |
|---|---|
| `eslint src/ scripts/` | clean |
| `vitest run` | 35 / 35 |
| `npm run build` | 243 modules, 2.47 s |
| `npm run verify:csp` | verified |
| `pytest` | **242 passed** |
| `/tmp/full_e2e.py` | **23 / 23** |
| `/tmp/e2e_api.py` | **42 / 42** |
| 11 public routes | all clean, zero console errors |

## 9. Post-login Home Dashboard redesign

### 9.1 The problem with the old screen

The dashboard a student landed on after logging in was *correct* but read as
generic: a static photo band with no data in it, a stack of equally-weighted
cards, category chips that truncated to "Academic Equipment" / "Dr…" with no
spacing, trending tiles clipped to "Most Saved" / "Best…", and a large dead
area under the fold. It also mixed two competing card systems
(`.cc-ui-card` and `.cc-db-*`), so nothing looked like it belonged together.

### 9.2 Layout intent

The page now answers **"what needs me?"** before it shows anything to browse.

| Row | Content |
|---|---|
| 1 | Hero: time-aware greeting, gradient headline, two CTAs, and a live **snapshot card** (identity, verification, own listings / campus items / students, profile strength) |
| 2 | Four (optionally five) metric cards — active listings, items sold, unread messages, saved items, notifications |
| 3 | Verification banner, rendered **only** when the student actually needs to act |
| 4 | Two columns: browsing content (`1fr`) — categories, featured listings — beside a personal rail (`340px`) — campus, profile completion, activity, saved, trending |

One surface for everything (`.cc-db-panel` + `.cc-db-panel-head`), a 20 px row
rhythm, and a single max-width of 1340 px keep the page reading as one system.

### 9.3 Colour and detail

* Violet → indigo gradient headline, with the second line carrying the accent.
* Two blurred `.cc-db-hero-glow` orbs drift on a 16 s loop behind the hero.
* The snapshot card is glassmorphic (`blur(14px) saturate(1.4)`) so it floats
  over the hero gradient instead of sitting on it.
* Metric tiles are tone-coded (violet / teal / blue / pink / amber) via a left
  rule and a tinted icon well — colour carries meaning, not decoration.
* Category tiles show a short label plus a micro volume bar; the busiest eight
  are chosen by `listing_count`, and the ninth tile opens the shared
  `CategoryPicker` for the full list.
* `prefers-reduced-motion` disables the drifting orbs and the count-up.

### 9.4 Truthfulness fix (API)

`GET /api/v1/dashboard` never returned the signed-in student's own listing
counts — only college-wide `campus_stats`. The first pass therefore rendered
"0 your listings" for a user who did have listings. Fixed properly:

* `DashboardOut` gains `my_stats: MyStatsOut { active_listings, sold_listings }`
  (`server/src/schemas/dashboard.py`), populated by `_my_stats()`, which groups
  the caller's listings by status (`server/src/services/dashboard_service.py`).
* It is deliberately separate from `campus_stats`, which stays college-wide.
* New test `test_my_stats_counts_only_your_own_listings` asserts the split —
  own ACTIVE/SOLD are counted, another user's listing is not, and
  `campus_stats` remains untouched.

### 9.5 Responsive behaviour

| Width | Behaviour |
|---|---|
| > 1180 px | Hero is `1fr / 420px`; snapshot sits beside the copy |
| ≤ 1180 px | Hero stacks; the snapshot becomes a wide strip (identity left, metrics right) and the rail moves under the main column as a 2-up grid |
| ≤ 980 px | Categories drop to 2 columns |
| ≤ 720 px | Snapshot returns to a vertical stack |
| ≤ 760 px | Metric labels wrap instead of truncating (the "Active listi…" bug) |
| ≤ 420 px | Single-column everything, tiles compacted |

### 9.6 Verified states

* **Populated student** (1 active listing, 18 campus items): correct counts,
  correct links, picker opens and `Escape` closes it.
* **Brand-new student** (0 listings, empty activity/saved): honest zeros and
  empty states, no broken panels.
* Desktop 1440, tablet 900, mobile 390 — all clean, **zero console errors**.

### 9.7 Gates

| Gate | Result |
|---|---|
| `eslint src/` | clean (0 errors, 0 warnings) |
| `vitest run` | 35 / 35 |
| `npm run build` | ✓ 2.64 s |
| `npm run verify:csp` | verified |
| `ruff` / `black` / `mypy` | clean |
| `pytest` | **243 passed** |
| `/tmp/full_e2e.py` | **23 / 23** |
| `/tmp/e2e_api.py` | **42 / 42** |

## 10. Image-led dashboard and marketplace

### 10.1 The brief

> Add images to the Home dashboard, cut the text, and fit in as many useful
> sections as possible without making the screen complex or clumsy — premium UI,
> proper structure — and do the same for the marketplace.

### 10.2 Artwork

Ten product photographs were generated for this project (not stock), all shot
to one recipe — a single subject on a soft light-grey seamless background — so
the catalogue reads as one storefront:

| File | Category |
|---|---|
| `market/laptops.jpg` | Laptops |
| `market/calculators.jpg` | Calculators |
| `market/books.jpg` | Books |
| `market/stationery.jpg` | Stationery |
| `market/bicycles.jpg` | Bicycles |
| `market/mobile-phones.jpg` | Mobile Phones |
| `market/electronics.jpg` | Electronics |
| `market/furniture.jpg` | Furniture |
| `market/lab-equipment.jpg` | Academic / Lab Equipment |
| `market/sports-equipment.jpg`, `market/accessories.jpg` | Sports, Accessories |

`market/stationery.jpg` is a re-crop of the textbooks shot and
`market/hostel-items.jpg` a re-crop of the study chair — used only where a
category has no photograph of its own.

`client/src/utils/categoryArt.js` maps category name → photo with an exact-name
table plus keyword fallbacks. **Categories without an honest photograph get a
tinted gradient tile with their own icon, never another category's photo** — the
first pass shipped "Drafters" showing a stack of books, which reads as a bug.

### 10.3 Dashboard

| Section | Change |
|---|---|
| Hero | Static photo band replaced with a real photograph card: **campus exchange photo** (the same image the landing hero uses, so the product is continuous), a live "N items live" tag, the student's identity, verify link and own-listing count |
| Categories | Text rows → **4×2 photo-tile grid** (seven busiest + an "All 15" tile that opens the picker). Two-word labels over a gradient scrim; counts only shown when non-zero |
| New: sell banner | Slim editorial strip using a **campus film still**, one clear "Sell an item" path |
| New: trading on campus | Faces of real sellers from the featured listings — people instead of prose |
| Listing cards | Now photo-led: condition badge sits **on** the image, price leads, title is secondary, seller pinned to the bottom. Fewer rows of text per card |
| Section heads | One shared `SectionHead` (eyebrow + title + count + single action) replaces prose sub-titles across every panel |

### 10.4 Marketplace

- **New masthead** (`BrowseHero`): "Everything your campus is selling." with an
  inline search field, a three-photo collage, and live count — replacing a plain
  heading followed by a second card of controls.
- **Category rail** rebuilt as **132 px photo cards** (image, name, live count)
  with the selected tile outlined in brand colour, replacing text pills.
- Toolbar is now a quiet rule-separated row with a live item count instead of
  another nested card, and results get a "Fresh on campus" heading.
- Listing cards inherit the photo-led treatment from the dashboard.

### 10.5 Bugs found and fixed while verifying

| Issue | Cause | Fix |
|---|---|---|
| Category grid collapsed to 1000 px tall with a phantom gap | my new `.cc-sh` class **collided with the app shell root class** `.cc-sh` (the whole page wrapper) | renamed the section head to `.cc-sec-head*` |
| Featured grid rendered one card per row | the `.cc-db-listing-grid` rules were lost in the CSS block replacement | restored as a 3-up grid |
| Category art 404s | two images hit the generation limit mid-batch | generated them as distinct crops |
| Duplicate tile imagery | two categories shared one photo | art removed; those tiles fall back to tinted gradient + icon |
| Card titles rendered in link-violet | `.mk-page a:not(.cc-ui-btn)` caught the stretched card link | excluded card / section-head links |
| Two sell CTAs on mobile marketplace | inline link and mobile button both visible | inline link hidden below 980 px |

### 10.6 Verified

- Dashboard: populated **and** empty states, desktop 1440, tablet 900, mobile 390.
- Marketplace: browse, search (`/search?q=…`), listing detail, favourites.
- Zero console errors, zero failed requests, zero broken images on every screen.

### 10.7 Gates

| Gate | Result |
|---|---|
| `eslint src/` | clean |
| `vitest run` | 35 / 35 |
| `npm run build` | ✓ |
| `npm run verify:csp` | verified |
| `ruff` / `black` / `mypy` | clean |
| `pytest` | **243 passed** |
| full E2E · API E2E | **23 / 23** · **42 / 42** |

## 11. Selling: device + camera uploads, desktop workspace

### 11.1 Two ways in, one validation path

`ImageUploader` now offers three routes into the same validation code:

| Route | Implementation |
|---|---|
| **Your device folders** | `<input type="file" multiple>` — any folder, drag-and-drop onto the grid also works |
| **Camera, in-page** | `getUserMedia` viewfinder in a modal sheet: rear or front lens, repeated shutter presses, retake strip before accepting |
| **Camera, native app** | `<input type="file" capture="environment">` fallback so capture never dead-ends |

### 11.2 Why the camera has two paths

`getUserMedia` only exists in a **secure context** (HTTPS, or `localhost` in
development). On plain HTTP over a LAN IP — or when the student denies the
permission prompt — a single-path implementation simply breaks. So the sheet
detects the situation up front and switches itself:

- `starting` — permission prompt in flight
- `live` — viewfinder running (1920×1440 requested)
- `native` — not a secure context, or no camera device: offers "Open device camera"
- `denied` — renders *what actually happened*, plus "Allow again" and the native
  path, and points at the padlock icon
- `error` — "Try again" / native fallback

Captured frames are drawn through a **1920 px max-edge clamp** and re-encoded as
JPEG at q0.9, so a 12 MP phone photo is never posted at full size. Preview object
URLs are owned by the sheet and revoked when it closes or a shot is discarded.

The API now sends `Permissions-Policy: camera=(self), microphone=(), geolocation=(),
payment=(), usb=()` — the capability is declared for this origin alone and every
other powerful feature stays denied. Asserted in `test_security_api.py`.

### 11.3 The old sell page on a desktop

One 820 px centred card in a 1180 px page: every control stretched edge-to-edge
and roughly a third of the viewport sat empty. Replaced with a two-column
workspace:

```
┌─ Photos ──────────┐ ┌─ Item details ─────────────────┐
│ 6 fixed slots     │ │ title                          │
│ [Choose] [Camera] │ │ description                    │
│ Buyer preview ────│ │ price | pricing                │
│ (live card)       │ │ category | condition           │
│                   │ │ location                       │
│                   │ │              [Cancel][Publish] │
└───────────────────┘ └────────────────────────────────┘
```

- Photo slots are a **fixed 3×2 grid** showing the gallery's real shape, with the
  two actions on their own row — the earlier single drop-box overflowed once the
  buttons were placed inside a square tile.
- **Buyer preview** renders the card as a buyer will see it, updating as you
  type. It also gives the narrow column enough content to fill the height.
- Controls inside the panel use a tighter vertical rhythm than the shared form
  defaults, so the whole workspace fits a 1000 px laptop without scrolling.
- Edit listing adopts the identical shell (photos left, details right).

### 11.4 Bugs found while verifying

| Issue | Cause | Fix |
|---|---|---|
| Camera sheet rendered **clipped and offset** | a transformed ancestor (the page's `cc-fade-up` animation) makes `position: fixed` resolve against it | render the sheet through `createPortal(…, document.body)` |
| "Cancel" appeared twice in the sheet | the footer had one and the actions row another | footer keeps only the switch-camera affordance |
| Accept button read "Use  photos" | template rendered an empty count | label switches to "Take a photo" at zero |
| Preview object URLs leaked | minted during render, never revoked | URLs stored with each shot and revoked on close/discard |
| Photo tiles overflowed their tile | two labelled buttons stacked inside a square | fixed-slot grid + separate CTA row |

### 11.5 Verified end to end

Driven in a real browser with a fake camera device:

- sheet opens, `videoWidth×videoHeight` = **1920×1440**, live class applied
- shutter ×2 → "2 captured · 4 left" → accept → **2 tiles in the uploader**
- denied-permission simulation → correct copy + both recovery paths present
- local file upload of 2 files → `2/6`; `.css` upload → *"only JPG, PNG or WebP images."*
- **full publish**: filled the form, submitted, landed on
  `/listings/a6128daf…` with "Your listing is live!", both photos uploaded, the
  intended image as the cover and the gallery showing 1/2
- desktop 1440 and mobile 390, zero console errors

### 11.6 Gates

| Gate | Result |
|---|---|
| `eslint src/` | clean |
| `vitest run` | 35 / 35 |
| `npm run build` | ✓ |
| `npm run verify:csp` | verified |
| `ruff` / `black` / `mypy` | clean |
| `pytest` | **243 passed** |
| full E2E · API E2E | **23 / 23** · **42 / 42** |

---

## 12. Listing detail: the product page

The marketplace card used to lead somewhere functional but plain: a gallery, a
title, a price, three buttons. The brief was to bring it up to the standard of
the referenced "Furnispace" product-detail shot — a page that *builds trust in
the item* before it asks for an action. This section records how the reference
anatomy was translated into a real campus-resale page, and what is genuinely
different from it.

### 12.1 What the reference does, and what it becomes here

The reference is luxury furniture, so a literal copy is meaningless for a
second-hand calculator. Each device was mapped to the job it does:

| Reference device | Purpose | Here |
|---|---|---|
| Large media stage + thumbnail rail | inspect the goods | 16:11 stage, thumb rail, pointer-tracked zoom, full-screen lightbox |
| Colour / material swatches | compare variants | **removed** — one used item has no variants; inventing swatches would be theatre |
| Dimensions & weight spec grid | answer "will it fit" | trust tiles that answer "can I trust this deal" |
| Macro craftsmanship section | sell quality | item description + a "Before you buy" checklist |
| Rating & review module | social proof | seller rating **only when reviews exist**, plus sales and median reply time |
| Shipping accordion | remove friction | campus-safe-trade notes |
| Sticky add-to-cart | keep the action reachable | sticky buy box: price, trust, Message seller, Save |

### 12.2 Honest data, not flattering zeros

The backend now returns a `trust` block with the detail payload. Nulls are
meaningful: `seller_rating: null` means *no reviews*, and the page **omits the
tile** rather than rendering a reassuring "0.0★". `price_vs_average` is also
suppressed below a 5% delta, because "2% above average" is measurement noise
dressed as a warning.

Computed in `listing_service._listing_trust()`:

- `seller_rating` / `seller_reviews` — average and count of reviews by
  `reviewed_user_id`
- `seller_sales` — the seller's `SOLD` listing count
- `seller_response_minutes` — median of (seller's first message − buyer's first
  message) across the seller's conversations, positive gaps only
- `price_vs_average` — rounded % delta vs the mean `ACTIVE` price in the same
  category, excluding this listing
- `is_verified_community` — the seller has a college

### 12.3 Motion

Deliberate and short, all disabled under `prefers-reduced-motion`:

- staggered rise on the gallery, buy box, detail row, related shelf (0 / 70 / 120 / 160ms)
- a keyed crossfade on every photo change, so a new image animates instead of snapping
- pointer-tracked zoom (`transform-origin` follows the cursor, 1.9×)
- lightbox pop-in; thumbnails lift on hover

### 12.4 Bugs found and fixed while building

| Symptom | Cause | Fix |
|---|---|---|
| Lightbox sheet rendered inside the page and clipped | the page's entrance animation sets a `transform`, which traps `position: fixed` | portal the lightbox to `document.body` |
| Trust labels truncated to "Verified c…" | three tiles per row in a 340px column | two columns, labels allowed to wrap |
| Heavy letterbox bands around product photos | `object-fit: contain` in a 4:3 stage | fill the 16:11 stage; `contain` only in the lightbox |
| Broken seller avatar left an empty block | no usable fallback | `onError` → initials |

### 12.5 Cleanup

`ImageGallery.js` and 37 dead `.mk-*` detail rule blocks were removed once the
new components replaced them — the landing page keeps its own scoped
`.pub .mk-seller`, which is untouched.

### 12.6 Two E2E harnesses had drifted

Both browser suites were failing for reasons unrelated to this page. They had
been written against an older app and were never re-baselined:

- stale selectors: `.cc-db-cats` → `.cc-db-cats-panel`, `.mk-fav` → `.pdp-save`,
  `#mk-file-input` → `#cc-file-input`
- stale seed data: phones `…001/…002` → `…0111/…0112`; "Bob Buyer" → "Bob Brown"
- a logout step that never accepted the confirm dialog
- a notification assertion that assumed Bob owned the listing under test
- a missing `/tmp/pt3/b.png` fixture

Both now pass clean, so they are useful again.

### 12.7 Verified end to end

- gallery: arrows, thumbnails, `ArrowRight`, hover zoom, lightbox open + `Esc`
- **Save** toggles and round-trips (`Save → Saved → Save`)
- **Message seller** creates the conversation and lands in `/messages/:id` with a working composer
- owner controls: Edit link, Reserve → `Reserved` chip + banner, Mark active → back to `Active`; banner survives reload
- no-photo state renders a dashed placeholder, not a void
- related shelf with retry; 1440 and 390 both clean, zero console errors

### 12.8 Gates

| Gate | Result |
|---|---|
| `eslint src/` | clean |
| `vitest run` | 35 / 35 |
| `npm run build` | ✓ |
| CSP + `Permissions-Policy` | verified |
| `ruff` / `black` / `mypy` | clean |
| `pytest` | **243 passed** |
| full E2E · messaging E2E · API E2E | **30 / 30** · **0 failures** · **23 / 23** |

---

## 13. Listing detail fixes + the Messages redesign

Two follow-ups from review, plus a page rebuilt to the supplied reference.

### 13.1 The sticky buy box painted over the seller card

The reported symptom: on a listing page, scrolling made the item's title and
price ride on top of whatever was underneath. Measuring it at `scrollTop 400`
showed the buy box spanning `6–452` while the seller card sat at `205–393` — a
full overlap, not a z-index flicker.

The cause is how sticky works with siblings. A `position: sticky` element never
reflows the content around it: it lifts out of flow for the duration of its
stick and paints on top. The buy box and the seller card were siblings in the
same column, so once the buy box stuck, the seller card scrolled underneath it.

Two attempts that did **not** work, kept here so they are not tried again:

- wrapping sticky in its own grid item — the very same overlap
- disabling the entrance animation — no effect; the identity `transform` was a
  red herring, not the cause

What actually fixed it: give the sticky element a column of its own. The page is
now a slot grid, and the gallery, story and seller share the left column while
the buy box owns the right one entirely:

```
'gallery buy'
'story   buy'
'story   seller'
```

Now the sticky element stops at the bottom of its own column and physically
cannot reach the seller card. Verified at 0/200/400/600/900px of scroll: the
buy box tracks its column exactly and the seller card never intersects it.

### 13.2 Back button

The breadcrumb had no way back, and clicking "Marketplace" loses the filters you
arrived with. Added a `← Back` button beside the breadcrumb, with a deliberate
fallback chain:

1. `location.state.from`, when a link passed it
2. browser history, **only** if `document.referrer` is same-origin
3. this listing's category, then the marketplace

Step 2 is the interesting one. The first version used `history.length > 1`,
which is true for essentially every tab — so a direct visit (bookmark, shared
link, typed URL) walked the user out of the app. Gating on the referrer keeps
"Back" inside CampusCircle.

### 13.3 Messages

The inbox and thread were functional but flat: a list of rows, a thread, no
sense of who you are talking to. It is now the three-column layout from the
reference — inbox, thread, details rail — with the mobile reference's
single-pane stack below 820px.

**New backend surface.** The details rail could not be built honestly from what
the API returned, so `GET /api/v1/conversations/{id}/info` was added:

| Field | Meaning |
|---|---|
| `other_user`, `college_name`, `member_since` | who you are talking to |
| `active_listings`, `listings_sold` | their track record on campus |
| `message_count`, `my_messages`, `their_messages` | chat stats, per caller |
| `first_message_at`, `last_message_at` | when it started |
| `shared_media[]`, `shared_media_total` | photos and voice notes exchanged |

Shared media is fetched from its own endpoint rather than derived from the
messages on screen: the thread only keeps a recent window, so deriving it would
silently miss older photos. Messages the caller deleted for themselves are
excluded, so the panel never resurfaces something they removed. Non-participants
get 404, exactly like the thread itself.

**Interface:** per-person avatar gradients with a verified dot, All/Unread/Muted
tabs with live counts, "You:" prefixes on your own previews, unread badges that
survive a muted chat (mute silences notifications, it does not hide the count),
a details rail with stats/shared media/report/block/delete, and an info toggle in
the thread header. Attachments, voice notes, camera capture, unsend, block and
mute all already existed and still work.

**One bug found by testing it:** toggling mute from the details rail left the
button reading "Unmute notifications" after unmuting. The panel kept a one-shot
snapshot of the conversation and preferred it over the live object the parent
patches. Fixed by making the parent's state win, since that is what the action
updates.

### 13.4 Verified

- overlap fixed at five scroll depths; sticky contained by its column
- Back: from a filtered marketplace → returns to it; direct visit → falls back to the category, never out of the app
- details rail: opens/closes, 4 stat tiles, shared-media tiles render
- send a message, search filters to zero with the empty message, tabs report live counts
- mute → "Chat muted" toast → Muted tab count 1 → unmute restores the label
- 1440 / 1180 / 390, zero horizontal scroll, zero console errors

### 13.5 Gates

| Gate | Result |
|---|---|
| `eslint src/` | clean |
| `vitest run` | 35 / 35 |
| `npm run build` | ✓ |
| `ruff` / `black` / `mypy` | clean |
| `pytest` | **246 passed** (3 new for the info endpoint) |
| full E2E · messaging E2E · API E2E | **0 failures** · **0 failures** · **23 / 23** |
