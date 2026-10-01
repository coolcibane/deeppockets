# Deck facts — Presentation 2

Audited 2026-09-30, read-only, and re-run the same day. It is taken against `main` at `fae4f79` **plus uncommitted working-tree changes**:

- the Profile collapse: `src/components/profile/profileMenu.ts` and its test, and the pages `this-phone`, `privacy-and-data` and `about`;
- the setting-row fix in `src/theme/primitives/ListRow.tsx` (the label wins, and the value wraps to two lines), with its note in `docs/DESIGN_SYSTEM.md` §7.2.

Every fact below is taken from code, migrations, tests, docs or git history in this repo. **UNVERIFIED** means the repo cannot prove it.

**Where the requirement wording comes from.** There is no SRS or deck file in the repo. The only requirement list is `docs/BUILD_PROMPT.md` §13 (untracked), which gives short labels, not SRS sentences. Where code or a doc quotes the deck, the quote is given with its location. Anything else is marked "SRS wording UNVERIFIED".

---

## 1. FR / NFR table

Paths are under `src/` unless they start with `supabase/`.

| ID | Wording (source) | Status | Implemented in | Tests |
| --- | --- | --- | --- | --- |
| FR1 | UNVERIFIED — not in §13 and not referenced anywhere in the repo | UNVERIFIED | — | — |
| FR2 | "allowance" (§13) | Done | `app/allowance.tsx`; `db/budget.ts` `createAllowance`, `updateAllowanceAmount`; `db/onboarding.ts` | `db/budget.test.ts` (createAllowance), `db/profile.test.ts` (updateAllowanceAmount), `db/onboarding.test.ts` |
| FR3 | "transfer override" (§13) | Done | `app/override.tsx`, `components/override/overrideSteps.ts`, `domain/rules/spendAuthorisation.ts`, `db/ledger.ts` | `domain/rules/spendAuthorisation.test.ts`, `components/override/overrideSteps.test.ts` |
| FR4 | "manual receipt form" (§13) | Done | `app/receipt.tsx`, `components/receipt/receiptDraft.ts` (`FR04_CONFIDENCE = 0.8`), `lib/receiptPhoto.ts`, `lib/receiptRead.ts`, `supabase/functions/receipt-read` | `components/receipt/receiptDraft.test.ts`. The Edge Function has no test. |
| FR5 | "essential lock and consent" (§13). Deck quoted at `domain/rules/pocketCalculations.ts:177`: "the acute threshold locks the *non-essential* pockets, to preserve essential funds" | Done | `domain/rules/pocketCalculations.ts` (`essentialsAtRisk`, `isLockedIn`), `domain/rules/spendAuthorisation.ts`, `app/override.tsx`, `app/log-spend.tsx` | `pocketCalculations.test.ts` ("the isolation rule (FR5, as the deck states it)"), `spendAuthorisation.test.ts`, `overrideSteps.test.ts`, `log-spend/spendDraft.test.ts` |
| FR6 | "shop" (§13) | Done | `app/(tabs)/shop.tsx`, `app/product/[productId].tsx`, `components/shop/shopSearch.ts`, `domain/rules/productSearch.ts`, `domain/rules/packSizeParser.ts`, `domain/rules/recommendation.ts`, `db/catalogue.ts` | `productSearch.test.ts`, `packSizeParser.test.ts`, `recommendation.test.ts`, `shopSearch.test.ts`, `db/catalogue.test.ts`, `shop/productDetail.test.ts` |
| FR7 | Not in §13. The repo calls `search_query_log` "FR7 evidence" (`supabase/schema_v4.sql:350`) and the fuzzy path "FR7" (`supabase/seed_catalogue.sql:328`). Brief describes FR7 as vector search. | **Not built** as vector search | Built instead: three-pass search (text, trigram fuzzy, category) in `domain/rules/productSearch.ts` and `db/catalogue.ts`. `search_query_log` exists on the server and nothing writes to it. | `productSearch.test.ts` covers the three passes |
| FR8 | "budget-fit ranking" (§13) | **Partial** — budget fit built, **not log-logistic** (§7) | `domain/rules/recommendation.ts` (`scoreBudget`), `components/shop/shopSearch.ts`, `domain/rules/shopReason.ts`, `components/shop/ShopControls.tsx` ("Paying from") | `recommendation.test.ts` ("budget fit"), `shopSearch.test.ts` ("ranking against a pocket (FR8, "Paying from")"), `shopReason.test.ts` |
| FR9 | "sponsored offers" (§13) | Done | `product_price.is_sponsored` in both schemas; `recommendation.ts` (score × 0.55); `shopReason.ts`; `shop/productDetail.ts` | `recommendation.test.ts` ("FR-09 — sponsored listings rank down"), `db/catalogue.test.ts`, `shopSearch.test.ts` |
| FR10 | "student support" (§13) | **Partial** — the flow is built end to end; office contacts are placeholders and routing is by hand | `app/support.tsx`, `app/support-request.tsx`, `lib/welfare.ts`, `lib/welfareCode.ts`, `lib/welfareCodes.ts`, `supabase/migrations/20260928140000_welfare_unlinked.sql` | `lib/welfareCode.test.ts` (3 tests). The server RPCs have no test. |
| FR11 | Not in §13. Repo: a shared cost-splitting ledger, "Res-Mate" (`supabase/schema_v4.sql:513`) | **Not built** | Server tables and RLS only (`shared_ledger*`, `shared_expense`); no client code touches them | — |
| FR12 | "goals" (§13) | Done | `app/goals.tsx`, `app/goal/[goalId].tsx`, `db/goals.ts`, `db/periodClose.ts` (the sweep and the system goal) | `db/profile.test.ts` ("goals", 5 tests), `db/periodClose.test.ts`, `domain/rules/periodClose.test.ts`. `target_date` is not collected (§9). |
| FR13 | "nudges" (§13) | Done | `domain/rules/nudges.ts`, `app/(tabs)/index.tsx`, `db/ledger.ts` `dailySpendsInPeriod` | `nudges.test.ts`, `db/deletion.test.ts` ("dailySpendsInPeriod (FR13)") |
| FR14 | "favourites" (§13) | Done | `app/favourites.tsx`, `db/preferences.ts`, `recommendation.ts` (history term, 0.10) | `db/preferences.test.ts`, `recommendation.test.ts` ("purchase history"), `sync/push.test.ts` |
| FR15 | "user deletes" (§13) | Done | `db/ledger.ts` (`voidTransaction`, `deleteTransaction`, `deletePurchaseHistory`), `app/delete-account.tsx`, `lib/deleteAccount.ts`, `supabase/functions/delete-account` | `db/deletion.test.ts`, `db/schema.test.ts` (void), `sync/push.test.ts`. The Edge Function has no test. |
| FR16 | "filters" (§13) | Done | `components/shop/shopSearch.ts`, `components/shop/ShopControls.tsx`, `domain/rules/productSearch.ts`, `domain/rules/geo.ts` | `shopSearch.test.ts`, `productSearch.test.ts` ("filters"), `geo.test.ts` |
| NFR1 | "support within two taps" (§13); `docs/DESIGN_SYSTEM.md` §7.29: "two taps from any tab" | Done — the Profile tab, then Student support | `app/(tabs)/profile.tsx`, `components/profile/profileMenu.ts` | `components/profile/profileMenu.test.ts` (**uncommitted**) |
| NFR2 | "performance" (§13). Deck quoted in `docs/NFR_MEASUREMENTS.md`: "search queries under 500 ms, local database retrievals under 300 ms" | **Partial** — measurement built; handset figures blank; the AI search path is over 500 ms on the desk | `bench/benchmarks.ts`, `bench/plan.ts`, `bench/stats.ts`, `app/benchmarks.tsx`, `lib/startupTiming.ts` | `bench/stats.test.ts`; `bench/local.bench.test.ts` (opt-in, skipped by default) |
| NFR3 | "offline-first" (§13) | Done in code; handset offline run UNVERIFIED | SQLite (`db/*`), `db/syncOutbox.ts`, `sync/push.ts`, `sync/pull.ts`, `sync/SyncProvider.tsx` | `sync/push.test.ts`, `sync/pull.test.ts`, and every `db/*.test.ts` (run on `node:sqlite` with the real migrations) |
| NFR4 | "security" (§13). Agreed wording quoted in `docs/SECURITY.md` §"What NFR4 says now" | Done, to the agreed wording | `lib/pinHash.ts`, `lib/pin.ts`, `lib/pinAttempts.ts`, `lib/secureSessionStorage.ts`, `components/lock/AppLock.tsx`, RLS | `lib/pinHash.test.ts`, `lib/pinAttempts.test.ts`, `lib/secureSessionStorage.test.ts`, `lock/pinChange.test.ts` |
| NFR5 | UNVERIFIED — not in §13. The only mention is the migration header "FR10 / BR-03 / NFR5" (`20260928140000_welfare_unlinked.sql:1`) | UNVERIFIED | That migration (unlinked welfare requests) | — |
| NFR6 | "privacy and Wi-Fi" (§13). Deck quoted at `sync/networkPolicy.ts:4`: NFR6 asks for a "sync-on-Wi-Fi-only toggle"; BR-06 for sync that "prioritises Wi-Fi unless the user overrides" | Done **as BR-06 reads**, not as a Wi-Fi-only toggle | `sync/networkPolicy.ts`, `sync/SyncProvider.tsx`, `app/this-phone.tsx` ("Also sync on mobile data") | `sync/networkPolicy.test.ts`, `sync/syncWords.test.ts` ("waiting for Wi-Fi (BR-06)") |
| NFR7 | "100k products" (§13). Deck quoted at `bench/plan.ts:145`: "100 000+ SKUs" | **Partial** — scale test built; desk figures only; handset blank | `bench/plan.ts` (`seedScaleCatalogue`), `app/benchmarks.tsx`, `domain/rules/productSearch.ts` | `bench/local.bench.test.ts` (opt-in, `BENCH_SCALE=1`), `productSearch.test.ts` |
| NFR8 | "sync integrity" (§13) | Done | `db/syncOutbox.ts`, `sync/push.ts`, `sync/pull.ts`, local `sync_deletion` table | `sync/push.test.ts` ("does not overwrite a newer server copy…", "keeps a row pending when it changes while the push is in flight", "never offers another student's rows…"), `sync/pull.test.ts` |
| NFR9 | UNVERIFIED — not in §13. The only mention is `domain/rules/shopReason.ts:44`: "Budget fit moves a row, so the line has to say when it did (NFR9)" | UNVERIFIED | `domain/rules/shopReason.ts` | `shopSearch.test.ts` ("says so in the row, naming the pocket (NFR9)") |

