import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/daos/allowance_dao.dart';
import '../data/daos/budget_pocket_dao.dart';
import '../data/daos/pocket_template_dao.dart';
import '../data/daos/product_dao.dart';
import '../data/daos/transaction_dao.dart';
import '../data/daos/user_dao.dart';
import '../data/database.dart';

/// The database itself.
///
/// Overridden in `main` with the instance that was opened and seeded before the
/// first frame, and in tests with an in-memory one. Nothing constructs a
/// database anywhere else.
final databaseProvider = Provider<DeepPocketsDatabase>((ref) {
  throw UnimplementedError(
    'databaseProvider must be overridden with an opened database',
  );
});

// The DAO providers are deliberately one line each. A provider that starts
// doing arithmetic is a rule that has escaped domain/, where it can be tested
// without a widget tree.

final userDaoProvider =
    Provider<UserDao>((ref) => ref.watch(databaseProvider).userDao);

final allowanceDaoProvider =
    Provider<AllowanceDao>((ref) => ref.watch(databaseProvider).allowanceDao);

final pocketTemplateDaoProvider = Provider<PocketTemplateDao>(
    (ref) => ref.watch(databaseProvider).pocketTemplateDao);

final budgetPocketDaoProvider = Provider<BudgetPocketDao>(
    (ref) => ref.watch(databaseProvider).budgetPocketDao);

final transactionDaoProvider = Provider<TransactionDao>(
    (ref) => ref.watch(databaseProvider).transactionDao);

final productDaoProvider =
    Provider<ProductDao>((ref) => ref.watch(databaseProvider).productDao);
