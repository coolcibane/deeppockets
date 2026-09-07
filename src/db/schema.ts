/**
 * The local SQLite schema.
 *
 * Offline-first (NFR3): every table a student touches while using the app is
 * here, so the app works on a handset with no signal and syncs later. The
 * server's Postgres schema is the authoritative definition and this file
 * mirrors it; where the two differ, the difference is deliberate and is noted
 * on the column.
 *
 * # What is deliberately *not* here
 *
 * - `product`, `product_price`, `retailer` — the catalogue is too large to
 *   mirror onto a handset. Search hits the server, and the shopping half
 *   degrades gracefully without it.
 * - `welfare_service`, `welfare_request` — never cached on device, by design
 *   (BR-03). A student's welfare request is the most sensitive row in the
 *   system and a lost phone must not carry it.
 * - `shared_ledger*` — inherently multi-user, so there is no single-device
 *   copy that is correct.
 * - `user_preference`, `search_query_log` — server-side.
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
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
import {
  AllowanceSource,
  EntryMethod,
  PayoutStatus,
  RolloverAction,
  RolloverPolicy,
  SyncStatus,
} from '../domain/models/enums';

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
    /** NFR4. Never plaintext. */
    pinHash: text('pin_hash').notNull(),
    biometricEnabled: integer('biometric_enabled', { mode: 'boolean' })
      .notNull()
      .default(false),
    onboardingComplete: integer('onboarding_complete', { mode: 'boolean' })
      .notNull()
      .default(false),
    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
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

    /** ISO date. The first Friday. */
    periodStart: text('period_start').notNull(),
    /** ISO date. The day before the next first Friday. */
    periodEnd: text('period_end').notNull(),

    /** Cents. `bigint` in Postgres. */
    totalAmount: integer('total_amount').notNull(),

    /** ISO date the money actually arrived, null until it does. */
    disbursedOn: text('disbursed_on'),

    payoutStatus: text('payout_status').notNull(),
    source: text('source').notNull().default(AllowanceSource.manual),

    /**
     * Set when rollover has been applied. This is the idempotency guard for
     * the period close: it is written inside the same transaction as the
     * rollover rows, so a second close sees it and does nothing.
     */
    isClosed: integer('is_closed', { mode: 'boolean' }).notNull().default(false),
    closedAt: integer('closed_at'),
    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    // One allowance per user per period. The second half of "a close runs once".
    uniqueIndex('idx_allowance_one_per_period').on(
      table.userId,
      table.periodStart
    ),
    index('idx_allowance_user_period').on(table.userId, table.periodStart),
    check('allowance_total_non_negative', sql`total_amount >= 0`),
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
 * `is_essential` drives the acute lock and is user-settable, including on
 * pockets the student invented. There is no fixed list of essentials.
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
    colourIndex: integer('colour_index').notNull(),
    displayOrder: integer('display_order').notNull(),

    /**
     * What happens to money left in this pocket when the period closes. The
     * student sets it; it is the default applied if they skip the review.
     */
    rolloverPolicy: text('rollover_policy')
      .notNull()
      .default(RolloverPolicy.carryOver),

    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),

    /** Retired rather than deleted, so historical pockets keep their name. */
    archivedAt: integer('archived_at'),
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
 * `allowance.total_amount + SUM(carried_in_amount)` — is enforced in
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
    templateId: text('template_id')
      .notNull()
      .references(() => userPocketTemplate.templateId),

    allocatedAmount: integer('allocated_amount').notNull().default(0),
    carriedInAmount: integer('carried_in_amount').notNull().default(0),

    /** Derived. Written only by `recomputeSpentAmount`. */
    spentAmount: integer('spent_amount').notNull().default(0),
    ...syncColumns,
  },
  (table) => [
    uniqueIndex('idx_pocket_allowance_template').on(
      table.allowanceId,
      table.templateId
    ),
    index('idx_pocket_allowance').on(table.allowanceId),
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

    /** ISO date. */
    targetDate: text('target_date'),

    /** Where a surplus goes when the student nominated no goal. */
    isDefaultSweep: integer('is_default_sweep', { mode: 'boolean' })
      .notNull()
      .default(false),
    createdAt: integer('created_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    index('idx_goal_user').on(table.userId),
    check('goal_target_positive', sql`target_amount > 0`),
    check('goal_saved_non_negative', sql`saved_amount >= 0`),
    check('goal_sync_status', inEnum('sync_status', syncStatusValues)),
  ]
);