### 1a. Where each requirement is reached: the Profile structure (uncommitted)

Profile was collapsed on 2026-09-30 (`docs/DESIGN_SYSTEM.md` §7.21). The arrangement is data in `components/profile/profileMenu.ts`, which `app/(tabs)/profile.tsx` and the three pages draw from, and `profileMenu.test.ts` tests it. Taps are counted from any tab: 1 for the Profile tab, 1 for a row on Profile, and 1 more for a row inside a page.

```
Profile (tab)
├─ Photo and name — edited inline under the card; nothing on the tab opens a sheet
├─ Your money
│   ├─ Allowance ............................ → /allowance
│   ├─ Payday ............................... info row, no chevron
│   └─ Last month (once a month has closed) . → /period-close/[allowanceId]
├─ Pockets and goals
│   ├─ Pockets .............................. → /pockets
│   └─ Savings goals ........................ → /goals
└─ More
    ├─ Student support ...................... → /support
    ├─ This phone  "Theme, sync, PIN" ....... → /this-phone
    │   Theme · Reduce motion · Also sync on mobile data ·
    │   Unlock with fingerprint or face (only where the phone has a sensor) · Change PIN → /change-pin
    ├─ Privacy and data  "Favourites, deletes" → /privacy-and-data
    │   Favourite shops and aisles → /favourites · Clear this phone (inline confirm) ·
    │   Delete purchase history (inline confirm) · Delete account → /delete-account
    └─ About  "Build, performance" .......... → /about
        Settings → /settings · Measure performance → /benchmarks · Kitchen sink (development only)
```

