/**
 * Every value docs/DESIGN_SYSTEM.md did not state outright, in one table.
 * `color` and `layout` are nearest-existing-token picks (§1 rule 7) and appear
 * only here. `decided` holds calls the product owner has made; each is written
 * into the doc as well, and kept here with its date. The kitchen sink renders
 * this table.
 */
import { dark, light } from './tokens/color';
import { elevation } from './tokens/elevation';
import { component } from './tokens/motionValues';
import { radius } from './tokens/radius';
import { size } from './tokens/size';
import { spacing } from './tokens/spacing';
import { tabIsland } from './tokens/tabIsland';
import { type } from './tokens/typography';

export interface Entry<T> {
  value: T;
  why: string;
}

function note<const T>(value: T, why: string): Entry<T> {
  return { value, why };
}

function byScheme(lightValue: string, darkValue: string | undefined, why: string) {
  return note<{ light: string; dark: string | undefined }>({ light: lightValue, dark: darkValue }, why);
}

export const derived = {
  color: {
    surfaceElevated: byScheme(light.raised, dark.lifted, 'Dark: sheets and modals sit a step above cards in the ground stack; §5 gives lifted its own brighter edge-light.'),
    recessed: byScheme(light.sunken, dark.void, 'Dark: §2.6 "pressed goes darker (to void) where light goes to sunken", applied to every sunken job (tracks, disabled fills, segmented ground).'),
    recessedPressed: byScheme(light.track, dark.ground, '"Pressed goes one step darker" (§7.19) names no step for sunken. Light takes the next darker surface token; dark has nothing below void, so it takes the adjacent step.'),
    track: byScheme(light.track, dark.lifted, 'Dark: §7.10 describes the empty dark hero meter "at lifted".'),
    trackPressed: byScheme(light.trackPressed, dark.lifted, 'Dark: no counterpart; a row pressed to void still shows a lifted track.'),
    trackSelected: byScheme(light.trackSelected, dark.void, 'Dark: must read against the violet-tint selected ground; void is the only step with contrast there.'),
    violetPressed: byScheme(light.violetInk, dark.violetInk, 'Dark: same token name — dark violet-ink is the darker violet.'),
    onViolet: byScheme(light.paper, dark.violetInk, 'Dark: paper does not exist; violet-ink is the dark ink that reads on the light violet fill.'),
    onVioletPressed: byScheme(light.paper, dark.violet, 'Dark: on the near-black pressed fill the label flips to violet.'),
    violetTintPressed: byScheme(light.violetLine, dark.violetInk, 'Light is §7.6 (held minus). Dark: no violet-line; one step darker than violet-tint.'),
    onVioletTint: byScheme(light.violetInk, dark.violet, 'Light is §7.12. Dark: violet-ink is invisible on dark violet-tint.'),
    selectedBorder: byScheme(light.violetLine, undefined, 'Dark: outlines nothing (rule 6) and only the primary button may emit (§2.6), so selected rows carry the tint alone.'),
    ringTrack: byScheme(light.violetLine, dark.violetTint, 'Light is §7.3. Dark: needs a tone softer than the violet-ink arc on the violet fill.'),
    onCritical: byScheme(light.paper, dark.void, 'Swipe-panel content on critical ground is unspecified; paper is light’s on-fill ink, void is dark’s darkest.'),
    heroDim: byScheme(light.inkOnDarkDim, dark.inkDim, 'Hero cents and sub-line: §3.4 says ink-dim, which fails on surface-hero, so the hero’s own dim ink stands in. The dark hero sits naked on ground, so plain ink-dim.'),
    heroCritical: byScheme(dark.critical, dark.critical, 'The hero’s “Over by” line (§7.1, added 2026-09-18). §7.2 draws the row’s in critical, which on light’s surface-hero is 2.4:1 — so, exactly as heroDim does for cents, an existing token stands in: dark’s critical is 5.8:1 there and still reads as the health red. The dark hero sits naked on ground, where dark critical is already the right token at 6.2:1, so both schemes land on the same value.'),
    mutedDiscGlyph: byScheme(light.inkDim, dark.inkDim, 'An unfunded or disabled disc drops to track-pressed (§7.2, §7.4); a paper glyph would vanish there.'),
    switchOffTrack: byScheme(light.trackPressed, dark.void, 'Light is §7.15. Dark: track-pressed and raised land on near-identical steps, so the knob would vanish — the risk §7.15 names.'),
    switchKnob: byScheme(light.raised, dark.lifted, 'Light is §7.15. Dark: see switchOffTrack.'),
    quietLabel: byScheme(light.violet, dark.violet, '§7.3 gives the quiet tier no colour; §7.8 calls the toast’s Undo "a quiet violet control".'),
    subLine: byScheme(light.inkMute, dark.inkMute, 'Row sub-lines, shop detail lines and the docked total’s label have no colour; every other secondary meta line (helpers, sheet sub-lines, alerts, nothing-states) is ink-mute.'),
    settingChevron: byScheme(light.inkDim, dark.inkDim, 'Unspecified; matches the setting row’s current-value ink.'),
    pillInk: byScheme(light.ink, dark.ink, 'Sync-pill label and glyph colour unspecified; plain ink.'),
    idleGlyph: byScheme(light.ink, dark.ink, 'Unselected day-picker numerals and picker icons: unspecified; plain ink on no ground.'),
    gridRule: byScheme(light.hairline, dark.rule, 'Day-picker cells are separated by a hairline (decided 2026-09-15). Dark has no hairline; rule is its one 1px line.'),
  },

  layout: {
    buttonPaddingX: note({ lg: spacing.space4, md: spacing.space4, sm: spacing.space3 }, 'No button padding given: the gutter at full size, row padding in-row.'),
    fieldPaddingX: note(spacing.space3, 'No field padding given; row padding. The focus border eats into it (§7.4).'),
    fieldStackGap: note(spacing.space1, 'Label → box, box → helper, control → explanatory line: unspecified; the smallest step keeps each attached to its control.'),
    controlLabelGap: note(spacing.space3, 'Switch label → track gap unspecified; "disc-to-text".'),
    inlineGap: note(spacing.space3, 'Name → amount, toast message → action, and between header items (back, title, balance, sync pill): unspecified; row padding.'),
    rowTextToMeterGap: note(spacing.space2, 'Unspecified.'),
    stackGap: note(spacing.space2, 'Stacked sheet buttons; §4.1’s "rows in a list" step.'),
    meterRadius: note(radius.none, 'Unspecified. Rule 4: "round where you touch, square where you read" — a meter is read.'),
    skeletonRadius: note(radius.none, 'Text placeholders stand in for read text; same rule as meterRadius.'),
    discSmGlyph: note('sm', 'Glyph inside disc-sm unspecified; glyph-sm keeps glyph-md’s proportion to disc-md (16/36 ≈ 13/28).'),
    checkboxGlyph: note('sm', 'Same proportion inside the 24 knob.'),
    ringGlyph: note('md', 'Loading ring sized as a glyph beside a body label (§4.3), drawn with the Lucide stroke rule.'),
    ringArcDegrees: note(90, 'NEW NUMBER: "a paper arc" has no length; a quarter turn.'),
    amountCaret: note({ width: elevation.focusBorderWidth, height: type.figureSm.fontSize }, 'Amount-field caret: focus-border weight wide, figure-sm size tall.'),
    stepperGlyph: note('lg', '§7.19 circular icon buttons use glyph-lg at both 36 and 52.'),
    stepperValuePaddingX: note(spacing.space3, 'Space either side of the stepper value; row padding.'),
    stepperValueRadius: note(radius.chip, 'An editable stepper value is a field, not a third button: radius-chip is §7.4’s field radius, and it keeps the slot from reading as one more pill between the two it sits between.'),
    stepperCaret: note({ width: elevation.focusBorderWidth, height: type.body.fontSize }, '§7.5’s caret is focus-border wide and figure-sm tall because its figure is figure-sm; the stepper’s figure is body, so the caret is body tall. Same rule, one step down.'),
    chipPaddingX: note(spacing.space3, 'Filter chip padding unspecified; row padding.'),
    pillPaddingX: note(spacing.space3, 'Sync and cap pill padding unspecified; row padding.'),
    cardPadding: note(spacing.space3, 'Alert and error-card padding unspecified; row padding.'),
    barPaddingX: note(spacing.space4, 'Toast and docked total bar: the screen gutter.'),
    barPaddingY: note(spacing.space3, 'Docked total bar when it grows an "Over by" line and meter; row padding.'),
    barActionSize: note('sm', 'The toast’s quiet action: control-sm, legal inside the 56 bar.'),
    leadingGap: note(spacing.space3, 'Alert glyph → text: "disc-to-text".'),
    sheetPadding: note(spacing.space4, 'Bottom-sheet padding: the gutter.'),
    sheetGrabberInset: note(spacing.space2, 'Grabber inset above and below; the grabber is a pill because the whole header is dragged (rule 4).'),
    headerHairlineDark: note('none', 'Dark outlines nothing (rule 6), so the header has no hairline to fade in on scroll.'),
    compactBalancePlacement: note('trailing', 'Where the collapsed balance sits in the 56 header is unspecified; trailing, after the title.'),
    nothingGlyphGap: note(spacing.space3, 'Nothing-state glyph → title.'),
    nothingActionGap: note(spacing.space4, 'Nothing-state sentence → action.'),
    nothingActionTier: note({ empty: 'primary', error: 'secondary', fullScreen: 'primary' }, 'Tier of the one action unspecified; error cards stay calm so the surrounding UI stays in charge.'),
    heroMeterGap: note(spacing.space3, 'Hero sub-line → meter.'),
    dockedBarHeight: note(size.chrome, 'The docked total bar and a screen’s docked actions: no height given; chrome, the height of the bar they used to share the slot with. Revised 2026-09-30: the toast no longer shares this material — it takes the island’s footprint, 64 tall (§7.8).'),
    dockedBarRadius: note(radius.none, '§7.19 draws the docked total bar with a hairline top, so it is a band and square. Revised 2026-09-30: the island now has corners (half its height), and the toast takes those instead (§7.8).'),
    toastRise: note(tabIsland.height, 'Behaviour 3: the toast “rises into the tab island’s place on translateY” and gives no distance. Its own height, the island’s 64 (the old bar’s 56 until 2026-09-30).'),
    tabIcons: note(
      { home: 'house', shop: 'basket', lists: 'pencil-simple', profile: 'graduation-cap' },
      'The doc names the slots and (§4.3) the family, not the glyphs. The objects were picked 2026-09-15 — Lists a pencil ("write a list"), Profile a graduation cap because the person is a student — and are drawn as Phosphor fill so they cannot be mistaken for the same objects in the pocket identity set. pencil-simple, the plainer of Phosphor’s two pencils, which was checked rendered at 20 in both themes.',
    ),
    rowHealthGlyph: note('sm', 'That a pocket row shows its health glyph beside the meter was decided 2026-09-15 (§8); its size was not. glyph-sm, the step beside a meta line — the meter is 6 tall, so nothing larger sits level with it.'),
    rowHealthGlyphGap: note(spacing.space1, 'Health glyph → meter: "icon-to-label".'),
    shopReasonGlyph: note('info', 'The shop reason line’s glyph-sm is unnamed.'),
    syncPillAttentionGlyph: note(
      'triangle-alert',
      'DECIDED 2026-09-28 (was §9 question 6): the sync pill’s attention state, now specified in §7.19. For anything that will not clear by waiting — rows the server refused or holds a newer copy of ("2 not synced"), and a first sync held because the server has months this phone does not ("Server copy found", §7.24). From existing parts only: the same pill, the interface set’s triangle-alert (§7.11’s alert glyph) at glyph-sm, in the pill’s own ink — no health colour, because the pill is not a pocket and the words carry it. Tapping the pill opens Settings, where the student resolves it.',
    ),
    shopResultLimit: note(20, 'NEW NUMBER: §7 gives no list any length. Twenty, because a Shop result list is ranked by unit price and everything past the top is what the ranking already judged the worse buy — a student scrolling to row forty is reading answers the app put there last on purpose. Bounded too: the list renders into one ScrollView on an entry-level Android.'),
    swipeWord: note('meta', 'Type step for the word on the swipe panel (weight 600).'),
    swipePanelRadius: note(radius.card, 'Matches the row it sits behind.'),
    swipeVoidGlyph: note('x', 'The swipe panel’s glyph-lg is unnamed (§7.2 says only "icon plus the word"). x, the glyph the kitchen sink has drawn on that panel since it was built; the word "Void" beside it carries the meaning.'),
    pickerSwatchGap: note(spacing.space2, 'Gap between the 56 hue swatches.'),
    pickerCheckGlyph: note('lg', 'Check on the selected swatch.'),
    pickerIconGlyph: note('md', 'Icon-grid glyphs: the pocket glyph size everywhere else (disc-md).'),
    pickerIconsBeforeHue: note('disabled, ink-dim', '"Colour, then icon": a selected icon takes the hue fill, so there is nothing to take until a hue is chosen.'),
    pickerDarkSwatch: note('glyph fill, ground check', 'Dark: the ten chip grounds are near-identical; the glyph colour is what identifies a hue.'),
    skeletonWidths: note({ name: '40%', amount: '20%', subLine: '60%' }, 'ILLUSTRATIVE: the doc fixes placeholder height (cap height), not width.'),
  },

  decided: {
    meterPattern: note(
      { caution: { dash: 6, gap: 2 }, warning: { dash: 3, gap: 1 }, critical: { stripe: 2, gap: 2, angle: 45 } },
      'Decided 2026-09-11: keeps §2.4’s dash lengths and "period halves" (8 → 4); caution’s 2px gap from Open Question 2; hatch 2px stripes, 2px apart.',
    ),
    overspentAmount: note('zero', 'Decided 2026-09-11 (Open Question 1): an overspent pocket shows R0,00 in ink; the overspend lives only on the "Over by" line.'),
    spinPeriodMs: note(component.skeletonPulseMs * 2, 'Decided 2026-09-11: one turn of the loading ring / syncing glyph takes two skeleton pulses (900ms).'),
    heroRelabelDark: note('relabels', 'Decided 2026-09-15 (Open Question 5): the naked dark hero re-labels too — "Unallocated" — as §7.10 asks of every hero-bearing empty state.'),
    stepperValueEditable: note(
      'violet-tint ground, radius-chip, figure stays ink',
      'Decided 2026-09-22: §7.6 specified the stepper’s value as read-only — "the value between them" — and its held state gave the reason the numeral stays ink: "violet on a figure would say the number is pressable". At R50 a press a real reallocation is 27 taps, so the value became a tap target that opens §7.5’s cents-first pad. The affordance is the ground, not the figure: violet-tint says pressable (rule 1 — violet is action, and §7.19 already means "pressable" with a violet-tint ground), while the figure stays ink and rule 3 is untouched. Measured: ink on violet-tint is 14.7:1 light and 15.3:1 dark; the §3.4 cents, demoted to ink-dim, are 4.5:1 light and 4.7:1 dark — both AA, and the tightest pair in §8’s table. Past the ceiling the slot takes §7.4’s critical border and the row’s sub-line carries the failure’s own sentence; neither typing nor the plus is ever clamped.',
    ),
    shopAddButton: note(
      'drawn on every row now that there are lists',
      'Decided 2026-09-22, revised 2026-09-28. §7.2 gives the Shop result row an add button ("over-cap rows … drop their add button to secondary"). The read-only Shop of 2026-09-22 had no list to add to, so the button was left out rather than greyed — §7.10 says no state is a dead end, and the rule that returning chrome stays on screen is about a control within a session, not a feature that did not exist yet. Lists exist now, so every row draws it. It never guesses between lists: one open list and it adds straight in, with §7.8\'s toast naming the list and the row held selected while it shows; none, and it makes a list with the item on it; several, and the student chooses.',
    ),
    shopCapEntry: note(
      'inline field under the search box, not a sheet',
      'Decided 2026-09-22: §7.19 fixes the cap pill and what the cap does but not how a number gets into it. It was a §7.7 sheet and the keyboard covered it whole — a sheet is anchored to the bottom of the screen, which is where the keyboard is. `BottomSheetHost` now lifts clear of the keyboard and that fix stands on its own, but the cap does not need it: one amount, with a control already pointing at it from inside the search field, belongs in §7.4’s own box directly under that field, where the keyboard never reaches. It also keeps Shop off the one thing a sheet cannot do on a tab screen — §7.7’s scrim is drawn inside the screen, so the tab bar stays lit and tappable behind it.',
    ),
    heroDays: note(
      { gone: 'track-on-hero', today: 'ink-on-hero', toCome: 'ink-on-dark-dim', weekGap: spacing.space2, ends: 'radius-pill', weekStarts: 'Monday' },
      'Decided 2026-09-30 (§7.1, behaviour 7): the Per day meter draws every day of the period. Days gone take the hero\'s track, today its ink, days to come its dim ink — no health colour, because a day is not a pocket. Within a week the gap is behaviour 7\'s 4; between calendar weeks, Monday first, a space-2. Pill ends, which is what "rounds" rounds to. Dark takes the naked hero\'s own ink, dim ink and track.',
    ),
    heroViewDots: note(
      { active: 'ink-on-hero', inactive: 'track-on-hero', gap: spacing.space1 },
      'Decided 2026-09-30 (§7.1): the two 6px dots top-right are the hero\'s track, with the showing view\'s in its ink, a space-1 apart. The ink one is the dot that glides.',
    ),
    heroViews: note(
      { remaining: 'Remaining', perDay: 'Per day' },
      'Decided 2026-09-30 (§7.1): "Per day" as the second view\'s over-label, so the student can tell which view is showing. Sub-lines "of R3 000,00 · 9 days to payday" and "R2 184,60 left · 9 days to payday". Home\'s hero only; an over hero switches and reads R0,00 a day; the Unallocated hero does not switch; the compact header keeps the balance in both views. Not remembered past a cold start.',
    ),
    spentOutMeter: note('full-solid', 'Decided 2026-09-21: a pocket funded and spent to exactly zero fills its meter to 100% in critical, solid. §7.14 only ever drew the share remaining, which left R0,00 as an empty track — and an empty track is the unfunded state, so "all gone" read as "never touched". Solid rather than the overspent hatch: full width and critical are now shared by both, and the hatch is what still separates spent-out from over. Unfunded draws no meter at all, so all three stay distinct.'),
  },
};

function values<T extends Record<string, Entry<unknown>>>(table: T) {
  return Object.fromEntries(Object.entries(table).map(([key, entry]) => [key, entry.value])) as {
    [K in keyof T]: T[K]['value'];
  };
}

export const layout = values(derived.layout);
export const decided = values(derived.decided);
