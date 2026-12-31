# Creston Store — Design System

Creston Store is a product of Creston Metals, so it is built on the parent system in [`/DESIGN.md`](../DESIGN.md): the same ink and steel scales, both themes, Archivo and JetBrains Mono, chamfered corners, hairlines instead of shadows. This file records only what the product adds or changes.

Tokens: [`src/store/tokens.css`](../src/store/tokens.css), loaded after `src/styles/tokens.css`. Product truth: [`store/PRODUCT.md`](PRODUCT.md).

---

## 1. Principles

1. **Stock is weight on a scale.** The signature object is the weighbridge readout: big tabular digits in a steel bezel that roll and settle. Every surface leads with what you hold, in tonnes.
2. **Gold means attention.** Gold marks the action, the live value and anything that needs a person. Healthy stock stays neutral.
3. **Data in mono, words in Archivo.** Quantities, HSN codes, document numbers, rates and labels on data are JetBrains Mono. Everything people read or press is Archivo.
4. **Calm where people work.** The landing page performs; the app does not. In the app, motion confirms an action and gets out of the way.
5. **No summary-tile row.** The app's headline figures live in the readout's foot line and in panel titles, not in a row of equal stat cards.
6. **Gold italic is rare.** Unlike the Creston Metals site, Store headings are plain; the gold italic phrase appears only in the hero and the closing call to action.

---

## 2. Colour

### Gold, from the logo

Sampled from the ribbon in `public/logo-full.webp`: highlight `#f5b967`, body `#e09a40`, brushed `#ad733c`, shadow `#74441a`.

| Token | Hex | Notes |
|---|---|---|
| `--gold-50` | `#fff7e8` | |
| `--gold-100` | `#ffecc8` | |
| `--gold-200` | `#fbd697` | |
| `--gold-300` | `#f5b967` | Logo highlight. Accent text by night (12:1 on ink). |
| `--gold-400` | `#e9a24a` | Fills: buttons, lamps, active states. Text on it is `--on-accent`. |
| `--gold-500` | `#d4893a` | |
| `--gold-600` | `#ad733c` | Logo brushed gold. Display emphasis by day (large text only, 3.7:1). |
| `--gold-700` | `#8a5524` | Accent text by day (5.7:1 on paper). |
| `--gold-800` | `#74441a` | Logo shadow. |
| `--gold-900` | `#412610` | |

On Store pages the parent `--ember-*` tokens point at this scale, so shared components (buttons, the theme switch) turn logo gold without being rewritten.

### Roles

| Role | Night | Day (default) |
|---|---|---|
| Page | `#050506` ink | `#f6f6f4` paper |
| Card | `#121316` | `#ffffff` |
| Text | `#e7e9ed` | `#121316` |
| `--accent` (gold as text, hairline) | gold-300 | gold-700 |
| `--accent-em` (display emphasis) | gold-300 | gold-600 |
| `--accent-fill` (buttons, lamps) | gold-400 | gold-400 |
| `--accent-soft` (tints) | gold-400 at 14% | gold-400 at 20% |
| `--on-accent` (text on gold) | `#120b04` | `#120b04` |

### Status (app only)

Nothing healthy needs colour, so there is no green.

| State | Colour | Shown as |
|---|---|---|
| In stock | steel, neutral | grey dot + "In stock" |
| Below reorder | `--status-low` (gold) | gold dot + "Below reorder" |
| Out of stock, errors | `--status-out` (rust `#e5775e` night, `#a8391f` day) | rust dot + text |

Status is never colour alone: every dot has a word beside it.

---

## 3. Typography

Families and the marketing roles (display, heading, title, UI, label) are the parent system's, unchanged.

**The readout.** JetBrains Mono 500, tabular and slashed-zero numerals, tracking −0.04em. Hero: `clamp(3rem, 17.5vw, 17rem)` on desktop, 15vw on phones. Compact (inside the app and pinned sections): `clamp(2.5rem, 6vw, 5.5rem)`. The unit `t` is Archivo expanded 800 in gold.

**Product UI scale** (fixed, so screens stay predictable):