| Requirement | Where in the app | Taps from any tab |
| --- | --- | --- |
| FR2 allowance | Profile → Your money → Allowance | 2 |
| FR10 student support | Profile → More → Student support | 2 |
| NFR1 support within two taps | Same row. `tapsFromAnyTab('/support') === 2` is tested | **2** |
| FR12 goals | Profile → Pockets and goals → Savings goals | 2 |
| BR-09 pockets (retire, 3–10) | Profile → Pockets and goals → Pockets | 2 |
| Period close summary | Profile → Your money → Last month; also pushed over Home once | 2 |
| FR14 favourites | Profile → More → Privacy and data → Favourite shops and aisles | 3 |
| FR15 delete purchase history | Profile → More → Privacy and data → Delete purchase history (confirmed inline) | 3, plus the confirm |
| FR15 delete account | Profile → More → Privacy and data → Delete account, then the PIN | 3, plus the PIN |
| FR15 delete one spend | Pocket detail → swipe the spend (not on Profile) | — |
| Clear this phone (local only, not FR15) | Profile → More → Privacy and data → Clear this phone (confirmed inline) | 3, plus the confirm |
| NFR6 / BR-06 always sync on mobile data | Profile → More → This phone → Also sync on mobile data | 3 |
| NFR4 Change PIN, biometric switch | Profile → More → This phone | 3 |
| NFR2 / NFR7 Measure performance | Profile → More → About → Measure performance; also About → Settings → Measure performance | 3 (or 4) |
| NFR8 sync group, "Keep this phone's versions", server RLS check | Profile → More → About → Settings | 3 |
| Theme, Reduce motion | Profile → More → This phone | 3 |

---

## 2. Database

### Server — Supabase Postgres (`supabase/schema_v4.sql` + `supabase/migrations/`)

RLS is **enabled on every table** below. In the table, `→` marks a foreign key; *u* means `updated_at` was added by `20260928110000_sync_updated_at.sql` (or `…130000_user_preference_sync.sql` for `user_preference`); † means the table exists only in a migration.

| Table | Columns (PK first) | Keys and checks | RLS policy |
| --- | --- | --- | --- |
| `app_user` | **user_id** → auth.users (cascade), display_name, onboarded_at, created_at, *u* | display_name 1–60 | `own_profile`: all, `auth.uid() = user_id` |
| `user_preference` | **preference_id**, user_id → app_user (cascade), pref_type, pref_key, pref_value, created_at, *u* | unique (user_id, pref_type, pref_key); pref_type in STYLE/COLOUR/STORE/HOBBY/QUESTIONNAIRE/CATEGORY | `own_preferences`: all, own user_id |
| `user_pocket_template` | **template_id**, user_id → app_user (cascade), name, is_essential, colour_index, icon_key, display_order, rollover_policy, is_active, created_at, *u* | unique (user_id, name); name 1–40; colour 0–9; policy in CARRY_OVER/SWEEP_TO_SAVINGS/RESET | `own_templates` |
| `allowance` | **allowance_id**, user_id → app_user (cascade), amount_cents, period_start, period_end, payout_status, source, is_closed, closed_at, created_at, *u* | unique (user_id, period_start); amount > 0; end > start | `own_allowance` |
| `budget_pocket` | **pocket_id**, allowance_id → allowance (cascade), template_id → user_pocket_template (cascade), allocated_amount, carried_in_amount, spent_amount, created_at, *u* | unique (allowance_id, template_id); amounts ≥ 0; trigger `check_allocation_ceiling` (BR-01) | `own_pocket`: through allowance.user_id |
| `savings_goal` | **goal_id**, user_id → app_user (cascade), name, target_amount, saved_amount, is_default_sweep, is_system, target_date, achieved_at, created_at, *u* | partial unique index: one default sweep per user; target > 0 | `own_savings_goal` |
| `pocket_rollover` | **rollover_id**, from_pocket_id → budget_pocket (cascade), to_pocket_id → budget_pocket (set null), to_goal_id → savings_goal (set null), amount_cents, action_taken, closed_at, *u* | unique (from_pocket_id); destination must match action; distinct pockets | `own_rollover`: through from-pocket → allowance. USING only; as a FOR ALL policy it also checks writes |
| `transaction_record` | **transaction_id**, pocket_id → budget_pocket (cascade), product_id → product (set null), retailer_id → retailer (set null), amount_cents, description, occurred_at, entry_method, ocr_confidence, was_override, override_reason, voided_at, sync_status, created_at, *u* | amount > 0; description ≤ 120; an override needs a reason; OCR needs a confidence; trigger `sync_pocket_spent` keeps spent_amount | `own_transaction`: through pocket → allowance |
| `shopping_list` † | **list_id**, user_id → app_user (cascade), template_id → user_pocket_template (cascade), name, logged_transaction_id → transaction_record (set null), logged_at, created_at, *u* | name 1–60 | `own_list`: own user_id; writes also check the template is the student's |
| `shopping_list_item` † | **item_id**, list_id → shopping_list (cascade), product_id (text, no FK), retailer_id (text, no FK), name, quantity, price_cents, checked_at, position, created_at, *u* | name 1–120; quantity > 0 | `own_list_item`: through the list's user_id |
| `retailer` | **retailer_id**, name (unique), retailer_type, latitude, longitude, campus_note, created_at | type CHAIN/TUCKSHOP | `catalogue_read_retailer`: select, authenticated |
| `product` | **product_id**, name, brand, category, pack_size, pack_unit, created_at, search_vector (generated tsvector) | pack size and unit both set or both null; GIN tsvector and trigram indexes | `catalogue_read_product`: select, authenticated |
| `product_price` | **price_id**, product_id → product (cascade), retailer_id → retailer (cascade), price_cents, observed_at, is_current, is_sponsored | partial unique index: one current price per (product, retailer) | `catalogue_read_price`: select, authenticated |
| `search_query_log` | **query_id**, user_id → app_user (cascade), raw_query, rewritten, result_count, latency_ms, used_ai, created_at | — | `own_search_log`. Nothing writes to this table. |
| `shared_ledger` | **ledger_id**, name, created_by → app_user (cascade), created_at | — | `member_sees_ledger` (select), `creator_manages_ledger` (all) |
| `shared_ledger_member` | **(ledger_id → shared_ledger, user_id → app_user)**, joined_at | composite PK | `own_membership` (select only) |
| `shared_expense` | **expense_id**, ledger_id → shared_ledger (cascade), paid_by → app_user (cascade), amount_cents, description, occurred_at, settled_at, created_at | — | `member_sees_expense`: all for members; writes need `paid_by = auth.uid()` |
| `welfare_service` | **service_id**, name, service_type, description, contact_info, is_active | type FOOD_GARDEN/MEAL_VOUCHER/PEER_TUTORING | `welfare_services_read`: select where is_active, authenticated |
| `welfare_request` † | **request_id**, code_hash (unique, 64 hex), service_id → welfare_service (restrict), status, created_at, updated_at | **no user column** | RLS on with **no policies**; all privileges revoked from anon and authenticated. Reachable only through the SECURITY DEFINER functions `submit_welfare_request` and `welfare_request_status` (authenticated only) |

