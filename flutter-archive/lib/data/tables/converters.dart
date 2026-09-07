import 'package:drift/drift.dart';

import '../../domain/models/enums.dart';

/// Converters between the domain enums and the exact text the schema's
/// `CHECK (x IN (...))` constraints allow.
///
/// The check constraint stays on the column as well. The converter stops a typo
/// at compile time; the constraint stops one that arrives from a sync.
class _WireConverter<T> extends TypeConverter<T, String> {
  const _WireConverter(this._toWire, this._fromWire);

  final String Function(T) _toWire;
  final T Function(String) _fromWire;

  @override
  T fromSql(String fromDb) => _fromWire(fromDb);

  @override
  String toSql(T value) => _toWire(value);
}

const payoutStatusConverter = _WireConverter<PayoutStatus>(
  _payoutWire,
  PayoutStatus.fromWire,
);
String _payoutWire(PayoutStatus v) => v.wire;

const allowanceSourceConverter = _WireConverter<AllowanceSource>(
  _allowanceSourceWire,
  AllowanceSource.fromWire,
);
String _allowanceSourceWire(AllowanceSource v) => v.wire;

const rolloverPolicyConverter = _WireConverter<RolloverPolicy>(
  _rolloverPolicyWire,
  RolloverPolicy.fromWire,
);
String _rolloverPolicyWire(RolloverPolicy v) => v.wire;

const rolloverActionConverter = _WireConverter<RolloverAction>(
  _rolloverActionWire,
  RolloverAction.fromWire,
);
String _rolloverActionWire(RolloverAction v) => v.wire;

const entryMethodConverter = _WireConverter<EntryMethod>(
  _entryMethodWire,
  EntryMethod.fromWire,
);
String _entryMethodWire(EntryMethod v) => v.wire;

const syncStatusConverter = _WireConverter<SyncStatus>(
  _syncStatusWire,
  SyncStatus.fromWire,
);
String _syncStatusWire(SyncStatus v) => v.wire;

const retailerTypeConverter = _WireConverter<RetailerType>(
  _retailerTypeWire,
  RetailerType.fromWire,
);
String _retailerTypeWire(RetailerType v) => v.wire;

const packUnitConverter = _WireConverter<PackUnit>(
  _packUnitWire,
  PackUnit.fromWire,
);
String _packUnitWire(PackUnit v) => v.wire;

const preferenceTypeConverter = _WireConverter<PreferenceType>(
  _preferenceTypeWire,
  PreferenceType.fromWire,
);
String _preferenceTypeWire(PreferenceType v) => v.wire;
