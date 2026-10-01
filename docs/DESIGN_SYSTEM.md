# Deep Pockets — Design System

Implementation target: React Native + Expo Go. Reanimated, Moti, react-native-svg only — no Skia, no custom native modules.

This document is the whole system. If a value is not here, it does not exist. Where an earlier note, screen or comment disagrees with this document, this document wins.

App context: a student allowance app for South Africa, built to be read on an entry-level Android in daylight. Light theme is the default; dark theme is a parallel set of values, not a filter. The app follows the phone's theme unless the student picks one in Profile (Phone / Light / Dark — *added 2026-09-28*); the choice is a property of the phone, read before the first frame so the login screen is never drawn in the wrong one.

---

## 1. Principles

Seven rules. They settle new decisions without a meeting.

1. **Violet never indicates status.** Violet is action: a control you can press, or an action in progress — onboarding progress, the undo drain, the dark hero's meter, the track of a selected row. It never says how something is doing: never on a balance, a health state, a pocket or a badge, and never as a health fill. How a pocket is doing belongs to the health colours (rule 2).
2. **Red is critical status only.** Health colours live in 6px meters, inline messages and one glyph. There is no red filled button, ever; a destructive action is a quiet or secondary control with critical ink.
3. **Money is never coloured by sign.** Amounts are `ink`. Status lives in the bar and its one-line label. The single exception is the `Over by …` line, which is not a balance.
4. **Round where you touch, square where you read.** Controls are pills, cards and rows are `radius-card`, anything read down a column (statement rows, tables) is `radius-none`.
5. **Pocket hues are identity, never meaning.** The ten-hue ramp excludes red, orange, amber and green because those wavelengths belong to health. A pocket hue never encodes status.
6. **Borders, not shadows** (light theme). One 1px hairline separates everything; there is exactly one shadow token and it belongs to the bottom sheet. Dark theme inverts the rule: outline nothing, catch light.
7. **Derive before inventing.** A new component reuses an existing value or names a role. It does not add a number.

Two supporting rules that come up constantly:

- **Status never depends on colour alone.** Every health state carries a hue, a fill pattern and a word or glyph — on screen, not only in the screen-reader label.
- **Nothing that will come back is allowed to disappear.** Chrome that returns (a total bar, a stepper at its cap) stays on screen, disabled, rather than unmounting and reflowing the layout.

---

## 2. Colour

### 2.1 Ink (light)

| Token | Value | Contrast on `paper` |
| --- | --- | --- |
| `ink` | `#171512` | 14.9:1 |
| `ink-mute` | `#57524A` | 7.1:1 |
| `ink-dim` | `#6E6759` | 5.2:1 |
| `ink-on-dark-dim` | `#B3AA98` | 7.0:1 on `ink` |
| `ink-on-hero` | `#FAF6EC` | 15.4:1 on `surface-hero` |

`ink-dim` is the placeholder colour, the disabled-label colour, and the cents colour. Nothing in the system relies on alpha-muted or mixed ink.

### 2.2 Surface (light)

| Token | Value | Use |
| --- | --- | --- |
| `paper` | `#FBF8F2` | app background |
| `raised` | `#FFFDF7` | cards, rows, sheets, bars |
| `sunken` | `#F0E9DB` | pressed rows, tracks, disabled fills, segmented ground |
| `track` | `#E9E1D1` | meter grounds, skeleton fill |
| `track-pressed` | `#E0D7C4` | the meter track inside a row being pressed; switch off-track; checkbox ring |
| `track-selected` | `#DCC9EE` | the meter track inside a selected row |
| `hairline` | `#E7E0D2` | the 1px rule that separates everything |
| `surface-hero` | `#171512` | the one inverted surface in light mode |
| `track-on-hero` | `#3A342B` | meter ground on the hero |

`track-selected` and `violet-line` are the same value with different jobs. Keep both names.

### 2.3 Action (light)

| Token | Value | Notes |
| --- | --- | --- |
| `violet` | `#6B2CA8` | primary fill; 7.7:1 as text on paper, `paper` on it is 8.2:1 |
| `violet-ink` | `#521F84` | pressed fill; label on `violet-tint` at 9.0:1 |
| `violet-tint` | `#EDE3F6` | selected row/chip ground, tinted minus button |
| `violet-line` | `#DCC9EE` | selected borders, loading ring track |

### 2.4 Health (light)

| Token | Value | Contrast | Pattern | Word |
| --- | --- | --- | --- | --- |
| `healthy` | `#1D7150` | 5.6:1 | solid fill | Healthy |
| `caution` | `#7E6400` | 5.3:1 | 6px dash, 2px gap | Caution |
| `warning` | `#B02E3A` | 5.9:1 | 3px dash, 1px gap | Warning |
| `critical` | `#A8140E` | 7.1:1 | 45° hatch, 2px stripes 2px apart | Critical |

`critical-on-hero` is dark's `critical` `#FF4F5A` reused in light, for the hero's `Over by` line only (§7.1). It is not a fifth health colour and never fills a meter.

The pattern is load-bearing: desaturate the four bars and they still rank. At `bar` 6 the dash period halves between caution and warning (8 → 4), because a height difference would not be legible at that size.

**The four states are the domain's, not the screen's.** A pocket's state is derived from what is left of what it started the period with: `healthy` at a quarter or more, `caution` under a quarter, `warning` under a tenth, `critical` with nothing left. Two conditions sit beside the state, because they change what is drawn and not only its colour:

- **unfunded** — the pocket has had nothing allocated, carried in or spent this period. It draws no meter at all (§7.2).
- **over** — the pocket has been spent past zero. It is always `critical`, and adds the `Over by …` line and the full-width hatch.

A pocket spent to exactly zero is `critical` with neither: an empty track and the critical glyph, no `Over by` line. Never funded, spent out and overspent are three different things to a student reading the screen, and never look alike.

**Two AA corrections are already folded into the values above.** `caution` was `#8F7200` (below AA) and is now `#7E6400`. Dim ink was `#8A8375` (3.5:1) and is now `#6E6759` — `#8A8375` is retired from text entirely and is legal only on non-text marks. Cents therefore take `ink-dim`, not a lighter value.

### 2.5 Pocket ramp (light)

Ten hues, index 0–9, identity only. Every hue clears 4.5:1 against `raised` for its glyph, and `paper`-on-hue holds in the other direction.

| # | Token | Value | Contrast |
| --- | --- | --- | --- |
| 0 | `kelp` | `#0D7264` | 5.7:1 |
| 1 | `lagoon` | `#0A6A78` | 6.2:1 |
| 2 | `harbour` | `#0A5E97` | 6.7:1 |
| 3 | `cobalt` | `#1264C9` | 5.6:1 |
| 4 | `ultramarine` | `#1A3AC8` | 8.3:1 |
| 5 | `denim` | `#4A6A94` | 5.5:1 |
| 6 | `bark` | `#574B33` | 8.4:1 |
| 7 | `cocoa` | `#7A5638` | 6.4:1 |
| 8 | `clay` | `#96604F` | 5.1:1 |
| 9 | `stone` | `#6A6154` | 6.0:1 |

`stone` is the default for an unnamed pocket. Position 4 (`ultramarine`) is deliberately R−G = −32 — green leading red — so it cannot be mistaken for the action violet, which is R−G = +63. The warm end (bark, cocoa, clay) is spaced across 40° / 27° / 12° so those three separate by hue and not by lightness alone.

**Light mode has no pocket tints.** A hue appears only as a filled disc with a `paper` glyph. Ten light tints are ruled out, not deferred: a hue behind text in light mode is not allowed.

### 2.6 Dark theme

Dark is a different material. The ground goes violet-black, elevation is expressed as a lit top edge instead of a hairline, and the primary button is the only element allowed to glow.

**Ground stack (no borders)**

| Token | Value |
| --- | --- |
| `void` | `#050409` |
| `ground` | `#0B0810` |
| `surface` | `#14101B` |
| `lifted` | `#1D1826` |

**Ink**

| Token | Value | Contrast on `ground` |
| --- | --- | --- |
| `ink` | `#F6F2FA` | 18.0:1 |
| `ink-mute` | `#BEB6C8` | 10.3:1 |
| `ink-dim` | `#8B8398` | 5.4:1 |

**Action**

| Token | Value |
| --- | --- |
| `violet` | `#C6A0FF` (9.3:1) |
| `violet-ink` | `#14061F` |
| `violet-tint` | `#221733` |
| `rule` | `#2A2335` — the one 1px rule in dark, between statement rows |

**Health**

| Token | Value | Contrast |
| --- | --- | --- |
| `healthy` | `#3FD9A0` | 11.1:1 |
| `caution` | `#FFC94A` | 13.2:1 |
| `warning` | `#FF8A5C` | 8.6:1 |
| `critical` | `#FF4F5A` | 6.2:1 |

Same four patterns as light. Greyscale descends cleanly 13.2 → 11.1 → 8.6 → 6.2.

**Pocket ramp (dark)** — chip ground plus glyph colour. Chips stay dead: no glow, no edge-light, so pockets never compete with the one thing that emits. Dark mode keeps its tints; light mode does not.

| # | Token | Chip ground | Glyph |
| --- | --- | --- | --- |
| 0 | `kelp` | `#0C2B2A` | `#2FD8C0` |
| 1 | `lagoon` | `#0B2A31` | `#2FCBE0` |
| 2 | `harbour` | `#0C2438` | `#45B0EE` |
| 3 | `cobalt` | `#10203E` | `#5AA0FF` |
| 4 | `ultramarine` | `#171B44` | `#7E92FF` |
| 5 | `denim` | `#17222F` | `#8FB0DE` |
| 6 | `bark` | `#231C13` | `#C4A77C` |
| 7 | `cocoa` | `#2A1F16` | `#DFAF85` |
| 8 | `clay` | `#2E211A` | `#F0A98E` |
| 9 | `stone` | `#221F1B` | `#BDB2A0` |

Dark-mode inversions to hold in mind: pressed goes **darker** (to `void`) where light goes to `sunken`; the hero has no card at all, the figure sits naked on the ground with a violet meter under it; an unfunded row swaps its dashed border for the single `rule`, because dashes disappear at this contrast.

---

## 3. Typography

**Family: Archivo.** One family for the whole app, weights 400 / 500 / 600. Load via `expo-font`. IBM Plex Mono is a spec-board typeface and does not ship in the app.

### 3.1 Scale — nine steps

| Token | Size / line-height | Weight | Use |
| --- | --- | --- | --- |
| `display` | 38 / 42 | 600 | one figure that owns a whole screen |
| `figure` | 32 / 36 | 600 | the screen hero balance |
| `figure-sm` | 26 / 30 | 600 | sheet amount, pocket-scale hero, unit price on product detail |
| `title` | 24 / 30 | 600 | screen-level titles inside content |
| `heading` | 20 / 26 | 600 | section headings, keypad numerals |
| `body` | 16 / 22 | 400 | sentences, row names (600 for names and screen headers) |
| `meta` | 13 / 19 | 400 | sub-lines, reason lines, helpers |
| `micro` | 11 / 14 | 500, tracking .14em | over-labels ("Remaining") |
| `caption` | 10 / 13 | 500 | tab labels, and nothing else |

**Role names that use existing steps — no new steps:**

- `label` = `meta` 600 `ink-dim`, no letter-spacing. Date group headers, settings section headers, field labels.
- **Screen headers are `body` 600.** There is no 17px step.

### 3.2 Numeric variant

Every money figure and every countable number:

```js
numeric: { fontVariant: ['tabular-nums', 'lining-nums'] }
```

Prose never carries it. Tabular figures are what let the hero animate without shifting the comma, and what keeps a column of amounts on one decimal axis.

### 3.3 Money format (South Africa)

- `R`, then a non-breaking thin space, then the figure: `R2 184,60`.
- Space as thousands separator, comma as decimal.
- Cents always shown on statements and rows.
- No `.` decimal anywhere, in display or in input.

### 3.4 Cents treatment

Cents are always demoted, never dropped, and always `ink-dim`.

- **Hero / figure:** cents sit **one step below** their rand figure (a `figure` hero takes `figure-sm` cents; the collapsed header takes `body` 600 rands with `meta` cents).
- **Row:** cents keep the **same size** as the rands and demote by colour only, so the column keeps a shared decimal axis (`R2 000,00` and `R21,05` still stack).
- During a value animation the rand digits are the animated node; cents ride along and keep their own weight and colour.

---

## 4. Spacing, radius, size

### 4.1 Spacing — 4px base, eight steps

| Token | Value | Use |
| --- | --- | --- |
| `space-1` | 4 | icon-to-label, inside pills |
| `space-2` | 8 | rows in a list, keypad grid gap |
| `space-3` | 12 | disc-to-text, row padding, PIN dot gap |
| `space-4` | 16 | screen gutter, card gap |
| `space-5` | 20 | hero card padding |
| `space-6` | 24 | block-to-block |
| `space-7` | 32 | section break |
| `space-8` | 40 | clearance above the tab bar |