Other server objects: the view `product_unit_price`; the triggers `on_auth_user_created` (`handle_new_user`), `txn_sync_spent` and `pocket_allocation_ceiling`.

### Local — SQLite (`src/db/schema.ts`, migrations `src/db/migrations/0000`–`0007`)

Tables: `app_user`, `allowance`, `user_pocket_template`, `budget_pocket`, `savings_goal`, `pocket_rollover`, `transaction_record`, `shopping_list`, `shopping_list_item`, `user_preference`, `sync_deletion`, `retailer`, `product`, `product_price`. There is no RLS: the file is single-user and on the phone. `PRAGMA foreign_keys = ON` is set on every connection (`db/client.ts`).

### Where the two schemas differ

- **Local only:** the `sync_deletion` table (table_name, row_id, user_id, deleted_at; PK (table_name, row_id)), the push's record of deletes.
- **Server only:** `search_query_log`, `shared_ledger`, `shared_ledger_member`, `shared_expense`, `welfare_service`, `welfare_request`. Welfare data is deliberately never cached on the phone (`schema.ts` header).
- **Local-only columns:**
  - `app_user.pin_hash` and `app_user.biometric_enabled` — never synced.
  - `allowance.disbursed_on` and `pocket_rollover.was_user_override` — dropped on push.
  - `sync_status` on every synced table (the server has `sync_status` only on `transaction_record`, and the push sends `SYNCED`).
  - `product.search_text` and `product.canonical_key`.
- **Server-only columns:** `product.search_vector` (generated tsvector); `created_at` on `retailer` and `product`.
- **Foreign keys:** on the server, `transaction_record.product_id` and `retailer_id` are FKs to the catalogue. Locally they are plain text with no FK, and the push sends them as **null** (`db/syncOutbox.ts`).
- **Nullability:** locally `retailer.latitude` and `longitude` are NOT NULL; on the server they are nullable.
- **Defaults:** `sync_status` defaults to PENDING locally and SYNCED on the server.
- **Types:** uuid → text; timestamptz → integer Unix ms; date → ISO text; bigint cents → integer; boolean → 0/1; numeric → real.
- **Triggers and views do not port.** `spent_amount` is written only by `recomputeSpentAmount` (`db/ledger.ts`), and BR-01 is checked in `domain/rules/allocation.ts`.
- **Caveat on the server files:** `schema_v4.sql` already contains `is_system`, `icon_key`, the `rollover_one_per_pocket` constraint, `CATEGORY` and `is_sponsored` inline, and the migrations add them again. How the live database was actually built is **UNVERIFIED**.

### ERD: tables and columns to use

Use the server names. Keys, plus the attributes worth showing:

- `app_user` (**user_id**, display_name, onboarded_at)
- `user_preference` (**preference_id**, user_id FK, pref_type, pref_key, pref_value)
- `user_pocket_template` (**template_id**, user_id FK, name, is_essential, colour_index, icon_key, display_order, rollover_policy, is_active)
- `allowance` (**allowance_id**, user_id FK, amount_cents, period_start, period_end, is_closed)
- `budget_pocket` (**pocket_id**, allowance_id FK, template_id FK, allocated_amount, carried_in_amount, spent_amount)
- `savings_goal` (**goal_id**, user_id FK, name, target_amount, saved_amount, is_default_sweep, is_system)
- `pocket_rollover` (**rollover_id**, from_pocket_id FK, to_pocket_id FK, to_goal_id FK, amount_cents, action_taken)
- `transaction_record` (**transaction_id**, pocket_id FK, product_id FK, retailer_id FK, amount_cents, description, occurred_at, entry_method, was_override, voided_at)
- `shopping_list` (**list_id**, user_id FK, template_id FK, logged_transaction_id FK, name, logged_at)
- `shopping_list_item` (**item_id**, list_id FK, name, quantity, price_cents, checked_at)
- `retailer` (**retailer_id**, name, latitude, longitude)
- `product` (**product_id**, name, brand, category, pack_size, pack_unit)
- `product_price` (**price_id**, product_id FK, retailer_id FK, price_cents, is_current, is_sponsored)
- `welfare_service` (**service_id**, name, service_type)
- `welfare_request` (**request_id**, service_id FK, code_hash, status) — draw it with **no line to app_user**; that absence is the design.

Relationships:

- app_user 1–N user_preference, user_pocket_template, allowance, savings_goal and shopping_list.
- allowance 1–N budget_pocket, and user_pocket_template 1–N budget_pocket (one per template per allowance).
- budget_pocket 1–N transaction_record, and 1–0..1 pocket_rollover as its source.
- pocket_rollover N–0..1 budget_pocket or savings_goal as its destination.
- user_pocket_template 1–N shopping_list; shopping_list 1–N shopping_list_item; shopping_list N–0..1 transaction_record.
- product 1–N product_price and retailer 1–N product_price.
- welfare_service 1–N welfare_request.

Leave off, or grey out, `search_query_log` (unused) and `shared_*` (FR11, not built). Mark `sync_deletion` as local only if it is shown.

---

## 3. CRUD

Functions live in `src/db/`; tests in `src/db/` unless named otherwise.

**Pockets.** A pocket is two tables: `user_pocket_template` (its identity) and `budget_pocket` (its month).

