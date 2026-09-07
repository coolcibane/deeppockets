import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/domain/rules/allocation.dart';
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-313 .. T-326 — adding and removing pockets.
///
/// The important rule is that removal is not always deletion. A pocket that has
/// been spent from keeps its name, because an old period's screen would
/// otherwise show a transaction against nothing.
void main() {
  late DeepPocketsDatabase db;
  late String userId;
  late String allowanceId;

  final asOf = DateTime(2025, 9, 20);

  setUp(() async {
    db = DeepPocketsDatabase(NativeDatabase.memory());
    userId = await db.userDao.createUser(
      displayName: 'Naledi',
      pinHash: 'a-hash',
      now: asOf,
    );
    allowanceId = await db.allowanceDao.createAllowance(
      userId: userId,
      total: Money.rands(6400),
      asOf: asOf,
    );
  });

  tearDown(() => db.close());

  Future<String> addPocket(String name, {int order = 0}) =>
      db.pocketTemplateDao.createTemplate(
        userId: userId,
        name: name,
        isEssential: false,
        colourIndex: order % 10,
        displayOrder: order,
        now: asOf,
      );

  Future<void> spendFrom(String templateId, {int rands = 50}) async {
    await db.budgetPocketDao.instantiatePeriod(
      allowanceId: allowanceId,
      userId: userId,
      now: asOf,
    );
    final pockets = await db.budgetPocketDao.pocketsFor(allowanceId);
    final pocket = pockets.firstWhere((p) => p.templateId == templateId);
    await db.budgetPocketDao.saveAllocations(
      {pocket.pocketId!: Money.rands(500)},
      now: asOf,
    );
    await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocket.pocketId!,
      amount: Money.rands(rands),
      occurredAt: asOf,
      now: asOf,
    );
  }

  group('adding', () {
    test('T-313 a new pocket appears in the active list', () async {
      await addPocket('Stokvel');
      final active = await db.pocketTemplateDao.activeTemplates(userId);

      expect(active.map((t) => t.name), ['Stokvel']);
      // The adaptive model exists so a student can invent a pocket that appears
      // nowhere in the catalogue.
      expect(active.single.catalogueId, isNull);
    });

    test('T-314 two pockets cannot share a name', () async {
      await addPocket('Groceries');
      // UNIQUE (user_id, name) in the schema.
      await expectLater(addPocket('Groceries', order: 1), throwsA(anything));
    });

    test('T-315 a pocket added mid-period gets a row for that period',
        () async {
      final id = await addPocket('Groceries');
      await db.budgetPocketDao.instantiatePeriod(
        allowanceId: allowanceId,
        userId: userId,
        now: asOf,
      );

      final pockets = await db.budgetPocketDao.pocketsFor(allowanceId);
      expect(pockets.map((p) => p.templateId), contains(id));
      // It starts at nothing; the student divides the money themselves.
      expect(pockets.single.allocated, Money.zero);
    });
  });

  group('removing an unused pocket', () {
    test('T-316 is a real delete', () async {
      final id = await addPocket('Mistake');
      final deleted = await db.pocketTemplateDao.deleteIfUnused(id);

      expect(deleted, isTrue);
      expect(await db.pocketTemplateDao.byId(id), isNull);
      expect(await db.pocketTemplateDao.activeTemplates(userId), isEmpty);
    });

    test('T-317 takes its empty period rows with it', () async {
      final id = await addPocket('Mistake');
      await db.budgetPocketDao.instantiatePeriod(
        allowanceId: allowanceId,
        userId: userId,
        now: asOf,
      );
      expect(await db.budgetPocketDao.pocketsFor(allowanceId), hasLength(1));

      await db.pocketTemplateDao.deleteIfUnused(id);
      expect(await db.budgetPocketDao.pocketsFor(allowanceId), isEmpty);
    });
  });

  group('removing a pocket with history', () {
    test('T-318 is refused as a delete', () async {
      final id = await addPocket('Groceries');
      await spendFrom(id);

      final deleted = await db.pocketTemplateDao.deleteIfUnused(id);
      expect(deleted, isFalse);
      // Still there, and still named.
      expect((await db.pocketTemplateDao.byId(id))!.name, 'Groceries');
    });

    test('T-319 the ledger survives a refused delete', () async {
      final id = await addPocket('Groceries');
      await spendFrom(id, rands: 80);

      await db.pocketTemplateDao.deleteIfUnused(id);

      final pockets = await db.budgetPocketDao.pocketsFor(allowanceId);
      expect(pockets.single.spent, Money.rands(80));
    });

    test('T-320 archiving keeps the name for old periods', () async {
      final id = await addPocket('Groceries');
      await spendFrom(id);
      await db.pocketTemplateDao.archive(id, now: asOf);

      expect(await db.pocketTemplateDao.activeTemplates(userId), isEmpty);
      final archived = await db.pocketTemplateDao.archivedTemplates(userId);
      expect(archived.single.name, 'Groceries');
      expect(archived.single.archivedAt, isNotNull);
    });

    test('T-321 an archived pocket can come back', () async {
      final id = await addPocket('Groceries');
      await spendFrom(id);
      await db.pocketTemplateDao.archive(id, now: asOf);
      await db.pocketTemplateDao.restore(id, now: asOf);

      final active = await db.pocketTemplateDao.activeTemplates(userId);
      expect(active.single.name, 'Groceries');
      expect(active.single.archivedAt, isNull);
    });
  });

  group('removing several at once', () {
    test('T-322 deletes the unused and archives the used', () async {
      final used = await addPocket('Groceries', order: 0);
      final unusedA = await addPocket('Gym', order: 1);
      final unusedB = await addPocket('Stokvel', order: 2);
      await spendFrom(used);

      final outcome = await db.pocketTemplateDao.removeAll(
        [used, unusedA, unusedB],
        now: asOf,
      );

      expect(outcome.total, 3);
      expect(outcome.archived, [used]);
      expect(outcome.deleted, unorderedEquals([unusedA, unusedB]));
      expect(await db.pocketTemplateDao.activeTemplates(userId), isEmpty);
    });

    test('T-323 the two outcomes are reported apart', () async {
      // The student is told which happened, because "removed" would be a lie
      // about the archived one — its name is still on last month's screen.
      final used = await addPocket('Groceries');
      await spendFrom(used);

      final outcome =
          await db.pocketTemplateDao.removeAll([used], now: asOf);
      expect(outcome.deleted, isEmpty);
      expect(outcome.archived, hasLength(1));
    });

    test('T-324 removing nothing is harmless', () async {
      await addPocket('Groceries');
      final outcome = await db.pocketTemplateDao.removeAll([], now: asOf);

      expect(outcome.total, 0);
      expect(await db.pocketTemplateDao.activeTemplates(userId), hasLength(1));
    });
  });

  group('BR-09', () {
    test('T-325 the rule that guards the screen is the domain rule', () async {
      for (var i = 0; i < 4; i++) {
        await addPocket('Pocket $i', order: i);
      }
      final active = await db.pocketTemplateDao.activeTemplates(userId);

      // Removing two of four leaves two, which the allocation rules reject —
      // the screen disables the button using exactly this.
      final remaining = active.length - 2;
      expect(remaining, lessThan(minimumPockets));
      expect(active.length - 1, greaterThanOrEqualTo(minimumPockets));
    });

    test('T-326 transaction counts drive the delete-or-archive decision',
        () async {
      final used = await addPocket('Groceries', order: 0);
      final unused = await addPocket('Gym', order: 1);
      await spendFrom(used);

      final counts = await db.pocketTemplateDao.transactionCounts(userId);
      expect(counts[used], greaterThan(0));
      expect(counts[unused] ?? 0, 0);
    });
  });
}
