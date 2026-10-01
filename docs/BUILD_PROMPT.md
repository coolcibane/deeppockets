# Build Deep Pockets

You are building **Deep Pockets**, a student allowance app for NSFAS-funded students at DUT (Durban University of Technology), South Africa. It splits each month's allowance into **pockets**, shows how each one is doing, stops the essential pockets (food, transport, data) from being quietly drained, and helps the student buy groceries at the best **price per kilogram** near campus.

The reader to design for: a student on an entry-level Android, reading in daylight, often on unreliable res Wi-Fi and paying for their own mobile data.

Before you write any code, read the versioned Expo docs at https://docs.expo.dev/versions/v57.0.0/. Expo has changed, and your training data is out of date.

---

## 1. Hard constraints

- **Expo SDK 57, React Native 0.86, React 19, TypeScript, expo-router (typed routes), React Compiler on.** Only iOS and Android. Web is not a target: `expo-secure-store` has no web implementation, and the app's auth depends on it.
- **The app must run in Expo Go.** Testers install nothing else. So:
  - No custom native modules, no Skia, no SQLCipher, no certificate pinning, and no on-device OCR.
  - `expo-notifications` throws on import in Expo Go on Android (SDK 53+) even though the docs say local notifications work. **Do not ship notifications.**
  - Before you depend on any module, check it loads in Expo Go on Android. A clean `expo export` proves nothing about Expo Go.