| Op | Function | Test |
| --- | --- | --- |
| Create | `createTemplate` (`budget.ts:295`); `writeOnboarding` (`onboarding.ts:93`) creates the first set; `saveAllocation` (`budget.ts:419`) creates the month's `budget_pocket` rows | `budget.test.ts` "createTemplate" (7 tests) and "saveAllocation › creates the pockets and lands the money where Home reads it"; `onboarding.test.ts` |
| Read | `pocketsIn` (`pockets.ts:102`), `activeTemplatesFor` (`:157`), `allTemplatesFor` (`:222`) | `pockets.test.ts` "pocketsIn", "activeTemplatesFor"; `profile.test.ts` "lists active before retired" |
| Update | `updateTemplate` (`budget.ts:661`); `saveAllocation` for amounts | `profile.test.ts` "updateTemplate" (3 tests); `budget.test.ts` "is idempotent: saving again updates rather than duplicating" |
| Delete | **Gap, by design:** no delete. `archiveTemplate` (`budget.ts:734`) retires a pocket and `restoreTemplate` (`:742`) brings it back ("Retire a pocket instead of deleting it", BR-09). Rows are hard-deleted only by `clearLocalData` (phone only) or account deletion (server cascade). | `profile.test.ts` "archiveTemplate and restoreTemplate" (4 tests) |

**Transactions** (`transaction_record`)

| Op | Function | Test |
| --- | --- | --- |
| Create | `recordSpend` (`ledger.ts:104`), `recordReceipt` (`:198`) | `schema.test.ts` T-95, T-96, T-102 |
| Read | `liveLinesFor` (`ledger.ts:378`), `allLinesFor` (`:392`) | `schema.test.ts` (smoke test, T-97…T-104) |
| Update | `editTransaction` (`ledger.ts:330`) | `schema.test.ts` T-100 (amount), T-101 (move to another pocket) |
| Delete | `voidTransaction` (`:266`, soft) and `restoreTransaction` (`:305`); `deleteTransaction` (`:444`, hard, synced); `deletePurchaseHistory` (`:469`) | `schema.test.ts` T-97, T-98, T-99 and "restoring a voided line…"; `deletion.test.ts` "deleteTransaction (FR15)" (3 tests), "deletePurchaseHistory (FR15)" |

**Goals** (`savings_goal`)

| Op | Function | Test |
| --- | --- | --- |
| Create | `createGoal` (`goals.ts:151`); the period close creates system goals | `profile.test.ts` "makes the first goal where sweeps land…"; `periodClose.test.ts` |
| Read | `goalViewsFor` (`goals.ts:59`); `goalsFor` (`:54`) and `goalViewFor` (`:85`) | `profile.test.ts`, `periodClose.test.ts` use `goalViewsFor`. **Gap:** `goalsFor` and `goalViewFor` have no direct test. |
| Update | `updateGoal` (`goals.ts:204`), `setDefaultSweepGoal` (`:246`) | `profile.test.ts` "marks a goal reached, and un-reached…", "turns a system goal into the student's own…", "…moves that on request" |
| Delete | `deleteGoal` (`goals.ts:276`) — refused while the goal holds money | `profile.test.ts` "deletes only a goal holding nothing, and hands the sweep on" |

**Shopping list** (`shopping_list`, `shopping_list_item`)

| Op | Function | Test |
| --- | --- | --- |
| Create | `createList` (`lists.ts:308`), `addItem` (`:386`), `addOfferToList` (`:583`) | `lists.test.ts` "createList" (3 tests), "items", "addOfferToList" |
| Read | `listsFor` (`:109`), `listDetailFor` (`:157`), `openListsFor` (`:220`) | `lists.test.ts` "listsFor" (4 tests) |
| Update | `updateList` (`:340`), `updateItem` (`:473`), `setItemChecked` (`:513`), `markListLoggedIn` (`:544`), `shopListAgain` (`:561`) | `lists.test.ts` "edits, clears a price, and removes", "moves a list to another pocket…", "the loop: a list becomes a spend" (3 tests) |
| Delete | `deleteList` (`:370`), `removeItem` (`:528`) | `lists.test.ts` "…and deletes it with its lines", "edits, clears a price, and removes"; `sync/push.test.ts` |

---

## 4. Tests

**Run on 2026-09-30** with `npx vitest run`. This is the real output:

```
 Test Files  57 passed | 1 skipped (58)
      Tests  880 passed | 3 skipped (883)
```

- **0 failed.**
- The three skipped tests are opt-in by design:
  - `bench/local.bench.test.ts`: 2 tests, which need `BENCH=1` or `BENCH_SCALE=1`.
  - `db/catalogueDrift.test.ts`: 1 live check, which needs `LIVE_DRIFT=1`.
- 7 of the 883 are in the uncommitted `profileMenu.test.ts`. Committed HEAD alone is 876 tests: 873 passed, 3 skipped.
- Re-run after the setting-row change: identical (880 passed, 3 skipped, 0 failed). The setting row itself has no test: `ListRow.tsx` imports `ReanimatedSwipeable`, which cannot load under vitest.
- CI (`.github/workflows/eas-update.yml`, on a push to `main`) runs `npx tsc --noEmit` and then `npx vitest run` before publishing. The result of the latest CI run is **UNVERIFIED**: `gh` is not installed here.