/**
 * `pocket_rollover`. What actually happened to each pocket at close.
 *
 * Written once per pocket when an allowance is closed, including for pockets
 * with nothing left. "Where did my leftover grocery money go" is only
 * answerable if the answer was recorded even when the answer is "there was
 * none".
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
    goalId: text('goal_id').references(() => savingsGoal.goalId, {
      onDelete: 'set null',
    }),

    /** Cents. Never negative: a debt is not carried into next month. */
    surplusAmount: integer('surplus_amount').notNull(),

    actionTaken: text('action_taken').notNull(),

    /** True when the student changed the policy at the review prompt. */
    wasUserOverride: integer('was_user_override', { mode: 'boolean' })
      .notNull()
      .default(false),

    appliedAt: integer('applied_at').notNull(),
    ...syncColumns,
  },
  (table) => [
    uniqueIndex('idx_rollover_from').on(table.fromPocketId),
    index('idx_rollover_to').on(table.toPocketId),
    check('rollover_surplus_non_negative', sql`surplus_amount >= 0`),
    check(
      'rollover_action_taken',
      inEnum('action_taken', Object.values(RolloverAction))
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
 */
export const transactionRecord = sqliteTable(
  'transaction_record',
  {
    transactionId: text('transaction_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => appUser.userId, { onDelete: 'cascade' }),
    pocketId: text('pocket_id')
      .notNull()
      .references(() => budgetPocket.pocketId),

    /** Cents, strictly positive. */
    amount: integer('amount').notNull(),

    description: text('description'),
    occurredAt: integer('occurred_at').notNull(),
    entryMethod: text('entry_method').notNull().default(EntryMethod.manual),

    ocrConfidence: real('ocr_confidence'),

    /**
     * Set when the student used the two-step override to spend from a locked
     * essential pocket. Surfaced back to them in the monthly review.
     */
    wasOverride: integer('was_override', { mode: 'boolean' })
      .notNull()
      .default(false),

    /**
     * Soft delete. A voided line stays in the ledger so that the recomputation
     * of `spent_amount` stays auditable. A voided row contributes zero.
     */
    voidedAt: integer('voided_at'),

    /** Already present in the server schema, so not added by `syncColumns`. */
    syncStatus: text('sync_status').notNull().default(SyncStatus.pending),

    /** NFR8 collision detection. */
    updatedAt: integer('updated_at').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [
    index('idx_transaction_pocket').on(table.pocketId),
    index('idx_transaction_user_occurred').on(table.userId, table.occurredAt),
    // The outbox reads this. Partial indexes are not worth the complexity at
    // the row counts one student generates.
    index('idx_transaction_sync').on(table.syncStatus),
    check('transaction_amount_positive', sql`amount > 0`),
    check(
      'transaction_ocr_confidence_range',
      sql`ocr_confidence IS NULL OR (ocr_confidence BETWEEN 0 AND 1)`
    ),
    check(
      'transaction_entry_method',
      inEnum('entry_method', Object.values(EntryMethod))
    ),
    check('transaction_sync_status', inEnum('sync_status', syncStatusValues)),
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
};

export type AppUserRow = typeof appUser.$inferSelect;
export type AllowanceRow = typeof allowance.$inferSelect;
export type PocketTemplateRow = typeof userPocketTemplate.$inferSelect;
export type BudgetPocketRow = typeof budgetPocket.$inferSelect;
export type SavingsGoalRow = typeof savingsGoal.$inferSelect;
export type PocketRolloverRow = typeof pocketRollover.$inferSelect;
export type TransactionRow = typeof transactionRecord.$inferSelect;
