import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';

import '../../domain/models/enums.dart';
import '../database.dart';
import '../tables/pocket_tables.dart';

part 'pocket_template_dao.g.dart';

/// What happened to a batch of removals.
///
/// Kept apart because the two are genuinely different: a deleted pocket is
/// gone, an archived one still holds its name for the periods that reference
/// it, and the student deserves to be told which happened.
class RemovalOutcome {
  final List<String> deleted;
  final List<String> archived;

  const RemovalOutcome({required this.deleted, required this.archived});

  int get total => deleted.length + archived.length;
}

@DriftAccessor(tables: [UserPocketTemplates, PocketCatalogueEntries])
class PocketTemplateDao extends DatabaseAccessor<DeepPocketsDatabase>
    with _$PocketTemplateDaoMixin {
  PocketTemplateDao(super.db);

  static const _uuid = Uuid();

  // ── Catalogue ─────────────────────────────────────────────────────────────

  Future<List<PocketCatalogueRow>> catalogue() =>
      (select(pocketCatalogueEntries)
            ..orderBy([(c) => OrderingTerm.asc(c.displayOrder)]))
          .get();

  Future<bool> catalogueIsEmpty() async {
    final row = await (selectOnly(pocketCatalogueEntries)
          ..addColumns([pocketCatalogueEntries.catalogueId.count()]))
        .getSingle();
    return (row.read(pocketCatalogueEntries.catalogueId.count()) ?? 0) == 0;
  }

  /// The catalogue entries matching a set of questionnaire answer keys, plus
  /// every entry with no `suggest_when` — those are suggested to everyone.
  Future<List<PocketCatalogueRow>> suggestionsFor(Set<String> answerKeys) async {
    final all = await catalogue();
    return all.where((entry) {
      final when = entry.suggestWhen;
      if (when == null || when.isEmpty) return true;
      final keys = when.split(',').map((k) => k.trim());
      return keys.any(answerKeys.contains);
    }).toList(growable: false);
  }

  // ── Templates ─────────────────────────────────────────────────────────────

  /// The student's active pockets, in display order. BR-09 caps this at ten;
  /// the check lives in `domain/rules/allocation.dart`.
  Future<List<PocketTemplateRow>> activeTemplates(String userId) =>
      (select(userPocketTemplates)
            ..where((t) => t.userId.equals(userId) & t.isActive.equals(true))
            ..orderBy([(t) => OrderingTerm.asc(t.displayOrder)]))
          .get();

  Stream<List<PocketTemplateRow>> watchActiveTemplates(String userId) =>
      (select(userPocketTemplates)
            ..where((t) => t.userId.equals(userId) & t.isActive.equals(true))
            ..orderBy([(t) => OrderingTerm.asc(t.displayOrder)]))
          .watch();

  /// Every template including retired ones, so a historical pocket keeps its
  /// name on an old period's screen.
  Future<List<PocketTemplateRow>> allTemplates(String userId) =>
      (select(userPocketTemplates)
            ..where((t) => t.userId.equals(userId))
            ..orderBy([(t) => OrderingTerm.asc(t.displayOrder)]))
          .get();

  Future<PocketTemplateRow?> byId(String templateId) =>
      (select(userPocketTemplates)..where((t) => t.templateId.equals(templateId)))
          .getSingleOrNull();

  Future<String> createTemplate({
    required String userId,
    required String name,
    required bool isEssential,
    required int colourIndex,
    required int displayOrder,
    String? catalogueId,
    RolloverPolicy rolloverPolicy = RolloverPolicy.carryOver,
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    final id = _uuid.v4();
    await into(userPocketTemplates).insert(
      UserPocketTemplatesCompanion.insert(
        templateId: id,
        userId: userId,
        name: name,
        catalogueId: Value(catalogueId),
        isEssential: Value(isEssential),
        colourIndex: colourIndex,
        displayOrder: displayOrder,
        rolloverPolicy: Value(rolloverPolicy),
        createdAt: timestamp,
        updatedAt: timestamp,
      ),
    );
    return id;
  }

  Future<void> rename(String templateId, String name, {DateTime? now}) =>
      _write(templateId, UserPocketTemplatesCompanion(
        name: Value(name),
        updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
      ));

  Future<void> setColour(String templateId, int colourIndex, {DateTime? now}) =>
      _write(templateId, UserPocketTemplatesCompanion(
        colourIndex: Value(colourIndex),
        updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
      ));

  /// `is_essential` is the student's to set, on any pocket including one they
  /// invented. It is what turns the acute alert into a lock.
  Future<void> setEssential(String templateId, bool essential, {DateTime? now}) =>
      _write(templateId, UserPocketTemplatesCompanion(
        isEssential: Value(essential),
        updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
      ));

  Future<void> setRolloverPolicy(String templateId, RolloverPolicy policy,
          {DateTime? now}) =>
      _write(templateId, UserPocketTemplatesCompanion(
        rolloverPolicy: Value(policy),
        updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
      ));

  /// Retired, not deleted — the name has to survive on old periods' screens.
  Future<void> archive(String templateId, {DateTime? now}) {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    return _write(templateId, UserPocketTemplatesCompanion(
      isActive: const Value(false),
      archivedAt: Value(timestamp),
      updatedAt: Value(timestamp),
    ));
  }

  Future<void> reorder(List<String> templateIdsInOrder, {DateTime? now}) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    await batch((b) {
      for (var i = 0; i < templateIdsInOrder.length; i++) {
        b.update(
          userPocketTemplates,
          UserPocketTemplatesCompanion(
            displayOrder: Value(i),
            updatedAt: Value(timestamp),
          ),
          where: (t) => t.templateId.equals(templateIdsInOrder[i]),
        );
      }
    });
  }

  /// How many ledger lines have ever been written against a template.
  ///
  /// Decides whether a pocket can be deleted outright or must be archived: a
  /// pocket with history has to keep its name, or an old period's screen shows
  /// a spend against nothing.
  Future<Map<String, int>> transactionCounts(String userId) async {
    final rows = await customSelect(
      'SELECT bp.template_id AS template_id, COUNT(t.transaction_id) AS n '
      'FROM budget_pocket bp '
      'LEFT JOIN transaction_record t ON t.pocket_id = bp.pocket_id '
      'JOIN user_pocket_template tpl ON tpl.template_id = bp.template_id '
      'WHERE tpl.user_id = ? '
      'GROUP BY bp.template_id',
      variables: [Variable.withString(userId)],
      readsFrom: {userPocketTemplates},
    ).get();

    return {
      for (final row in rows)
        row.read<String>('template_id'): row.read<int>('n'),
    };
  }

  /// Removes a pocket for good.
  ///
  /// Only safe when nothing has ever been spent from it — the schema keeps
  /// pockets rather than deleting them precisely so history stays readable, and
  /// [archive] is the right call for anything the student has actually used.
  /// This exists for the pocket added by mistake two minutes ago.
  ///
  /// Returns false and changes nothing when the pocket has history.
  Future<bool> deleteIfUnused(String templateId) async {
    return transaction(() async {
      final used = await customSelect(
        'SELECT COUNT(*) AS n FROM transaction_record t '
        'JOIN budget_pocket bp ON bp.pocket_id = t.pocket_id '
        'WHERE bp.template_id = ?',
        variables: [Variable.withString(templateId)],
      ).getSingle();
      if (used.read<int>('n') > 0) return false;

      // The period rows go with it. Nothing references them once the ledger is
      // known to be empty.
      await customStatement(
        'DELETE FROM budget_pocket WHERE template_id = ?',
        [templateId],
      );
      await (delete(userPocketTemplates)
            ..where((t) => t.templateId.equals(templateId)))
          .go();
      return true;
    });
  }

  /// Removes several pockets at once, archiving the ones with history and
  /// deleting the ones without.
  ///
  /// One transaction, so a multi-select either takes effect completely or not
  /// at all rather than leaving the student half-way through a change they
  /// cannot see.
  Future<RemovalOutcome> removeAll(
    Iterable<String> templateIds, {
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    final deleted = <String>[];
    final archived = <String>[];

    await transaction(() async {
      for (final id in templateIds) {
        final wasDeleted = await deleteIfUnused(id);
        if (wasDeleted) {
          deleted.add(id);
        } else {
          await _write(
            id,
            UserPocketTemplatesCompanion(
              isActive: const Value(false),
              archivedAt: Value(timestamp),
              updatedAt: Value(timestamp),
            ),
          );
          archived.add(id);
        }
      }
    });

    return RemovalOutcome(deleted: deleted, archived: archived);
  }

  /// Brings an archived pocket back.
  Future<void> restore(String templateId, {DateTime? now}) => _write(
        templateId,
        UserPocketTemplatesCompanion(
          isActive: const Value(true),
          archivedAt: const Value(null),
          updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
        ),
      );

  Future<List<PocketTemplateRow>> archivedTemplates(String userId) =>
      (select(userPocketTemplates)
            ..where((t) => t.userId.equals(userId) & t.isActive.equals(false))
            ..orderBy([(t) => OrderingTerm.asc(t.displayOrder)]))
          .get();

  Future<void> _write(String templateId, UserPocketTemplatesCompanion values) =>
      (update(userPocketTemplates)
            ..where((t) => t.templateId.equals(templateId)))
          .write(values);
}