| File (under `src/`) | Tests | Covers |
| --- | --- | --- |
| bench/local.bench.test.ts | 2 (skipped) | Handset benchmark plan on a desk; the 100 000-product scale run |
| bench/stats.test.ts | 6 | Median and p95 (nearest rank); verdict by p95, strictly under target |
| components/allocate/allocationDraft.test.ts | 28 | Allocate draft: steppers, split evenly, use last month, BR-09 |
| components/lists/listWords.test.ts | 10 | List copy: standing, sub-lines, docked and log labels |
| components/lock/pinChange.test.ts | 8 | Change-PIN steps |
| components/log-spend/spendDraft.test.ts | 20 | Log-spend form gate, helper, shortfall message, what reaches the ledger |
| components/onboarding/pocketSelection.test.ts | 19 | Onboarding's suggested-pockets step |
| components/override/overrideSteps.test.ts | 26 | Override flow: transfer, consent, PIN last (BR-05), cost preview |
| components/period-close/closeSummaryView.test.ts | 6 | Month-closed summary view |
| components/pocket/spendLines.test.ts | 16 | Pocket-detail spend rows |
| components/profile/profileMenu.test.ts | 7 | Profile's pages: nothing dropped, deletes last, NFR1 two taps (**uncommitted**) |
| components/profile/profileWords.test.ts | 8 | Rollover policy sentences, payday line, goal progress line |
| components/receipt/receiptDraft.test.ts | 12 | Receipt reply parsing; manual mode below 0.80 (FR4) |
| components/shop/productDetail.test.ts | 7 | Product detail view |
| components/shop/shopSearch.test.ts | 24 | Shop search: AI and local paths, cap, no match, Paying from (FR8), NFR9 |
| db/budget.test.ts | 29 | Student, onboarding stamp, clear phone, allowance, template, saveAllocation (BR-01, BR-09) |
| db/catalogue.test.ts | 17 | The bundled catalogue, catalogue search, offers |
| db/catalogueDrift.test.ts | 6 (1 skipped) | Bundled catalogue equals `supabase/seed_catalogue.sql`; live check opt-in |
| db/client.test.ts | 5 | Opening the database and the connection |
| db/deletion.test.ts | 5 | deleteTransaction, deletePurchaseHistory (FR15); dailySpendsInPeriod (FR13) |
| db/lists.test.ts | 16 | List CRUD; a list becomes a spend in one transaction |
| db/migrations.test.ts | 4 | Migrations on a handset that already has data |
| db/onboarding.test.ts | 12 | The single-transaction onboarding write |
| db/periodClose.test.ts | 18 | Period close: when it runs, where the money goes, the summary |
| db/pockets.test.ts | 19 | Allowance and pocket reads |
| db/preferences.test.ts | 4 | Onboarding answers, favourites, purchase affinity (FR14) |
| db/profile.test.ts | 17 | Allowance amount, template update, retire and restore, student, goals |
| db/schema.test.ts | 21 | Smoke test, spent_amount integrity (T-94…T-106), icon key, constraints |
| domain/dates.test.ts | 30 | First Friday, periods, days remaining |
| domain/models/pocketCatalogue.test.ts | 13 | Suggested pockets from the questionnaire |
| domain/models/pocketTemplate.test.ts | 11 | Pocket template model and name rules |
| domain/money.test.ts | 35 | Money: construction, parsing, arithmetic, format |
| domain/rules/allocation.test.ts | 26 | BR-01 ceiling, BR-09 count, split evenly |
| domain/rules/calendar.test.ts | 14 | Calendar grid, markers, upcoming paydays |
| domain/rules/geo.test.ts | 9 | Haversine distance and formatting |
| domain/rules/nudges.test.ts | 12 | FR13 nudges |
| domain/rules/packSizeParser.test.ts | 44 | Pack sizes: units, decimals, multipacks |
| domain/rules/periodClose.test.ts | 23 | Rollover policies, the record, next period, idempotency |
| domain/rules/pocketCalculations.test.ts | 27 | Remaining, FR-05 thresholds, the FR5 isolation rule, the period total |
| domain/rules/productIdentity.test.ts | 7 | Canonical product key, search text |
| domain/rules/productSearch.test.ts | 36 | Synonyms, text, fuzzy, merge, filters, offers |
| domain/rules/recommendation.test.ts | 27 | Ranking: unit price dominates, FR-09, budget fit, distance, history, determinism |
| domain/rules/shoppingList.test.ts | 6 | List totals and the list against its pocket |
| domain/rules/shopReason.test.ts | 12 | The reason line under a result |
| domain/rules/spendAuthorisation.test.ts | 16 | Permitted, consent (FR5), transfer (FR3) |
| domain/rules/spendPreview.test.ts | 14 | A spend's cost to the rest of the month |
| domain/rules/velocity.test.ts | 15 | Per day until payday, burn rate, shortfall |
| lib/pinAttempts.test.ts | 1 | Five-wrong-PINs warning (NFR4) |
| lib/pinHash.test.ts | 5 | PIN hashing (NFR4) |
| lib/searchEnrich.test.ts | 11 | Search enrichment and its local fallback |
| lib/secureSessionStorage.test.ts | 8 | The chunked SecureStore session |
| lib/welfareCode.test.ts | 3 | Welfare codes (FR10) |
| sync/networkPolicy.test.ts | 4 | Wi-Fi first (NFR6 / BR-06) |
| sync/pull.test.ts | 15 | First-sync hold, bring back, restore before onboarding |
| sync/push.test.ts | 11 | Outbox push: FK order, conflicts, partial refusal, deletes, other students' rows |
| sync/syncWords.test.ts | 15 | Sync pill and sentence |
| theme/motion/plans.test.ts | 36 | The motion behaviours and their reduced variants |
| theme/tokens/tokens.test.ts | 25 | Tokens trace to `docs/DESIGN_SYSTEM.md` |

**Not covered by any test:** the three Edge Functions (`supabase/functions/*`, Deno), the React screens and components, and the SQL RLS policies and RPCs.

---

## 5. NFR evidence

**What `docs/NFR_MEASUREMENTS.md` holds**

- **Targets** (deck, NFR2): search < 500 ms and local reads < 300 ms, judged by the p95, strictly under. Nothing else has a target.
- **Method:** cold start, migration, onboarding write, allocation save, local search, local reads, AI search; median and p95 by nearest rank.
- **Real figures — development machine only** (28 Sep 2026, Intel i5-1155G7, Node 22.17, in-memory `node:sqlite`; the doc calls these "a floor, not evidence"):

| Measure | Median | p95 | NFR2 verdict |
| --- | --- | --- | --- |
| Migration, fresh install | 3.8–4.2 ms | 5.7–6.5 ms | no target |
| Onboarding write | 1.5–1.8 ms | 7.6–8.3 ms | no target |
| Allocation save | 0.5 ms | 0.6–1.2 ms | no target |
| Local reads | 0.2–0.3 ms | 2.2–2.8 ms | under 300 ms |
| Search, local path | 0.5–0.6 ms | 2.6–2.7 ms | under 500 ms |
| Search, AI path (round trip only) | 749 ms | 999 ms (range 575–999, n 8) | **over 500 ms** — a documented known exceedance |
| At 100 000 products: search, local (8 queries) | 55–62 ms | 178–208 ms | under 500 ms |
| At 100 000 products: misspelt ("mielie meel") | 53–57 ms | 54–62 ms | under 500 ms |
| At 100 000 products: matching nothing ("xylophone") | 287–313 ms | 299–321 ms | under 500 ms |

- **Blank — no handset figures at all.** The handset tables (cold start, migration, onboarding, allocation, local reads, local search, AI search) and the handset 100 000-product table are empty: "Not yet measured."
- Cold start has not been measured anywhere.

**PIN hashing** (`src/lib/pinHash.ts`, `src/lib/pin.ts`)

