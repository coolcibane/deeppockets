// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'transaction_dao.dart';

// ignore_for_file: type=lint
mixin _$TransactionDaoMixin on DatabaseAccessor<DeepPocketsDatabase> {
  $AppUsersTable get appUsers => attachedDatabase.appUsers;
  $AllowancesTable get allowances => attachedDatabase.allowances;
  $PocketCatalogueEntriesTable get pocketCatalogueEntries =>
      attachedDatabase.pocketCatalogueEntries;
  $UserPocketTemplatesTable get userPocketTemplates =>
      attachedDatabase.userPocketTemplates;
  $BudgetPocketsTable get budgetPockets => attachedDatabase.budgetPockets;
  $TransactionRecordsTable get transactionRecords =>
      attachedDatabase.transactionRecords;
  TransactionDaoManager get managers => TransactionDaoManager(this);
}

class TransactionDaoManager {
  final _$TransactionDaoMixin _db;
  TransactionDaoManager(this._db);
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
  $$TransactionRecordsTableTableManager get transactionRecords =>
      $$TransactionRecordsTableTableManager(
        _db.attachedDatabase,
        _db.transactionRecords,
      );
}
