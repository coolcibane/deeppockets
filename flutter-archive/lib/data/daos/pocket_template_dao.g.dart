// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pocket_template_dao.dart';

// ignore_for_file: type=lint
mixin _$PocketTemplateDaoMixin on DatabaseAccessor<DeepPocketsDatabase> {
  $AppUsersTable get appUsers => attachedDatabase.appUsers;
  $PocketCatalogueEntriesTable get pocketCatalogueEntries =>
      attachedDatabase.pocketCatalogueEntries;
  $UserPocketTemplatesTable get userPocketTemplates =>
      attachedDatabase.userPocketTemplates;
  PocketTemplateDaoManager get managers => PocketTemplateDaoManager(this);
}

class PocketTemplateDaoManager {
  final _$PocketTemplateDaoMixin _db;
  PocketTemplateDaoManager(this._db);
  $$AppUsersTableTableManager get appUsers =>
      $$AppUsersTableTableManager(_db.attachedDatabase, _db.appUsers);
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
}