- PBKDF2 with SHA-256 (`@noble/hashes` `pbkdf2Async(sha256, …)`).
- **10 000 iterations** (`PIN_ITERATIONS`).
- **16-byte salt** (`PIN_SALT_BYTES`) from `expo-crypto` `getRandomBytes`.
- 32-byte derived key.
- Stored as `pbkdf2-sha256$<iterations>$<salt hex>$<key hex>`.
- Old unsalted SHA-256 hashes still verify, and a hash with fewer iterations than current is replaced on the next right PIN.
- Five wrong PINs in a row sign the student out (`lib/pinAttempts.ts`).

**Encrypted at rest — exactly.** The app's own code encrypts nothing: there is no cipher call anywhere in `src/`.

- **In `expo-secure-store`** (iOS Keychain; on Android, Keystore-backed storage, per `lib/secureSessionStorage.ts`):
  - the Supabase session, chunked (`lib/secureSessionStorage.ts`);
  - the welfare request codes (`lib/welfareCodes.ts`).

  The platform module does that encryption, not app code.
- **Plain files in the app sandbox**, protected only by the operating system's file-based encryption, which unlocks with the device lock screen:
  - the SQLite file `deep-pockets.db`, which holds all budget data and `pin_hash` (a hash, not encryption);
  - the `expo-sqlite/kv-store` (PIN-attempt count, last sync time, cold-start samples, theme and motion preferences);
  - the avatar photo, in the document directory.
- No SQLCipher: it needs a development build (`docs/SECURITY.md`).
- `docs/SECURITY.md`'s agreed NFR4 text mentions "AES-256 on current iOS and Android". That describes the **OS's** file encryption, not anything this code does. Don't present AES-256 as an app feature.
- **In transit:** HTTPS to Supabase. `docs/SECURITY.md` says TLS 1.3 was negotiated in a probe on 2026-09-28. That probe is not reproducible from the repo — **UNVERIFIED** here.

---

## 6. Mobile-platform features

| Feature | Implemented? | Where | Works in Expo Go? |
| --- | --- | --- | --- |
| Camera / receipt scan | **Yes**, with `expo-image-picker` (camera or library) and `expo-image-manipulator` (long edge 1 600 px, JPEG 0.7), then the `receipt-read` Edge Function. **`expo-camera` is a dependency but nothing imports it.** | `lib/receiptPhoto.ts`, `lib/receiptRead.ts`, `app/receipt.tsx`, `components/receipt/receiptDraft.ts` | The picker and manipulator are standard SDK modules. A handset run of the receipt flow is **UNVERIFIED** (no record in the repo). |
| Haptics | **Yes** — one light haptic on every press that lands, kept under reduced motion. No success or error pulses, no Vibration switch. | `theme/motion/haptic.ts` (the only importer of `expo-haptics`) | **Yes, confirmed on the handset:** commit `fae4f79` says the probe "loaded and buzzed on the handset in Expo Go". |
| PIN | **Yes** — lock on cold start, override, Change PIN, Delete account, five-wrong lockout | `lib/pin.ts`, `lib/pinHash.ts`, `lib/pinAttempts.ts`, `components/lock/AppLock.tsx`, `app/change-pin.tsx` | Pure JS (`@noble/hashes`, `expo-crypto`). A handset run is **UNVERIFIED** in the repo. |
| Biometrics | **Yes** — optional; the phone's own passcode is refused as a fallback; never used for overrides (BR-05) | `lib/biometrics.ts`, `components/onboarding/PinStep.tsx`, `app/this-phone.tsx` | Android fingerprint is supported in Expo Go. The v57 docs say "FaceID authentication for iOS is not supported in Expo Go". A handset run is **UNVERIFIED** in the repo. |
| Offline-first | **Yes** — local SQLite is the truth; the outbox pushes later | `db/*`, `db/syncOutbox.ts`, `sync/push.ts`, `sync/pull.ts`, `sync/SyncProvider.tsx` | `expo-sqlite` runs in Expo Go. An airplane-mode handset run is **UNVERIFIED** in the repo. |
| Local notifications | **No** — built and removed on 2026-09-28 | Removed in commit `ea93f7f`; code in history at `d514c94`; `docs/DESIGN_SYSTEM.md` §7.32 | **No:** `expo-notifications` throws on import in Expo Go on Android (handset, recorded in commit `ea93f7f`). Needs a development build. |
| Wi-Fi-first sync | **Yes** — on mobile data the push waits for Wi-Fi. Override once with Sync now, or always with "Also sync on mobile data". Unknown connection types sync. | `sync/networkPolicy.ts`, `sync/SyncProvider.tsx` (`expo-network`), `app/this-phone.tsx` | `expo-network` is imported at the app root. A handset test of the Wi-Fi and mobile-data switch is **UNVERIFIED** in the repo. |

---

## 7. AI

**Groq is used in two places, both through Supabase Edge Functions.** The key is `GROQ_API_KEY` in Supabase secrets and is never in the bundle.

| Function | What for | Model (in code) | Timeouts | Local fallback |
| --- | --- | --- | --- | --- |
| `search-enrich` | Widens a Shop query into better terms, categories and a note; validated with a JSON schema | `openai/gpt-oss-20b` (temperature 0.2, `json_schema` response format) | The function gives up on Groq at 3 s; the client waits 4 s | `localEnrichment` (`lib/searchEnrich.ts`): the local synonym expansion (`expandQuery`), used on timeout, offline, function error or an invalid reply. The client never throws. |
| `receipt-read` | Reads a receipt photo into merchant, date, lines, total and confidence | `qwen/qwen3.8-27b` (temperature 0) | The function gives up on Groq at 25 s; the client at 30 s | The manual form (FR4): shown with every line open when confidence < 0.80 or the lines don't add up to the total; any failure offers "Log it by hand" |

Whether these model IDs are still served by Groq today is **UNVERIFIED**; the code comments say they were checked on 2026-09-28. Whether the functions are deployed is **UNVERIFIED**.

**What is not AI**

- **Ranking** (`domain/rules/recommendation.ts`) is deterministic, with no model call: unit price 0.50, budget fit 0.25, distance 0.15, history and favourites 0.10, then sponsored × 0.55.
- **Search** (`domain/rules/productSearch.ts`, `db/catalogue.ts`) is three local passes:
  - text: a SQL `LIKE` over `search_text` locally (the server has a tsvector index);
  - trigram fuzzy matching;
  - category.
