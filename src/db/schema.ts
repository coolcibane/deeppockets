/**
 * The local SQLite schema.
 *
 * Offline-first (NFR3): every table a student touches while using the app is
 * here, so the app works on a handset with no signal and syncs later.
 * `supabase/schema_v4.sql` is the authoritative definition and this file
 * mirrors it — column for column, name for name, constraint for constraint.
 * Where the two differ the difference is deliberate and is noted on the
 * column, and every such case is listed under "Local-only columns" below.
 *
 * # What is deliberately *not* here
 *
 * - Nothing of the catalogue is missing. `product`, `product_price` and
 *   `retailer` *are* here, as read-only reference data that ships in
 *   migration 0002 and the catalogue migrations after it,
 *   and Shop searches them on the phone. The only network call search makes is
 *   the `search-enrich` Edge Function, which widens the query and is allowed
 *   to fail. See the catalogue section below.
 * - `welfare_service`, `welfare_request` — never cached on device, by design
 *   (BR-03). A student's welfare request is the most sensitive row in the
 *   system and a lost phone must not carry it. All the phone keeps is each
 *   request's code, in the keychain (`lib/welfareCodes.ts`), and the server's
 *   table has no user column at all (FR10, 2026-09-28).
 * - `shared_ledger*` — inherently multi-user, so there is no single-device
 *   copy that is correct.
 * - `search_query_log` — server-side, and nothing writes it yet.
 *   (`user_preference` is here since FR14: favourites and onboarding's
 *   answers, synced.)
 *
 * # Local-only columns
 *
 * Four columns exist here and have no counterpart in `schema_v4.sql`, and one
 * table: `sync_deletion`, the push's record of deletes (see it below).
 *
 * `app_user.pin_hash` and `app_user.biometric_enabled` are local-only *on
 * purpose*, and must stay that way. They are the device unlock, not the
 * account: identity itself lives in `auth.users` and is what the server
 * authenticates against. The PIN exists so a student can open the app on a
 * handset with no signal, so it has to be verifiable offline, which means it
 * has to be on the handset. Uploading it would take a credential that today
 * can only be used by someone holding the phone and give it a second, remotely
 * reachable home — a strictly worse position for no feature in return (NFR4,
 * NFR6). `biometric_enabled` follows it: which sensor a particular handset
 * offers is a property of that handset, and it is meaningless on the next one.
 * Neither is ever written to an outbox.
 *
 * `sync_status` and `updated_at` are the machinery of syncing and so cannot
 * themselves be synced — see `syncColumns`.
 *
 * `allowance.disbursed_on` and `pocket_rollover.was_user_override` are a
 * different case: they are real data the server has nowhere to put, so they
 * are dropped on push. Either the server grows the two columns or the app
 * stops collecting them; until that is decided they are local.
 *
 * # Type mapping
 *
 * | Postgres      | here                                            |
 * |---------------|-------------------------------------------------|
 * | `uuid`        | `text`, generated with expo-crypto `randomUUID` |
 * | `timestamptz` | `integer`, Unix milliseconds                     |
 * | `date`        | `text`, ISO `YYYY-MM-DD`                         |
 * | `bigint` cents| `integer` (exact to 2^53, far past any bursary)  |
 * | `boolean`     | `integer` 0/1                                    |
 * | `numeric`     | `real`                                           |
 *
 * Every instant in this file is Unix milliseconds and every calendar date is
 * an ISO string. The two are never mixed: a column is one or the other, and
 * `conversions.ts` holds the only functions that build either.
 *
 * Generated columns (`search_vector`), the `product_unit_price` view and the
 * Postgres triggers do not port. What the triggers did is done in TypeScript —
 * see `recomputeSpentAmount` in `ledger.ts`, which is the only writer of
 * `budget_pocket.spent_amount`.
 */

import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
import {
  AllowanceSource,
  EntryMethod,
  PackUnit,
  PayoutStatus,
  PreferenceType,
  RetailerType,
  RolloverAction,
  RolloverPolicy,
  SyncStatus,
} from '../domain/models/enums';
import { DEFAULT_POCKET_ICON_KEY } from '../domain/models/pocketTemplate';

