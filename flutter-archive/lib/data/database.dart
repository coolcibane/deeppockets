import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';

// The generated part file names every converted enum and every converter, and
// a part file sees only its parent's imports.
import '../domain/models/enums.dart';
import 'daos/allowance_dao.dart';
import 'daos/budget_pocket_dao.dart';
import 'daos/pocket_template_dao.dart';
import 'daos/product_dao.dart';
import 'daos/transaction_dao.dart';
import 'daos/user_dao.dart';
import 'tables/converters.dart';
import 'tables/identity_tables.dart';
import 'tables/pocket_tables.dart';
import 'tables/retail_tables.dart';

part 'database.g.dart';

/// The local SQLite database. NFR-03: the app is offline-first, so this is the
/// source of truth on the device and sync reconciles it later.
///
/// `welfare_request` is absent on purpose — the reference schema marks it
/// backend-only for privacy reasons. See `tables/welfare_table.dart`.
@DriftDatabase(
  tables: [
    AppUsers,
    Allowances,
    UserPreferences,
    SavingsGoals,
    PocketCatalogueEntries,
    UserPocketTemplates,
    BudgetPockets,
    PocketRollovers,
    TransactionRecords,
    Retailers,
    Products,
    ProductPrices,
    PurchaseHistories,
  ],
  daos: [
    UserDao,
    AllowanceDao,
    PocketTemplateDao,
    BudgetPocketDao,
    ProductDao,
    TransactionDao,
  ],
)
class DeepPocketsDatabase extends _$DeepPocketsDatabase {
  DeepPocketsDatabase([QueryExecutor? executor])
      : super(executor ?? driftDatabase(name: 'deep_pockets'));

  /// An in-memory database for tests. Nothing is written to disk.
  DeepPocketsDatabase.inMemory() : super(_inMemoryExecutor());

  static QueryExecutor _inMemoryExecutor() =>
      driftDatabase(name: 'deep_pockets_test', native: const DriftNativeOptions(
        databaseDirectory: null,
      ));

  @override
  int get schemaVersion => 1;

  @override
  MigrationStrategy get migration => MigrationStrategy(
        onCreate: (m) async {
          await m.createAll();
          await _createPartialIndexes();
        },
        beforeOpen: (details) async {
          // Foreign keys are off by default in SQLite. Every `ON DELETE`
          // clause in the schema is inert without this.
          await customStatement('PRAGMA foreign_keys = ON');
        },
      );

  /// The indexes drift's `@TableIndex` annotation cannot express: the ones with
  /// a descending column, the partial ones, and the full-text index over
  /// `product.search_text`. Written out so `schema_v2.sql` is preserved to the
  /// letter.
  Future<void> _createPartialIndexes() async {
    await customStatement(
      'CREATE INDEX IF NOT EXISTS idx_allowance_user_period '
      'ON allowance(user_id, period_start DESC)',
    );
    await customStatement(
      'CREATE INDEX IF NOT EXISTS idx_txn_user_time '
      'ON transaction_record(user_id, occurred_at DESC)',
    );
    await customStatement(
      'CREATE INDEX IF NOT EXISTS idx_hist_user '
      'ON purchase_history(user_id, purchased_at DESC)',
    );
    await customStatement(
      'CREATE INDEX IF NOT EXISTS idx_txn_pocket '
      'ON transaction_record(pocket_id) WHERE voided_at IS NULL',
    );
    await customStatement(
      'CREATE INDEX IF NOT EXISTS idx_txn_sync '
      "ON transaction_record(sync_status) WHERE sync_status <> 'SYNCED'",
    );
    await customStatement(
      'CREATE INDEX IF NOT EXISTS idx_price_unit '
      'ON product_price(unit_price) WHERE in_stock = 1',
    );
    // SQLite's engine-specific full-text index, per the note in the schema.
    await customStatement(
      'CREATE VIRTUAL TABLE IF NOT EXISTS product_fts '
      'USING fts5(search_text, content=product)',
    );
  }
}