- **FR7 vector search: not built.** `productSearch.ts`: "There are no vector embeddings here — they were scoped out and the `embedding` column was dropped in revision 2 of the schema."
- **FR8 log-logistic: not built.** Budget fit (`scoreBudget`) is **piecewise linear**:
  - if the item fits, the score is `1 − price ÷ remaining`;
  - if it is over the pocket, the score tapers linearly from 0.3 to 0 by 20 % over (`budgetOvershootTolerance = 0.2`).

---

## 8. Demo numbers

**There is no demo student seed.** The app starts at sign-in and onboarding, and every pocket, allowance and spend is whatever the presenter types. The only seeded data is the **catalogue**, shipped as a local migration: **6 shops, 75 products, 334 prices, 3 of them sponsored** (counted from a fresh database built with all migrations).

| Figure | Value | How to reproduce |
| --- | --- | --- |
| Hero "Remaining" and "Per day" | **UNVERIFIED** — no seed; they depend on the allowance and spends entered. Formula: Remaining is the sum of every pocket's allocated + carried in − spent. Per day is `floor(remaining ÷ days left)` (`perDayUntilPayday`, `domain/rules/velocity.ts`). Home's hero shows the two views a tap apart (commit `e5fc482`). | Onboard with an amount, then read the Home hero |
| Days to payday | Days left counts **today through the period's last day**. The current period is 4 Sep – 1 Oct 2026, and the next is **2 Oct – 5 Nov 2026** (payday is the first Friday: 2 Oct, then 6 Nov). Computed with `currentPeriodFor` and `daysRemainingIn`: **2** on 30 Sep, **35** on 2 Oct, **22** on 15 Oct, **7** on 30 Oct. The presentation date is not in the repo. | Home hero on the day |
| Top unit-price result, "mielie meal" | **Maize Meal 10kg, Boxer Superstores CBD — R119,99, R12,00 /kg**, reason line "Cheapest per kg within 2,4 km". Next: the 10kg at Shoprite Berea (R124,99, R12,50 /kg), then the 5kg at Boxer (R63,99, R12,80 /kg). | Shop → empty state → **Search mielie meal** (`EXAMPLE_QUERY`, `app/(tabs)/shop.tsx`). Computed here with `runShopSearch`, the local enrichment (terms `mielie`, `meal`, `maize`, `mealie`) and **no Paying-from pocket**. In the app, Shop ranks against the first essential pocket by default, which can move rows if that pocket holds less than the price. The AI-enriched ordering is **UNVERIFIED**. |
| FR5 lock trigger | Every non-essential pocket locks while **any essential pocket has strictly less than a tenth (`PocketThresholds.warning = 0.1`) of what it started the month with** (allocated + carried in). Spent out and over count; unfunded does not. The lock is derived, so it lifts by itself. | Allocate to an essential pocket, then log spends from it until under 10 % is left. Home's alert reads "Your non-essential pocket is locked" (or "N non-essential pockets are locked"), Log spend marks those pockets "Locked", and a spend from one opens the consent override. Tests: `pocketCalculations.test.ts` "the isolation rule (FR5, as the deck states it)" |

The spec's worked example in `docs/BUILD_PROMPT.md` §3.5 ("R95,00 a day for 12 days", R1 140,00 on 20 September) is a spec example. It is not seeded, and no test asserts it.

---

## 9. Known limits (in scope, unfinished or not verified on a handset)

**Not built**

- FR7 vector search.
- FR8's log-logistic curve.
- FR11 shared ledger (server tables only).
- Local notifications (removed; they need a development build).
- `docs/BUILD_PROMPT.md` §12:
  - spend toast with Undo;
  - backdated spends;
  - repeat a recent spend;
  - account creation and password recovery;
  - reorder pockets;
  - the haptics Vibration switch and success/error pulses (only the press haptic exists).
- A goal's target date is not collected (no date picker in the design system, §7.21).
- Product images are an open question (`docs/DESIGN_SYSTEM.md` §9).

**Built, but partial**

- FR10: office contact details read "PENDING VERIFICATION"; requests are handled by hand, with no routing.
- `search_query_log` is never written.
- `allowance.disbursed_on` and `pocket_rollover.was_user_override` are dropped on push, because the server has no columns for them.

**Not measured or verified on a handset**

- **Every handset NFR figure:** cold start, reads, search, AI search, and the 100 000-product run.
- The receipt scan end to end.
- Biometrics.
- Airplane-mode offline use.
- The Wi-Fi-first switch.
- The PIN-check time that should set `PIN_ITERATIONS`.
- **The setting-row fix** (uncommitted). No bundle ran. Measured instead with Archivo's own glyph widths at 360dp, assuming text scales linearly with the phone's font-size setting:
  - labels are never cut at 1.0, 1.15 or 1.3;
  - values still ellipsize after two lines on "Favourite shops and aisles" and "Delete purchase history" at 1.0; also on "Measure performance" at 1.15; also on "Student support" and "Delete account" at 1.3;
  - at 1.5, the "Favourite shops and aisles" and "Delete purchase history" labels wrap to two lines and their values are squeezed out; at 2.0, so is "Measure performance".

Face ID cannot be tested in Expo Go at all.

**Known exceedance.** The AI search path is over NFR2's 500 ms: 749 ms median and 999 ms p95 on the desk.

**Not provable from the repo**

- Whether the Edge Functions are deployed and the Groq model IDs are live.
- How the live Supabase schema was built (`schema_v4.sql` overlaps its migrations).
- The live catalogue drift check (`LIVE_DRIFT=1`, not run).
- The latest CI result.
- The TLS 1.3 probe.

**Not what testers have yet**

- As of the last push from this clone, `origin/main` is `477989f`. **11 local commits are not on it**, among them the two-view hero (`e5fc482`), the tab island with "+ Spend" (`b3afbc8`), the spend preview (`8a6f63c`), days to payday counting today (`740ef32`) and haptics (`fae4f79`).
- The Profile collapse and the setting-row fix are uncommitted.
- Anything demoed through EAS Update to Expo Go appears only after a push and a green CI run.

**Things Expo Go cannot do** (`docs/SECURITY.md`): an encrypted database file (SQLCipher), certificate pinning, refusing TLS 1.2, and a PIN that resists an offline attack.

**Unused dependency:** `expo-camera` is in `package.json` and nothing imports it.