/**
 * A `CHECK (col IN (...))` built from the enum rather than from a hand-typed
 * list, so the constraint and the wire values cannot drift apart. `enums.ts`
 * is the single source of both.
 */
function inEnum(column: string, values: readonly string[]) {
  const list = values.map((v) => `'${v}'`).join(',');
  return sql.raw(`${column} IN (${list})`);
}

/**
 * The two columns every local table carries that Postgres does not.
 *
 * `sync_status` is what the outbox walks to find work. `updated_at` is the
 * local clock reading used for conflict detection — last-writer-wins needs
 * something to compare, and the server's timestamp is not available offline.
 *
 * `transaction_record` is the exception: it carries `sync_status` in the
 * server schema already, so it is declared there rather than added here.
 */
const syncColumns = {
  syncStatus: text('sync_status').notNull().default(SyncStatus.pending),
  updatedAt: integer('updated_at').notNull(),
};

const syncStatusValues = Object.values(SyncStatus);

/** `app_user`. NFR4: the PIN is stored as a hash, never as a PIN. */
export const appUser = sqliteTable(
  'app_user',
  {
    userId: text('user_id').primaryKey(),
    displayName: text('display_name').notNull(),

    /** NFR4. Never plaintext, and never leaves the device — see the header. */
    pinHash: text('pin_hash').notNull(),

    /** Local-only. A property of this handset, not of the account. */
    biometricEnabled: integer('biometric_enabled', { mode: 'boolean' })
      .notNull()
      .default(false),

    /**
     * When onboarding finished, null until it does. A timestamp rather than a
     * flag because that is what the server stores; "is it complete" is
     * `onboardedAt !== null`.
     */
    onboardedAt: integer('onboarded_at'),

    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  () => [
    check(
      'app_user_display_name_length',
      sql`length(display_name) BETWEEN 1 AND 60`
    ),
    check('app_user_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `allowance`. FR-02.
 *
 * A period runs from the first Friday of the month to the day before the next
 * first Friday, so it is 28 to 35 days long. `period_start` is computed by the
 * application and stored, so a late disbursement can be corrected without the
 * arithmetic being re-run.
 */
export const allowance = sqliteTable(
  'allowance',
  {
    allowanceId: text('allowance_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => appUser.userId, { onDelete: 'cascade' }),

    /** Cents, strictly positive. `bigint` in Postgres. */
    amountCents: integer('amount_cents').notNull(),

    /** ISO date. The first Friday. */
    periodStart: text('period_start').notNull(),
    /** ISO date. The day before the next first Friday. */
    periodEnd: text('period_end').notNull(),

    payoutStatus: text('payout_status').notNull().default(PayoutStatus.active),
    source: text('source').notNull().default(AllowanceSource.manual),

    /**
     * Set when rollover has been applied. This is the idempotency guard for
     * the period close: it is written inside the same transaction as the
     * rollover rows, so a second close sees it and does nothing.
     */
    isClosed: integer('is_closed', { mode: 'boolean' }).notNull().default(false),
    closedAt: integer('closed_at'),
    createdAt: integer('created_at').notNull(),

    /** Local-only. ISO date the money actually arrived, null until it does. */
    disbursedOn: text('disbursed_on'),

    ...syncColumns,
  },
  (table) => [
    // One allowance per user per period. The second half of "a close runs once".
    uniqueIndex('idx_allowance_one_per_period').on(
      table.userId,
      table.periodStart
    ),
    index('idx_allowance_user_period').on(table.userId, table.periodStart),
    check('allowance_amount_positive', sql`amount_cents > 0`),
    check('allowance_period_ordered', sql`period_end > period_start`),
    check(
      'allowance_payout_status',
      inEnum('payout_status', Object.values(PayoutStatus))
    ),
    check('allowance_source', inEnum('source', Object.values(AllowanceSource))),
    check('allowance_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `user_pocket_template`. The student's actual pocket configuration.
 *
 * Templates live at user level, not allowance level, so a pocket keeps its
 * identity, colour and history across months. Each new period instantiates one
 * `budget_pocket` row per active template.
 *
 * BR-09 — between 3 and 10 active templates — is enforced in
 * `domain/rules/allocation.ts`. SQLite cannot express a conditional row-count
 * constraint, and the rule needs to report *which* end was broken anyway.
 *
 * `is_essential` decides FR5's lock — while an essential pocket is under a
 * tenth, the non-essential ones are locked — and is user-settable, including
 * on pockets the student invented. There is no fixed list of essentials.
 *
 * A retired template is `is_active = 0`. There is no separate archive
 * timestamp: the server does not keep one, and a second way to say "retired"
 * is a second thing to disagree with the first.
 */
export const userPocketTemplate = sqliteTable(
  'user_pocket_template',
  {
    templateId: text('template_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => appUser.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    isEssential: integer('is_essential', { mode: 'boolean' })
      .notNull()
      .default(false),

    /** Index into the ten-hue category ramp. */
    colourIndex: integer('colour_index').notNull().default(0),

    /**
     * The pocket's glyph, as a key from the frozen identity contract
     * (docs/DESIGN_SYSTEM.md §7.14) rather than that contract's index, so a
     * renumbering cannot repoint a student's pockets. Not constrained to the
     * 28 names: the contract is append-only, and a check listing them would
     * need a migration every time one is added.
     */
    iconKey: text('icon_key').notNull().default(DEFAULT_POCKET_ICON_KEY),

    displayOrder: integer('display_order').notNull().default(0),

    /**
     * What happens to money left in this pocket when the period closes. The
     * student sets it; it is the default applied if they skip the review.
     */
    rolloverPolicy: text('rollover_policy')
      .notNull()
      .default(RolloverPolicy.carryOver),

    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),

    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    uniqueIndex('idx_template_user_name').on(table.userId, table.name),
    index('idx_template_user_active').on(
      table.userId,
      table.isActive,
      table.displayOrder
    ),
    check('template_name_length', sql`length(name) BETWEEN 1 AND 40`),
    check('template_icon_key_length', sql`length(icon_key) BETWEEN 1 AND 40`),
    check('template_colour_index_range', sql`colour_index BETWEEN 0 AND 9`),
    check(
      'template_rollover_policy',
      inEnum('rollover_policy', Object.values(RolloverPolicy))
    ),
    check('template_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `budget_pocket`. One row per active template per allowance period.
 *
 * BR-01 — `SUM(allocated_amount)` must not exceed
 * `allowance.amount_cents + SUM(carried_in_amount)` — is enforced in
 * `domain/rules/allocation.ts` rather than by constraint, because a screen has
 * to be able to say by how much the student is over before they commit.
 *
 * `spent_amount` is derived from `transaction_record`. Server-side a trigger
 * maintains it; there are no triggers here, so `recomputeSpentAmount` in
 * `ledger.ts` does it, and it is the only thing that writes this column.
 *
 * `remaining` and the health state are not stored at all — they are derived at
 * read time in `domain/rules/pocketCalculations.ts`. Revision 1 of the schema
 * had an `alert_state` column and it was dropped precisely because a second
 * copy of a derived value drifts from the first.
 */
export const budgetPocket = sqliteTable(
  'budget_pocket',
  {
    pocketId: text('pocket_id').primaryKey(),
    allowanceId: text('allowance_id')
      .notNull()
      .references(() => allowance.allowanceId, { onDelete: 'cascade' }),

    /**
     * Cascades, matching the server. Deleting a template takes its pockets and
     * their ledger lines with it, which is why the app retires a template
     * (`is_active = 0`) instead of deleting one.
     */
    templateId: text('template_id')
      .notNull()
      .references(() => userPocketTemplate.templateId, {
        onDelete: 'cascade',
      }),

    allocatedAmount: integer('allocated_amount').notNull().default(0),
    carriedInAmount: integer('carried_in_amount').notNull().default(0),

    /** Derived. Written only by `recomputeSpentAmount`. */
    spentAmount: integer('spent_amount').notNull().default(0),

    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    uniqueIndex('idx_pocket_allowance_template').on(
      table.allowanceId,
      table.templateId
    ),
    index('idx_pocket_allowance').on(table.allowanceId),
    index('idx_pocket_template').on(table.templateId),
    check('pocket_allocated_non_negative', sql`allocated_amount >= 0`),
    check('pocket_carried_in_non_negative', sql`carried_in_amount >= 0`),
    check('pocket_spent_non_negative', sql`spent_amount >= 0`),
    check('pocket_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `savings_goal`. FR-12, and the destination of a `SWEEP_TO_SAVINGS` rollover.
 */
export const savingsGoal = sqliteTable(
  'savings_goal',
  {
    goalId: text('goal_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => appUser.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    targetAmount: integer('target_amount').notNull(),
    savedAmount: integer('saved_amount').notNull().default(0),

    /**
     * Where a surplus goes when the student nominated no goal. At most one per
     * user — see the partial unique index below, which is what stops the sweep
     * destination being ambiguous.
     */
    isDefaultSweep: integer('is_default_sweep', { mode: 'boolean' })
      .notNull()
      .default(false),

    /**
     * A holding pot the app made on the student's behalf, not a goal they
     * set — `closePeriod` writes one when a retired pocket still holds money
     * and there is nowhere to sweep it.
     *
     * Consumers must not render progress or completion state for a system
     * goal: no bar, no percentage, no "goal reached". `target_amount` is
     * `CHECK (> 0)`, so one has to state a target, and the only figure
     * available at creation is the amount swept in — which leaves
     * `saved_amount` equal to `target_amount` on day one. That is the
     * constraint showing through, not an achievement. Show the balance alone.
     */
    isSystem: integer('is_system', { mode: 'boolean' })
      .notNull()
      .default(false),

    /** ISO date. */
    targetDate: text('target_date'),

    /** When the goal was reached, null until it is. */
    achievedAt: integer('achieved_at'),

    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    index('idx_goal_user').on(table.userId),
    uniqueIndex('idx_goal_one_default_per_user')
      .on(table.userId)
      .where(sql`is_default_sweep`),
    check('goal_name_length', sql`length(name) BETWEEN 1 AND 60`),
    check('goal_target_positive', sql`target_amount > 0`),
    check('goal_saved_non_negative', sql`saved_amount >= 0`),
    check('goal_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `pocket_rollover`. What actually happened to each pocket at close.
 *
 * One row per pocket that had something to move. A pocket that ended the
 * period on nothing gets no row: `amount_cents > 0` server-side, and a row
 * recording that zero rand went nowhere is not a fact worth storing.
 *
 * `UNIQUE (from_pocket_id)` is the second half of the idempotency guarantee: a
 * close that somehow ran past `allowance.is_closed` still cannot write a
 * second row for the same pocket.
 */
export const pocketRollover = sqliteTable(
  'pocket_rollover',
  {
    rolloverId: text('rollover_id').primaryKey(),
    fromPocketId: text('from_pocket_id')
      .notNull()
      .references(() => budgetPocket.pocketId, { onDelete: 'cascade' }),

    /** The next period's pocket the surplus landed in, for a carry-over. */
    toPocketId: text('to_pocket_id').references(() => budgetPocket.pocketId, {
      onDelete: 'set null',
    }),

    /** Set when the action was `SWEEP_TO_SAVINGS`. */
    toGoalId: text('to_goal_id').references(() => savingsGoal.goalId, {
      onDelete: 'set null',
    }),

    /** Cents, strictly positive. A debt is not carried into next month. */
    amountCents: integer('amount_cents').notNull(),

    actionTaken: text('action_taken').notNull(),

    closedAt: integer('closed_at').notNull(),

    /** Local-only. True when the student changed the policy at the review. */
    wasUserOverride: integer('was_user_override', { mode: 'boolean' })
      .notNull()
      .default(false),

    ...syncColumns,
  },
  (table) => [
    uniqueIndex('idx_rollover_from').on(table.fromPocketId),
    index('idx_rollover_to').on(table.toPocketId),
    check('rollover_amount_positive', sql`amount_cents > 0`),
    check(
      'rollover_action_taken',
      inEnum('action_taken', Object.values(RolloverAction))
    ),
    // A carry-over needs a destination pocket; a sweep needs a goal; a reset
    // needs neither. Stops a row being written with nowhere for the money to
    // have gone.
    check(
      'rollover_destination_matches_action',
      sql`(action_taken = 'CARRY_OVER'       AND to_pocket_id IS NOT NULL AND to_goal_id IS NULL)
       OR (action_taken = 'SWEEP_TO_SAVINGS' AND to_goal_id   IS NOT NULL AND to_pocket_id IS NULL)
       OR (action_taken = 'RESET'            AND to_pocket_id IS NULL     AND to_goal_id IS NULL)`
    ),
    check(
      'rollover_distinct_pockets',
      sql`to_pocket_id IS NULL OR from_pocket_id <> to_pocket_id`
    ),
    check('rollover_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `transaction_record`. FR-04, BR-02.
 *
 * Written locally first, synced later. The primary key is a client-generated
 * UUID, which is what stops a retried sync creating a duplicate.
 *
 * The amount is strictly positive: a correction is a void plus a new row, not
 * a negative one, so the ledger stays a list of things that actually happened.
 *
 * There is no `user_id`. Ownership derives through pocket -> allowance -> user,
 * which is how the server's RLS policy reads it and removes the transitive
 * dependency. `overridesFor` in `ledger.ts` makes that join.
 */
export const transactionRecord = sqliteTable(
  'transaction_record',
  {
    transactionId: text('transaction_id').primaryKey(),

    /** Cascades, matching the server. BR-02: exactly one pocket, never null. */
    pocketId: text('pocket_id')
      .notNull()
      .references(() => budgetPocket.pocketId, { onDelete: 'cascade' }),

    /**
     * What was bought, when the line came from a catalogue hit: the bundled
     * catalogue's own ids (`prd-…`, `ret-…`), which are local tables. Not a
     * foreign key, so that a later catalogue migration that replaces rows is
     * not refused because an old spend names one, and the spend keeps its
     * record either way. They stay on the phone: the server's catalogue keys
     * are uuids, so the push sends these as null (`syncOutbox.ts`), and
     * *Delete purchase history* clears them (FR15).
     */
    productId: text('product_id'),
    retailerId: text('retailer_id'),

    /** Cents, strictly positive. */
    amountCents: integer('amount_cents').notNull(),

    description: text('description'),
    occurredAt: integer('occurred_at').notNull(),
    entryMethod: text('entry_method').notNull().default(EntryMethod.manual),

    /** FR-04. Below 0.80 the app must have shown the manual fallback form. */
    ocrConfidence: real('ocr_confidence'),

    /**
     * BR-05. Set when the spend went through the two-step override: a
     * transfer for a spend past what its pocket held (FR3), or consent to
     * spend from a non-essential pocket FR5 had locked. Surfaced back to the
     * student on the pocket's lines and in the monthly review.
     */
    wasOverride: integer('was_override', { mode: 'boolean' })
      .notNull()
      .default(false),

    /** Required whenever `was_override` is set — see the check below. */
    overrideReason: text('override_reason'),

    /**
     * Soft delete. A voided line stays in the ledger so that the recomputation
     * of `spent_amount` stays auditable. A voided row contributes zero.
     */
    voidedAt: integer('voided_at'),

    /**
     * Already present in the server schema, so not added by `syncColumns`.
     * Defaults to `PENDING` rather than the server's `SYNCED`: a row born here
     * owes the server a write, and a row born there does not.
     */
    syncStatus: text('sync_status').notNull().default(SyncStatus.pending),

    /** NFR8 collision detection. */
    updatedAt: integer('updated_at').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [
    index('idx_transaction_pocket_occurred').on(
      table.pocketId,
      table.occurredAt
    ),
    index('idx_transaction_product').on(table.productId),
    // The outbox reads this. Partial indexes are not worth the complexity at
    // the row counts one student generates.
    index('idx_transaction_sync').on(table.syncStatus),
    check('transaction_amount_positive', sql`amount_cents > 0`),
    check(
      'transaction_description_length',
      sql`description IS NULL OR length(description) <= 120`
    ),
    check(
      'transaction_ocr_confidence_range',
      sql`ocr_confidence IS NULL OR (ocr_confidence BETWEEN 0 AND 1)`
    ),
    check(
      'transaction_entry_method',
      inEnum('entry_method', Object.values(EntryMethod))
    ),
    // BR-05: an override without a stated reason is not reviewable.
    check(
      'transaction_override_reason_required',
      sql`was_override = 0 OR override_reason IS NOT NULL`
    ),
    // FR-04: an OCR line has to carry the confidence it was read at.
    check(
      'transaction_ocr_confidence_present_for_ocr',
      sql`entry_method <> 'OCR' OR ocr_confidence IS NOT NULL`
    ),
    check('transaction_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `shopping_list`. A list of things to buy, run against one pocket.
 *
 * Added 2026-09-28, here and in `supabase/migrations/20260928100000_shopping_lists.sql`
 * together; `schema_v4.sql` had no list tables at all.
 *
 * Linked to a template, not to a `budget_pocket`, for the reason Pocket
 * detail is keyed by template: a list outlives the month it was started in,
 * and next month's Groceries is a different pocket row with the same template.
 * The total is always run against the template's pocket in the *current*
 * period.
 *
 * A list is done when its shop has been logged as a spend: `logged_at` and the
 * transaction it became. Set null if that line is ever deleted rather than
 * voided, so the list survives it — `transaction_record` rows are voided, not
 * deleted, so in practice it stays.
 */
export const shoppingList = sqliteTable(
  'shopping_list',
  {
    listId: text('list_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => appUser.userId, { onDelete: 'cascade' }),
    templateId: text('template_id')
      .notNull()
      .references(() => userPocketTemplate.templateId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    loggedTransactionId: text('logged_transaction_id').references(
      () => transactionRecord.transactionId,
      { onDelete: 'set null' }
    ),
    loggedAt: integer('logged_at'),
    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    index('idx_list_user').on(table.userId, table.loggedAt),
    check('list_name_length', sql`length(name) BETWEEN 1 AND 60`),
    check('list_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `shopping_list_item`. One line on a list.
 *
 * `product_id` and `retailer_id` are the local catalogue's ids when the line
 * came from Shop, and null when the student typed it. Not foreign keys, for
 * the reason `transaction_record.product_id` is not: the catalogue is reference
 * data that a later migration replaces, and a list must not break when it does.
 *
 * `price_cents` is the shelf price each, as seen when the line was added — a
 * list is a plan, and the plan was made at that price. Null for a typed line
 * with no price given; the list says how many lines have none rather than
 * pretending they are free.
 *
 * `checked_at` is "in the trolley" (§7.16). A checked line still counts
 * towards the total.
 */
export const shoppingListItem = sqliteTable(
  'shopping_list_item',
  {
    itemId: text('item_id').primaryKey(),
    listId: text('list_id')
      .notNull()
      .references(() => shoppingList.listId, { onDelete: 'cascade' }),
    productId: text('product_id'),
    retailerId: text('retailer_id'),
    name: text('name').notNull(),
    quantity: integer('quantity').notNull().default(1),
    priceCents: integer('price_cents'),
    checkedAt: integer('checked_at'),
    position: integer('position').notNull().default(0),
    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    index('idx_list_item_list').on(table.listId, table.position),
    check('list_item_name_length', sql`length(name) BETWEEN 1 AND 120`),
    check('list_item_quantity_positive', sql`quantity > 0`),
    check('list_item_price_positive', sql`price_cents IS NULL OR price_cents > 0`),
    check('list_item_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `user_preference` (FR14) — schema_v4's table, now written by the app.
 *
 * Three kinds of row today: a favourite shop (`STORE`, `pref_key` the bundled
 * catalogue's retailer id), a favourite aisle (`CATEGORY`, `pref_key` the
 * category name), and onboarding's answers (`QUESTIONNAIRE`, `pref_key` the
 * question id, `pref_value` the option id). Favourites feed `rankOffers`'
 * history term (a tenth of the score); the answers are kept, not re-read.
 * One row per student, type and key, as on the server. Un-favouriting deletes
 * the row and tells the server through `sync_deletion`.
 */
export const userPreference = sqliteTable(
  'user_preference',
  {
    preferenceId: text('preference_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => appUser.userId, { onDelete: 'cascade' }),
    prefType: text('pref_type').notNull(),
    prefKey: text('pref_key').notNull(),
    prefValue: text('pref_value').notNull(),
    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    uniqueIndex('idx_preference_unique_per_user').on(table.userId, table.prefType, table.prefKey),
    check('preference_type_known', inEnum('pref_type', Object.values(PreferenceType))),
    check('preference_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `sync_deletion`. Local-only: the rows this phone has deleted and the server
 * has not yet been told about.
 *
 * Every other table tells the push what to send by its own `sync_status`, but
 * a deleted row has no row left to carry one. So a delete that the server
 * should hear about — a list, a list line, a goal — writes one of these in the
 * same transaction, and the push sends the DELETE and removes it.
 *
 * Not written by "Clear this phone": that is this phone starting over,
 * and says nothing about what the account should keep.
 */
export const syncDeletion = sqliteTable(
  'sync_deletion',
  {
    tableName: text('table_name').notNull(),
    rowId: text('row_id').notNull(),
    /** Whose row it was, so a second student on the same phone never pushes it. */
    userId: text('user_id').notNull(),
    deletedAt: integer('deleted_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.tableName, table.rowId] })]
);

/**
 * The retail catalogue — `retailer`, `product`, `product_price`.
 *
 * Section 4 of `schema_v4.sql`, ported to SQLite and, unlike every other table
 * here, **read-only reference data**. Nothing on the handset writes it. It
 * arrives whole in the migration that creates it and is replaced by the next
 * migration that ships a newer one.
 *
 * # Why it ships rather than syncs
 *
 * Shop has to work on res wifi that is not there. A catalogue fetched on first
 * search is a search that fails on the day the student most needs it, and a
 * price comparison is exactly the thing worth having offline — the whole point
 * is to know before you walk to the shop. So the rows are in the bundle, the
 * search is local SQLite, and the only network call Shop makes is the Edge
 * Function that expands the query, which is allowed to fail.
 *
 * # What did not port
 *
 * `search_vector` is a Postgres `tsvector` and has no SQLite counterpart, so
 * `search_text` holds what `productIdentity.buildSearchText` produces and the
 * fuzzy pass in `productSearch.ts` scores against it. `canonical_key` is new
 * here and is `canonicalProductKey` of the name: it is what stops the same
 * item arriving twice under two retailers' spellings, and it is unique for
 * exactly that reason.
 *
 * No sync columns: reference data has no local edits to push, so there is
 * nothing for the outbox to walk.
 *
 * `product_price` carries `is_sponsored` (FR9, added 2026-09-28 on both
 * sides) but no `in_stock`, because `schema_v4.sql` has no stock data.
 * `ProductOffer` has both, so the read path supplies the only honest value a
 * catalogue without stock can: everything in stock. Shop offers no in-stock
 * filter for the same reason — a filter over data that does not exist would
 * be a fake one.
 */

const retailerTypeValues = Object.values(RetailerType);
const packUnitValues = Object.values(PackUnit);

/** `retailer`. Shops near the DUT Durban campuses. */
export const retailer = sqliteTable(
  'retailer',
  {
    retailerId: text('retailer_id').primaryKey(),
    name: text('name').notNull().unique(),
    retailerType: text('retailer_type').notNull().default(RetailerType.chain),
    latitude: real('latitude').notNull(),
    longitude: real('longitude').notNull(),
    /** e.g. 'Berea Centre, ~1.2km from Steve Biko campus'. */
    campusNote: text('campus_note'),
  },
  () => [check('retailer_type_known', inEnum('retailer_type', retailerTypeValues))]
);

/** `product`. One physical item, whatever a retailer calls it. */
export const product = sqliteTable(
  'product',
  {
    productId: text('product_id').primaryKey(),
    name: text('name').notNull(),
    brand: text('brand'),
    category: text('category').notNull(),

    /**
     * In the pack unit's base unit — a 700g loaf is 0.700 KG. Null when the
     * size could not be read, which excludes the item from unit-price ranking
     * rather than guessing at it.
     */
    packSize: real('pack_size'),
    packUnit: text('pack_unit'),

    /** `buildSearchText`: lowercased name, brand and category. */
    searchText: text('search_text').notNull(),

    /** `canonicalProductKey`: same words, any order, either decimal. */
    canonicalKey: text('canonical_key').notNull(),
  },
  (table) => [
    index('idx_product_category').on(table.category),
    uniqueIndex('idx_product_canonical').on(table.canonicalKey),
    check('product_pack_unit_known', sql`pack_unit IS NULL OR ${inEnum('pack_unit', packUnitValues)}`),
    check('product_pack_size_positive', sql`pack_size IS NULL OR pack_size > 0`),
    // Either both size fields are present or neither is — schema_v4's
    // `product_pack_size_complete`, which is what keeps a size without a unit
    // out of the unit-price ranking.
    check(
      'product_pack_size_complete',
      sql`(pack_size IS NULL AND pack_unit IS NULL) OR (pack_size IS NOT NULL AND pack_unit IS NOT NULL)`
    ),
  ]
);

/**
 * `product_price`. One retailer's current price for one product.
 *
 * Split out of `product` for the reason revision 2 of the schema gave: the
 * comparison feature needs many prices for one item, and a price on the
 * product row can only ever hold one.
 */
export const productPrice = sqliteTable(
  'product_price',
  {
    priceId: text('price_id').primaryKey(),
    productId: text('product_id')
      .notNull()
      .references(() => product.productId, { onDelete: 'cascade' }),
    retailerId: text('retailer_id')
      .notNull()
      .references(() => retailer.retailerId, { onDelete: 'cascade' }),
    priceCents: integer('price_cents').notNull(),
    observedAt: integer('observed_at').notNull(),
    isCurrent: integer('is_current', { mode: 'boolean' }).notNull().default(true),
    /**
     * FR9. A paid placement, which `rankOffers` demotes (×0.55, last) and the
     * row labels "Sponsored". Per offer, not per product: a retailer pays for
     * its own shelf. The three set in migration 0005 are demo data.
     */
    isSponsored: integer('is_sponsored', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [
    index('idx_price_product').on(table.productId),
    // schema_v4's `price_one_current_per_pair`: a product cannot have two
    // current prices at one shop, or the cheapest-per-unit answer depends on
    // which row a query happened to read first.
    uniqueIndex('idx_price_one_current_per_pair')
      .on(table.productId, table.retailerId)
      .where(sql`is_current`),
    check('price_positive', sql`price_cents > 0`),
  ]
);

/** Every table, for `drizzle(client, { schema })`. */
export const schema = {
  appUser,
  allowance,
  userPocketTemplate,
  budgetPocket,
  savingsGoal,
  pocketRollover,
  transactionRecord,
  shoppingList,
  shoppingListItem,
  syncDeletion,
  retailer,
  product,
  productPrice,
};

export type AppUserRow = typeof appUser.$inferSelect;
export type AllowanceRow = typeof allowance.$inferSelect;
export type PocketTemplateRow = typeof userPocketTemplate.$inferSelect;
export type BudgetPocketRow = typeof budgetPocket.$inferSelect;
export type SavingsGoalRow = typeof savingsGoal.$inferSelect;
export type PocketRolloverRow = typeof pocketRollover.$inferSelect;
export type TransactionRow = typeof transactionRecord.$inferSelect;
export type ShoppingListRow = typeof shoppingList.$inferSelect;
export type ShoppingListItemRow = typeof shoppingListItem.$inferSelect;
export type RetailerRow = typeof retailer.$inferSelect;
export type ProductRow = typeof product.$inferSelect;
export type ProductPriceRow = typeof productPrice.$inferSelect;
