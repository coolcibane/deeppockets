import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/dates.dart';
import '../core/money.dart';
import '../data/daos/allowance_dao.dart';
import '../data/database.dart';
import '../domain/models/pocket.dart';
import '../domain/rules/velocity.dart';
import 'database_providers.dart';

/// The clock.
///
/// Every date decision in the app reads the time through this, so a test can
/// put the app on a Tuesday in February without waiting for one.
final nowProvider = Provider<DateTime Function()>((ref) => DateTime.now);

/// The single local user, or null on a fresh install.
final currentUserProvider = StreamProvider<AppUserRow?>(
  (ref) => ref.watch(userDaoProvider).watchCurrentUser(),
);

/// Whether the app should open at onboarding or at Home.
final onboardingCompleteProvider = Provider<AsyncValue<bool>>(
  (ref) => ref
      .watch(currentUserProvider)
      .whenData((user) => user?.onboardingComplete ?? false),
);

/// The period containing today. Derived, never stored in state — the allowance
/// row stores its own dates, and this is what decides which row to look for.
final currentPeriodProvider = Provider<AllowancePeriod>(
  (ref) => currentPeriodFor(ref.watch(nowProvider)()),
);

/// The allowance covering today, or null when the student has not entered one.
final currentAllowanceProvider = StreamProvider<AllowanceRow?>((ref) async* {
  final user = await ref.watch(currentUserProvider.future);
  if (user == null) {
    yield null;
    return;
  }
  yield* ref
      .watch(allowanceDaoProvider)
      .watchAllowanceFor(user.userId, ref.watch(nowProvider)());
});

/// This period's pockets, already lifted into the plain [Pocket] the rules use.
final pocketsProvider = StreamProvider<List<Pocket>>((ref) async* {
  final allowance = await ref.watch(currentAllowanceProvider.future);
  if (allowance == null) {
    yield const [];
    return;
  }
  yield* ref.watch(budgetPocketDaoProvider).watchPocketsFor(
        allowance.allowanceId,
      );
});

/// The student's active pocket templates, whether or not this period has rows
/// for them yet.
final activeTemplatesProvider =
    StreamProvider<List<PocketTemplateRow>>((ref) async* {
  final user = await ref.watch(currentUserProvider.future);
  if (user == null) {
    yield const [];
    return;
  }
  yield* ref.watch(pocketTemplateDaoProvider).watchActiveTemplates(user.userId);
});

/// The suggestion catalogue, for onboarding and for adding a pocket later.
final pocketCatalogueProvider = FutureProvider<List<PocketCatalogueRow>>(
  (ref) => ref.watch(pocketTemplateDaoProvider).catalogue(),
);

/// The student's savings goals.
final savingsGoalsProvider = StreamProvider<List<SavingsGoalRow>>((ref) async* {
  final user = await ref.watch(currentUserProvider.future);
  if (user == null) {
    yield const [];
    return;
  }
  yield* ref.watch(userDaoProvider).watchGoals(user.userId);
});

/// Everything Home needs, resolved once.
///
/// Screens read this rather than recombining the parts, so two places on the
/// same screen cannot disagree about what day it is or what is left.
class Dashboard {
  final AppUserRow user;
  final AllowanceRow allowance;
  final AllowancePeriod period;
  final List<Pocket> pockets;
  final VelocitySnapshot velocity;

  const Dashboard({
    required this.user,
    required this.allowance,
    required this.period,
    required this.pockets,
    required this.velocity,
  });

  Money get allowanceTotal => AllowanceDao.totalOf(allowance);

  /// The student's first name, for the greeting.
  String get greetingName => user.displayName.split(' ').first;

  /// The month the period opened in — "September allowance".
  String get periodLabel => _monthNames[period.start.month - 1];

  static const List<String> _monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
}

/// Null when there is no allowance for this period yet — which is a real state
/// with its own screen, not an error.
final dashboardProvider = StreamProvider<Dashboard?>((ref) async* {
  final user = await ref.watch(currentUserProvider.future);
  final allowance = await ref.watch(currentAllowanceProvider.future);
  if (user == null || allowance == null) {
    yield null;
    return;
  }

  final period = AllowanceDao.periodOf(allowance);
  final now = ref.watch(nowProvider);

  await for (final pockets in ref
      .watch(budgetPocketDaoProvider)
      .watchPocketsFor(allowance.allowanceId)) {
    yield Dashboard(
      user: user,
      allowance: allowance,
      period: period,
      pockets: pockets,
      velocity: calculateVelocity(
        pockets: pockets,
        period: period,
        asOf: now(),
      ),
    );
  }
});

/// One pocket, by id. Backs the detail screen.
final pocketByIdProvider = Provider.family<AsyncValue<Pocket?>, String>(
  (ref, pocketId) => ref.watch(pocketsProvider).whenData(
        (pockets) => pockets
            .where((p) => p.pocketId == pocketId)
            .cast<Pocket?>()
            .firstWhere((p) => true, orElse: () => null),
      ),
);

/// The live ledger lines in one pocket, most recent first.
final pocketTransactionsProvider =
    StreamProvider.family<List<TransactionRow>, String>(
  (ref, pocketId) => ref.watch(transactionDaoProvider).watchForPocket(pocketId),
);
