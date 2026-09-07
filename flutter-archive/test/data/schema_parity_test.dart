import 'package:deep_pockets/data/database.dart';
import 'package:drift/drift.dart' show Variable;
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-113 .. T-121 — the database matches `schema_v2.sql`.
///
/// The schema file is the reference. These tests read what SQLite actually
/// created and check it against that file, so a drift definition drifting from
/// the design document fails here rather than in a marker's hands.
void main() {
  late DeepPocketsDatabase db;

  Future<Map<String, String>> objectsOfType(String type) async {
    final rows = await db
        .customSelect(
          'SELECT name, sql FROM sqlite_master '
          'WHERE type = ? AND sql IS NOT NULL',
          variables: [Variable.withString(type)],
        )
        .get();
    return {
      for (final row in rows) row.read<String>('name'): row.read<String>('sql'),
    };
  }

  setUp(() => db = DeepPocketsDatabase(NativeDatabase.memory()));
  tearDown(() => db.close());

  test('T-113 every table in schema_v2.sql exists, under its own name', () async {
    final tables = (await objectsOfType('table')).keys.toSet();

    // `welfare_request` is absent on purpose: the schema marks it [B ONLY]
    // "Never stored on device" for NFR-05 and BR-03. Its definition is kept in
    // lib/data/tables/welfare_table.dart.
    expect(tables, containsAll(<String>{
      'app_user',
      'allowance',
      'pocket_catalogue',
      'user_pocket_template',
      'budget_pocket',
      'pocket_rollover',
      'transaction_record',
      'retailer',
      'product',
      'product_price',
      'user_preference',
      'purchase_history',
      'savings_goal',
    }));
    expect(tables, isNot(contains('welfare_request')),
        reason: 'welfare_request is backend-only by design');
  });

  test('T-114 every index in schema_v2.sql exists', () async {
    final indexes = (await objectsOfType('index')).keys.toSet();

    expect(indexes, containsAll(<String>{
      'idx_allowance_user_period',
      'idx_allowance_one_per_period',
      'idx_template_user_active',
      'idx_pocket_allowance',
      'idx_rollover_to',
      'idx_txn_user_time',
      'idx_txn_pocket',
      'idx_txn_sync',
      'idx_retailer_geo',
      'idx_product_category',
      'idx_price_unit',
      'idx_price_retailer',
      'idx_price_product',
      'idx_pref_user',
      'idx_hist_user',
      'idx_goal_user',
    }));
  });

  test('T-115 the descending and partial indexes kept their clauses', () async {
    final indexes = await objectsOfType('index');

    // Descending: a period list and a transaction list are both read newest
    // first.
    expect(indexes['idx_allowance_user_period'], contains('period_start DESC'));
    expect(indexes['idx_txn_user_time'], contains('occurred_at DESC'));
    expect(indexes['idx_hist_user'], contains('purchased_at DESC'));

    // Partial: a voided line is not worth indexing, and neither is a synced one.
    expect(indexes['idx_txn_pocket'], contains('WHERE voided_at IS NULL'));
    expect(indexes['idx_txn_sync'], contains("WHERE sync_status <> 'SYNCED'"));
    expect(indexes['idx_price_unit'], contains('WHERE in_stock = 1'));
  });

  test('T-116 the full-text index over product.search_text exists', () async {
    final tables = (await objectsOfType('table')).keys.toSet();
    expect(tables, contains('product_fts'));
  });

  test('T-117 every CHECK constraint in the schema survived', () async {
    final tables = await objectsOfType('table');

    expect(tables['allowance'], contains('CHECK (total_amount >= 0)'));
    expect(tables['allowance'], contains('CHECK (period_end > period_start)'));
    expect(tables['allowance'],
        contains("CHECK (payout_status IN ('ACTIVE','PENDING','DELAYED'))"));
    expect(tables['allowance'],
        contains("CHECK (source IN ('MANUAL','IMPORTED'))"));

    expect(tables['user_pocket_template'],
        contains('CHECK (colour_index BETWEEN 0 AND 9)'));
    expect(
      tables['user_pocket_template'],
      contains("CHECK (rollover_policy IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET'))"),
    );

    expect(tables['budget_pocket'], contains('CHECK (allocated_amount >= 0)'));
    expect(tables['budget_pocket'], contains('CHECK (carried_in_amount >= 0)'));
    expect(tables['budget_pocket'], contains('CHECK (spent_amount >= 0)'));

    expect(tables['pocket_rollover'], contains('CHECK (surplus_amount >= 0)'));
    expect(
      tables['pocket_rollover'],
      contains("CHECK (action_taken IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET'))"),
    );

    expect(tables['transaction_record'], contains('CHECK (amount > 0)'));
    expect(tables['transaction_record'],
        contains('CHECK (ocr_confidence BETWEEN 0 AND 1)'));
    expect(tables['transaction_record'],
        contains("CHECK (entry_method IN ('MANUAL','OCR'))"));
    expect(tables['transaction_record'],
        contains("CHECK (sync_status IN ('PENDING','SYNCED','CONFLICT'))"));

    expect(tables['retailer'],
        contains("CHECK (retailer_type IN ('CHAIN','TUCKSHOP'))"));
    expect(tables['product'], contains('CHECK (pack_size > 0)'));
    expect(tables['product'], contains("CHECK (pack_unit IN ('KG','L','UNIT'))"));
    expect(tables['product_price'], contains('CHECK (price >= 0)'));
    expect(tables['savings_goal'], contains('CHECK (target_amount > 0)'));
    expect(tables['savings_goal'], contains('CHECK (saved_amount >= 0)'));
    expect(
      tables['user_preference'],
      contains("CHECK (pref_type IN ('STYLE','COLOUR','STORE','HOBBY','QUESTIONNAIRE'))"),
    );
  });

  test('T-118 every UNIQUE constraint in the schema survived', () async {
    final tables = await objectsOfType('table');

    expect(tables['user_pocket_template'], contains('UNIQUE (user_id, name)'));
    expect(tables['budget_pocket'],
        contains('UNIQUE (allowance_id, template_id)'));
    expect(tables['pocket_rollover'], contains('UNIQUE (from_pocket_id)'));
    expect(tables['product_price'],
        contains('UNIQUE (product_id, retailer_id)'));
    expect(tables['user_preference'],
        contains('UNIQUE (user_id, pref_type, pref_key, pref_value)'));
    expect(tables['pocket_catalogue'], contains('UNIQUE'));
  });

  test('T-119 money columns are INTEGER cents, never REAL', () async {
    // The whole point of the Money type. A REAL money column would put the
    // rounding error back.
    const moneyColumns = {
      'allowance': ['total_amount'],
      'budget_pocket': ['allocated_amount', 'carried_in_amount', 'spent_amount'],
      'pocket_rollover': ['surplus_amount'],
      'transaction_record': ['amount'],
      'savings_goal': ['target_amount', 'saved_amount'],
      'product_price': ['price', 'unit_price', 'shipping_cost'],
      'purchase_history': ['price_paid', 'unit_price_paid'],
    };

    for (final entry in moneyColumns.entries) {
      final rows =
          await db.customSelect('PRAGMA table_info(${entry.key})').get();
      final types = {
        for (final row in rows)
          row.read<String>('name'): row.read<String>('type'),
      };
      for (final column in entry.value) {
        expect(types[column], 'INTEGER',
            reason: '${entry.key}.$column must hold cents as an integer');
      }
    }
  });

  test('T-120 foreign keys are enforced, not just declared', () async {
    final row =
        await db.customSelect('PRAGMA foreign_keys').getSingle();
    expect(row.data.values.first, 1,
        reason: 'every ON DELETE clause in the schema is inert without this');
  });

  test('T-121 the check constraints actually reject bad data', () async {
    // A constraint that is only declared proves nothing.
    await db.customStatement(
      "INSERT INTO app_user (user_id, display_name, pin_hash, created_at, "
      "updated_at) VALUES ('u1', 'Naledi', 'hash', '2025-09-05', '2025-09-05')",
    );

    // colour_index outside 0..9.
    expect(
      () => db.customStatement(
        "INSERT INTO user_pocket_template (template_id, user_id, name, "
        "colour_index, display_order, created_at, updated_at) "
        "VALUES ('t1', 'u1', 'Bad', 10, 0, '2025-09-05', '2025-09-05')",
      ),
      throwsA(anything),
    );

    // A negative allowance.
    expect(
      () => db.customStatement(
        "INSERT INTO allowance (allowance_id, user_id, period_start, "
        "period_end, total_amount, payout_status, created_at, updated_at) "
        "VALUES ('a1', 'u1', '2025-09-05', '2025-10-02', -1, 'ACTIVE', "
        "'2025-09-05', '2025-09-05')",
      ),
      throwsA(anything),
    );

    // A period that ends before it starts.
    expect(
      () => db.customStatement(
        "INSERT INTO allowance (allowance_id, user_id, period_start, "
        "period_end, total_amount, payout_status, created_at, updated_at) "
        "VALUES ('a2', 'u1', '2025-10-02', '2025-09-05', 100, 'ACTIVE', "
        "'2025-09-05', '2025-09-05')",
      ),
      throwsA(anything),
    );

    // An unknown payout status.
    expect(
      () => db.customStatement(
        "INSERT INTO allowance (allowance_id, user_id, period_start, "
        "period_end, total_amount, payout_status, created_at, updated_at) "
        "VALUES ('a3', 'u1', '2025-09-05', '2025-10-02', 100, 'MAYBE', "
        "'2025-09-05', '2025-09-05')",
      ),
      throwsA(anything),
    );
  });
}
