// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'budget_pocket_dao.dart';

// ignore_for_file: type=lint
mixin _$BudgetPocketDaoMixin on DatabaseAccessor<DeepPocketsDatabase> {
  $AppUsersTable get appUsers => attachedDatabase.appUsers;
  $AllowancesTable get allowances => attachedDatabase.allowances;
  $PocketCatalogueEntriesTable get pocketCatalogueEntries =>
      attachedDatabase.pocketCatalogueEntries;
  $UserPocketTemplatesTable get userPocketTemplates =>
      attachedDatabase.userPocketTemplates;
  $BudgetPocketsTable get budgetPockets => attachedDatabase.budgetPockets;
  $PocketRolloversTable get pocketRollovers => attachedDatabase.pocketRollovers;
  $SavingsGoalsTable get savingsGoals => attachedDatabase.savingsGoals;
  BudgetPocketDaoManager get managers => BudgetPocketDaoManager(this);
}

class BudgetPocketDaoManager {
  final _$BudgetPocketDaoMixin _db;
  BudgetPocketDaoManager(this._db);
  $$AppUsersTableTableManager get appUsers =>
      $$AppUsersTableTableManager(_db.attachedDatabase, _db.appUsers);
  $$AllowancesTableTableManager get allowances =>
      $$AllowancesTableTableManager(_db.attachedDatabase, _db.allowances);
  $$PocketCatalogueEntriesTableTableManager get pocketCatalogueEntries =>
      $$PocketCatalogueEntriesTableTableManager(
        _db.attachedDatabase,
        _db.pocketCatalogueEntries,
      );
  $$UserPocketTemplatesTableTableManager get userPocketTemplates =>
      $$UserPocketTemplatesTableTableManager(
        _db.attachedDatabase,
        _db.userPocketTemplates,
      );
  $$BudgetPocketsTableTableManager get budgetPockets =>
      $$BudgetPocketsTableTableManager(_db.attachedDatabase, _db.budgetPockets);
  $$PocketRolloversTableTableManager get pocketRollovers =>
      $$PocketRolloversTableTableManager(
        _db.attachedDatabase,
        _db.pocketRollovers,
      );
  $$SavingsGoalsTableTableManager get savingsGoals =>
      $$SavingsGoalsTableTableManager(_db.attachedDatabase, _db.savingsGoals);
}