| Token | Size | Use |
|---|---|---|
| `--ui-xs` | 12px | Table heads (mono, uppercase), badges, hints |
| `--ui-sm` | 14px | Table cells, nav, secondary text |
| `--ui-md` | 16px | Body, inputs (never smaller, so phones don't zoom) |
| `--ui-lg` | 20px | View titles (Archivo expanded, uppercase) |
| `--ui-xl` | 28px | Reserved |

Money is set in Indian grouping (`₹6,60,000`); large sums on summary tiles read in crore and lakh (`₹3.10 Cr`), with the full figure beside them.

---

## 4. Layout

**Marketing pages** use the parent container and section rhythm. The platform page reads at 72 characters with a sticky contents list from 961px.

**App breakpoints**

| Width | Navigation | Tables |
|---|---|---|
| ≥ 1100px | Full rail, 248px, with labels | Full tables |
| 700–1099px (tablet) | Icon rail, 76px | Full tables, overview stacks |
| < 700px (phone) | Bottom tab bar with a centre Record button | Rows become cards |

Touch targets are at least 44px (`--control-h`). Table rows are 48px (`--row-h`).

---

## 5. Components

| Component | Notes |
|---|---|
| **Readout** | Chamfered bezel (22px cut, 12px in the app): ink steel by night, brushed steel by day, with a gradient edge and two screw heads on the uncut corners. Top bar (place + state lamp), figure, foot (context, clock, or the summary figures: per-yard stock, value, movements today). Unlit `8` segments sit behind the digits at 4.5%. Each digit is a rolling column; only the last place turns freely, higher places move only while carrying, and leading zeros dim to 22%. Lamp: blinking while weighing, lit gold with a glow when stable. `src/store/readout.js`. |
| **Slip** | A weighbridge or invoice slip: card surface, mono rows, dashed rules, torn bottom edge. Prints out of a slot on the landing page. |
| **Device drawing** | Line drawings of laptop, tablet and phone holding real ledger rows (item, batch, signed tonnes), shortened to fit each screen. |
| **Button, primary** | Gold fill, `--on-accent` text, Archivo semi-expanded 600 uppercase, chamfered. Parent `.btn--primary`. |
| **Store button (main site)** | Ghost button with a gold edge and a lit lamp, `.btn--store`. |
| **Rail** | Raised surface. Active view: gold tint and gold icon, no side stripe. Record movement sits above the views as the primary action. |
| **Table** | Mono uppercase heads, 48px rows, numbers right-aligned and tabular, HSN codes in gold, item spec on a second line. Sticky head. Full tables become card lists under 1100px; compact ones (Latest movements) under 700px. |
| **Badge** | Receipt: gold tint. Sale: solid ink. Transfer: outline. |
| **Sheet** | Record movement. Right-hand drawer on desktop and tablet, bottom sheet on phones. Opens with focus on the type choice. Segmented type control, boxed 44px inputs, live summary (GST split, e-way bill note). Errors appear under the field they concern, marked `aria-invalid` and linked by `aria-describedby`; an oversell disables Record and withholds the preview. |
| **First run** | The demo opens empty. A welcome dialog (what you will do, how long, an "explore on my own" exit) offers the guide. Empty states on every view say what will appear there and offer the one action that fills it. The overview carries a three-step Get started checklist until each step is done. |
| **Guide** | Eleven steps on real screens, each waiting for the visitor to do the thing. Over the page: a gold ring around the target with the page dimmed at 42%, and a card beside it (title, one instruction, progress, Exit guide). Inside a sheet: a gold-tinted banner at the top and the fields it means outlined in gold. Closing a sheet early steps the guide back to the button that opens it. The **?** button in the top bar restarts it. |
| **Material picker** | Add item: a free-text Material field with a datalist, and 38 common materials in six groups (long steel, flat steel, pipes and fasteners, non-ferrous, scrap, ferro alloys) as chips. Picking one fills the HSN heading and an example grade; any name can be typed instead, filed under Other. HSN must be 4, 6 or 8 digits; duplicates (same name and grade) are refused at the field. |
| **Toast** | Inverted surface, document number in mono gold, auto-dismisses. |
| **Icons** | Authored inline SVG, 24px grid, 1.6 stroke, round caps. No emoji or Unicode stand-ins. |

---

## 6. Motion

Built on GSAP (ScrollTrigger, SplitText, ScrambleText, DrawSVG, MotionPath).

| Where | What | Feel |
|---|---|---|
| Landing hero | The scale runs past its reading, swings back and holds; the lamp lights on stable. | Mass, `power3.out` then a short `sine.inOut` swing. No bounce. |
| Landing, received / moved / sold | Pinned and scrubbed: stage titles swap letter by letter, slips print from the slot, HSN codes and numbers scramble into place, the stock readout re-weighs. | Scroll is the timeline; reversing plays it back. |
| Landing, Indian trade | HSN codes scramble to their value, GST rates count up. | Once, on arrival. |
| Landing, every screen | Device outlines draw in; a receipt travels phone → tablet → web and each screen's row lights. | Scrubbed. |
| Headings | Lines rise out of a mask; the gold phrase snaps upright last. | `expo.out`, 1.2s. |
| Platform page | Section heads rise, table rows land, the diagram's connections draw in the direction data flows; the contents rule fills as you read. | Restrained. |
| App | Views settle in (10px, 0.35s), the sheet slides in, the readout rolls to a new total, a new ledger row flashes gold, the toast rises. | Under half a second. |

`prefers-reduced-motion`: no rolling, scrambling or pinning; the landing page's three slips sit side by side; values appear at their final state.

---

## 7. Voice

The parent voice, applied to inventory: concrete nouns (heat number, bay, weighment, e-way bill), short sentences, no superlatives. Figures on marketing pages are labelled as sample data; the demo holds only what the visitor enters. Tax rules are stated as summaries with a pointer to the company's chartered accountant. Guide copy is one instruction per step, in the imperative ("Open Items.", "Tap Add item."), with the reason in a second short sentence.