- **Offline-first.** The phone's SQLite database is the truth. Every screen reads locally, and nothing the student does waits on the network. The server is told afterwards.
- **Money is integer cents.** Never a float of rands. Round half away from zero (`Math.round` is wrong for negative numbers).
- **Secrets never go in the bundle.** Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` reach the phone. The Groq key lives in Supabase secrets and is read only by Edge Functions.
- **Distribution:** EAS Update to Expo Go. Use `runtimeVersion: { policy: 'sdkVersion' }`, because any other policy produces updates Expo Go refuses to load. The config is a dynamic `app.config.ts`. Since May 2026, testers must be members of the Expo org that owns the project.

### Libraries

- **Local storage and data:** `expo-sqlite` + `drizzle-orm` (migrations bundled with `babel-plugin-inline-import`), `zod`.
- **Backend:** `@supabase/supabase-js`, with the session stored in `expo-secure-store` (chunked to fit).
- **Motion:** `react-native-reanimated` 4 + `react-native-worklets`, `moti`.
- **Graphics and icons:** `react-native-svg`, `lucide-react-native` (interface and pocket icons), Phosphor fill icons (tab bar only).
- **Font:** `@expo-google-fonts/archivo`, weights 400, 500 and 600.
- **Device features:** `expo-local-authentication`, `expo-camera`, `expo-image-picker`, `expo-image-manipulator`, `expo-network`, `expo-crypto`, `expo-clipboard`, `@noble/hashes` (PBKDF2).
- **Monitoring:** `@sentry/react-native`, initialised at module scope in the root layout.
- **Tests:** `vitest`, with no config file.

---

## 2. Architecture rules

1. **All domain logic lives in pure TypeScript** under `src/domain/`: money, dates, pocket calculations, allocation, the spend gate, velocity, period close, search, ranking, reason lines, nudges, lists and geo. No React, no database, no theme imports. Every rule gets a vitest file next to it.
2. **Screens do no arithmetic.** A screen calls the rule and draws the result, so the hero can never say "fine" while a row says "over".
3. **Derived values are never stored.** Remaining balance, health state, the locked flag, and the unfunded and over flags are all computed at read time. The one exception is `budget_pocket.spent_amount`: only `recomputeSpentAmount` writes it, inside the same transaction as the ledger write.
4. **Database access** lives in `src/db/` as functions that take a drizzle handle. Test them against a `node:sqlite` harness (`src/db/testing/nodeSqliteClient.ts`) that runs the real migrations.
5. **Tested modules use relative imports and never import the theme.** The theme pulls in Reanimated, which breaks the Node test run.
6. **The local schema mirrors `supabase/schema_v4.sql`** column for column. Every local-only column is documented where it is declared.
7. **Every file opens with a doc comment** saying why it exists and which decision it encodes. Reference requirement IDs (FR/NFR/BR, listed in §13) and design-system sections (§7.x).
8. **When the spec does not give a value, ask. Do not invent one.** Batch your questions. For a long tail of small gaps, use the nearest existing token and flag it.

---

## 3. The domain

### 3.1 The period

NSFAS pays on the **first Friday of the month**. A period runs from that Friday to the day before the next month's first Friday, so it is 28 to 35 days long. Never assume 30 days. Calendar dates are ISO strings, instants are Unix milliseconds, and the two are never mixed. Day differences normalise to UTC so a DST shift can never produce a 23-hour day.

### 3.2 Pockets and templates

- `user_pocket_template` is the pocket's identity: name (1–40 characters, unique per user, compared case-insensitively in the UI), `is_essential`, `colour_index` 0–9, `icon_key`, `display_order`, `rollover_policy` and `is_active`.
- `budget_pocket` is one row per active template per allowance period, holding `allocated_amount`, `carried_in_amount` and the derived `spent_amount`.
- A student has **3 to 10 active pockets** (BR-09). Retire a pocket instead of deleting it.
- **Health** is based on what is left of what the pocket started the period with (allocated + carried in):
  - `healthy`: a quarter or more left
  - `caution`: under a quarter
  - `warning`: under a tenth
  - `critical`: nothing left
- Two flags sit beside the health state:
  - **unfunded**: nothing allocated, carried in or spent this period. It draws no meter.
  - **over**: spent past zero. Always `critical`, and it adds an "Over by R…" line.

  A pocket spent to exactly zero is `critical` with neither flag. "Never funded", "spent out" and "overspent" must look different from each other.
- A **pocket is not a savings goal.** A pocket is allocated on purpose. A goal (`savings_goal`, FR12) has a target and receives what survives a pocket set to sweep.

### 3.3 Allocation (BR-01)

- The sum of all pockets' allocations must not exceed the allowance plus everything carried in.
- `validateAllocation` returns *which* rule broke and by how much, with the student-facing sentence kept next to the reason.
- Helpers: `splitEvenly` (distributes the remainder cents deterministically) and "Use last month".
- **The ceiling reports; it does not prevent.** Steppers keep going past the total, the docked total goes negative with an "Over by" line, and only Save refuses.

### 3.4 The spend gate (FR3, FR5)

- A spend larger than what its pocket holds needs the **transfer** override. This applies to any pocket.
- While any essential pocket has less than a tenth left (spent out or over included, unfunded not), **every non-essential pocket is locked**. A spend from a locked pocket that fits its own money needs the **consent** override. Essential pockets are never locked. The lock is derived, so it lifts by itself.
- The override flow is a modal pushed over Log spend, in four stages:
  1. **What it costs:** the essential pockets at risk, the per-day figure before and after, and "Nothing has been spent or moved yet."
  2. **Transfer:** choose a healthy pocket with surplus (richest first) to give up exactly the shortfall.
  3. **Or consent:** confirm spending from the locked pocket.
  4. **The PIN**, typed by hand (BR-05, no biometric). The fourth correct digit performs the write.
- Override spends carry `was_override` and a reason, for example "Moved R20,00 from Printing".

### 3.5 Velocity (the hero's sub-line)

- **Remaining:** the sum of what is left across all pockets.
- **Daily budget:** remaining ÷ days left. Days left count today through the period's last day, so the last day is 1 and its budget is everything left.
- **Burn rate:** what has been spent per elapsed day.
- **Projected shortfall:** if the burn rate continues, how short the student is before payday.

The hero reads "R95,00 a day for 12 days": R1 140,00 left on 20 September, with 1 October the period's last day, is 12 days counting today. When the pace does not reach payday, Home's alert says "You are spending R140,00 a day. Keep that up and you are R540,00 short before the 12 days are out."

### 3.6 Period close

- The close runs when the app opens, or returns to the foreground on a different day, into a period later than the latest allowance. It runs before the gate decides whether there is a month to show.
- It is idempotent: `allowance.is_closed` is written in the same transaction as the `pocket_rollover` rows.
- Each pocket's `rollover_policy` decides where its leftover goes:
  - `CARRY_OVER`: becomes next period's carried-in amount.
  - `SWEEP_TO_SAVINGS`: goes to the default sweep goal, or the first goal the student set.
  - `RESET`: is let go.
- A retired pocket that still holds money, with no goal to receive it, sweeps into a **system goal** the close creates. A system goal shows its balance only: no progress and no "reached".
- The new period's allowance is the same amount as the one that closed. Every pocket starts with nothing allocated. Skipped months are not invented.
- A **summary screen** ("September closed") is pushed once over Home. It groups rows under carried, swept and not carried, with a docked "Split October" button that goes to Allocate. Profile → "Last month" keeps it reachable.

### 3.7 Ledger

- `transaction_record` rows have a client UUID, a strictly positive amount, a description, an optional product and shop, `entry_method` (MANUAL or OCR), `was_override`, and a void flag.
- A correction is a void plus a new row. Voiding is a soft delete with Undo. "Delete for good" is a real delete that syncs (FR15).

### 3.8 Nudges (FR13)

One observation at most, in Home's single alert slot, at the lowest priority: it shows only when no over, locked, pace or unplaced-money alert applies. It is always `informational`, and a quiet "Not today" dismisses it until tomorrow.

| Nudge | When | Title | Message | Action |
| --- | --- | --- | --- | --- |
| Ahead of the month | More than half the month left, and a funded pocket with between 0% and 25% left (the lowest, if several) | "Takeaways is ahead of the month" | "R45,00 left with 18 days to go. You can move money between pockets any time." | Adjust split |
| A steady week | The month has seven whole days behind it; on each of the last seven days, spending was at most that day's own daily amount; something was logged; and there is something spare | "A steady week" | "Seven days under your daily amount. That's R280,00 spare — at month end it could go to Laptop." | Goals |
| Spare near payday | Three days or fewer left, and money in pockets set to carry over | "3 days to payday, R210,00 to spare" | "Whatever is left carries into next month. If you'd rather save it, a pocket can sweep into Laptop instead." | Pocket settings |

- **Steady week, daily amount:** each day's amount is fixed that morning: what the pockets held at the start of the day ÷ the days left, that day included. It is not today's figure.
- **Steady week, spare:** seven × the amount the week started with, minus what the week cost.
- **Priority when several apply:** ahead of the month, then spare near payday, then steady week.
- **Tone:** the copy observes. It never uses "overspent", "careful", "should", "too much", "ahead" or "behind". A test enforces this.

### 3.9 Onboarding

Onboarding is one screen with five steps, not five routes. Its progress bar only moves forward. Nothing is written until the end, and then everything is written in **one transaction**.

1. **Welcome:** takes a name (1–60 characters), pre-filled from the account.
2. **Questionnaire:** four single-choice questions: where do you stay, do you pay rent yourself, where do you eat, and do you send money home.
3. **Suggested pockets:** proposed from a catalogue constant. The student can drop any of them and add their own.
   - Proposed to everyone: Groceries★, Transport★, Data & airtime★, Learning materials★, Toiletries★, Health★, Savings and Social (★ = essential).
   - Proposed from the answers: Prepared food, Laundry, Rent & res and Family support.
4. **Allowance:** the amount only. Payday is not asked, because it is a rule.
5. **PIN**, with an optional fingerprint.

The gate that decides between onboarding and the app asks "is there an allowance covering today?", not "did this student ever onboard?".

---

## 4. Data

- **Server:** Supabase Postgres (`supabase/schema_v4.sql` plus migrations), with row-level security on every table, keyed to `auth.uid()`.
- **Tables:** `app_user`, `user_preference`, `user_pocket_template`, `allowance` (one per user per period), `budget_pocket`, `savings_goal` (at most one `is_default_sweep` per user), `pocket_rollover`, `transaction_record`, `shopping_list` / `shopping_list_item`, `retailer`, `product`, `product_price` (including `is_sponsored`), `search_query_log`, `welfare_service` and `welfare_request`.
- **Local SQLite** mirrors the tables the student writes to and adds `sync_status` (PENDING / SYNCED / CONFLICT) and `updated_at` to each one. It also has a `sync_deletion` table that records deletes for the push.
- **Local only, never synced:**
  - `app_user.pin_hash` and `biometric_enabled`. The PIN is a device unlock, not the account.
  - The welfare codes, which are kept in the keychain.
  - The avatar photo, kept as a file in the document directory.
- **The catalogue ships in the bundle as a migration** and never syncs, so Shop works with no signal. It holds 6 shops near DUT's Durban campuses (Shoprite Berea, Pick n Pay Musgrave, Checkers Overport, and so on, each with coordinates and a campus note), about 75 products and about 330 prices.
  - A CI test fails when the bundled catalogue drifts from the server's seed.
  - `productIdentity` normalises listing names so the same product sold at two shops is one product with two prices.
  - `packSizeParser` turns "5kg", "2 x 1L" or "500 g" into a comparable size. It returns null for "Assorted" or "Each", and **a product with no parseable size is excluded from unit-price ranking** rather than ranked on a guess.

---

## 5. Screens and navigation

The root is a **JS stack** (`expo-router/js-stack`), because the app's own push transition needs a `cardStyleInterpolator`. It contains `(tabs)`, pushed details and two modals (Log spend and the override gate). Back is a pop everywhere: the header arrow, the edge swipe and the Android hardware button. A cold-started deep link with nothing to pop replaces itself with its parent screen.

**Gates, rendered in order (conditional renders, not routes):**

1. Signed out: sign-in (email and password).
2. PIN lock on cold start.
3. The restore offer or onboarding, when no month covers today.
4. The app.

**Tab bar:** Home · Shop · [centre violet + = Log spend, on every tab] · Lists · Profile.

- **Home**
  - Sync pill in the header.
  - Dark hero: "Remaining", the balance, the per-day sub-line and a meter. It collapses into the header as the list scrolls.
  - **One** alert slot, showing the worst true thing: over → locked → pace → unplaced money → nudge. Each alert names a number and carries the action that fixes it.
  - Pocket rows, each opening Pocket detail.
- **Pocket detail:** the pocket as the hero, a breakdown (given, carried in, spent, essential or locked), and the spends as rows. Swipe a spend to void or delete it: the swipe opens a confirmation sheet, and a void is followed by a toast with Undo.
- **Log spend (modal)**
  - A cents-first amount field that takes the keyboard on open.
  - Pocket rows showing each pocket's balance and a "Locked" mark.
  - An optional description.
  - The primary button reads "Log R…" or "Spend R…" when the override gate will follow.
  - Also reachable as "Scan a receipt instead".
- **Allocate**
  - A stepper per pocket (R50 per press; hold for a 400 ms delay, then one step every 90 ms). Tapping the figure opens the cents pad.
  - "Split evenly" and "Use last month".
  - A docked total bar ("Left to allocate …") with Save.
  - After saving, a toast with Undo.
- **Shop:** see §6.
- **Product detail:** the best unit price, every shop as statement rows (cheapest first), and a note on price history. The docked button reads "Add to a list at <cheapest shop>".
- **Lists** (index, detail and edit)
  - A list runs against one pocket's template and shows that pocket's row and meter.
  - Checkbox lines put an item in the trolley. A docked total bar shows what the pocket has left, with an over state.
  - "Log R… from Groceries" opens Log spend pre-filled, and the list is marked logged in the same transaction as the spend.
  - "Shop this list again" resets it.
- **Scan a receipt**
  - Take a photo → shrink it on the phone → send it to the `receipt-read` Edge Function (Groq vision) → validate the response with zod.
  - A clear reading whose lines add up to the printed total is shown as rows. When confidence is under 0.80, or the lines do not add up, show the manual form with every line open, under a caution alert.
  - Assign each line to a pocket ("Every line from" sets them all at once). Each pocket's share still goes through the spend gate.
  - Everything is logged in one write. Every failure says "Nothing was logged" and offers "Log it by hand".
- **Profile.** Groups, in order:
  - **Your money:** Allowance, Payday (info row), and Last month once a month has closed.
  - **Pockets and goals:** pockets and goals, and Favourite shops and aisles.
  - **This phone:** Theme (Phone / Light / Dark), Reduce motion, Also sync on mobile data, Fingerprint, Change PIN.
  - **More:** Student support, Settings, Clear this phone, Delete purchase history, Delete account.

  Above the groups: the avatar (tapping opens the photo library with a square crop, stored on the phone only) and the name, which edits inline. Nothing on Profile opens a sheet: confirmations are inline alerts.
- **Pocket settings:** the hue and icon picker (10 hues, 28 icons), the rollover policy as a segmented control (Keep · Save · Let go) with a sentence saying where the money goes, an Essential switch, and Retire.
- **Goals:** a name, a target and the amount saved. No meter.
- **Settings:** build info (the commit SHA stamped by CI), the sync group (state sentence, refusals, "Keep this phone's versions", "Bring back the server's copy", and a server RLS check), and Measure performance (§10).
- **Kitchen sink:** a gallery of every primitive in every state. It is part of the deliverable.

---

## 6. Shop (FR6, FR8, FR9, FR14, FR16)

- **Search** is three passes, merged: full-text, fuzzy (typos and half-words) and category. There are no embeddings. A local synonym table handles South African terms (for example "mielie" becomes maize meal, super maize, pap, Iwisa or Ace).
- **AI enrichment** is optional: the `search-enrich` Edge Function (Groq) widens the query into better terms.
  - The client waits 4 s, then searches locally.
  - The function gives up on Groq at 3 s.
  - The response is validated with zod: `{ terms: string[1..32], categories?: string[≤16], note?: string|null ≤280 }`.
  - The client never throws. It records which path ran, and an alert always says whether the full or the local search answered, and on what words.
- **Ranking** is deterministic, with no model involved:
  - Unit price: 0.50
  - Budget fit against the "Paying from" pocket: 0.25
  - Distance from Steve Biko campus (haversine): 0.15
  - Purchase history and favourites: 0.10
  - Sponsored offers are then multiplied by 0.55 and their reason line starts with "Sponsored ·".
  - Unit price always comes first (BR-04). A favourite only breaks ties.
- **Each row** shows the unit price leading ("R18,40 /kg"), the shelf price in the right-hand column, a `meta` line with the name, size and shop, and **one reason line**.
  - The reason line is built from the same ranking numbers. It compares instead of describing: "Cheapest per kg within 2 km", "R3,20/kg dearer than the cheapest", "More than Groceries has left", "Over your cap".
- **Controls under the search field:**
  - A **Cap** pill ("Set cap" / "Cap R35"). It sorts and explains, and never hides a result.
  - A **Paying from <pocket>** chip.
  - **Filters**: sort (best value / nearest / lowest price), within 2, 5, 10 or 25 km, shops, aisles, and pack size.

  All three open in place, with no sheets. A change re-ranks at once without a second model call.
- **Adding to a list:** with one open list the item goes straight in, and a toast offers "Open". With none, a list is created. With several, the student chooses.
- **Before the first search**, the empty state offers "mielie meal" as its action, because running it proves both the synonym table and the unit-price ranking.

---

## 7. Sync (NFR3, NFR6, NFR8)

- **When it runs:** on opening (after the lock), on returning to the foreground, on every screen change, and when the student taps the pill or "Sync now". There is no timer.
- **The push:**
  - Deletes go first, children before parents. Then upserts, in foreign-key order.
  - Pockets that lose money are sent before pockets that gain it, so the server's BR-01 check never sees a temporary over-allocation.
  - A refused batch is retried one row at a time.
- **Conflicts:** last writer wins, by `updated_at`. A row whose server copy is newer is **not overwritten**: it is marked CONFLICT, and Settings offers "Keep this phone's versions". A row the server refuses is also marked CONFLICT, and Settings shows the server's reason.
- **Wi-Fi first (BR-06):** on mobile data the automatic push waits for Wi-Fi. The student can override it once (Sync now) or always (a Profile switch, off by default). Unknown connection types sync.
- **The client never deletes server data.** "Clear this phone" wipes only the phone. The only deletes that reach the server are the ones the student explicitly asks for (FR15).
- **Restoring before onboarding:** a phone with no month asks the server first. "Welcome back — this account already has September on the server… Bring it back." Then the student only chooses a PIN for this phone.
- **First-sync hold:** after a clear, a reinstall or on a new phone, the push checks the server for months this phone lacks. If there are any, it pushes nothing, the pill says "Server copy found", and Settings offers "Bring back the server's copy" in a confirmation sheet.
- **Sync pill states:**
  - "Synced 14:02"
  - "Syncing"
  - "Offline · 3 to send"
  - "Waiting for Wi-Fi · 3 to send"
  - "4 to send"
  - Attention (triangle icon): "2 not synced" or "Server copy found"

  The pill never says Synced while a row is waiting, stuck or held.

---

## 8. Security, privacy and support

- **PIN**
  - Stored as `pbkdf2-sha256$<iterations>$<salt>$<key>`: 10 000 iterations, a 16-byte salt.
  - Asked for on every **cold start** only. Signing in with the password, finishing onboarding, or the fingerprint (the phone's own passcode is refused as a fallback) count as unlocking instead.
  - **Five wrong PINs in a row sign the student out.** The count covers the lock, the override, Change PIN and Delete account, and persists across restarts. At two tries left a warning appears.
  - A wrong PIN makes the dots shake, then clear. No red, no copy.
  - The PIN keypad sits in the lower part of the screen on every PIN screen.
- **Write `docs/SECURITY.md`** saying honestly what Expo Go cannot do: no encrypted database file, no certificate pinning, and a 4-digit PIN that cannot resist an offline attack. Rely on OS file-based encryption and TLS.
- **Student support (FR10, BR-03)**
  - Reached from Profile → More, with a neutral name, never the tab bar.
  - Offers three services: the campus food garden, an emergency meal voucher and peer tutoring.
  - "Ask for this" generates a code like `DP-7K3M-Q9X4` that stays on the phone in the keychain. The server stores only the service, the status and the **SHA-256 of the code**. There is no user column and no client read access.
  - The screen says requests are "Handled by hand for now". Staff update statuses with SQL, documented in `docs/WELFARE_REQUESTS.md`.
- **Deleting (FR15)**
  - One spend: Void (can be undone) or Delete for good.
  - Purchase history: removes descriptions, products and shops; the amounts stay.
  - The account: requires the PIN. The `delete-account` Edge Function deletes the user the session names and everything cascades; only then is the phone cleared.

---

## 9. Design system

**Write `docs/DESIGN_SYSTEM.md` first and treat it as law.** If a value is not in it, it does not exist. Implement it as tokens in `src/theme/tokens/*`, derived roles in `src/theme/derived.ts`, primitives in `src/theme/primitives/*`, and motion hooks in `src/theme/motion/*`.

**The seven principles**

1. Violet means action, never status.
2. Red means critical status only. There is no filled red button: destructive actions are the quiet tier in critical ink, placed last and lowest.
3. Money is never coloured by its sign. Overspent reads R0,00 in ink, plus a critical "Over by R…" line.
4. Round where you touch (pills), rounded cards for rows, square for anything read down a column.
5. Pocket hues are identity, never meaning. The ten hues exclude red, orange, amber and green.
6. In light mode, hairline borders instead of shadows. The only shadow belongs to the bottom sheet. In dark mode, no outlines: surfaces catch light on a 1px top edge.
7. Derive before inventing.

**Colour, light theme**

- **Surfaces:** paper `#FBF8F2`, raised `#FFFDF7`, sunken `#F0E9DB`, track `#E9E1D1`, hairline `#E7E0D2`, hero `#171512`.
- **Ink:** ink `#171512`, mute `#57524A`, dim `#6E6759`.
- **Violet:** `#6B2CA8`, with violet-ink `#521F84` and violet-tint `#EDE3F6`.
- **Health:** healthy `#1D7150`, caution `#7E6400`, warning `#B02E3A`, critical `#A8140E`.

**Colour, dark theme**

- **Surfaces:** void `#050409`, ground `#0B0810`, surface `#14101B`, lifted `#1D1826`.
- **Ink and violet:** ink `#F6F2FA`, violet `#C6A0FF`.
- **Health:** healthy `#3FD9A0`, caution `#FFC94A`, warning `#FF8A5C`, critical `#FF4F5A`.

**Pocket hues (index 0–9):** kelp, lagoon, harbour, cobalt, ultramarine, denim, bark, cocoa, clay, stone. Each pocket is a filled disc with a paper-coloured glyph from a frozen, append-only list of 28 Lucide icons, starting shopping-basket, utensils, coffee, bus, bike, signal, phone-call, spray-can, washing-machine, book-open…

**Health is never shown by colour alone.** Every state has a pattern and a visible glyph or word:

| State | Pattern |
| --- | --- |
| Healthy | solid fill |
| Caution | 6px dash, 2px gap |
| Warning | 3px dash, 1px gap |
| Critical | 45° hatch |

Meters are 6px tall. The minimum drawn fill is 12px.

**Type:** Archivo in nine steps: display 38, figure 32, figure-sm 26, title 24, heading 20, body 16, meta 13, micro 11, caption 10. Every number uses tabular numerals.

**Money format:** `R2 184,60`. A thin space after R, a space as the thousands separator, a comma as the decimal point, no dots anywhere. Cents are demoted to ink-dim: one type step smaller in heroes, the same size in rows. Amount entry is cents-first, digits only.

**Spacing, sizes and radii**

- **Spacing:** a 4px base: 4, 8, 12, 16 (the gutter), 20, 24, 32, 40.
- **Controls:** 52 / 44 / 36. Nothing tappable is smaller than 44 (use `hitSlop`).
- **Structure:** rows 68, header and tab bar 56.
- **Radius:** pill 999, card 20, chip 12, sheet 28.

**Motion:** Reanimated only. There is exactly one page transition, used for pushes and modals alike: the new screen enters from the right, and the old screen moves 30% of the width and dims to 0.72, over 280 ms on `cubic-bezier(0.22,0.61,0.36,1)`. The other behaviours:

- **Error shake:** `translateX [0,−6,5,−3,2,0]` over 130 ms.
- **Value change:** a spring (damping 18, stiffness 220), scaling from 0.94 on the whole figure, never per digit.
- **Toast:** takes the tab bar's place, with a 6 s draining bar and Undo.
- **Skeleton:** a pulse at most three rows long, then a crossfade.
- **Tab crossfade.**
- **Header collapse:** driven by scroll over 178px.

Every behaviour has a reduced-motion variant: movement and scale drop out, and opacity and timing stay.

**Components** (every one appears in the kitchen sink): screen shell with a collapsing hero, list row (pocket, transaction, shop result, statement, setting, info and control variants), button (primary, secondary and quiet), text field, amount field, stepper, bottom sheet, toast, skeleton, empty and error states, inline alert (info, caution and critical, with one action), filter chip, tab bar, pocket disc and meter, switch, checkbox, PIN entry, segmented control, sync pill, onboarding progress, circular icon button, avatar, cap pill and docked total bar.

**Copy:** plain South African English. Name the exact amount on buttons and alerts ("Move R120,40"). Every empty state names its next action ("First pocket", "Clear filters"), never "Retry". A failure says what did *not* happen first ("Nothing moved — you're offline").

**Accessibility:** WCAG AA contrast is measured for every pair listed in the doc. Screen-reader labels read money as "2 184 rand 60", and a row's label is its name, amount and health word.

---

## 10. Measurement (NFR2, NFR7)

- **Targets**, judged by the p95 and strictly under: **search under 500 ms**, **local reads under 300 ms**.
- The AI search path is a known exceedance (about 750 ms). Document it; do not hide it.
- **Settings → Measure performance** shows:
  - cold start per launch (the last 20), from bundle start to the first usable screen
  - the benchmarks: migration, onboarding write, allocation save, local search, local reads, AI search, PIN check
  - a run at 100 000 products that builds a scratch catalogue
  - "Copy results"
- The verdict is written in words beside the figure, never shown by colour: "0,6 ms (p95 2,7 ms, n 24) · under 500 ms". Record the method and the figures in `docs/NFR_MEASUREMENTS.md`.

---

## 11. Build order

Each milestone ends with its tests passing and a note of what to verify on a real handset. You have no device, so say which checks you ran and which the user must run.

1. Expo 57 skeleton, `app.config.ts`, the ESLint flat config, and Sentry.
2. The design-system doc, then the tokens, theme provider (theme choice read before the first frame), fonts, primitives, motion hooks and the kitchen sink.
3. The domain in pure TypeScript with vitest: money, dates, pocket calculations, allocation, the spend gate, velocity, period close, pack-size parser, product identity, search, ranking, reason lines, geo, lists, nudges.
4. SQLite schema, drizzle migrations, the bundled catalogue and the `node:sqlite` test harness. One database connection; the app is gated on its migrations.
5. Auth with a SecureStore session, sign-in, the root stack and the tabs.
6. Onboarding (a single transaction), then Home.
7. Log spend, the override gate and Pocket detail (void and undo).
8. Allocate and pocket management (3–10 pockets, retire).
9. Shop, Product detail, then `search-enrich`.
10. Lists, then Receipt scan (`receipt-read`).
11. Period close and its summary. Goals.
12. Sync: outbox push, conflicts, the pill, Wi-Fi-first, restore and the first-sync hold.
13. PIN lock, biometrics, the lockout. Profile, Settings, the performance screen.
14. Student support, the deletes (FR15), nudges.
15. The EAS Update GitHub workflow, `docs/DISTRIBUTION.md` and `docs/SECURITY.md`.

---

## 12. UX enhancements (new; not in the current build)

Build these once the core is working. Each must follow §9 exactly: no new tokens, no new components where an existing one will do, and everything works offline.

1. **Confirm and undo every spend.** Logging a spend currently closes the modal silently. After a successful write, show the §7.8 toast over whatever screen the modal was opened from: "Logged R12,00 from Transport", with **Undo** (which voids the spend) and the usual 6 s drain. While the toast shows, the pocket's row holds the selected treatment. Receipts get the same: "Logged R184,60 across 3 pockets".
2. **Log a spend for an earlier day.** Every spend is currently stamped with the current time, so yesterday's forgotten taxi fare lands on today. That skews the burn rate and breaks the steady-week nudge. Add a row of §7.12 chips under the amount: **Today** (selected by default), **Yesterday**, and the other days of the last week inside the current period ("Mon 22"). No calendar picker, because the design system has none. A backdated spend recomputes velocity and nudges from its real day.
3. **Repeat a recent spend.** On Log spend, above the pocket rows and before anything is typed, show up to three chips built from the student's most frequent recent spends ("R14,00 · Taxi · Transport"). A tap fills in the amount, pocket and description, which stay editable, and the spend gate still applies. Hide the chips once the student starts typing.
4. **Haptics.** Add light haptics with `expo-haptics`: a tick per PIN key and per stepper step, a success pulse when a write lands, and an error pulse alongside every error shake. Add a Profile → This phone switch, **Vibration** (on by default). Honour reduce motion by dropping the per-step ticks but keeping success and error. **Before you build on it, confirm `expo-haptics` loads in Expo Go on an Android handset.** If it does not, stop and report instead of working around it.
5. **Account creation and password recovery on the sign-in screen.** At the moment there is no way into the app except with an account made elsewhere. Add a quiet "New here? Create an account" (email, password and confirmation, using the sign-in screen's own field and error rules) and "Forgot your password?", which sends Supabase's reset email and says so in an informational alert. Keep the sign-in screen's rule that the button is never disabled while fields are empty: it shakes and names the missing field.
6. **Reorder pockets.** `display_order` exists but nothing lets the student change it. In Pockets and goals, add Move up / Move down as quiet in-row controls (with proper accessibility labels, not drag handles). The order syncs and is used on Home, Log spend and Allocate.

Where one of these runs into a rule in §9, stop and ask. Do not bend the rule.

---

## 13. Requirement IDs used in comments

- **Functional requirements**
  - FR2 allowance
  - FR3 transfer override
  - FR4 manual receipt form
  - FR5 essential lock and consent
  - FR6 shop
  - FR8 budget-fit ranking
  - FR9 sponsored offers
  - FR10 student support
  - FR12 goals
  - FR13 nudges
  - FR14 favourites
  - FR15 user deletes
  - FR16 filters
- **Non-functional requirements**
  - NFR1 support within two taps
  - NFR2 performance
  - NFR3 offline-first
  - NFR4 security
  - NFR6 privacy and Wi-Fi
  - NFR7 100k products
  - NFR8 sync integrity
- **Business rules**
  - BR-01 split ≤ available
  - BR-03 discreet support
  - BR-04 unit price first
  - BR-05 PIN typed by hand for overrides
  - BR-06 Wi-Fi first
  - BR-09 3–10 pockets