### 4.2 Radius

| Token | Value | Use |
| --- | --- | --- |
| `radius-pill` | 999 | buttons, segmented control, chips, discs, day cells, icon buttons |
| `radius-card` | 20 | pocket rows, list cards, the hero, product images |
| `radius-chip` | 12 | inputs, swatches, small tiles, pressed keypad key |
| `radius-none` | 0 | statement rows, tables, anything read down a column |
| `radius-sheet` | 28 | bottom sheet top corners only; the bottom is square to the screen edge |

### 4.3 Size — one value per role

**Controls**

| Token | Value | Use |
| --- | --- | --- |
| `control-lg` | 52 | sheet primary, prominent primary, switch width, avatar |
| `control-md` | 44 | standard button, the tap-target floor, day-picker cell |
| `control-sm` | 36 | in-row and in-bar controls, chips, sync pill, cap pill, stepper buttons |

`control-sm` is legal **only** inside a row or bar that is itself ≥ 44 tall. A standalone control is never below 44.

**Structure**

| Token | Value | Use |
| --- | --- | --- |
| `field` | 52 | text field and amount field height, fixed |
| `row` | 68 | list-row min height |
| `chrome` | 56 | header height, keypad key (the tab bar is §7.13's 64 island, *revised 2026-09-30*) |
| `header-compact` | 56 | collapsed header height |
| `collapse-distance` | 178 | scroll distance over which the hero collapses |
| `disc-md` | 36 | pocket disc in rows and sheets |
| `disc-sm` | 28 | pocket disc inside a field, chip or dense row |
| `bar` | 6 | every health meter, everywhere |
| `min-fill` | 12 | minimum drawn fill = 2 × `bar` |
| `switch` | 52 × 32 | track |
| `knob` | 24 | switch knob, checkbox box, radio circle |
| `dot` | 12 | PIN dot |
| `swipe-reveal` | 72 | destructive swipe panel width |
| `grabber` | 36 × 4 | sheet grabber, decorative |
| `timer-track` | 3 | undo drain height |

**Glyphs** — a glyph matches the type step beside it; chrome gets its own step.

| Token | Value | Use |
| --- | --- | --- |
| `glyph-sm` | 13 | beside a `meta` line — reason strips, sub-lines, sync pill |
| `glyph-md` | 16 | beside a `body` line — alerts, field icons, inside `disc-md` |
| `glyph-lg` | 20 | chrome — tab bar, back arrow, row chevrons, keypad delete |
| `glyph-xl` | 24 | empty states, avatar fallback, image placeholder |

Icon set is Lucide, stroke width 2.15 at ≤ 22px and 2.0 above, round caps and joins, rendered through `react-native-svg`.

**Two glyph systems: identity and navigation never share a family.** A tab and a pocket may show the same object — a house, a basket — and when both are on screen they must not read as the same thing. So the object can repeat, but the family never does:

| System | Family | Drawn | Where |
| --- | --- | --- | --- |
| Identity | Lucide — the 28 glyphs of §7.14 | outline, stroke rule above, inside a hue disc | a pocket, and only a pocket |
| Navigation | Phosphor, fill weight | solid, no stroke, on no ground | tab bar slots, and only there |
| Interface | Lucide — everything else (chevrons, alerts, check, plus) | outline, stroke rule above | controls and messages |

Never draw an identity glyph filled, never draw a navigation glyph in outline, and never put a navigation glyph on a disc. A new pocket glyph appends to §7.14 in Lucide; a new navigation glyph comes from Phosphor's fill weight. Navigation glyphs are sized on the same `glyph-*` steps as everything else.

---

## 5. Elevation

**Light theme — outline everything, cast nothing.**

| Token | Value | Use |
| --- | --- | --- |
| `hairline` | 1px `#E7E0D2` | separates every surface; the only border weight except the checkbox ring (1.5px) and a focus border (2px) |
| `shadow-sheet` | offset `0, 8` · radius `32` · `rgba(23,21,18,0.16)` | the system's one cast: bottom sheets and modals |
| `scrim` | `rgba(23,21,18,0.44)` | behind a sheet, so the list stays legible as context |

RN: `shadowColor: '#171512', shadowOffset: {width:0, height:8}, shadowOpacity: 0.16, shadowRadius: 32, elevation: 12`. Nothing else in the app carries a shadow — no toast, no card, no button, no tab bar.

**Dark theme — outline nothing, catch light.**

| Token | Value |
| --- | --- |
| `edge-light` | a 1px top-edge highlight, `rgba(246,242,250,0.06)` on `surface` → `0.11` on `lifted` |
| `edge-light-sheet` | `rgba(246,242,250,0.14)` — the brightest edge in the system |
| `scrim` | `rgba(0,0,0,0.60)` |
| `glow` | violet only: radius `24`, `rgba(198,160,255,0.28)` |
| `rule` | 1px `#2A2335`, statement rows only |

RN: implement `edge-light` as a 1px absolutely-positioned `View` on the top edge, not a border — it must not affect layout. The sheet in dark mode gets scrim + `edge-light-sheet` instead of `shadow-sheet`, because the one shadow cannot land on a black ground.

---

## 6. Motion

Reduce-motion is read from `AccessibilityInfo.isReduceMotionEnabled()` plus its change subscription, held in one context, and every behaviour below has a reduced variant. Under reduce-motion, translate and scale drop out; opacity and duration stay, so nothing becomes invisible or instant enough to miss.

Profile adds one switch, *Reduce motion*, which forces the reduced variants on (*added 2026-09-28*). Off, the app follows the phone. There is deliberately no switch the other way: the phone's setting is an accessibility choice, and an app switch that overrode it upwards would let someone else's tap show full motion to a student who needs it reduced.

### 6.1 Tokens

| Token | Value | Use |
| --- | --- | --- |
| `duration.quick` | 130ms | shake, exits, tab colour, skeleton out |
| `duration.standard` | 280ms | toast in, content in, page push |
| `ease-standard` | `cubic-bezier(0.22, 0.61, 0.36, 1)` | every timed transition that is not one of the two below |
| `ease-linear` | linear | error shake keyframes, undo drain, loading ring |
| `ease-scroll` | linear on a 0→1 scroll progress, no duration | header collapse only |
| `spring.value` | `withSpring({ damping: 18, stiffness: 220, mass: 1 })` | a money figure that has just changed, and the hero's view-switch count (behaviour 7) |
| `spring.glide` | `withSpring({ damping: 14, stiffness: 180, mass: 1 })` | things that travel sideways and may overshoot a little: the tab highlight, the hero's view dot, the day segments separating |
| `spring.push` | `withSpring({ damping: 20, stiffness: 200, mass: 1 })` | Home → pocket only: the push lands a hair past and settles (behaviour 6) |
| `spring.press` | `withSpring({ damping: 9, stiffness: 240, mass: 0.8 })`, run separately on `scaleX` and `scaleY` | the release half of the press wobble (behaviour 8) |
| `press.squash` | 0.05 · 0.025 on surfaces wider than 240 | how far a press squashes: `scaleX 1 + 0.6a`, `scaleY 1 − 1.2a` |
| `stagger.segment` | 30ms | delay between day segments as the hero meter splits |
| `push.parallax` | 0.30× screen width | how far the outgoing screen travels |
| `push.dim` | opacity 0.72 | the outgoing screen's only depth cue |

Springs are no longer reserved for money (*revised 2026-09-30*): the four spring tokens above are the whole set, each with one job, and nothing springs outside them.

**Four component constants — durations, not transitions.** They belong to their components, not to this token set: skeleton pulse `450ms`, undo dwell `6 000ms`, stepper hold-delay `400ms`, stepper repeat `90ms`.

**Spin period** — the loading ring (§7.3) and the syncing glyph (§7.19) turn once every `900ms`, on `ease-linear`: two skeleton pulses, derived rather than a new number.

### 6.2 Behaviours

**1 · Error shake** — `duration.quick` · `ease-linear`.
`translateX [0, −6, 5, −3, 2, 0]`. No rotation, no colour flash, no scale. 6px is the widest excursion — half a character. Used by the amount field over balance, a disabled submit, and a wrong PIN. The control never changes colour: violet still means "you can press this", and red belongs to the message.
*Reduced:* no translate; the error line fades in over `duration.quick`.

**2 · Value change** — `spring.value` for scale, `duration.quick` for opacity.
The whole figure swaps at frame one, then `scale 0.94 → 1` with transform-origin left so the `R` stays anchored. One animated node, never per-digit — a per-digit reel breaks exactly when the digit count changes (R990 → R1 004), which is when the student is watching. Tabular figures keep the cell width fixed, so the row beside it cannot reflow.
*Reduced:* opacity 0.5 → 1 over `duration.quick`, no scale.

**3 · Toast** — in on `duration.standard`, out on `duration.quick`, drain on `ease-linear`.
Rises into the tab island's place on `translateY`; no scale, no shadow, no second layer. 6s drain, pauses on touch. Asymmetric on purpose: arrivals announce, exits get out of the way. The two affected rows hold the violet selected treatment for as long as it shows.
*Reduced:* opacity only, no rise. The drain still drains — it is information, not decoration.

**4 · Skeleton reveal** — `duration.quick` out, `duration.standard` in, both `ease-standard`.
0 → 900ms pulse (opacity 1 ⇄ 0.55, 450ms alternating). At 900ms the skeleton fades out (quick) while the content fades in with `scale 0.98 → 1` (standard). The two overlap deliberately, so the row gains detail instead of swapping. Nothing reflows: same `row`, same radius, same disc position.
*Reduced:* no pulse, no scale — the skeleton holds still, then crossfades.

**5 · Tab change** — highlight on `spring.glide`, screens on `duration.quick` · `ease-standard`. *Revised 2026-09-30.*
One `violet-tint` highlight sits behind the active slot and glides to the new one with a small overshoot. It skips the Spend slot: Spend is an action, not a place, so the highlight never lands on or passes behind it — travel from Shop to Lists is measured across it. Glyph and label stay `ink` and step 500 → 600 on `duration.quick`; colour no longer carries the selection, the highlight does. The screens themselves **crossfade** on `duration.quick` — no slide between tabs, because the tabs are peers, not a sequence.
*Reduced:* the highlight crossfades in place on `duration.quick`, no travel; screens still crossfade.

**6 · Page push** — `duration.standard` · `ease-standard` · `push.parallax` · `push.dim`.
Incoming screen translates in from the right edge; the outgoing screen travels 30% of the width and dims to 0.72. That dim is the only depth cue — there is no second shadow to spend.
**Home → pocket** runs the same geometry on `spring.push` instead of the timed curve, so the detail lands a hair past its edge and settles (≈460ms). It is the one push that springs: opening a pocket is the app's most frequent move, and the settle makes it feel physical. *Added 2026-09-30.* Back from the pocket stays on the timed curve: the spring is the push's, not the pop's. The pocket pushed from anywhere else (a list's pocket row) is an ordinary timed push. *Decided 2026-09-30.*
*Reduced:* crossfade at `duration.standard`, no translate, dim still applies — for the pocket push too.

This is the app's **only** page transition, and it drives real navigation, not just a demo. *Added 2026-09-21.* Every stack push uses it — a tab to a detail (Home → pocket, Shop → product, Lists → list), and Profile to its pages and on to Settings or the kitchen sink. Modals use it too: Log spend and the override gate are presented rather than pushed, but they arrive on this same curve — the Spend pill does **not** grow into Log spend; that expansion was tried and set aside on 2026-09-30, because a second transition arriving with the platform's modal preset would be motion nobody chose.

**7 · Hero view switch** (Remaining ⇄ Per day) — `spring.value`, `spring.glide`, `duration.standard`. *Added 2026-09-30.*
A tap anywhere on the hero switches views. The figure **counts** from one value to the other on `spring.value` — one animated node, left-anchored on the `R`, so the digit count may change mid-count without the row beside it moving (the hero has no row beside it). The over-label and sub-line swap on `duration.standard` · `ease-standard`: outgoing rises 10px and fades, incoming rises in from 10px below. The meter opens into one segment per day: the gap grows 0 → 4 on `spring.glide`, each segment rounds and recolours with `stagger.segment` between them. The view dot glides on `spring.glide`.
*Reduced:* the whole hero crossfades on `duration.standard` — no count, no split, no glide.
RN: the count is a Reanimated shared value driving `animatedProps.text` on a non-editable `TextInput` (Expo Go cannot animate `<Text>` content on the UI thread).

