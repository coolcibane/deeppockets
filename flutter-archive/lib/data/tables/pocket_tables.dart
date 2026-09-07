import 'package:drift/drift.dart';

import 'converters.dart';
import 'identity_tables.dart';

/// `pocket_catalogue` — suggestion catalogue.
///
/// Reference data used by the onboarding questionnaire to propose a starting
/// set. The student is never limited to it: they may add pockets that appear
/// nowhere in this table. Marked [B] in the reference schema and cached locally
/// so onboarding works offline (NFR-03).
@DataClassName('PocketCatalogueRow')
class PocketCatalogueEntries extends Table {
  @override
  String get tableName => 'pocket_catalogue';

  TextColumn get catalogueId => text().named('catalogue_id')();
  TextColumn get name => text().named('name').unique()();
  TextColumn get description => text().named('description').nullable()();

  /// Whether a student genuinely cannot skip this one. Only a suggestion — the
  /// student sets `is_essential` on their own template.
  BoolColumn get defaultEssential =>
      boolean().named('default_essential').withDefault(const Constant(false))();

  /// Comma-separated questionnaire answer keys; matched in application logic.
  TextColumn get suggestWhen => text().named('suggest_when').nullable()();

  IntColumn get displayOrder => integer().named('display_order')();

  @override
  Set<Column> get primaryKey => {catalogueId};
}

