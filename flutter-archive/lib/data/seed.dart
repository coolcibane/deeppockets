import 'package:drift/drift.dart';

import 'database.dart';

/// The suggestion catalogue.
///
/// These are proposals, not a fixed list. The adaptive model replaced the fixed
/// seven-pocket one precisely so a student can add a pocket that appears
/// nowhere here — a res student paying into a stokvel, someone with a child.
/// `default_essential` marks the ones a DUT residence student genuinely cannot
/// skip: food, the transport that gets them to campus, the data that gets them
/// into a lecture, and the materials the course requires.
///
/// `suggest_when` holds the questionnaire answer keys that cause the pocket to
/// be proposed. An entry with no keys is proposed to everyone.
class PocketCatalogueSeed {
  const PocketCatalogueSeed._();

  static const List<({
    String id,
    String name,
    String description,
    bool essential,
    String? suggestWhen,
  })> entries = [
    (
      id: 'cat-groceries',
      name: 'Groceries',
      description: 'Food you cook in res — the biggest lever you have.',
      essential: true,
      suggestWhen: null,
    ),
    (
      id: 'cat-prepared-food',
      name: 'Prepared Food',
      description: 'Campus cafeteria, takeaways, the pie between lectures.',
      essential: false,
      suggestWhen: 'no_kitchen,eats_on_campus',
    ),
    (
      id: 'cat-transport',
      name: 'Transport',
      description: 'Taxi fare to campus and home at the end of term.',
      essential: true,
      suggestWhen: null,
    ),
    (
      id: 'cat-data',
      name: 'Data & Airtime',
      description: 'Bundles for lectures and submissions when res wifi drops.',
      essential: true,
      suggestWhen: null,
    ),
    (
      id: 'cat-laundry',
      name: 'Laundry',
      description: 'Res machines, or the laundromat down the road.',
      essential: false,
      suggestWhen: 'in_residence',
    ),
    (
      id: 'cat-learning-materials',
      name: 'Learning Materials',
      description: 'Printing, prescribed books, stationery, lab coats.',
      essential: true,
      suggestWhen: null,
    ),
    (
      id: 'cat-toiletries',
      name: 'Toiletries',
      description: 'Soap, washing powder, the things that run out quietly.',
      essential: true,
      suggestWhen: null,
    ),
    (
      id: 'cat-savings',
      name: 'Savings',
      description: 'What survives the month. Set it as your sweep target.',
      essential: false,
      suggestWhen: null,
    ),
    (
      id: 'cat-social',
      name: 'Social',
      description: 'Going out, birthdays, the society subs.',
      essential: false,
      suggestWhen: null,
    ),
    (
      id: 'cat-health',
      name: 'Health',
      description: 'Clinic trips, medication, the pharmacy.',
      essential: true,
      suggestWhen: null,
    ),
    (
      id: 'cat-rent',
      name: 'Rent & Res',
      description: 'Accommodation not covered directly by the allowance.',
      essential: true,
      suggestWhen: 'pays_own_rent,off_campus',
    ),
    (
      id: 'cat-family',
      name: 'Family Support',
      description: 'Money sent home. Set it aside before anything else.',
      essential: false,
      suggestWhen: 'supports_family',
    ),
  ];

  /// Populates `pocket_catalogue` if it is empty.
  ///
  /// `insertOrIgnore` against the unique name means a re-run on an existing
  /// install adds only what is new, so shipping an extra suggestion later does
  /// not need a migration.
  static Future<void> run(DeepPocketsDatabase db) async {
    await db.batch((b) {
      for (var i = 0; i < entries.length; i++) {
        final entry = entries[i];
        b.insert(
          db.pocketCatalogueEntries,
          PocketCatalogueEntriesCompanion.insert(
            catalogueId: entry.id,
            name: entry.name,
            description: Value(entry.description),
            defaultEssential: Value(entry.essential),
            suggestWhen: Value(entry.suggestWhen),
            displayOrder: i,
          ),
          mode: InsertMode.insertOrIgnore,
        );
      }
    });
  }
}