**8 · Press** — squash on `duration.quick`, release on `spring.press`. *Added 2026-09-30.*
Every pressable — buttons, rows, tiles, keypad keys, chips, tabs, the Spend pill, the hero — squashes wide and flat while held (`press.squash`), then on release stretches tall and settles like jelly, `scaleX` and `scaleY` on separate springs so they wobble out of step. Surfaces wider than 240 use half the amount. The pressed colour (§7.2, §7.3) still applies alongside. One light haptic on release, never on press-in: on Android `Haptics.performAndroidHapticsAsync(AndroidHaptics.Virtual_Key_Release)`, which follows the handset's touch-vibration setting; on iOS `Haptics.impactAsync(Light)`. A haptic that fails is silent and never breaks the press. *Revised 2026-09-30.* Transform only, never layout, so nothing beside it moves.
A press that does not land — a scroll or a swipe takes the touch, or the finger slides off — goes back on `duration.quick` · `ease-standard` with no wobble and no haptic: the jelly and the haptic belong to a press that did something. *Decided 2026-09-30.*
*Reduced:* no scale; the pressed colour alone. The haptic stays: it is not motion, and §6 drops only translate and scale. *Decided 2026-09-30.*

**Back is a pop, everywhere.** The §7.1 back arrow, the edge swipe and Android's hardware button all run the same pop, so they cannot disagree. A detail returns to the list it was opened from and a modal dismisses to whatever it covered — never to a fixed screen. Where a screen can be cold-started into (a deep link, a reload in Expo Go) and there is no stack to pop, back replaces with the screen it would have been pushed from.

**Header collapse** is not a timed animation. `ease-scroll`: one 0→1 progress value derived from scroll position over `collapse-distance` 178, driving three outputs — compact-balance opacity, its `translateY` (0 → 3px), and header hairline alpha. They can never disagree, and a fling cannot desync them. Reanimated `useAnimatedScrollHandler` + `interpolate`; touch opacity and transform only, never layout.
*Reduced:* the compact balance cuts in at the 54% threshold instead of fading.

---

## 7. Components

### 7.1 Screen shell

**Anatomy** — header `chrome` 56 / scrolling content / the §7.13 tab island. Gutter `space-4` 16. Cards run full width inside the gutter; nothing bleeds except a hero image. On the four tabs, content scrolls under the island and keeps 96 of bottom padding plus the gesture bar's inset (§7.13); a pushed screen has no island and keeps `space-8` 40 of clearance. *Revised 2026-09-30.*

**Header:** back arrow at `glyph-lg` 20 in a 36px hit box, optically inset −8px so the glyph aligns to the 16px gutter. Title is `body` 600 `ink`. The hairline exists only when content sits under it — its alpha rides the scroll progress.

**Hero:** `surface-hero` ground, `radius-card` 20, `micro` over-label in `ink-on-dark-dim`, `figure` balance in `ink-on-hero`, `meta` sub-line, meter on `track-on-hero`. It scrolls away over `collapse-distance`; the compact header keeps the balance at `body` 600 + `meta` cents.

**Two views, one tap.** *Added 2026-09-30.* Tapping the hero switches between **Remaining** (the balance, of the allowance, days to payday, one meter) and **Per day until payday** (what is left ÷ days to payday, cents floored, with one meter segment per day grouped by calendar week, today lit). Two 6px dots top-right say which view is showing. The switch is behaviour 7.

*Decided 2026-09-30:* Home's hero only — a pocket's hero has no allowance or payday to divide, so it is one view and takes no press. The over-labels are "Remaining" and "Per day", so the student can tell which view is showing; the sub-lines read "of R3 000,00 · 9 days to payday" and "R2 184,60 left · 9 days to payday". "Cents floored" is `perDayUntilPayday`. The meter's segments are every day of the period, in calendar weeks that start on Monday: behaviour 7's 4 between days, `space-2` between weeks, pill ends. Days gone are `track-on-hero`, days to come `ink-on-dark-dim`, today `ink-on-hero` — no health colour, because a day is not a pocket (the naked dark hero uses its own track, dim ink and ink). The dots are `track-on-hero` with the showing view's in `ink-on-hero`, `space-1` apart. "Days to payday" counts today through the period's last day (§7.31). An over hero switches too and reads R0,00 a day, under its `Over by` line; the Unallocated hero has one view. The compact header keeps the balance whichever view is showing — it has no over-label to say otherwise. The view is held in memory and opens on Remaining after a cold start.

**Home has no docked bar.** *Revised 2026-09-21.* Log spend used to sit in Home's docked slot as well as in §7.13's centre action, which put the same action twice on one screen, stacked. The centre action is on every tab, so it is the one entry point; Home's docked slot is empty and the space goes to the rows. The slot itself stays — it is where the §7.8 toast lands, and where a screen with a real docked total will use it.

**Over.** The hero carries an `Over by …` line, the same one §7.2 gives a pocket row: `meta`, sitting directly under the balance, above the sub-line. Without it the over-hero has only its hatch, which says *that* the month is over and never *by how much* — and magnitude is the part a student can act on. The balance itself still reads `R0,00` in `ink-on-hero` (§9, question 1); no minus glyph enters money.

The line is drawn in `critical-on-hero`, **not** `critical`. Light's `critical` `#A8140E` is 2.4:1 on `surface-hero` and fails AA outright, so the hero substitutes the dark theme's `critical` `#FF4F5A`, which is 5.8:1 there — the same substitution the hero already makes for cents, where `ink-dim` gives way to `ink-on-dark-dim`. The dark hero sits naked on `ground`, where dark `critical` is already the right token at 6.2:1, so both themes land on one value and no new number enters the system.

**Docked slot** — the band above the tab bar. One occupant, and confirm wins: the screen owns it (a live total on Allocate) until a write lands, then the toast takes it for its 6s and the screen's bar returns underneath. They never stack. Home is not one of the screens that owns it — see above.

**States:** at rest (no hairline, hero expanded) · scrolled (hairline at full alpha, compact balance) · offline (sync pill in the header: `sunken` + `control-sm` + `meta`, `glyph-sm` icon) · sheet open (scrim + `shadow-sheet`).

### 7.2 List row

**Anatomy** — `row` 68 min-height, `radius-card` 20, `raised`, `hairline`. `disc-md` 36 hue disc with a `glyph-md` 16 `paper` glyph · `space-3` · name (`body` 600 `ink`) and amount (`body` 600 `ink`, numeric) on one baseline · optional `meta` sub-line · the health glyph (§8) in the health colour, then the `bar` 6 meter. The meter and its glyph are the only things that ever carry status.

| State | What changes |
| --- | --- |
| default | as above |
| pressed | surface → `sunken`, meter track → `track-pressed`, plus the press wobble (behaviour 8). No shadow |
| selected | `violet-line` border 1px + `violet-tint` ground, meter track → `track-selected`. Never a filled row |
| unfunded | dashed `hairline` border, disc drops to `track-pressed`, **no bar and no glyph** (a 0% bar reads as broken). Sub-line "Nothing budgeted yet · tap to fund". Still tappable |
| spent to zero | `R0,00` in `ink`, a **full-width solid `critical`** bar and the critical glyph. No `Over by` line — nothing is owed. Solid, not hatched: the hatch belongs to overspent (§7.14) |
| over | amount reads `R0,00` in `ink` — never a signed figure; a `critical` `meta` line "Over by R120,40" sits beneath and carries the overspend alone; meter is 45° hatch at full width |
| swipe | `swipe-reveal` 72 panel, `critical` ground, `glyph-lg` icon **plus** the word. Destructive actions are never icon-only. The panel never acts on its own: it opens a §7.7 confirmation naming what goes, with the keep action first and the destructive one quiet in `critical`, last and lowest — and where the action can be undone, §7.8's toast offers Undo after. First used on Pocket detail's spends: "Void", with `x` (*added 2026-09-28*) |
| skeleton | see 7.9 |

**Variants** (same primitive, different trailing content):

- **Pocket row** — hue disc, amount, meter.
- **Transaction row** — hue disc, merchant (`body` 600), time + detail (`meta`), amount with demoted cents. No meter.
- **Shop result row** — unit price leads at `body` 600 `ink` with a `meta` `ink-dim` `/L` qualifier; shelf price at `body` 600 `ink` in the far-right amount column; name, size and shop on one `meta` line; one reason line (`meta` `ink-mute` + `glyph-sm`, no ground, never coloured text). **A sponsored offer (FR9) leads its reason line with "Sponsored ·"** — same ink, no badge, no new token — and is ranked down ×0.55 after everything else; product detail's shop rows lead with "Sponsored" too. *Added 2026-09-28.* **Word matches, then Related** (*decided 2026-09-30*): every row the student's words matched — full text or misspelling — sits above every row only an aisle brought in (the third pass, which runs when the words found fewer than three products and the search was widened to aisles). Two tiers, not a weight: inside each, unit price and the rest of the ranking, the sort and the cap decide exactly as before. The aisle rows stay visible under a `label` reading "Related", so maize meal can never top "noodles". **"Cheapest" is compared among the word matches only**; a Related row has no comparison — its line gives its own unit price and distance ("R12,00 per kg · 2,4 km"), or the cap or pocket line when one applies, since those compare it with the student's money rather than with other rows. Over-cap rows keep full ink and drop their add button to secondary. **The add button is drawn only where there is somewhere to add to** — a read-only Shop renders the row without it rather than with a control that does nothing, which is the dead end §7.10 forbids; the rule about chrome staying and greying out is for a control that returns within a session, not for a feature that does not exist yet. *Added 2026-09-22.* Since Lists (§7.23) every row draws it. It never guesses between lists: one open list and it adds straight in — §7.8's toast names the list with an `Open` action, and the row holds the selected treatment while the toast shows; no open list and it makes one with the item already on it; several and the student chooses. *Revised 2026-09-28.*
- **Statement row** — `radius-none`, hairline between, read down a column. Pressable only where there is something to open: a statement that is read, not opened (a closed month's leftovers, a product's prices), has no pressed state. *Added 2026-09-28.*
- **Setting row** — label `body` 600, current value `meta` `ink-dim`, chevron `glyph-lg` 20. **The label wins** (*decided 2026-09-30*): it keeps its own width and is never cut off, wrapping only when it alone is wider than the row. The value takes what is left, right-aligned, and wraps to at most two lines before it ellipsizes — like the info row's (§7.19). At 360dp this used to cut "Student support" short beside its value.

### 7.3 Button

Three tiers and nothing else: **primary** (violet fill), **secondary** (`raised` + hairline + `ink` label), **quiet** (label only, no ground, no border).

**Anatomy** — `control-lg` 52 or `control-md` 44, `radius-pill`, label `body` 600. In-row buttons may use `control-sm` 36 with `meta` 600.

| State | Primary | Secondary / quiet |
| --- | --- | --- |
| default | `violet` fill, `paper` label | as above |
| pressed | fill → `violet-ink`, plus the press wobble (behaviour 8) | ground → `sunken`, plus behaviour 8 |
| disabled | `sunken` fill, `ink-dim` label (5.2:1). Stays in place, never removed | `ink-dim` label, hairline unchanged |
| loading | fill unchanged, label swaps to the present tense ("Moving…"), plus a `violet-line` ring with a `paper` arc turning once every `900ms` on `ease-linear` | quiet tier does not load |
| error | **not a button state.** The button shakes (behaviour 1) and never changes colour | same |

**Destructive / override** — the quiet tier in `critical` ink. It sits last and lowest in a stack, adds no token and no shape, and is the one treatment a colour-blind user still reads correctly by position. There is no filled red button.

**Sheet buttons stack, never sit side by side.** The primary states the exact amount ("Move R120,40") so the confirm is readable without scrolling back up; cancel is quiet, not a bordered twin.

### 7.4 Text field

**Anatomy** — `field` 52, `radius-chip` 12, `raised`, `hairline`, label above at `label` (`meta` 600 `ink-dim`), value `body` `ink`, helper `meta` `ink-mute` below. Optional `disc-sm` 28 leading, optional counter (`meta` `ink-dim`) trailing.

The height is fixed, so the 1px hairline can become a 2px `violet` focus border without moving anything — padding absorbs it horizontally, the fixed height vertically. No glow, no ring; the system has no shadow to spend here.

| State | What changes |
| --- | --- |
| default | hairline, `ink-dim` placeholder (a placeholder is text, so it clears AA) |
| focused | 2px `violet` border, violet caret |
| filled | hairline, value `ink` |
| error | border → `critical`, message replaces helper. **The value stays `ink`** |
| disabled | ground → `sunken`, value and helper → `ink-dim`, no caret, leading disc → `track-pressed`. Height unchanged, so enabling it moves nothing |

**The helper line is always present**, not only on error, so validation never moves the field.

### 7.5 Amount field

**Anatomy** — same box as 7.4. `R` prefix at `ink-dim`, rands at `figure-sm` 600 `ink`, cents one step down in `ink-dim`, optional `Max` as a `control-sm` quiet chip on the right edge.

**Cents-first entry:** digits fill from the right and the comma is placed for you. The keypad is digits only — there is no decimal key and no way to type `R120.4` and mean `R120,40`.