/// `user_pocket_template` — [L+B]. The student's actual pocket configuration.
///
/// Templates live at user level, not allowance level, so a pocket keeps its
/// identity, colour and history across months. Each new period instantiates one
/// [BudgetPockets] row per active template.
///
/// BR-09: between 3 and 10 templates may be active at once. Enforced in
/// `domain/rules/allocation.dart` — SQLite cannot express a conditional row
/// count constraint.
///
/// `is_essential` drives the acute-alert lock and is user-settable, including
/// on pockets the student invented. There is no fixed list of essentials.
@DataClassName('PocketTemplateRow')
@TableIndex(
  name: 'idx_template_user_active',
  columns: {#userId, #isActive, #displayOrder},
)
class UserPocketTemplates extends Table {
  @override
  String get tableName => 'user_pocket_template';

  TextColumn get templateId => text().named('template_id')();
  TextColumn get userId =>
      text().named('user_id').references(AppUsers, #userId, onDelete: KeyAction.cascade)();
  TextColumn get catalogueId => text()
      .named('catalogue_id')
      .nullable()
      .references(PocketCatalogueEntries, #catalogueId, onDelete: KeyAction.setNull)();
  TextColumn get name => text().named('name')();
  BoolColumn get isEssential =>
      boolean().named('is_essential').withDefault(const Constant(false))();

  /// Index into the ten-hue category ramp.
  IntColumn get colourIndex => integer().named('colour_index')();

  IntColumn get displayOrder => integer().named('display_order')();

  /// What happens to money left in this pocket when the period closes. The
  /// student sets it; it is the default applied if they skip the review.
  TextColumn get rolloverPolicy => text()
      .named('rollover_policy')
      .map(rolloverPolicyConverter)
      .withDefault(const Constant('CARRY_OVER'))();

  BoolColumn get isActive =>
      boolean().named('is_active').withDefault(const Constant(true))();

  /// Retired rather than deleted, so historical pockets keep their name.
  TextColumn get archivedAt => text().named('archived_at').nullable()();
  TextColumn get createdAt => text().named('created_at')();
  TextColumn get updatedAt => text().named('updated_at')();

  @override
  Set<Column> get primaryKey => {templateId};

  @override
  List<String> get customConstraints => [
        'UNIQUE (user_id, name)',
        'CHECK (colour_index BETWEEN 0 AND 9)',
        "CHECK (rollover_policy IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET'))",
      ];
}

/// `budget_pocket` — [L+B]. One row per active template per allowance period.
///
/// BR-01: `SUM(allocated_amount)` per allowance must not exceed
/// `allowance.total_amount + SUM(carried_in_amount)`. Enforced in
/// `domain/rules/allocation.dart`, not by constraint.
///
/// `spent_amount` is derived from [TransactionRecords]. It is stored for read
/// performance only and **must** be recomputed inside the same database
/// transaction that writes the ledger row. `TransactionDao` is the only thing
/// that may write it, and it exposes no way to write it alone.
///
/// `remaining` and the alert state are not stored — see the derived-values
/// block at the bottom of the reference schema.
@DataClassName('BudgetPocketRow')
@TableIndex(name: 'idx_pocket_allowance', columns: {#allowanceId})
class BudgetPockets extends Table {
  @override
  String get tableName => 'budget_pocket';

  TextColumn get pocketId => text().named('pocket_id')();
  TextColumn get allowanceId => text()
      .named('allowance_id')
      .references(Allowances, #allowanceId, onDelete: KeyAction.cascade)();
  TextColumn get templateId =>
      text().named('template_id').references(UserPocketTemplates, #templateId)();

  IntColumn get allocatedAmountCents =>
      integer().named('allocated_amount').withDefault(const Constant(0))();
  IntColumn get carriedInAmountCents =>
      integer().named('carried_in_amount').withDefault(const Constant(0))();
  IntColumn get spentAmountCents =>
      integer().named('spent_amount').withDefault(const Constant(0))();

  TextColumn get updatedAt => text().named('updated_at')();

  @override
  Set<Column> get primaryKey => {pocketId};

  @override
  List<String> get customConstraints => [
        'UNIQUE (allowance_id, template_id)',
        'CHECK (allocated_amount >= 0)',
        'CHECK (carried_in_amount >= 0)',
        'CHECK (spent_amount >= 0)',
      ];
}

/// `pocket_rollover` — [L+B]. What actually happened to each pocket at close.
///
/// Written once per pocket when an allowance is closed. Keeps the decision even
/// when the student overrode their own default, which is what makes "where did
/// my leftover grocery money go" answerable.
///
/// `UNIQUE (from_pocket_id)` is the second half of the idempotency guarantee: a
/// close that somehow ran past the `is_closed` flag still cannot write a second
/// row for the same pocket.
@DataClassName('PocketRolloverRow')
@TableIndex(name: 'idx_rollover_to', columns: {#toPocketId})
class PocketRollovers extends Table {
  @override
  String get tableName => 'pocket_rollover';

  TextColumn get rolloverId => text().named('rollover_id')();
  // Both columns point at budget_pocket, so each needs its own reference name
  // or drift cannot tell the two generated back-references apart.
  @ReferenceName('rolloversFrom')
  TextColumn get fromPocketId => text()
      .named('from_pocket_id')
      .references(BudgetPockets, #pocketId, onDelete: KeyAction.cascade)();

  @ReferenceName('rolloversInto')
  TextColumn get toPocketId => text()
      .named('to_pocket_id')
      .nullable()
      .references(BudgetPockets, #pocketId, onDelete: KeyAction.setNull)();

  /// Set when the action was `SWEEP_TO_SAVINGS`.
  TextColumn get goalId => text().named('goal_id').nullable()();

  IntColumn get surplusAmountCents => integer().named('surplus_amount')();

  TextColumn get actionTaken =>
      text().named('action_taken').map(rolloverActionConverter)();

  /// True when the student changed the policy at the review prompt.
  BoolColumn get wasUserOverride =>
      boolean().named('was_user_override').withDefault(const Constant(false))();

  TextColumn get appliedAt => text().named('applied_at')();

  @override
  Set<Column> get primaryKey => {rolloverId};

  @override
  List<String> get customConstraints => [
        'UNIQUE (from_pocket_id)',
        'CHECK (surplus_amount >= 0)',
        "CHECK (action_taken IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET'))",
      ];
}

/// `transaction_record` — [L+B]. FR-04, BR-02.
///
/// Written locally first, synced later. The primary key is a client-generated
/// UUID, which is what prevents duplicates when a sync retries.
@DataClassName('TransactionRow')
class TransactionRecords extends Table {
  @override
  String get tableName => 'transaction_record';

  TextColumn get transactionId => text().named('transaction_id')();
  TextColumn get userId =>
      text().named('user_id').references(AppUsers, #userId, onDelete: KeyAction.cascade)();
  TextColumn get pocketId =>
      text().named('pocket_id').references(BudgetPockets, #pocketId)();

  /// Cents. Strictly positive — a correction is a void plus a new row, not a
  /// negative one, so the ledger stays a list of things that happened.
  IntColumn get amountCents => integer().named('amount')();

  TextColumn get description => text().named('description').nullable()();
  TextColumn get occurredAt => text().named('occurred_at')();
  TextColumn get entryMethod =>
      text().named('entry_method').map(entryMethodConverter)();

  RealColumn get ocrConfidence => real().named('ocr_confidence').nullable()();

  /// Set when the student used the two-step override to spend from a locked
  /// essential pocket. Surfaced back to them in the monthly review.
  BoolColumn get wasOverride =>
      boolean().named('was_override').withDefault(const Constant(false))();

  /// Soft delete. A corrected transaction stays in the ledger so that
  /// `spent_amount` recomputation remains auditable.
  TextColumn get voidedAt => text().named('voided_at').nullable()();

  TextColumn get syncStatus => text()
      .named('sync_status')
      .map(syncStatusConverter)
      .withDefault(const Constant('PENDING'))();

  /// NFR-08 collision detection.
  TextColumn get clientUpdatedAt => text().named('client_updated_at')();
  TextColumn get createdAt => text().named('created_at')();

  @override
  Set<Column> get primaryKey => {transactionId};

  @override
  List<String> get customConstraints => [
        'CHECK (amount > 0)',
        'CHECK (ocr_confidence BETWEEN 0 AND 1)',
        "CHECK (entry_method IN ('MANUAL','OCR'))",
        "CHECK (sync_status IN ('PENDING','SYNCED','CONFLICT'))",
      ];
}
