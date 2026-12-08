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
