// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'allowance_dao.dart';

// ignore_for_file: type=lint
mixin _$AllowanceDaoMixin on DatabaseAccessor<DeepPocketsDatabase> {
  $AppUsersTable get appUsers => attachedDatabase.appUsers;
  $AllowancesTable get allowances => attachedDatabase.allowances;
  AllowanceDaoManager get managers => AllowanceDaoManager(this);
}

class AllowanceDaoManager {
  final _$AllowanceDaoMixin _db;
  AllowanceDaoManager(this._db);
  $$AppUsersTableTableManager get appUsers =>
      $$AppUsersTableTableManager(_db.attachedDatabase, _db.appUsers);
  $$AllowancesTableTableManager get allowances =>
      $$AllowancesTableTableManager(_db.attachedDatabase, _db.allowances);
}
