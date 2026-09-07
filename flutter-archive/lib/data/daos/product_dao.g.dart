// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_dao.dart';

// ignore_for_file: type=lint
mixin _$ProductDaoMixin on DatabaseAccessor<DeepPocketsDatabase> {
  $ProductsTable get products => attachedDatabase.products;
  $RetailersTable get retailers => attachedDatabase.retailers;
  $ProductPricesTable get productPrices => attachedDatabase.productPrices;
  $AppUsersTable get appUsers => attachedDatabase.appUsers;
  $PurchaseHistoriesTable get purchaseHistories =>
      attachedDatabase.purchaseHistories;
  ProductDaoManager get managers => ProductDaoManager(this);
}

class ProductDaoManager {
  final _$ProductDaoMixin _db;
  ProductDaoManager(this._db);
  $$ProductsTableTableManager get products =>
      $$ProductsTableTableManager(_db.attachedDatabase, _db.products);
  $$RetailersTableTableManager get retailers =>
      $$RetailersTableTableManager(_db.attachedDatabase, _db.retailers);
  $$ProductPricesTableTableManager get productPrices =>
      $$ProductPricesTableTableManager(_db.attachedDatabase, _db.productPrices);
  $$AppUsersTableTableManager get appUsers =>
      $$AppUsersTableTableManager(_db.attachedDatabase, _db.appUsers);
  $$PurchaseHistoriesTableTableManager get purchaseHistories =>
      $$PurchaseHistoriesTableTableManager(
        _db.attachedDatabase,
        _db.purchaseHistories,
      );
}