| State | What changes |
| --- | --- |
| rest | `R 0,00` in `ink-dim` |
| typing | value `ink`, cents fill first, caret at the right edge |
| filled | helper states the limit — "Savings has R2 000,00 available" |
| error | border `critical`, figure still `ink`, message names the exact shortfall — "R400,00 more than Savings holds". Shake on submit |

### 7.6 Stepper

**Anatomy** — two `control-sm` 36 buttons in a `sunken` `radius-pill` track with the value between them at `body` 600 `ink`, numeric. Standalone steppers use `control-md` 44 buttons; `control-sm` is legal only inside a `row` 68 that carries the tap target itself. The value is read-only unless the owning screen makes it editable — see below.

**Asymmetry is deliberate:** plus is filled `violet`, minus is `violet-tint` with a `violet` glyph. Adding is the intended act; removing is available but not advertised.

| State | What changes |
| --- | --- |
| default | as above |
| held | the held button darkens one step (`violet` → `violet-ink`; on the minus, tint → `violet-line`) and wobbles like every pressable (behaviour 8, *revised 2026-09-30*); nothing else about it moves. **The numeral stays `ink`** — violet on a figure would say the number is pressable |
| at zero | minus disabled: `sunken` fill, `ink-dim` glyph. Greyed in place, never removed |
| disabled | both greyed in place; a `meta` line explains why |
| no stepper | a fixed row (a debit order) shows its figure and nothing to press |
| editable (rest) | the figure takes a `violet-tint` ground at `radius-chip` 12, full track height. **The figure stays `ink`** |
| editing | 2px `violet` border on that ground, violet caret at the right edge, digit pad up. Padding absorbs the border |
| past the ceiling | border → `critical`, at hairline weight or 2px while editing. **The figure stays `ink`**; the sentence belongs to the owning screen |

**Repeat:** `hold-delay` 400ms before the first repeat, then one step every 90ms, constant — no acceleration, because money must stay countable while it runs. Release stops on the current value; there is no settle animation.

**Step size:** `step-money` = R50 per press when the stepper carries money, 1 per press when it carries a count. A hold crosses R1 000 in 1.8s.

**The figure can be typed.** R50 a press is four presses to move R200 and twenty-seven to move R1 350, which is not a control a student uses twice. So where the owning screen expects an amount rather than a nudge, the figure between the buttons is a tap target: it opens §7.5's cents-first pad, and the buttons stay for nudging.

The affordance is the ground, not the figure. A `violet-tint` slot says pressable — rule 1, violet is action, and §7.19 already means exactly this by a violet-tint ground — while the figure itself stays `ink`, so the reason this section gives for keeping the numeral ink under a held button is not broken by making the numeral pressable. `radius-chip` 12, not the track's pill, because the slot is a field and must not read as a third button between the two it sits between. Measured on the tint: `ink` 14.7:1 light and 15.3:1 dark; §3.4's cents, demoted to `ink-dim`, 4.5:1 and 4.7:1 — both AA, and the tightest pair in §8's table.

**The slot reserves its width.** Cents fill from the right, so an amount gains a digit at a time and a slot sized to its own content would widen between one keystroke and the next, walking the minus button leftwards under the thumb aiming at it. The slot is therefore sized to the largest figure the owning screen says it may hold, and the caret keeps its width whether or not it is drawn. Nothing moves between display and edit, in either direction.

**Dismissing the keyboard commits.** There is no separate pending value and no confirm: every digit is already the value, so whatever is on screen is what is held. Closing the keyboard only ends the edit.

**Ceiling — report, not prevent.** The plus stays live past the total; the owning screen states the overshoot ("Left to allocate −R50,00" plus a `critical` "Over by R50,00" line). Consistent with the Shop cap and the spend override, both of which report rather than block.

A typed figure is under that same rule and is never clamped either. Past the ceiling the slot takes §7.4's error border in `critical` and the owning screen names the shortfall in its own words — on Allocate, in the row's sub-line, which is drawn whatever happens and so costs no height. Where several rows are over the same total by the same amount, only the row the student last moved reports: the others are equally true and equally useless, and the docked bar is already stating the split as a whole. The mark stays after the thumb lifts, because a figure that stops being marked on release reads as a figure that was accepted.

### 7.7 Bottom sheet

**Anatomy** — `raised`, `radius-sheet` 28 top corners, square to the bottom screen edge. `grabber` 36 × 4 in `track`, decorative — drag-to-dismiss works on the whole header area. Title `heading`, sub-line `meta` `ink-mute`, content, then stacked buttons.

