import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';

import '../../domain/models/enums.dart';
import '../database.dart';
import '../tables/identity_tables.dart';

part 'user_dao.g.dart';

@DriftAccessor(tables: [AppUsers, UserPreferences, SavingsGoals])
class UserDao extends DatabaseAccessor<DeepPocketsDatabase> with _$UserDaoMixin {
  UserDao(super.db);

  static const _uuid = Uuid();

  /// The single local user. This app holds one student's data on one handset;
  /// a null result means a fresh install and the onboarding flow.
  Future<AppUserRow?> currentUser() =>
      select(appUsers).getSingleOrNull();

  Stream<AppUserRow?> watchCurrentUser() =>
      select(appUsers).watchSingleOrNull();

  /// NFR-04: [pinHash] is a hash. This method will not accept a plaintext PIN
  /// because it has no way to tell one from a hash — hashing happens above,
  /// in the onboarding flow, and the column name is the reminder.
  Future<String> createUser({
    required String displayName,
    required String pinHash,
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    final id = _uuid.v4();
    await into(appUsers).insert(AppUsersCompanion.insert(
      userId: id,
      displayName: displayName,
      pinHash: pinHash,
      createdAt: timestamp,
      updatedAt: timestamp,
    ));
    return id;
  }

  Future<void> completeOnboarding(String userId, {DateTime? now}) =>
      (update(appUsers)..where((u) => u.userId.equals(userId))).write(
        AppUsersCompanion(
          onboardingComplete: const Value(true),
          updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
        ),
      );

  Future<void> setBiometric(String userId, bool enabled, {DateTime? now}) =>
      (update(appUsers)..where((u) => u.userId.equals(userId))).write(
        AppUsersCompanion(
          biometricEnabled: Value(enabled),
          updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
        ),
      );

  // ── Preferences ───────────────────────────────────────────────────────────

  /// Questionnaire answers land here. They are what drives the initial pocket
  /// suggestions during onboarding.
  Future<void> savePreference({
    required String userId,
    required PreferenceType type,
    String? key,
    required String value,
  }) =>
      into(userPreferences).insert(
        UserPreferencesCompanion.insert(
          preferenceId: _uuid.v4(),
          userId: userId,
          prefType: type,
          prefKey: Value(key),
          prefValue: value,
        ),
        mode: InsertMode.insertOrIgnore, // UNIQUE (user, type, key, value)
      );

  Future<List<UserPreferenceRow>> preferencesOf(String userId) =>
      (select(userPreferences)..where((p) => p.userId.equals(userId))).get();

  /// The answer keys the onboarding questionnaire produced, used to match
  /// `pocket_catalogue.suggest_when`.
  Future<Set<String>> questionnaireAnswers(String userId) async {
    final rows = await (select(userPreferences)
          ..where((p) =>
              p.userId.equals(userId) &
              p.prefType.equalsValue(PreferenceType.questionnaire)))
        .get();
    return rows.map((r) => r.prefValue).toSet();
  }

  // ── Savings goals ─────────────────────────────────────────────────────────

  Future<List<SavingsGoalRow>> goalsOf(String userId) =>
      (select(savingsGoals)..where((g) => g.userId.equals(userId))).get();

  Stream<List<SavingsGoalRow>> watchGoals(String userId) =>
      (select(savingsGoals)..where((g) => g.userId.equals(userId))).watch();

  /// Adds [amountCents] to a goal. Used by the period close when a pocket's
  /// policy is `SWEEP_TO_SAVINGS`.
  Future<void> creditGoal(String goalId, int amountCents) =>
      customUpdate(
        'UPDATE savings_goal SET saved_amount = saved_amount + ? '
        'WHERE goal_id = ?',
        variables: [Variable.withInt(amountCents), Variable.withString(goalId)],
        updates: {savingsGoals},
      );
}
