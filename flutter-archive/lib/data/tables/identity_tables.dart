import 'package:drift/drift.dart';

import '../../domain/models/enums.dart';
import 'converters.dart';

/// # Money mapping
///
/// The reference schema declares every money column as `NUMERIC(10,2)`. Drift
/// stores them as `INTEGER` **cents**: `cents = rand * 100`. The mapping is
/// exact in both directions at two decimal places, and it means no amount in
/// this app is ever held in a binary float. `core/money.dart` is the only thing
/// that reads or writes these integers.
///
/// The one exception is `product_price.unit_price`, declared `NUMERIC(10,4)`.
/// It is stored as an integer of ten-thousandths of a rand — a hundredth of a
/// cent — because a price per kilogram needs the extra two places to rank
/// correctly. See [ProductPrices].
///
/// # Dates
///
/// Stored as ISO-8601 text, matching the reference schema, so a row is legible
/// in a database browser and sorts correctly as a string.

/// `app_user` — [L+B].
@DataClassName('AppUserRow')
class AppUsers extends Table {
  @override
  String get tableName => 'app_user';

  TextColumn get userId => text().named('user_id')();
  TextColumn get displayName => text().named('display_name')();

  /// NFR-04. Never plaintext.
  TextColumn get pinHash => text().named('pin_hash')();

  BoolColumn get biometricEnabled =>
      boolean().named('biometric_enabled').withDefault(const Constant(false))();
  BoolColumn get onboardingComplete =>
      boolean().named('onboarding_complete').withDefault(const Constant(false))();
  TextColumn get createdAt => text().named('created_at')();
  TextColumn get updatedAt => text().named('updated_at')();

  @override
  Set<Column> get primaryKey => {userId};
}

/// `allowance` — [L+B]. FR-02.
///
/// A period runs from the first Friday of the month to the day before the next
/// first Friday, so it is 28 to 35 days long. `period_start` is computed by the
/// application and stored, so a late disbursement can be corrected without the
/// arithmetic being re-run.
@DataClassName('AllowanceRow')
@TableIndex(
  name: 'idx_allowance_one_per_period',
  columns: {#userId, #periodStart},
  unique: true,
)
class Allowances extends Table {
  @override
  String get tableName => 'allowance';

  TextColumn get allowanceId => text().named('allowance_id')();
  TextColumn get userId =>
      text().named('user_id').references(AppUsers, #userId, onDelete: KeyAction.cascade)();

  /// ISO-8601 date. The first Friday.
  TextColumn get periodStart => text().named('period_start')();

  /// ISO-8601 date. The day before the next first Friday.
  TextColumn get periodEnd => text().named('period_end')();

  /// `NUMERIC(10,2)` in the reference schema; cents here.
  IntColumn get totalAmountCents => integer().named('total_amount')();

  /// The date the money actually arrived.
  TextColumn get disbursedOn => text().named('disbursed_on').nullable()();

  TextColumn get payoutStatus =>
      text().named('payout_status').map(payoutStatusConverter)();

  TextColumn get source => text()
      .named('source')
      .map(allowanceSourceConverter)
      .withDefault(const Constant('MANUAL'))();

  /// Set when rollover has been applied. This is the idempotency guard for the
  /// period close: it is written inside the same transaction as the rollover
  /// rows, so a second close sees it and does nothing.
  BoolColumn get isClosed =>
      boolean().named('is_closed').withDefault(const Constant(false))();
  TextColumn get closedAt => text().named('closed_at').nullable()();
  TextColumn get createdAt => text().named('created_at')();
  TextColumn get updatedAt => text().named('updated_at')();

  @override
  Set<Column> get primaryKey => {allowanceId};

  // Written out as SQL rather than as drift's `.check()` so the constraints
  // read exactly as they do in `schema_v2.sql`, and so a column getter does not
  // have to reference itself.
  @override
  List<String> get customConstraints => [
        'CHECK (total_amount >= 0)',
        'CHECK (period_end > period_start)',
        "CHECK (payout_status IN ('ACTIVE','PENDING','DELAYED'))",
        "CHECK (source IN ('MANUAL','IMPORTED'))",
      ];
}

/// `user_preference` — [L+B]. FR-14, FR-15.
///
/// Also holds the onboarding questionnaire answers, which is what drives the
/// initial pocket suggestions.
@DataClassName('UserPreferenceRow')
@TableIndex(name: 'idx_pref_user', columns: {#userId})
class UserPreferences extends Table {
  @override
  String get tableName => 'user_preference';

  TextColumn get preferenceId => text().named('preference_id')();
  TextColumn get userId =>
      text().named('user_id').references(AppUsers, #userId, onDelete: KeyAction.cascade)();
  TextColumn get prefType =>
      text().named('pref_type').map(preferenceTypeConverter)();

  /// The question id, for QUESTIONNAIRE rows.
  TextColumn get prefKey => text().named('pref_key').nullable()();
  TextColumn get prefValue => text().named('pref_value')();

  @override
  Set<Column> get primaryKey => {preferenceId};

  @override
  List<String> get customConstraints => [
        "CHECK (pref_type IN ('STYLE','COLOUR','STORE','HOBBY','QUESTIONNAIRE'))",
        'UNIQUE (user_id, pref_type, pref_key, pref_value)',
      ];
}

/// `savings_goal` — [L+B]. FR-12, and the destination of a `SWEEP_TO_SAVINGS`
/// rollover.
@DataClassName('SavingsGoalRow')
@TableIndex(name: 'idx_goal_user', columns: {#userId})
class SavingsGoals extends Table {
  @override
  String get tableName => 'savings_goal';

  TextColumn get goalId => text().named('goal_id')();
  TextColumn get userId =>
      text().named('user_id').references(AppUsers, #userId, onDelete: KeyAction.cascade)();
  TextColumn get name => text().named('name')();
  IntColumn get targetAmountCents => integer().named('target_amount')();
  IntColumn get savedAmountCents =>
      integer().named('saved_amount').withDefault(const Constant(0))();
  TextColumn get targetDate => text().named('target_date').nullable()();

  /// Where surplus goes when the student nominated no goal.
  BoolColumn get isDefaultSweep =>
      boolean().named('is_default_sweep').withDefault(const Constant(false))();
  TextColumn get createdAt => text().named('created_at')();

  @override
  Set<Column> get primaryKey => {goalId};

  @override
  List<String> get customConstraints => [
        'CHECK (target_amount > 0)',
        'CHECK (saved_amount >= 0)',
      ];
}

/// Named so the enum import is used from this file; keeps the converters and
/// the constraints visibly in step.
const Set<String> allowedPayoutStatuses = {
  'ACTIVE',
  'PENDING',
  'DELAYED',
};

/// Guards the constant above against the enum changing underneath it.
bool payoutStatusesAreInStep() =>
    PayoutStatus.values.map((e) => e.wire).toSet().length ==
        allowedPayoutStatuses.length &&
    PayoutStatus.values.every((e) => allowedPayoutStatuses.contains(e.wire));