**Tokens** — `shadow-sheet` (the system's one cast) + `scrim` `rgba(23,21,18,0.44)`. In dark: `scrim` 0.60 + `edge-light-sheet` 14%, no shadow.

| State | What changes |
| --- | --- |
| entering | rises on `duration.standard` / `ease-standard`; scrim fades in on the same tick |
| open | as above; the screen behind sits at `push.dim` |
| dragging | follows the finger 1:1; releasing past 40% dismisses, below it springs back on `ease-standard` |
| leaving | `duration.quick` down, scrim out on the same tick |

*Reduced:* scrim and sheet crossfade at `duration.standard`, no travel.

### 7.8 Toast (docked confirmation)

**Anatomy** — takes the tab island's footprint, radius and hairline: `raised`, `hairline`, no shadow, above nothing and below nothing. Message `body` 600 `ink` ("Moved R120,40 to Kots"), action `Undo` as a quiet violet control, and a `timer-track` 3px `violet` drain across the bottom.

**Tokens** — `duration.standard` in, `duration.quick` out, `ease-linear` drain, dwell 6 000ms.

| State | What changes |
| --- | --- |
| success | 6s drain, pauses on touch, survives navigation between tabs. Both affected rows hold the **selected** treatment for the life of the bar — that pairing is the actual confirmation |
| failure | same slot, no drain, no auto-dismiss. Says what did **not** happen first ("Nothing moved — you're offline") and offers `Try again` in the same slot. Success expires; failure waits |

**The keyboard.** A sheet is anchored to the bottom of the screen, which is where the keyboard is, so a sheet containing a field lifts by the keyboard's height and drops its bottom safe-area inset while it is up — the gesture bar is not under it any more. Android's edge-to-edge (the default since Expo SDK 54, and not optional on Android 16) means `adjustResize` no longer shrinks the layout, so without this the keyboard covers the sheet whole: field, actions and grabber. *Added 2026-09-22.*

Nothing floats. There is no shadowed toast anywhere in the system.

### 7.9 Skeleton

**Anatomy** — the row minus its facts: same `row` 68, same `radius-card`, same `disc-md` position. Fill is `track` — no new colour. Text placeholders are drawn at the cap height of the step they stand in for (`body` → 14, `meta` → 12), derived from type rather than a size token.

**Never more than three rows.** Past that it is a wall, not a promise.

**States** — pulsing (opacity 1 ⇄ 0.55, 450ms alternating), handing off (behaviour 4), gone.

### 7.10 Nothing-states

One rule governs the set: **an empty state owns the content area and has no border; an error state is a bordered card that keeps the surrounding UI alive.** The single exception is Shop's cold start, which is full-screen because there is no catalogue to lay a card over.

**Anatomy** — `glyph-xl` 24–30 Lucide glyph at `ink-mute`, title `body` 600 `ink`, one `meta` `ink-mute` sentence, one action named in the user's words. No illustrations, no mascots — a glyph is the whole graphic budget, and it is also what survives a cheap screen in daylight.

| Variant | Behaviour |
| --- | --- |
| empty (owns area) | no border. Chrome that will return stays and greys out (a total bar holds at `R0,00` in `ink-dim`, `Clear` disables) rather than disappearing and reflowing |
| error (inline card) | `raised` + `hairline` + `radius-card`; in dark, the one place a `rule` outline returns, because an edge-light would read as elevation and a failure should not look raised |
| stale-but-cached | cached content renders at **full ink** underneath the error card; a sync pill states the age. Greying it would imply it is wrong |
| hero-bearing empty | the hero stays and re-labels ("Unallocated") — the money exists, so hiding the balance would be the wrong reassurance. Dark re-labels too: its naked hero has no card, so the figure keeps its "Unallocated" over-label above an empty meter at `lifted` with no fill |
| full screen | earned once (Shop, no catalogue). The secondary action routes to a part of the app that does work, never a dead end |

Every state names the next action concretely — "First pocket", "Browse Shop", "Clear filters" — never a generic "Retry", and no empty state is both borderless and actionless.

### 7.11 Inline alert

**Anatomy** — `raised` + `hairline` + `radius-chip` 12, always. A `glyph-md` 16 glyph, a title (`body` 600 `ink`), a `meta` `ink-mute` line, and at most one action. **No tinted grounds** — the glyph colour alone carries the flavour.

| Flavour | Glyph colour | Glyph |
| --- | --- | --- |
| informational | `ink-mute` | info |
| caution | `caution` | triangle-alert |
| critical | `critical` | triangle-alert |

The figure inside the sentence is never coloured. Every alert names a number the student can check and, where possible, offers the fix as its action ("Move R310").

### 7.12 Filter chip

`control-sm` 36 · `radius-pill` · `meta` 600.

| State | What changes |
| --- | --- |
| unselected | `raised` + `hairline`, label `ink` |
| selected | `violet-tint` ground, `violet` border, `violet-ink` label |
| disabled | `sunken` ground, `ink-dim` label |

One spec for every chip in the app. There is no ink-filled chip and no sunken unselected chip.

### 7.13 Tab bar

**Anatomy** — *revised 2026-09-30.* A floating island: inset 16 from the sides and bottom, 64 tall, `raised` with a `hairline` all round, corners at half its height on `superellipse(1.5)` (iOS `borderCurve: 'continuous'`; Android draws round), no shadow. Four fixed slots — **Home · Shop · Lists · Profile** — around one centre action, **Log spend**: a `violet` pill 44 tall labelled "+ Spend" (`glyph-sm` plus, `meta` 600 `paper`), 1.3× a slot's width, reachable from every screen. The label is the point: a bare plus did not say what it adds.

Each slot: a navigation glyph (§4.3 — Phosphor fill, never the outline identity glyph of the same object) at `glyph-lg` 20 above `caption` 10/13. Active sits on a `violet-tint` highlight 52 tall with the island's corner shape, glyph and label `ink` at 600; inactive is `ink-dim` at 500. The highlight, not colour, says which tab is open (behaviour 5).

**A slot is sized by the bar, not by either of its labels.** The two weights do not set the same word to the same width, so stacking the selected and unselected copies and letting one size the box makes that width a cap on the other's. Sizing for the unselected copy wrapped `Profile` to `Profil / e`; sizing for the selected one truncated `Home` to `Ho…`. A slot takes its share of the island, and both copies lay out inside that. One line, no wrap and no truncation, at 360dp, for all four, in every combination of which slot is active. *Added 2026-09-21; revised the same day, after the first fix moved the defect rather than removing it.* The share, since the island (*decided 2026-09-30*): the slots sit inside a 6 padding — (64 − 52) ÷ 2, so the highlight's corners follow the island's — and four slots and the Spend pill, counted as 1.3 of them, divide what is left: (island width − 12) ÷ 5.3, which is 59.6 at 360dp.

**States** — active · inactive · pressed (`ink` glyph, no ground) · replaced (while a toast shows, the island's footprint is the toast's; the bar returns when it expires).

One highlight travels behind the tabs on `spring.glide`, skipping the Spend slot (behaviour 5). Content scrolls under the island; screens keep 96 of bottom padding so the last row clears it.

*Decided 2026-09-30:* the island's bottom 16 is measured above the gesture bar — the safe-area inset — so the tab screens' padding is 96 plus that inset. The highlight is one slot wide. Going past the Spend slot it is hidden wherever it overlaps the pill: it slides into the pill's near edge and out of the far one, never behind the pill and never over it, and the distance it travels is the real one across it.

### 7.14 Pocket (the signature component)

A pocket is a **hue disc plus a meter**, never a hue behind text (light mode).

**A pocket is not a savings goal.** *Added 2026-09-21.* The two are separate things and must not be drawn or described as one: **a pocket is allocated on purpose; a goal receives what survives.** A pocket takes a share of the allowance at the start of the period and shows what is left of it. A goal (FR-12) has a named target and is where a surplus *lands* when a pocket's rollover policy sweeps at period close — `SWEEP_TO_SAVINGS` sweeps to a goal, and a pocket cannot be a sweep target, because there is no mechanism by which it could be one.

A student may well have both, and a pocket called Savings is an ordinary pocket: money set aside deliberately, carried over by default. Naming it does not create a goal and does not nominate one. The catalogue's entry for it said "Set it as your sweep target" until this date, which described something the app cannot do.

**Anatomy** — `disc-md` 36 (or `disc-sm` 28 in dense contexts) filled with the pocket's ramp hue, carrying a `glyph-md` 16 `paper` Lucide glyph · name `body` 600 `ink` · amount `body` 600 `ink` with demoted cents · the health glyph, then a `bar` 6 meter on `track`, fill in the health colour and pattern for its level.

**Fill rules**

- Fill height **is** the level, and fill colour is derived from that level, so the two can never disagree. The level, the state and the over and unfunded conditions (§2.4) are all derived from the pocket's figures; a screen never sets them by hand.
- **`min-fill` 12:** any non-zero value that would draw under 12px draws at exactly 12px (two bar-heights). The figure is always beside the bar, so the exaggeration cannot mislead — the number is the truth, the bar is the glance.
- **Zero draws nothing** — but only where zero is the whole truth. A level of 0 with money still to come (an unallocated hero) leaves an empty track.
- **Spent to zero fills.** *Revised 2026-09-21.* This rule used to read "an empty track and the critical glyph", and it was wrong on a handset: an empty track is what a pocket nobody has touched looks like, so R0,00 left read as "never funded" — the opposite of the truth, and the more comfortable of the two. A pocket that was funded and is now at exactly zero draws a **full-width solid `critical`** bar.
- Overspent draws a full-width 45° `critical` hatch, never a bar wider than its track.
- **"Almost gone", "spent out" and "never funded" must stay visibly different.** The first has a sliver of fill and the warning glyph; the second a full solid `critical` bar and the critical glyph; the third no meter at all. Spent-out and overspent share full width and the health red, and the hatch is what separates them — one has ended, the other has gone past.

**Identity contract — frozen, append-only.** These glyphs are always Lucide outline inside a hue disc, and never navigation (§4.3). Index 0–27, indexed the same way as the hue ramp; a new pocket type takes index 28 and the next hue by modulo, so a returning student's pockets never change colour or glyph.

```
 0 shopping-basket   7 spray-can        14 zap             21 dumbbell
 1 utensils          8 washing-machine  15 router          22 stethoscope
 2 coffee            9 book-open        16 piggy-bank      23 shirt
 3 bus              10 printer          17 landmark        24 scissors
 4 bike             11 pencil           18 beer            25 gift
 5 signal           12 graduation-cap   19 tv              26 heart-handshake
 6 phone-call       13 house            20 headphones      27 life-buoy
```

Three ambiguity rulings are baked into that list: mobile data is `signal` and res Wi-Fi is `router` (never `wifi`); airtime is `phone-call` and no device rectangle is in the set; textbooks are `book-open` and stationery is `pencil` (no upright rectangle remains).

**Picker** — one step, two choices, no search and no scroll. Hue swatches at 56 wrapping to two rows of five (ten across 360dp would break the 44pt floor), then all 28 icons in 6 columns × 5 rows of 48px cells. Selected hue takes a `paper` check; selected icon takes the hue fill with a `paper` glyph. States: empty (`Name this pocket` / "Colour, then icon", primary disabled) · hue chosen · complete · **name refused**.

**Name refused** *(added 2026-09-21)* is the §7.4 field error on the name field, and it blocks the primary. The picker cannot detect it alone — it does not know what other pockets exist — so the screen decides and passes the reason in. Two rules, both the column's: `UNIQUE (user_id, name)` and 1–40 characters. Duplicates are matched **case-insensitively**, which is stricter than the binary-collated index, because two pockets reading `savings` and `Savings` cannot be told apart in a list. Checked here rather than at the write, which in onboarding is one transaction three screens later — a duplicate would come back as a rolled-back constraint error with the whole budget gone.

### 7.15 Switch

`switch` 52 × 32 track, `knob` 24 `raised` fill, travel 20px.

| State | Track | Knob | Label |
| --- | --- | --- | --- |
| on | `violet` | `raised` | `ink` |
| off | `track-pressed` | `raised` with `hairline`, so it cannot vanish into a pale track | `ink` |
| disabled | `track` | `sunken` | `ink-dim` |

Motion: knob travels on `duration.quick` / `ease-standard`; the track colour crosses on the same tick. *Reduced:* both change instantly.

**Every off state carries its consequence in the sub-line** — "Off — you will not be told" — because the off track against `raised` is only 1.3:1 and will read as "empty" in daylight.

### 7.16 Checkbox

`knob` 24, **circular** — a square would need a radius the scale does not have.

| State | What changes |
| --- | --- |
| unchecked | 1.5px `track-pressed` ring on `raised` (the only non-1px border in the system), so an empty box does not read as a stray dot |
| checked | `violet` fill, `paper` check glyph, and the row takes the **selected** treatment |
| disabled | `sunken` fill, `ink-dim` ring |

A checked item keeps full ink — no strike-through. It is still in the trolley and still counts towards the total.

**No radio component.** A single-select question is already answered by the selected-row treatment; a dot would say the same thing twice.

### 7.17 PIN entry

**Dots** — `dot` 12, gap `space-3`. Filled is `ink`, empty is `track`.
**Keypad** — 3 × 4 grid of bare `chrome` 56 keys on `paper`, gap `space-2`, numeral at `heading`, delete at `glyph-lg` 20. Whole keypad = 248px tall. **No key borders** — twelve bordered boxes would out-shout a screen made of hairlines; the pressed state (`sunken` fill at `radius-chip`) does the work.
**Wrong PIN** — the dot row shakes (behaviour 1) then clears. No red, no copy.
**Placement** — the dots and keypad sit in the **lower part of the screen**, where a thumb already is, with the prompt and any alert about what the PIN is for at the top and the space opening between them; anything that belongs to the keypad (the lock's fingerprint and sign-out, onboarding's biometric switch, Delete account's way out) sits under it, and a wrong-PIN warning between the dots and the keypad. The same on every PIN screen — the lock, onboarding's and the restore's PIN step, Change PIN, the override, Delete account (`PinArea`, in a shell drawn with `fill`). A phone too short for everything scrolls as usual. *Added 2026-09-28.*
The primary stays disabled until four digits are in.

**The lock** *(added 2026-09-28)*. The PIN is asked for on every cold start, and at no other time — returning from the background does not re-lock. Three things count as unlocking instead: signing in with the password (the account credential outranks the device one), finishing onboarding (the PIN was set seconds ago), and the fingerprint or face where the student turned it on. The biometric prompt opens by itself once, refuses the phone's own passcode as a fallback (it is not this app's PIN), and cancelling it leaves the keypad. Under the keypad: the biometric retry as a secondary button, then a quiet "Forgot your PIN? Sign out" — the password is the way back, and after it Profile's *Change PIN* skips the old PIN. **Five wrong PINs in a row sign the student out** (NFR4, agreed 2026-09-28) — counted across the lock, the override, Change PIN and Delete account, and across restarts; signing in with the password clears the count. §7.17's wrong-PIN treatment stays silent until a lockout is near: with two tries left a `meta` `sub-line` line under the dots says "2 more wrong PINs sign you out. Your password gets you back in." (then "1 more wrong PIN signs you out…"). The PIN is stored as salted PBKDF2 (`docs/SECURITY.md`). Changing the PIN is the same dots and keypad: current, new, new again; a mismatch on the confirmation starts the new PIN over.

### 7.18 Day picker (payday)

A 1–31 grid, not a calendar: no month navigation, no weekday headers, no year — the thing it picks is a recurring day of the month.

**Not onboarding's.** *Revised 2026-09-21.* Step 4 asked “Which day does it land?” with this grid, and it was the wrong question: NSFAS disburses on the **first Friday** of the academic month, which is the rule `domain/dates.ts` implements and the rule every period boundary is derived from. Asking invited an answer that could only be wrong and then stored it. Onboarding's allowance step now takes the amount and nothing else. The picker stays specified and stays in the kitchen sink — a screen that genuinely needs a recurring day of the month can use it; there is not one yet.

`cell` 44 (= `control-md`, the tap-target floor) · `radius-pill` · seven columns · **no gap** · `meta` 500 numerals. Selected takes `violet` fill with a `paper` numeral.

The cells touch: seven 44s make 308, which fits inside the 328 a 360dp screen leaves between its gutters (a `space-1` gap made 332, which did not). Neighbouring cells are separated by a 1px `hairline` on their shared edge rather than by space — between cells only, never around the grid's outside edge. The rule sits behind the cells, so every cell keeps its full 44 target and the selected pill sits over it. The 29–31 edge is stated in copy — "Months with fewer days pay on the last one" — not disabled, because February still has a payday.

### 7.19 Assembled from existing tokens — name them, don't redraw them

These four are built entirely from values above and have no bespoke number. They are specified here so a second implementer cannot drift.

- **Segmented control** — `sunken` track at `radius-pill`, selected pill `raised` + `hairline`, labels `meta` 600 (`ink` selected, `ink-dim` otherwise), height `control-sm` 36.
- **Sync pill** — `sunken` + `radius-pill` + `control-sm` + `meta` + `glyph-sm`. States: synced ("Synced 14:02"), offline (wifi-off glyph), syncing (refresh-cw turning once every `900ms` on `ease-linear`), and **attention** — the interface set's `triangle-alert` at `glyph-sm` in the pill's own ink, no health colour (the pill is not a pocket; the words carry it). Attention is for anything that will not clear by waiting: "2 not synced" (rows the server refused or holds a newer copy of) and "Server copy found" (a first sync held, §7.24). It outranks offline and waiting rows; only syncing outranks it. Rows the server refused must be visible — silence on a failed sync is the worst option. The pill sits in Home's header and opens Settings; its hit box widens to 44. *Added 2026-09-28; attention specified 2026-09-28, was §9 question 6.*
- **Onboarding progress** — five `bar` 6 segments, `space-1` gaps, filled in `violet`, unfilled in `track`. Forward only.
- **Circular icon button** — 36 or 52 square, `radius-pill`, `violet-tint` ground with a `violet` `glyph-lg` for actions, or `sunken` with an `ink-mute` glyph for neutral. Pressed goes one step darker.
- **Avatar** — `control-lg` 52 circular. Fallback is a `sunken` ground with an `ink-mute` `glyph-xl` person glyph — **never initials on a hue** (a hue behind text is not allowed). Tapped in Profile, it opens the photo library with a square crop; the photo is kept on the phone only and never uploaded. *Added 2026-09-28.*
- **Info row** — a setting row (§7.2) with no chevron and no press: label `body` 600, value `meta` `ink-dim` right-aligned. For a fact with nothing to set, like payday (§7.18). A chevron promises somewhere to go. *Added 2026-09-28.*
- **Control row** — a switch or segmented control given a row's card: `raised` + `hairline`, `radius-card`, `row` 68 minimum, `space-3` padding, the control and its sub-line stacked. So a list of settings reads as one list rather than rows with loose controls between them. *Added 2026-09-28.*
- **Cap pill (Shop)** — `control-sm` on `sunken`, docked inside the search field's right edge, reading "Cap R35". Unset it reads "Set cap" on `violet-tint`. The cap sorts and explains; it never blocks or hides a result.
- **Paying from (Shop, FR8)** — a §7.12 chip under the search field, first in a row with *Filters*, selected, reading "Paying from Groceries": the pocket results are ranked against (budget fit, a quarter of the score, against what the pocket has left). Tapping it reveals the month's pockets as chips in place, with a `meta` `ink-mute` line ("Results are ranked by what each costs against what this pocket has left."); choosing one closes the row and re-ranks. Defaults to the pocket chosen last on this phone, else the first essential pocket. Inline, not a sheet, for the cap's reason. **The reason line names the pocket** when budget fit is what moved a row — "More than Groceries has left", "Leaves Groceries under a tenth" — after the cap's "over your cap" and before the unit-price comparison. *Added 2026-09-28.*
- **Filters (Shop, FR16)** — the second chip in that row: "Filters", or "Filters · 2" when two groups narrow the results, selected while any does or the sort is not *Best value*. It opens in place (one panel at a time with *Paying from*), each group a `label` over a wrap of §7.12 chips: **Sort by** — Best value (the unit-price ranking, default), Nearest, Lowest price (shelf price); **Within** — 2 / 5 / 10 / 25 km, with the `meta` note "Distance from campus." (the app asks for no location permission; 25 km is FR16's default and the ceiling); **Shops** and **Aisles**, any number, none meaning all; **Pack size** — Under 1 kg or L / 1–5 kg or L / Over 5 kg or L, one at a time, tap again to clear, with the note that packs counted in units are left out while a size is chosen. A quiet *Clear filters* ends the panel when anything is set. Every change re-ranks at once from the last search's words — no second model call. When the filters remove every match the §7.10 empty state names the filter that removed most ("Nothing within 2 km", "Nothing in that pack size") with *Clear filters*. **Not offered:** colour and shipping, which mean nothing for groceries bought in person (the deck's FR16 should drop them), and in stock, because the catalogue has no stock data and a filter over data that does not exist would be a fake one. *Added 2026-09-28.*
- **Docked total bar** — `raised`, `hairline` top, no shadow, in the docked slot. Label `meta`, figure `body` 600 `ink`, updating on `spring.value`. Over-budget adds a `critical` `meta` line and a hatched meter at full width; the figure stays `ink`.

### 7.19a Measure performance (Settings)

*Added 2026-09-28.* A diagnostics screen pushed from Settings, like the build rows, and from Profile → About (§7.21): two `label`-headed groups of info rows (§7.19) — cold start per launch, and the benchmark figures — a primary *Run the benchmarks* whose loading label is "Running…" (§7.3), and a secondary *Copy results*. Figures are `meta` values in the row's value slot, not money, so they take no numeric money treatment. **NFR2's verdict rides in the value** where the deck sets a target — "0,6 ms (p95 2,7 ms, n 24) · under 500 ms" for search, and local reads against 300 ms — judged by the p95, in words and never in colour; figures the deck sets no target for stay raw. *Verdicts added 2026-09-28.* A third group, **At 100 000 products (NFR7)**, has its own secondary *Run at 100 000 products* (reading "Running…" while it builds a scratch catalogue that size and times Shop's search against it), a `meta` note saying it takes a while, and three rows — search, misspelt, matching nothing — each against 500 ms. Method and figures: `docs/NFR_MEASUREMENTS.md`.

### 7.20 Period close summary

*Added 2026-09-28.* A month ends on the first Friday after it. The close runs when the app opens — or comes back to the foreground on a different day — into a period later than the student's latest allowance, before the app decides whether there is a month to show. There is no review step before it: every pocket's own rollover policy applies.

**What the student arrives at.** The new period's allowance is the same amount as the one that closed (NSFAS pays the same each month; Profile changes it). Every pocket starts with nothing allocated, carrying in only what the close carried. A student who skipped a month is closed straight into the period they came back in; no empty months are invented between.

**The summary** is pushed once, over Home, on the first open after a close, and stays reachable from Profile ("Last month"). Assembled, not drawn: no new value.

- Title `<Month> closed`, intro as a `meta` `ink-mute` sentence naming the new allowance.
- One group per outcome, in reading order — carried, swept to savings, not carried. Each is a `label` carrying the group's total, over §7.2 statement rows (`radius-none`, read down a column): pocket name, where the money went, the amount.
- **No hero.** A hero is one balance over a meter; a close is up to three totals with no health to draw, and nothing on this screen is status.
- A sweep into the goal the close had to make (§7.14 — a retired pocket holding money, with no goal to receive it) says so in its row, rather than presenting it as the student's goal.
- Nothing left over is one `body` sentence, not a §7.10 empty state: the screen is not empty, and the docked bar already holds the next action.
- Docked: primary `Split <Month>` to Allocate; quiet `Done`.

### 7.21 Profile

*Added 2026-09-28; collapsed 2026-09-30.* Three groups on the tab, each a `label` over its rows, in the order a student reaches for them: **Your money** (Allowance, Payday as an info row, Last month once one has closed), **Pockets and goals** (Pockets, Savings goals) and **More** — **Student support** first, value "Confidential, not linked to you", pushed (§7.29), then a §7.2 setting row with its chevron for each of three pushed pages. The student's photo and name sit above, on a control row; the name edits inline under it. Nothing on Profile opens a sheet: on a tab, §7.7's scrim is drawn inside the screen and the tab bar stays lit beside it (the same reason Shop's cap is inline).

**The pages** *(2026-09-30)*. Profile was cluttered on first sight, so the rows a student reaches for least moved one tap further; none was removed. Each page is a plain list of the rows it took from Profile, unchanged and in Profile's order, under its §7.1 header — no `label` inside, no new component or token. The row that opens it names what it holds:

- **This phone** — "Theme, sync, PIN": Theme, Reduce motion, **Also sync on mobile data** (§7.24), the biometric switch where the phone can do it, Change PIN.
- **Privacy and data** — "Favourites, deletes": **Favourite shops and aisles** ("Shop leans towards them", pushed — §7.28), then **Clear this phone**, **Delete purchase history** and **Delete account** (§7.30), last and lowest.
- **About** — "Build, performance": Settings (build diagnostics, pushed), **Measure performance** (§7.19a — the same screen Settings' diagnostics push), and in development the kitchen sink.

The three values are *decided 2026-09-30*, not taken from the deck; each fits beside its label on a 360dp row. **Student support stays on Profile.** NFR1 asks for it within two taps of any tab — the Profile tab, then its row — and on a page it would be three. Its wording is unchanged (BR-03). The arrangement is data (`components/profile/profileMenu.ts`), tested for all three promises: nothing dropped, the deletes last, support in two taps.

**Clear this phone** reads "Start over on this phone", with a `meta` helper line in `ink-mute` under it: "Your account's copy on the server stays; only this phone is cleared.", plus how many changes not yet sent would be lost when there are any — waiting, deletes, and rows marked not synced all count, since none is on the server. It never touches the server (§7.24). **It is confirmed first**, inline: the row opens a §7.11 alert in place of the helper line — title "Clear this phone?", the sentence naming what is deleted and the unsent count ("3 changes made here have not reached the server and will be lost for good"), `critical` when there are unsent changes and `caution` when everything is already on the server — then *Keep it* (secondary) and *Clear this phone* (quiet, `critical` ink, last and lowest, §7.3). *Confirmation added 2026-09-28.* It and *Delete purchase history* keep their inline confirmations on the Privacy and data page, under the row that asked, as they were on Profile — though the page covers the tab bar, so the reason Profile gives for having no sheet does not apply there.

**Allowance** is one §7.5 field. It cannot drop below what the pockets already hold: the field names the shortfall as it is typed, the save shakes, and a quiet *Adjust split* opens Allocate. Whatever it says is what the next month opens with.

**A pocket's settings** are the §7.14 picker (its button saves name and look together), then the rollover policy as a segmented control — *Keep · Save · Let go* — with the sentence under it saying where the money actually goes, then *Essential* as a switch. Both save as they are set. *Retire* is last and lowest, quiet in `critical` ink; a retired pocket keeps this month's row and money, and its disc drops to `track-pressed` in Profile's list, like an unfunded row's.

**A goal (FR-12) has no meter.** §2.4's health colours are the pockets', and a violet bar would be violet as status (rule 1). Its row shows what is saved as the figure and, in a `meta` line, how far that is from the target. A goal the close made for a retired pocket's balance shows the balance alone until the student gives it a target, at which point it becomes theirs. A goal holding money cannot be deleted — nothing moves saved money out of a goal — and the screen says so instead of offering the button.

**Not collected yet:** a goal's target date. `savings_goal.target_date` exists, but the system has no date picker — §7.18's grid picks a day of the month, not a date — so the field is left null rather than asked for with a control nobody specified.

### 7.22 Product detail

*Added 2026-09-28.* Pushed from a Shop row, so back returns to Shop with its search intact. Every figure is the local catalogue, with the same distances (from Steve Biko campus, as the crow flies) and the same formatter as the row that was tapped.

- The best unit price at `figure-sm` (§3.1), cents one step below, with its `/kg` qualifier at `meta` `ink-dim` exactly as the Shop row draws it; a `meta` `ink-mute` sentence says which shop and out of how many. No hero: a price has no health to put a meter under.
- Every shop as statement rows — a table of prices, read down a column — cheapest first, ties to the nearer shop. The detail line: "Cheapest" on the first, the unit price, the distance, the shop's campus note.
- **Price history** is a `label` and, while the catalogue ships one price per shop, one sentence saying so and when the prices were seen. Superseded prices, when a catalogue brings them, become statement rows under it. No chart is specified and none is drawn.
- No image: §9 question 3 is still open, and the catalogue carries none.
- Docked: `Add to a list at <cheapest shop>`, by Shop's add rule (§7.2). Tapping any shop's row adds that shop's price instead, so the statement rows are pressable here. *Added 2026-09-28, with Lists.*

### 7.23 Lists

*Added 2026-09-28.* A list is a plan to buy things, run against one pocket. It is linked to the pocket's template, so a list started in one month is measured against the same pocket's row in the next.

**Index.** Open lists first, most recently touched first, then logged ones. Each row is the pocket's §7.14 disc (dropped to `track-pressed` when the pocket has no row this month), the list's name and total, a `meta` sub-line — pocket, item count, how many are in the trolley, how many have no price — and, when the total is more than the pocket has left, §7.2's own `critical` "Over by …" line. No meter on the row: the meter is the pocket's.

**Detail.** The pocket the list runs against is drawn first as its own pocket row, with its meter — the only health state on the screen, and it is the pocket's. When the pocket has no row this month (retired, or not yet in this month), a caution alert says so and offers *Choose another pocket*. The lines are §7.16 checkbox rows: the circle puts a line in the trolley, the row itself opens the line's form in place. A checked line takes the selected treatment, keeps full ink and still counts towards the total.

**The total** is §7.19's docked total bar: every priced line, checked or not, labelled with what the pocket has left. **Over budget is exactly §7.19's over state** — the `critical` "Over by …" line and the full-width hatched meter, with the figure still `ink`. A line with no price is left out of the total and the list says how many, rather than treating it as free.

**Closing the loop.** The bar's action is `Log R… from <pocket>`, the trolley's total; with nothing ticked it reads *Tick what you bought* and is disabled. It opens Log spend with the amount, pocket and list name filled in as starting values, and the spend and "this list is logged" are written in one transaction (the override gate does the same). Back on the list, an informational alert says what was logged and when; a logged list is a record and its lines cannot be ticked. *Shop this list again* puts every line back out of the trolley; the spend stands.

**Adding a line** is an inline form under the rows — §7.4 name, §7.5 price each (optional), a §7.6 count stepper that stops at one — not a sheet, for the keyboard reason §7.8 gives. From Shop or the product screen, a line carries its shop's price, and adding the same product at the same shop again adds to its quantity.

**Deleting a list** is quiet and `critical`, last, and asks once in words before it goes; the spend a logged list became is not touched.

### 7.24 Sync

*Added 2026-09-28.* The phone is the truth the app runs on (NFR3); the server is told afterwards, and nothing on any screen waits for it.

**When.** On opening (once the lock is open), on returning to the foreground, whenever the student moves to another screen — which is when a write has just finished — and on a tap of the pill or *Sync now*. No timer.

**Wi-Fi first (NFR6 / BR-06).** *Added 2026-09-28.* On mobile data the automatic push waits for Wi-Fi, and goes the moment the phone joins a Wi-Fi network. Two overrides: once, with a tap of the pill or *Sync now* (anything the student asks for — keep this phone's versions, bring back — counts too); always, with the §7.15 switch **Also sync on mobile data** in Profile → This phone (off by default; "Off — changes wait for Wi-Fi. Sync now sends them anyway."). Only a connection known to be mobile data waits; Wi-Fi, Ethernet and anything the phone cannot name go. The deck asks for this twice and not the same way — NFR6 a Wi-Fi-only toggle, BR-06 Wi-Fi-first with an override — and this is BR-06's reading.

**What the pill says.** "Synced 14:02"; "Syncing" while a push runs; "Offline · 3 to send" when the server cannot be reached; "Waiting for Wi-Fi · 3 to send", with the offline glyph, on mobile data; "4 to send" when rows wait for any other reason; "2 not synced" when rows are stuck; and "Server copy found" when a first sync is held. The last two are the attention state (§7.19). It never says *Synced* over a waiting, stuck or held row.

**Conflicts.** Last writer wins, by the time of the student's own change. A row whose server copy is newer — the same student on another phone — is not overwritten: it is marked, the pill says so, and Settings offers *Keep this phone's versions*. A row the server refuses is marked the same way, and Settings shows the server's reason beside what kind of row it was ("A spend").

**The first sync on a phone** — the backstop to §7.26, reached only when the student declined the restore offer before onboarding or the server could not be reached then. *Clear this phone* deletes the phone's copy and never the server's — a client action that deletes server data is how a tester loses their account by accident. It also forgets the phone's last sync. Until a sync for the account has completed on the phone (after Clear this phone, and equally on a new phone or a reinstall), each sync first asks the server for the account's allowances. If the server has one the phone does not, **nothing is pushed**: the pill says "Server copy found", and Settings says which months ("The server already has September for this account, and this phone does not …") and offers **Bring back the server's copy** (secondary), with "Replaces what is on this phone. Nothing on the server changes." under it. The button opens a §7.7 sheet: title "Bring back the server's copy?", sub-line the months, a `meta` paragraph saying what is replaced, how many unsent changes go with it, that the PIN stays the one chosen on this phone, and that nothing on the server changes; then "Not now" (secondary) and "Bring it back" (quiet, `critical` ink, last and lowest — §7.3), because it replaces what is on the phone. The server's rows come back marked synced; what the server never had (the PIN, what a spend was bought at, whether a close was moved by hand) does not. It is handled as a conflict rather than a row left stuck at "not synced": pushed as usual, the phone's fresh allowance would be refused for good by the server's one-allowance-a-month rule. If the server has nothing the phone lacks, the push goes ahead and the check is not asked again.

**Settings' Sync group** carries the pill's state in a sentence, the refusals, the buttons, and a **server check**: with the account's own session it asks how many accounts it can read (one — its own) and tries to write into another account (refused by row-level security). It is how RLS is shown from inside the app rather than the SQL console.

### 7.25 Scan a receipt

*Added 2026-09-28; per-pocket split revised 2026-09-30.* Reached from Log spend (*Scan a receipt instead*, quiet), and presented in its place. The pocket chosen on Log spend comes with it.

**How it reads.** Expo Go carries no text recognition, so the photo is shrunk on the phone and read on the server by Groq's vision model, through the `receipt-read` function; it needs signal, and the photo is not kept. Every failure — no signal, too slow, not a receipt — is a §7.10 error card saying what did not happen ("Nothing was logged"), with *Take another photo*, and the docked bar keeps *Log it by hand*, which works offline.

**Review.** A clear reading whose lines add up to the printed total is shown as rows: the pocket's disc (dropped to `track-pressed`, dashed like an unfunded row, until a pocket is chosen), the line and its amount; a tap opens the line as fields. **FR-04's manual form** — every line open as fields, under a caution alert saying why — is shown when the reading's confidence is under 0.80 *or* its lines do not add up to the printed total, however sure the reading was.

**Each line has its own pocket.** Every line starts in the pocket Log spend had chosen; with none chosen, in the only pocket when there is one, and otherwise in none — a guess between two pockets is a spend in the wrong one. A line's pocket is §7.12 filter chips in its fields (a tap opens a read line; the manual form has every line open), and *Apply to all* — the same chips above the lines — moves every line at once. Lines that failed to parse stay as they were. *Label "Apply to all" decided 2026-09-30; it replaces "Every line from".*

**The split** is said at the top, before anything is logged: a `meta` line in `ink-mute`, each pocket's share in the pockets' own order, then what has no pocket yet — "Groceries R24,00 · Toiletries R32,00 · No pocket R5,00". It follows every move. The receipt's total stays the sum of its lines. *Decided 2026-09-30.*

**The spend gate still applies** (§7.27), to each pocket's **share** — its lines summed, so two small lines cannot pass a limit that one line their size would not. *Decided 2026-09-30:* each share is checked as if the receipt's other lines had already landed, because they land together — a Groceries line that leaves an essential pocket under a tenth locks the Takeaways line on the same slip, as it would logged one after the other — and a transfer's sources are offered with their own share of the receipt already taken out. A non-essential pocket locked by FR5 is named in one caution alert ("Groceries is locked", saying which essential pocket is under a tenth), and a share more than its pocket holds in another ("Transport does not have enough").
- **One pocket refused:** the receipt goes through the override gate for that pocket's share (§7.27). The alert says so — "…so logging asks for your OK on Takeaways's share, then your PIN", or "Logging moves the rest of Transport's share in from a pocket you choose, then asks for your PIN" — and the action reads "Spend R…" with an ellipsis, as Log spend's does.
- **Two or more refused:** logging waits. An override is one decision behind one PIN, so the alerts add "A receipt can take only one pocket through the override." and the student moves lines until at most one pocket needs it, or logs those lines on their own through Log spend.

**Logging.** §7.19's docked total bar, labelled with the slip's printed total beside the lines' own; the action states the amount and, across several pockets, how many ("Log R56,00 from 2 pockets", or "Spend R56,00 from 2 pockets…" when the gate follows). One write for the whole receipt, when the student says so, and never before: every line its own ledger row in its own pocket, all in one transaction, so it lands whole or not at all. Each line is then voided or edited on its own like any spend, and its pocket's figures follow.

### 7.26 Restoring an account before onboarding

*Added 2026-09-28.* Where the gate would start onboarding — no month on this phone — it asks the server first whether the account has months (after *Clear this phone*, on a new phone, on a reinstall). A student who set up seven pockets and then had them replaced would think the app lost their work, so the offer comes before any are set up. The screens are onboarding's shell (§7.1's header, the docked primary) **without the progress bar**: they are not among the five steps, and a bar at nought would promise steps that never come.

- **Checking** — title "Welcome", the line "Looking for this account on the server…", and a quiet *Set up from scratch*, so a slow connection never holds the student.
- **Welcome back** — the server has months. "This account already has September on the server: its pockets, spending, goals and lists. Bring it back to this phone and skip setting up — all that is left is a PIN for this phone, which the server never has." Months are named up to three ("July, August and September"); past three, "5 months, May to September". Primary *Bring it back* / *Bring them back*, loading "Bringing it back…". Under it, a quiet *Set up from scratch instead* and a `meta` line: the months stay on the server either way, and Settings can still bring them back later, in place of what was set up. A failed read is a `critical` §7.11 alert, "Your months could not be brought back", saying nothing changed on the phone.
- **The PIN** — onboarding's own PIN step (§7.17), no bar, back to *Welcome back*. The PIN and the biometric choice are never on the server, so every phone chooses its own. The account is written once the PIN is confirmed, in one transaction, and counts as unlocked, as finishing onboarding does. Then Home.
- **Server unreachable** — title "Welcome", "The server could not be reached, so the app cannot tell whether this account already has months on it.", a line asking a returning student to connect and try again, primary *Try again*, and *Set up from scratch* with a line saying setup works without signal and Settings will offer any server months later.
- **Nothing there**, or *Set up from scratch* — onboarding, as before.

Declining changes nothing on the server. A phone with any month of its own is never offered this; §7.24's first-sync hold covers it.

Onboarding step 1's closing line now says what sync made true: "Your pockets and spending are kept on this phone and backed up to your account, so they can come back on another phone. Your PIN stays on this phone and is never sent anywhere." (It said nothing was sent anywhere, which stopped being true when sync shipped.)

### 7.27 The spend gate and its two overrides (FR3, FR5)

*Decided 2026-09-28, replacing the earlier rule that locked the essential pocket itself.*

**The rules.** A spend past what its pocket holds, essential or not, needs the **transfer** override (FR3). While any essential pocket is under a tenth of what it started the month with — spent out or over included, unfunded not — every **non-essential** pocket is locked, and a spend from one that fits its own money needs the **consent** override (FR5). Essential pockets are never locked. The lock is derived when read and lifts by itself once no essential pocket is under a tenth. A locked pocket going over takes the transfer, which is the bigger step.

**Where the lock shows.** Log spend's and the list editor's pocket rows: `triangle-alert` at `glyph-sm` and "Locked" in `caution`, and ", locked" in the row's spoken label. Pocket detail: "Not essential · locked" in the breakdown and a `caution` alert ("Groceries has under a tenth left, so spending from Takeaways takes your OK until it is topped up."). Home's single alert slot, after the over states: "3 non-essential pockets are locked — Groceries has R30,00 left, under a tenth, so spending from the others takes your OK until it is topped up.", with *Adjust split*.

**Log spend.** Its `caution` alert says which override the spend needs — "Takeaways is locked" (consent) or "R20,00 more than Takeaways has" (transfer; "No other pocket has enough to spare. Adjust the split before spending this." when nothing can fund it) — and the primary reads "Spend R…" because the next tap opens the gate.

**The spend preview** (*added 2026-09-30*). Under the amount and pocket, Log spend shows live what the spend would do, before anything is saved. It is **read-only**: one pure domain function (`previewSpend`, React-free) reads the same figures the gate reads and writes nothing. The preview informs and never bypasses anything. A spend that needs an override still goes through the gate and the PIN (BR-05).
- **Card:** a §7.33 change-row card titled "What this costs the rest of the month" and closed with "Nothing has been spent or moved yet.", both taken from the gate. The rows are an at-risk essential line when one is under a tenth ("Groceries has R30,00 left"), the selected pocket before → after with its meter at the after level, and per day before → after. There is no shortfall figure, no per-pocket daily budget and no projection. *Decided 2026-09-30:* the per-day figures are floored with the hero's own rule (`perDayUntilPayday`), so the preview cannot disagree by a cent with the Per day figure the student has just seen on Home; `dailyBudgetFor` rounds, and stays as it is everywhere else. Several essential pockets under a tenth are one line, counted as Home's alert counts them ("2 essential pockets are under a tenth"). With a transfer, the pocket's meter shows it spent out — the transfer leaves it at exactly nothing — while the alert names the shortfall.
- **Alert** (§7.11 caution, above the card, only when it applies):
  - Transfer: "R20,00 more than Social has" · "Where does the rest come from?"
  - Consent: "Social is locked" · "Spend it from Social?"
  - A spend that would take an essential pocket under a tenth: "2 non-essential pockets would lock" · "Groceries would have R72,00 left, under a tenth, so spending from the others takes your OK until it is topped up." This is the Home lock alert in the conditional.
  - *Decided 2026-09-30:* one alert at most. Where a transfer and a lock are both true, the transfer's shows: it is what the next tap does, and it names the shortfall. This alert replaces the one Log spend drew above the pocket list, and keeps its "No other pocket has enough to spare…" line for a transfer nothing can fund.
- **Empty or zero amount:** nothing is drawn.
- **Tone:** the preview states consequences and never judges them. No colour on figures and no advice.

**The gate** (a modal pushed over Log spend, or over a receipt's review — §7.25). A `critical` §7.11 alert naming the refusal, then two steps; the way out is secondary above, the way through quiet `critical` last (§7.3).
- *Step one, the cost:* "What this costs the rest of the month" — each essential pocket at risk first ("Groceries has R30,00 left"), then the spend, what is left for how many days, the per-day figure and how much it drops. "Nothing has been spent or moved yet." Action: *Spend R… anyway*.
- *Step two, transfer:* "Where does the rest come from?" — healthy pockets with surplus, richest first; the pocket chosen gives up the **shortfall**, so the spent pocket ends at exactly nothing. Action: *Move R… from Printing*.
- *Step two, consent:* "Spend it from Takeaways?" — what comes out, what it leaves, and that the essential pocket stays under a tenth until money is moved in. Action: *Spend R… from Takeaways*.
- *Last, the PIN (BR-05, a manual passcode):* "Enter your PIN", a line saying what it authorises ("To move R20,00 from Printing and spend R80,00 from Takeaways."), §7.17's dots and keypad. The fourth digit of the right PIN is the write; a wrong one shakes and clears, no copy, no red. No fingerprint here: the deck asks for a passcode typed by hand. *Back* returns to step two with the choice kept. *Added 2026-09-28.*

**Logged.** Every override spend carries `was_override` and a reason: "Moved R20,00 from Printing" or "Spent while Groceries was under a tenth". Pocket lines mark them "Override".

**A receipt through the gate** (*added 2026-09-30*). The gate is about the one pocket's share, checked as the receipt checks it (§7.25). Step one measures the **whole receipt** — "Spending R56,00 from Groceries and Takeaways" — because all of it is what the month loses; the PIN line says the same ("To move R20,00 from Printing and spend R56,00 from Groceries and Takeaways."). The write is the transfer and every line of the receipt in one transaction, and only that pocket's lines carry `was_override` and the reason. Just before it, the other pockets' shares are checked once more with the transfer applied: a transfer that leaves an essential pocket under a tenth would lock them too, so nothing is written and the failure says to choose another pocket to take it from. When the figures have moved since the review, the gate says so instead — "This receipt no longer needs the override", or "More than one pocket on this receipt needs the override now" — with *Back to the receipt*.

### 7.28 Favourite shops and aisles (FR14)

*Added 2026-09-28.* Pushed from Profile → Privacy and data (§7.21). One `meta` `ink-mute` paragraph saying what a favourite does — "Shop leans a little towards your favourites when two buys are otherwise as good as each other. A cheaper price per kilogram still comes first. What you have bought before counts the same way." — then two groups, **Shops** and **Aisles**, each a `label` over a wrap of §7.12 chips, selected when favourited. A tap saves at once; there is no save button. Favourites, and the brands and shops of the student's own past spends, feed only the ranking's history term (a tenth of the score, capped), so they break ties and never outrank unit price (BR-04). The reason line does not mark them: a tie-break is not the reason a row is where it is. Onboarding's answers are kept alongside (`QUESTIONNAIRE`), and nothing on screen shows them.

### 7.29 Student support (FR10)

*Added 2026-09-28.* Confidential help from DUT Student Services — the campus food garden, an emergency meal voucher, peer tutoring. **Reached from Profile → More, never the tab bar**, and named neutrally there, so nothing a friend glances at says what it is for (BR-03); two taps from any tab (NFR1), which is why it stayed on Profile when More's other rows moved to pages (§7.21). Nothing about it notifies anyone or appears on Home, the sync pill or Settings.

**The screen.** A `meta` `ink-mute` paragraph: asking gives a code, nothing links the request to the student's name or account. Then an `informational` §7.11 alert, **"Handled by hand for now"** — requests go onto a list staff update by hand, the offices' contact details are still being confirmed, nothing is sent to them automatically, take your code to them. It says this rather than implying a live integration. Then each service: name (`body` 600), description (`meta` `sub-line`), "Contact: …" (`meta` `ink-mute`, the server's text verbatim — while it reads "PENDING VERIFICATION", so does the screen), and a secondary *Ask for this*. Then **Your requests**: each code the phone holds as an info row, "Food garden · DP-7K3M-Q9X4" and its status — Sent, Received, Acted on, Closed; "Checking…", "No signal", "Not found". With no signal the whole screen is §7.10's error state, "Student support needs signal".

**Asking.** A pushed screen: one sentence on what happens, one on what is not linked, a docked primary *Ask for this* ("Asking…"). Then the code owns the screen: "Your code" (`label`) over the code at `display` — the one figure on it — the office to take it to, and that it is kept on this phone only and is lost with it; *Copy code* (secondary) and *Done*. A request that did not reach the server makes no code and says "Not sent".

**What is stored.** On the server, the service, status, times and the SHA-256 of the code — no user column. On the phone, the code in the keychain, never in the database or sync; *Clear this phone* forgets it. Staff handling is in `docs/WELFARE_REQUESTS.md`.

### 7.30 Deleting for good (FR15)

*Added 2026-09-28.* Three deletes, each one the student asks for, each said before it happens.

- **One spend** — pocket detail's swipe sheet (§7.2) says both choices in its paragraph ("Void keeps the line in your record, marked void, and can be undone. Delete for good removes it from this phone and the server, and cannot.") and stacks *Keep it* (secondary), *Void R…* (quiet `critical`), *Delete for good* (quiet `critical`, last and lowest — the more final of the two). No toast after a delete: §7.8's toast always carries an action and a deletion has none to offer; the row going and the pocket's figures moving are the confirmation. A closed month's close stands as recorded — what it carried or swept is not re-run.
- **Purchase history** — Profile → Privacy and data → *Delete purchase history* ("What you bought, and where"), confirmed inline like *Clear this phone*: a `caution` §7.11 alert, *Keep it*, then the delete in quiet `critical`. It removes what each spend was for and where it was bought (description, product, shop) from every spend, here and on the server; **the amounts stay**, so every pocket still adds up. Then a `meta` line with how many spends it touched.
- **The account** — Profile → Privacy and data → *Delete account*, pushed: a `critical` alert naming everything that goes, that it cannot be undone and that unlinked support requests cannot be found to delete; then §7.17's PIN, whose fourth right digit is the go-ahead, and a secondary *Keep my account*. The server goes first (the `delete-account` function deletes the user the session names; everything cascades); only then is the phone cleared and the student signed out. With no signal, nothing is deleted anywhere, and it says so.

**A user-initiated delete is not a sync loss (NFR8).** NFR8's collision detection guards against rows the sync machinery loses or doubles without anyone asking. A delete the student asked for is a write like any other — recorded in `sync_deletion` in the same transaction and carried to the server in order — so it is the opposite of a lost transaction: the outcome the student chose. This is also the exception to "the client never deletes server data" (decided the same day): that rule is about resets and conflicts, where deleting would be the app's guess; here it is the student's instruction.

### 7.31 Nudges (FR13)

*Added 2026-09-28. Wording approved the same day: nudges 1 and 2 as revised, 3 as drafted.* One short observation about the month, in Home's single alert slot, **lowest priority of all**: it shows only when no over, locked, pace or unplaced-money alert has anything to say — a compliment over a locked pocket would be tone-deaf. `informational`, never `caution`. Its one action acts on it; beneath the alert a quiet *Not today* puts that nudge away until tomorrow (§7.11 allows one action, so the dismissal sits outside it). In the app only; the app sends no notifications (§7.32).

| Nudge | When | Title | Message | Action |
| --- | --- | --- | --- | --- |
| Ahead of the month | More than half the month left, and a funded pocket with more than 0% and under 25% left (the lowest, if several) | "Takeaways is ahead of the month" | "R45,00 left with 18 days to go. You can move money between pockets any time." | Adjust split |
| A steady week | The month has seven whole days behind it; on each of the last seven, spending was at most **that day's own** daily amount; something was logged; and there is something spare | "A steady week" | "Seven days under your daily amount. That's R280,00 spare — at month end it could go to Laptop." | Goals |
| Spare near payday | Three days or fewer left, and money in pockets set to carry over (only those are counted) | "3 days to payday, R210,00 to spare" | "Whatever is left carries into next month. If you'd rather save it, a pocket can sweep into Laptop instead." | Pocket settings |

**How the steady week is measured.** Each day is held to the daily amount it had that morning — what the pockets held at the start of the day, divided by the days to payday from it, that day included, which is the hero's own rule — not to today's: a bar that rises as the student succeeds would measure nothing. "Spare" is against the plan the week started with: spending exactly the daily amount keeps it the same, so the week's plan is seven times the amount it started with, and spare is that less what the week cost. (Adding up each day's leftover instead would count the same rand on every later day, since a rand unspent today raises every day after it.) With every day under its own amount, spare is never negative; a week spent exactly to plan has none and says nothing. Worked through: R700 with fourteen days to payday, the first of them included, is R50,00 a day; R10 a day for the next seven leaves R280,00 spare against the week's R350,00 — the table's example.

**Days to payday count today** (*decided 2026-09-30*): the money has to cover today through the last day of the period, so on 24 September, in a period that ends on 1 October, there are 8 days to payday — and payday, 2 October, is 8 days away. On the last day there is 1, and the whole balance is that day's. Every figure here, the hero's and the preview's per-day figures, the pace alert and its shortfall, and the gate's "for how many days" all read this one count (`daysRemainingIn`). It counted the days after today until this date, which put every per-day figure one day short. So "more than half the month left" and "three days or fewer left" both count today.

Order when more than one is true: ahead of the month, spare near payday, steady week. The goal named is the default sweep goal, else the first goal the student set; with none, "a savings goal". **The wording observes; it does not advise, scold or keep score** — no "overspent", "careful", "should", "too much", and no "ahead" or "behind", because next week the student may be behind. Tests hold every nudge to that.

### 7.32 Notifications — not shipped

*2026-09-28.* A local "this rate does not reach payday" notification was built (off by default, a Profile switch, at most one a day at 18:00, in Home's own words) and **removed the same day**. SDK 57's documentation says local notifications remain available in Expo Go on Android; on a handset, `expo-notifications` throws as soon as it is imported ("Android Push notifications … removed from Expo Go with the release of SDK 53"), and the three routes that imported it failed to load. The instruction for this case was to stop rather than work around it, so there is no notification and no switch. Home's pace alert (§7.11) still says it in the app. Bringing the notification back needs a development build instead of Expo Go — a decision about how testers install the app. The code is in the history (`d514c94`).


### 7.33 Change row (before → after)

*Added 2026-09-30, for the Log spend preview (§7.27).* The system had no way to show one figure becoming another, so this is the one new part. It is a §7.2 statement row with a second figure and adds no colour, size or radius.

**Anatomy** — `radius-none`, `hairline` between rows, read down a column, never pressable. Label `meta` `ink-mute` on the left. On the right, on one baseline: the before figure at `body` 400 `ink-dim`, an `arrow-right` at `glyph-sm` `ink-dim`, then the after figure at `body` 600 `ink`, both numeric with row-rule cents. The before figure is demoted, never struck through.

**Rules**
- Money is never coloured by sign, so the after figure stays `ink` even when it is lower. The row states the change and does not judge it.
- A pocket's change row may carry that pocket's `bar` meter underneath, drawn at the **after** level with its health glyph (§7.14 fill rules). This is the only status on the row.
- The after figure is never below `R0,00`. When a spend is bigger than the pocket, the after figure reads `R0,00` and the §7.11 alert above the card names the difference.
- Screen reader: "Social, 120 rand, becomes 40 rand".

**Where it is used** — the Log spend preview card, titled with the gate's own heading "What this costs the rest of the month" and closed with its line "Nothing has been spent or moved yet." (§7.27). The card has at most three rows: an at-risk essential line when one is under a tenth, the selected pocket's change row, and the per-day change row (`perDayUntilPayday`, *decided 2026-09-30*). With no amount entered, the card is not drawn.

---

## 8. Accessibility

**44pt floor.** Every tappable element is at least 44 × 44, measured on the hit box rather than the paint. Where the paint is smaller than 44 the target is expanded with `hitSlop`, and the cases to test are: header back arrow (20px glyph in a 36px box inside a 56px header), `control-sm` chips and stepper buttons (36px paint inside a `row` 68 or a 44+ bar), an editable stepper value (the slot is the track's height, expanded with the same `hitSlop` as the buttons either side), switch (32px track inside a `row` 68), checkbox and radio circle (24px paint), day-picker cell (44 exactly — no shrinking), tab slots (52 tall inside the 64 island, width = the island's share, 59.6 at 360dp — §7.13), keypad keys (56), and the sheet grabber (drag works on the whole header area, not the 4px bar).

**AA pairs — measured, light theme**

| Pair | Ratio |
| --- | --- |
| `ink` / `paper` | 14.9 |
| `ink-mute` / `paper` | 7.1 |
| `ink-dim` / `paper` | 5.2 |
| `violet` / `paper` | 7.7 |
| `paper` / `violet` button | 8.2 |
| `violet-ink` / `violet-tint` | 9.0 |
| `ink` / `violet-tint` | 14.7 |
| `ink-dim` / `violet-tint` | 4.5 |
| `caution` / `paper` | 5.3 |
| `critical` / `paper` | 7.1 |
| `ink-on-hero` / `surface-hero` | 15.4 |
| `ink-on-dark-dim` / `surface-hero` | 7.0 |

Dark theme: `ink` 18.0, `ink-mute` 10.3, `ink-dim` 5.4, `violet` 9.3, and on `violet-tint` `ink` 15.3 and `ink-dim` 4.7 — every value legal in both modes, and every ramp hue ≥ 4.5:1 for its glyph. `#8A8375` (3.5:1) and `#8D8574` (3.6:1) are not text colours anywhere. Nothing relies on alpha-muted or mixed ink.

**Health without colour.** Each state carries three independent tells — hue, fill pattern, and a word or glyph:

| State | Pattern | Word / glyph |
| --- | --- | --- |
| healthy | solid fill | "Healthy" / check |
| caution | 6px dash, 2px gap | "Caution" / triangle-alert |
| warning | 3px dash, 1px gap | "Warning" / triangle-alert |
| critical | 45° hatch, 2px stripes 2px apart | "Critical" / x, plus the "Over by …" line when over |

**The tell must be visible.** A word or glyph that exists only in the screen-reader label does not meet this: someone who cannot tell the hues apart is not necessarily using a screen reader. Every pocket row therefore draws its state's glyph beside the meter, in the health colour. Caution and warning share a glyph; their patterns tell them apart. An unfunded row draws neither glyph nor meter — its sub-line says what it is.

Desaturated, the four bars still rank by pattern alone, and the greyscale ladder descends cleanly in both themes. A destructive action always shows the word beside the icon. The spend override is distinguishable by **position** (last and lowest) as well as by colour.

**Reduce motion** is read from `AccessibilityInfo` and applies to all eight behaviours (section 6.2). Nothing becomes invisible or instant enough to miss; information-bearing motion — the undo drain — keeps running.

**Screen reader** — money reads as spoken rands and cents (`accessibilityLabel="2 184 rand 60"`), not as the glyph string. A row's label is name + amount + health word. The meter is not focusable; its state is in the row's label.

---

## 9. Open questions

1. ~~**The signed overspent figure.**~~ **Resolved 2026-09-11:** an overspent pocket shows `R0,00` in `ink`, and the overspend lives only on the `Over by …` line. No minus glyph enters the money rules. See §7.2.
2. ~~**Caution vs warning at 6px.**~~ **Resolved 2026-09-11:** caution is a 6px dash with a 2px gap, warning a 3px dash with a 1px gap — the period halves, 8 → 4 — and the critical hatch is 2px stripes 2px apart. See §2.4. The arm's-length test on a real device is still owed before a screen shows caution and warning in the same stack.
3. **Product images.** A 1:1 `radius-card` placeholder on `sunken` with a `glyph-xl` is specified, but whether photos ship at all is undecided: packshots arrive at unknown crops and colours that this palette cannot govern, and the Shop rows work without them.
4. **Oversized figures.** Two steps above `display` (a 64px hero and a 72px entry figure) were explored for one-number screens. They are not in the scale. If they are wanted, they enter as `hero-64` and `entry-72`, used once per screen and nowhere else.
5. ~~**Empty-hero wording in dark mode.**~~ **Resolved 2026-09-15:** the dark hero re-labels too. See §7.10.
6. ~~**The sync pill's fourth state.**~~ **Resolved 2026-09-28:** kept as built. *Attention* is the same pill with the interface set's `triangle-alert` at `glyph-sm` in the pill's own ink, no health colour, and it is now a specified state of §7.19 — rows the server refused must be visible, and silence on a failed sync is the worst option. It also carries the held first sync ("Server copy found", §7.24). Recorded in `derived.ts` as `syncPillAttentionGlyph`.

