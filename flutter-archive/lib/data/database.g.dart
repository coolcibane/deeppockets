// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'database.dart';

// ignore_for_file: type=lint
class $AppUsersTable extends AppUsers
    with TableInfo<$AppUsersTable, AppUserRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $AppUsersTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>(
    'user_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _displayNameMeta = const VerificationMeta(
    'displayName',
  );
  @override
  late final GeneratedColumn<String> displayName = GeneratedColumn<String>(
    'display_name',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _pinHashMeta = const VerificationMeta(
    'pinHash',
  );
  @override
  late final GeneratedColumn<String> pinHash = GeneratedColumn<String>(
    'pin_hash',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _biometricEnabledMeta = const VerificationMeta(
    'biometricEnabled',
  );
  @override
  late final GeneratedColumn<bool> biometricEnabled = GeneratedColumn<bool>(
    'biometric_enabled',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("biometric_enabled" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _onboardingCompleteMeta =
      const VerificationMeta('onboardingComplete');
  @override
  late final GeneratedColumn<bool> onboardingComplete = GeneratedColumn<bool>(
    'onboarding_complete',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("onboarding_complete" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _createdAtMeta = const VerificationMeta(
    'createdAt',
  );
  @override
  late final GeneratedColumn<String> createdAt = GeneratedColumn<String>(
    'created_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _updatedAtMeta = const VerificationMeta(
    'updatedAt',
  );
  @override
  late final GeneratedColumn<String> updatedAt = GeneratedColumn<String>(
    'updated_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    userId,
    displayName,
    pinHash,
    biometricEnabled,
    onboardingComplete,
    createdAt,
    updatedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'app_user';
  @override
  VerificationContext validateIntegrity(
    Insertable<AppUserRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('user_id')) {
      context.handle(
        _userIdMeta,
        userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta),
      );
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('display_name')) {
      context.handle(
        _displayNameMeta,
        displayName.isAcceptableOrUnknown(
          data['display_name']!,
          _displayNameMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_displayNameMeta);
    }
    if (data.containsKey('pin_hash')) {
      context.handle(
        _pinHashMeta,
        pinHash.isAcceptableOrUnknown(data['pin_hash']!, _pinHashMeta),
      );
    } else if (isInserting) {
      context.missing(_pinHashMeta);
    }
    if (data.containsKey('biometric_enabled')) {
      context.handle(
        _biometricEnabledMeta,
        biometricEnabled.isAcceptableOrUnknown(
          data['biometric_enabled']!,
          _biometricEnabledMeta,
        ),
      );
    }
    if (data.containsKey('onboarding_complete')) {
      context.handle(
        _onboardingCompleteMeta,
        onboardingComplete.isAcceptableOrUnknown(
          data['onboarding_complete']!,
          _onboardingCompleteMeta,
        ),
      );
    }
    if (data.containsKey('created_at')) {
      context.handle(
        _createdAtMeta,
        createdAt.isAcceptableOrUnknown(data['created_at']!, _createdAtMeta),
      );
    } else if (isInserting) {
      context.missing(_createdAtMeta);
    }
    if (data.containsKey('updated_at')) {
      context.handle(
        _updatedAtMeta,
        updatedAt.isAcceptableOrUnknown(data['updated_at']!, _updatedAtMeta),
      );
    } else if (isInserting) {
      context.missing(_updatedAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {userId};
  @override
  AppUserRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return AppUserRow(
      userId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}user_id'],
      )!,
      displayName: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}display_name'],
      )!,
      pinHash: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}pin_hash'],
      )!,
      biometricEnabled: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}biometric_enabled'],
      )!,
      onboardingComplete: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}onboarding_complete'],
      )!,
      createdAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}created_at'],
      )!,
      updatedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}updated_at'],
      )!,
    );
  }

  @override
  $AppUsersTable createAlias(String alias) {
    return $AppUsersTable(attachedDatabase, alias);
  }
}

class AppUserRow extends DataClass implements Insertable<AppUserRow> {
  final String userId;
  final String displayName;

  /// NFR-04. Never plaintext.
  final String pinHash;
  final bool biometricEnabled;
  final bool onboardingComplete;
  final String createdAt;
  final String updatedAt;
  const AppUserRow({
    required this.userId,
    required this.displayName,
    required this.pinHash,
    required this.biometricEnabled,
    required this.onboardingComplete,
    required this.createdAt,
    required this.updatedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['user_id'] = Variable<String>(userId);
    map['display_name'] = Variable<String>(displayName);
    map['pin_hash'] = Variable<String>(pinHash);
    map['biometric_enabled'] = Variable<bool>(biometricEnabled);
    map['onboarding_complete'] = Variable<bool>(onboardingComplete);
    map['created_at'] = Variable<String>(createdAt);
    map['updated_at'] = Variable<String>(updatedAt);
    return map;
  }

  AppUsersCompanion toCompanion(bool nullToAbsent) {
    return AppUsersCompanion(
      userId: Value(userId),
      displayName: Value(displayName),
      pinHash: Value(pinHash),
      biometricEnabled: Value(biometricEnabled),
      onboardingComplete: Value(onboardingComplete),
      createdAt: Value(createdAt),
      updatedAt: Value(updatedAt),
    );
  }

  factory AppUserRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return AppUserRow(
      userId: serializer.fromJson<String>(json['userId']),
      displayName: serializer.fromJson<String>(json['displayName']),
      pinHash: serializer.fromJson<String>(json['pinHash']),
      biometricEnabled: serializer.fromJson<bool>(json['biometricEnabled']),
      onboardingComplete: serializer.fromJson<bool>(json['onboardingComplete']),
      createdAt: serializer.fromJson<String>(json['createdAt']),
      updatedAt: serializer.fromJson<String>(json['updatedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'userId': serializer.toJson<String>(userId),
      'displayName': serializer.toJson<String>(displayName),
      'pinHash': serializer.toJson<String>(pinHash),
      'biometricEnabled': serializer.toJson<bool>(biometricEnabled),
      'onboardingComplete': serializer.toJson<bool>(onboardingComplete),
      'createdAt': serializer.toJson<String>(createdAt),
      'updatedAt': serializer.toJson<String>(updatedAt),
    };
  }

  AppUserRow copyWith({
    String? userId,
    String? displayName,
    String? pinHash,
    bool? biometricEnabled,
    bool? onboardingComplete,
    String? createdAt,
    String? updatedAt,
  }) => AppUserRow(
    userId: userId ?? this.userId,
    displayName: displayName ?? this.displayName,
    pinHash: pinHash ?? this.pinHash,
    biometricEnabled: biometricEnabled ?? this.biometricEnabled,
    onboardingComplete: onboardingComplete ?? this.onboardingComplete,
    createdAt: createdAt ?? this.createdAt,
    updatedAt: updatedAt ?? this.updatedAt,
  );
  AppUserRow copyWithCompanion(AppUsersCompanion data) {
    return AppUserRow(
      userId: data.userId.present ? data.userId.value : this.userId,
      displayName: data.displayName.present
          ? data.displayName.value
          : this.displayName,
      pinHash: data.pinHash.present ? data.pinHash.value : this.pinHash,
      biometricEnabled: data.biometricEnabled.present
          ? data.biometricEnabled.value
          : this.biometricEnabled,
      onboardingComplete: data.onboardingComplete.present
          ? data.onboardingComplete.value
          : this.onboardingComplete,
      createdAt: data.createdAt.present ? data.createdAt.value : this.createdAt,
      updatedAt: data.updatedAt.present ? data.updatedAt.value : this.updatedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('AppUserRow(')
          ..write('userId: $userId, ')
          ..write('displayName: $displayName, ')
          ..write('pinHash: $pinHash, ')
          ..write('biometricEnabled: $biometricEnabled, ')
          ..write('onboardingComplete: $onboardingComplete, ')
          ..write('createdAt: $createdAt, ')
          ..write('updatedAt: $updatedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    userId,
    displayName,
    pinHash,
    biometricEnabled,
    onboardingComplete,
    createdAt,
    updatedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AppUserRow &&
          other.userId == this.userId &&
          other.displayName == this.displayName &&
          other.pinHash == this.pinHash &&
          other.biometricEnabled == this.biometricEnabled &&
          other.onboardingComplete == this.onboardingComplete &&
          other.createdAt == this.createdAt &&
          other.updatedAt == this.updatedAt);
}

class AppUsersCompanion extends UpdateCompanion<AppUserRow> {
  final Value<String> userId;
  final Value<String> displayName;
  final Value<String> pinHash;
  final Value<bool> biometricEnabled;
  final Value<bool> onboardingComplete;
  final Value<String> createdAt;
  final Value<String> updatedAt;
  final Value<int> rowid;
  const AppUsersCompanion({
    this.userId = const Value.absent(),
    this.displayName = const Value.absent(),
    this.pinHash = const Value.absent(),
    this.biometricEnabled = const Value.absent(),
    this.onboardingComplete = const Value.absent(),
    this.createdAt = const Value.absent(),
    this.updatedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  AppUsersCompanion.insert({
    required String userId,
    required String displayName,
    required String pinHash,
    this.biometricEnabled = const Value.absent(),
    this.onboardingComplete = const Value.absent(),
    required String createdAt,
    required String updatedAt,
    this.rowid = const Value.absent(),
  }) : userId = Value(userId),
       displayName = Value(displayName),
       pinHash = Value(pinHash),
       createdAt = Value(createdAt),
       updatedAt = Value(updatedAt);
  static Insertable<AppUserRow> custom({
    Expression<String>? userId,
    Expression<String>? displayName,
    Expression<String>? pinHash,
    Expression<bool>? biometricEnabled,
    Expression<bool>? onboardingComplete,
    Expression<String>? createdAt,
    Expression<String>? updatedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (userId != null) 'user_id': userId,
      if (displayName != null) 'display_name': displayName,
      if (pinHash != null) 'pin_hash': pinHash,
      if (biometricEnabled != null) 'biometric_enabled': biometricEnabled,
      if (onboardingComplete != null) 'onboarding_complete': onboardingComplete,
      if (createdAt != null) 'created_at': createdAt,
      if (updatedAt != null) 'updated_at': updatedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  AppUsersCompanion copyWith({
    Value<String>? userId,
    Value<String>? displayName,
    Value<String>? pinHash,
    Value<bool>? biometricEnabled,
    Value<bool>? onboardingComplete,
    Value<String>? createdAt,
    Value<String>? updatedAt,
    Value<int>? rowid,
  }) {
    return AppUsersCompanion(
      userId: userId ?? this.userId,
      displayName: displayName ?? this.displayName,
      pinHash: pinHash ?? this.pinHash,
      biometricEnabled: biometricEnabled ?? this.biometricEnabled,
      onboardingComplete: onboardingComplete ?? this.onboardingComplete,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (displayName.present) {
      map['display_name'] = Variable<String>(displayName.value);
    }
    if (pinHash.present) {
      map['pin_hash'] = Variable<String>(pinHash.value);
    }
    if (biometricEnabled.present) {
      map['biometric_enabled'] = Variable<bool>(biometricEnabled.value);
    }
    if (onboardingComplete.present) {
      map['onboarding_complete'] = Variable<bool>(onboardingComplete.value);
    }
    if (createdAt.present) {
      map['created_at'] = Variable<String>(createdAt.value);
    }
    if (updatedAt.present) {
      map['updated_at'] = Variable<String>(updatedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('AppUsersCompanion(')
          ..write('userId: $userId, ')
          ..write('displayName: $displayName, ')
          ..write('pinHash: $pinHash, ')
          ..write('biometricEnabled: $biometricEnabled, ')
          ..write('onboardingComplete: $onboardingComplete, ')
          ..write('createdAt: $createdAt, ')
          ..write('updatedAt: $updatedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $AllowancesTable extends Allowances
    with TableInfo<$AllowancesTable, AllowanceRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $AllowancesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _allowanceIdMeta = const VerificationMeta(
    'allowanceId',
  );
  @override
  late final GeneratedColumn<String> allowanceId = GeneratedColumn<String>(
    'allowance_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>(
    'user_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES app_user (user_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _periodStartMeta = const VerificationMeta(
    'periodStart',
  );
  @override
  late final GeneratedColumn<String> periodStart = GeneratedColumn<String>(
    'period_start',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _periodEndMeta = const VerificationMeta(
    'periodEnd',
  );
  @override
  late final GeneratedColumn<String> periodEnd = GeneratedColumn<String>(
    'period_end',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _totalAmountCentsMeta = const VerificationMeta(
    'totalAmountCents',
  );
  @override
  late final GeneratedColumn<int> totalAmountCents = GeneratedColumn<int>(
    'total_amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _disbursedOnMeta = const VerificationMeta(
    'disbursedOn',
  );
  @override
  late final GeneratedColumn<String> disbursedOn = GeneratedColumn<String>(
    'disbursed_on',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  @override
  late final GeneratedColumnWithTypeConverter<PayoutStatus, String>
  payoutStatus = GeneratedColumn<String>(
    'payout_status',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  ).withConverter<PayoutStatus>($AllowancesTable.$converterpayoutStatus);
  @override
  late final GeneratedColumnWithTypeConverter<AllowanceSource, String> source =
      GeneratedColumn<String>(
        'source',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: false,
        defaultValue: const Constant('MANUAL'),
      ).withConverter<AllowanceSource>($AllowancesTable.$convertersource);
  static const VerificationMeta _isClosedMeta = const VerificationMeta(
    'isClosed',
  );
  @override
  late final GeneratedColumn<bool> isClosed = GeneratedColumn<bool>(
    'is_closed',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("is_closed" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _closedAtMeta = const VerificationMeta(
    'closedAt',
  );
  @override
  late final GeneratedColumn<String> closedAt = GeneratedColumn<String>(
    'closed_at',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _createdAtMeta = const VerificationMeta(
    'createdAt',
  );
  @override
  late final GeneratedColumn<String> createdAt = GeneratedColumn<String>(
    'created_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _updatedAtMeta = const VerificationMeta(
    'updatedAt',
  );
  @override
  late final GeneratedColumn<String> updatedAt = GeneratedColumn<String>(
    'updated_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    allowanceId,
    userId,
    periodStart,
    periodEnd,
    totalAmountCents,
    disbursedOn,
    payoutStatus,
    source,
    isClosed,
    closedAt,
    createdAt,
    updatedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'allowance';
  @override
  VerificationContext validateIntegrity(
    Insertable<AllowanceRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('allowance_id')) {
      context.handle(
        _allowanceIdMeta,
        allowanceId.isAcceptableOrUnknown(
          data['allowance_id']!,
          _allowanceIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_allowanceIdMeta);
    }
    if (data.containsKey('user_id')) {
      context.handle(
        _userIdMeta,
        userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta),
      );
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('period_start')) {
      context.handle(
        _periodStartMeta,
        periodStart.isAcceptableOrUnknown(
          data['period_start']!,
          _periodStartMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_periodStartMeta);
    }
    if (data.containsKey('period_end')) {
      context.handle(
        _periodEndMeta,
        periodEnd.isAcceptableOrUnknown(data['period_end']!, _periodEndMeta),
      );
    } else if (isInserting) {
      context.missing(_periodEndMeta);
    }
    if (data.containsKey('total_amount')) {
      context.handle(
        _totalAmountCentsMeta,
        totalAmountCents.isAcceptableOrUnknown(
          data['total_amount']!,
          _totalAmountCentsMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_totalAmountCentsMeta);
    }
    if (data.containsKey('disbursed_on')) {
      context.handle(
        _disbursedOnMeta,
        disbursedOn.isAcceptableOrUnknown(
          data['disbursed_on']!,
          _disbursedOnMeta,
        ),
      );
    }
    if (data.containsKey('is_closed')) {
      context.handle(
        _isClosedMeta,
        isClosed.isAcceptableOrUnknown(data['is_closed']!, _isClosedMeta),
      );
    }
    if (data.containsKey('closed_at')) {
      context.handle(
        _closedAtMeta,
        closedAt.isAcceptableOrUnknown(data['closed_at']!, _closedAtMeta),
      );
    }
    if (data.containsKey('created_at')) {
      context.handle(
        _createdAtMeta,
        createdAt.isAcceptableOrUnknown(data['created_at']!, _createdAtMeta),
      );
    } else if (isInserting) {
      context.missing(_createdAtMeta);
    }
    if (data.containsKey('updated_at')) {
      context.handle(
        _updatedAtMeta,
        updatedAt.isAcceptableOrUnknown(data['updated_at']!, _updatedAtMeta),
      );
    } else if (isInserting) {
      context.missing(_updatedAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {allowanceId};
  @override
  AllowanceRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return AllowanceRow(
      allowanceId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}allowance_id'],
      )!,
      userId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}user_id'],
      )!,
      periodStart: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}period_start'],
      )!,
      periodEnd: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}period_end'],
      )!,
      totalAmountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}total_amount'],
      )!,
      disbursedOn: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}disbursed_on'],
      ),
      payoutStatus: $AllowancesTable.$converterpayoutStatus.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}payout_status'],
        )!,
      ),
      source: $AllowancesTable.$convertersource.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}source'],
        )!,
      ),
      isClosed: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}is_closed'],
      )!,
      closedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}closed_at'],
      ),
      createdAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}created_at'],
      )!,
      updatedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}updated_at'],
      )!,
    );
  }

  @override
  $AllowancesTable createAlias(String alias) {
    return $AllowancesTable(attachedDatabase, alias);
  }

  static TypeConverter<PayoutStatus, String> $converterpayoutStatus =
      payoutStatusConverter;
  static TypeConverter<AllowanceSource, String> $convertersource =
      allowanceSourceConverter;
}

class AllowanceRow extends DataClass implements Insertable<AllowanceRow> {
  final String allowanceId;
  final String userId;

  /// ISO-8601 date. The first Friday.
  final String periodStart;

  /// ISO-8601 date. The day before the next first Friday.
  final String periodEnd;

  /// `NUMERIC(10,2)` in the reference schema; cents here.
  final int totalAmountCents;

  /// The date the money actually arrived.
  final String? disbursedOn;
  final PayoutStatus payoutStatus;
  final AllowanceSource source;

  /// Set when rollover has been applied. This is the idempotency guard for the
  /// period close: it is written inside the same transaction as the rollover
  /// rows, so a second close sees it and does nothing.
  final bool isClosed;
  final String? closedAt;
  final String createdAt;
  final String updatedAt;
  const AllowanceRow({
    required this.allowanceId,
    required this.userId,
    required this.periodStart,
    required this.periodEnd,
    required this.totalAmountCents,
    this.disbursedOn,
    required this.payoutStatus,
    required this.source,
    required this.isClosed,
    this.closedAt,
    required this.createdAt,
    required this.updatedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['allowance_id'] = Variable<String>(allowanceId);
    map['user_id'] = Variable<String>(userId);
    map['period_start'] = Variable<String>(periodStart);
    map['period_end'] = Variable<String>(periodEnd);
    map['total_amount'] = Variable<int>(totalAmountCents);
    if (!nullToAbsent || disbursedOn != null) {
      map['disbursed_on'] = Variable<String>(disbursedOn);
    }
    {
      map['payout_status'] = Variable<String>(
        $AllowancesTable.$converterpayoutStatus.toSql(payoutStatus),
      );
    }
    {
      map['source'] = Variable<String>(
        $AllowancesTable.$convertersource.toSql(source),
      );
    }
    map['is_closed'] = Variable<bool>(isClosed);
    if (!nullToAbsent || closedAt != null) {
      map['closed_at'] = Variable<String>(closedAt);
    }
    map['created_at'] = Variable<String>(createdAt);
    map['updated_at'] = Variable<String>(updatedAt);
    return map;
  }

  AllowancesCompanion toCompanion(bool nullToAbsent) {
    return AllowancesCompanion(
      allowanceId: Value(allowanceId),
      userId: Value(userId),
      periodStart: Value(periodStart),
      periodEnd: Value(periodEnd),
      totalAmountCents: Value(totalAmountCents),
      disbursedOn: disbursedOn == null && nullToAbsent
          ? const Value.absent()
          : Value(disbursedOn),
      payoutStatus: Value(payoutStatus),
      source: Value(source),
      isClosed: Value(isClosed),
      closedAt: closedAt == null && nullToAbsent
          ? const Value.absent()
          : Value(closedAt),
      createdAt: Value(createdAt),
      updatedAt: Value(updatedAt),
    );
  }

  factory AllowanceRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return AllowanceRow(
      allowanceId: serializer.fromJson<String>(json['allowanceId']),
      userId: serializer.fromJson<String>(json['userId']),
      periodStart: serializer.fromJson<String>(json['periodStart']),
      periodEnd: serializer.fromJson<String>(json['periodEnd']),
      totalAmountCents: serializer.fromJson<int>(json['totalAmountCents']),
      disbursedOn: serializer.fromJson<String?>(json['disbursedOn']),
      payoutStatus: serializer.fromJson<PayoutStatus>(json['payoutStatus']),
      source: serializer.fromJson<AllowanceSource>(json['source']),
      isClosed: serializer.fromJson<bool>(json['isClosed']),
      closedAt: serializer.fromJson<String?>(json['closedAt']),
      createdAt: serializer.fromJson<String>(json['createdAt']),
      updatedAt: serializer.fromJson<String>(json['updatedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'allowanceId': serializer.toJson<String>(allowanceId),
      'userId': serializer.toJson<String>(userId),
      'periodStart': serializer.toJson<String>(periodStart),
      'periodEnd': serializer.toJson<String>(periodEnd),
      'totalAmountCents': serializer.toJson<int>(totalAmountCents),
      'disbursedOn': serializer.toJson<String?>(disbursedOn),
      'payoutStatus': serializer.toJson<PayoutStatus>(payoutStatus),
      'source': serializer.toJson<AllowanceSource>(source),
      'isClosed': serializer.toJson<bool>(isClosed),
      'closedAt': serializer.toJson<String?>(closedAt),
      'createdAt': serializer.toJson<String>(createdAt),
      'updatedAt': serializer.toJson<String>(updatedAt),
    };
  }

  AllowanceRow copyWith({
    String? allowanceId,
    String? userId,
    String? periodStart,
    String? periodEnd,
    int? totalAmountCents,
    Value<String?> disbursedOn = const Value.absent(),
    PayoutStatus? payoutStatus,
    AllowanceSource? source,
    bool? isClosed,
    Value<String?> closedAt = const Value.absent(),
    String? createdAt,
    String? updatedAt,
  }) => AllowanceRow(
    allowanceId: allowanceId ?? this.allowanceId,
    userId: userId ?? this.userId,
    periodStart: periodStart ?? this.periodStart,
    periodEnd: periodEnd ?? this.periodEnd,
    totalAmountCents: totalAmountCents ?? this.totalAmountCents,
    disbursedOn: disbursedOn.present ? disbursedOn.value : this.disbursedOn,
    payoutStatus: payoutStatus ?? this.payoutStatus,
    source: source ?? this.source,
    isClosed: isClosed ?? this.isClosed,
    closedAt: closedAt.present ? closedAt.value : this.closedAt,
    createdAt: createdAt ?? this.createdAt,
    updatedAt: updatedAt ?? this.updatedAt,
  );
  AllowanceRow copyWithCompanion(AllowancesCompanion data) {
    return AllowanceRow(
      allowanceId: data.allowanceId.present
          ? data.allowanceId.value
          : this.allowanceId,
      userId: data.userId.present ? data.userId.value : this.userId,
      periodStart: data.periodStart.present
          ? data.periodStart.value
          : this.periodStart,
      periodEnd: data.periodEnd.present ? data.periodEnd.value : this.periodEnd,
      totalAmountCents: data.totalAmountCents.present
          ? data.totalAmountCents.value
          : this.totalAmountCents,
      disbursedOn: data.disbursedOn.present
          ? data.disbursedOn.value
          : this.disbursedOn,
      payoutStatus: data.payoutStatus.present
          ? data.payoutStatus.value
          : this.payoutStatus,
      source: data.source.present ? data.source.value : this.source,
      isClosed: data.isClosed.present ? data.isClosed.value : this.isClosed,
      closedAt: data.closedAt.present ? data.closedAt.value : this.closedAt,
      createdAt: data.createdAt.present ? data.createdAt.value : this.createdAt,
      updatedAt: data.updatedAt.present ? data.updatedAt.value : this.updatedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('AllowanceRow(')
          ..write('allowanceId: $allowanceId, ')
          ..write('userId: $userId, ')
          ..write('periodStart: $periodStart, ')
          ..write('periodEnd: $periodEnd, ')
          ..write('totalAmountCents: $totalAmountCents, ')
          ..write('disbursedOn: $disbursedOn, ')
          ..write('payoutStatus: $payoutStatus, ')
          ..write('source: $source, ')
          ..write('isClosed: $isClosed, ')
          ..write('closedAt: $closedAt, ')
          ..write('createdAt: $createdAt, ')
          ..write('updatedAt: $updatedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    allowanceId,
    userId,
    periodStart,
    periodEnd,
    totalAmountCents,
    disbursedOn,
    payoutStatus,
    source,
    isClosed,
    closedAt,
    createdAt,
    updatedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AllowanceRow &&
          other.allowanceId == this.allowanceId &&
          other.userId == this.userId &&
          other.periodStart == this.periodStart &&
          other.periodEnd == this.periodEnd &&
          other.totalAmountCents == this.totalAmountCents &&
          other.disbursedOn == this.disbursedOn &&
          other.payoutStatus == this.payoutStatus &&
          other.source == this.source &&
          other.isClosed == this.isClosed &&
          other.closedAt == this.closedAt &&
          other.createdAt == this.createdAt &&
          other.updatedAt == this.updatedAt);
}

class AllowancesCompanion extends UpdateCompanion<AllowanceRow> {
  final Value<String> allowanceId;
  final Value<String> userId;
  final Value<String> periodStart;
  final Value<String> periodEnd;
  final Value<int> totalAmountCents;
  final Value<String?> disbursedOn;
  final Value<PayoutStatus> payoutStatus;
  final Value<AllowanceSource> source;
  final Value<bool> isClosed;
  final Value<String?> closedAt;
  final Value<String> createdAt;
  final Value<String> updatedAt;
  final Value<int> rowid;
  const AllowancesCompanion({
    this.allowanceId = const Value.absent(),
    this.userId = const Value.absent(),
    this.periodStart = const Value.absent(),
    this.periodEnd = const Value.absent(),
    this.totalAmountCents = const Value.absent(),
    this.disbursedOn = const Value.absent(),
    this.payoutStatus = const Value.absent(),
    this.source = const Value.absent(),
    this.isClosed = const Value.absent(),
    this.closedAt = const Value.absent(),
    this.createdAt = const Value.absent(),
    this.updatedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  AllowancesCompanion.insert({
    required String allowanceId,
    required String userId,
    required String periodStart,
    required String periodEnd,
    required int totalAmountCents,
    this.disbursedOn = const Value.absent(),
    required PayoutStatus payoutStatus,
    this.source = const Value.absent(),
    this.isClosed = const Value.absent(),
    this.closedAt = const Value.absent(),
    required String createdAt,
    required String updatedAt,
    this.rowid = const Value.absent(),
  }) : allowanceId = Value(allowanceId),
       userId = Value(userId),
       periodStart = Value(periodStart),
       periodEnd = Value(periodEnd),
       totalAmountCents = Value(totalAmountCents),
       payoutStatus = Value(payoutStatus),
       createdAt = Value(createdAt),
       updatedAt = Value(updatedAt);
  static Insertable<AllowanceRow> custom({
    Expression<String>? allowanceId,
    Expression<String>? userId,
    Expression<String>? periodStart,
    Expression<String>? periodEnd,
    Expression<int>? totalAmountCents,
    Expression<String>? disbursedOn,
    Expression<String>? payoutStatus,
    Expression<String>? source,
    Expression<bool>? isClosed,
    Expression<String>? closedAt,
    Expression<String>? createdAt,
    Expression<String>? updatedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (allowanceId != null) 'allowance_id': allowanceId,
      if (userId != null) 'user_id': userId,
      if (periodStart != null) 'period_start': periodStart,
      if (periodEnd != null) 'period_end': periodEnd,
      if (totalAmountCents != null) 'total_amount': totalAmountCents,
      if (disbursedOn != null) 'disbursed_on': disbursedOn,
      if (payoutStatus != null) 'payout_status': payoutStatus,
      if (source != null) 'source': source,
      if (isClosed != null) 'is_closed': isClosed,
      if (closedAt != null) 'closed_at': closedAt,
      if (createdAt != null) 'created_at': createdAt,
      if (updatedAt != null) 'updated_at': updatedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  AllowancesCompanion copyWith({
    Value<String>? allowanceId,
    Value<String>? userId,
    Value<String>? periodStart,
    Value<String>? periodEnd,
    Value<int>? totalAmountCents,
    Value<String?>? disbursedOn,
    Value<PayoutStatus>? payoutStatus,
    Value<AllowanceSource>? source,
    Value<bool>? isClosed,
    Value<String?>? closedAt,
    Value<String>? createdAt,
    Value<String>? updatedAt,
    Value<int>? rowid,
  }) {
    return AllowancesCompanion(
      allowanceId: allowanceId ?? this.allowanceId,
      userId: userId ?? this.userId,
      periodStart: periodStart ?? this.periodStart,
      periodEnd: periodEnd ?? this.periodEnd,
      totalAmountCents: totalAmountCents ?? this.totalAmountCents,
      disbursedOn: disbursedOn ?? this.disbursedOn,
      payoutStatus: payoutStatus ?? this.payoutStatus,
      source: source ?? this.source,
      isClosed: isClosed ?? this.isClosed,
      closedAt: closedAt ?? this.closedAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (allowanceId.present) {
      map['allowance_id'] = Variable<String>(allowanceId.value);
    }
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (periodStart.present) {
      map['period_start'] = Variable<String>(periodStart.value);
    }
    if (periodEnd.present) {
      map['period_end'] = Variable<String>(periodEnd.value);
    }
    if (totalAmountCents.present) {
      map['total_amount'] = Variable<int>(totalAmountCents.value);
    }
    if (disbursedOn.present) {
      map['disbursed_on'] = Variable<String>(disbursedOn.value);
    }
    if (payoutStatus.present) {
      map['payout_status'] = Variable<String>(
        $AllowancesTable.$converterpayoutStatus.toSql(payoutStatus.value),
      );
    }
    if (source.present) {
      map['source'] = Variable<String>(
        $AllowancesTable.$convertersource.toSql(source.value),
      );
    }
    if (isClosed.present) {
      map['is_closed'] = Variable<bool>(isClosed.value);
    }
    if (closedAt.present) {
      map['closed_at'] = Variable<String>(closedAt.value);
    }
    if (createdAt.present) {
      map['created_at'] = Variable<String>(createdAt.value);
    }
    if (updatedAt.present) {
      map['updated_at'] = Variable<String>(updatedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('AllowancesCompanion(')
          ..write('allowanceId: $allowanceId, ')
          ..write('userId: $userId, ')
          ..write('periodStart: $periodStart, ')
          ..write('periodEnd: $periodEnd, ')
          ..write('totalAmountCents: $totalAmountCents, ')
          ..write('disbursedOn: $disbursedOn, ')
          ..write('payoutStatus: $payoutStatus, ')
          ..write('source: $source, ')
          ..write('isClosed: $isClosed, ')
          ..write('closedAt: $closedAt, ')
          ..write('createdAt: $createdAt, ')
          ..write('updatedAt: $updatedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $UserPreferencesTable extends UserPreferences
    with TableInfo<$UserPreferencesTable, UserPreferenceRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $UserPreferencesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _preferenceIdMeta = const VerificationMeta(
    'preferenceId',
  );
  @override
  late final GeneratedColumn<String> preferenceId = GeneratedColumn<String>(
    'preference_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>(
    'user_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES app_user (user_id) ON DELETE CASCADE',
    ),
  );
  @override
  late final GeneratedColumnWithTypeConverter<PreferenceType, String> prefType =
      GeneratedColumn<String>(
        'pref_type',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: true,
      ).withConverter<PreferenceType>($UserPreferencesTable.$converterprefType);
  static const VerificationMeta _prefKeyMeta = const VerificationMeta(
    'prefKey',
  );
  @override
  late final GeneratedColumn<String> prefKey = GeneratedColumn<String>(
    'pref_key',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _prefValueMeta = const VerificationMeta(
    'prefValue',
  );
  @override
  late final GeneratedColumn<String> prefValue = GeneratedColumn<String>(
    'pref_value',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    preferenceId,
    userId,
    prefType,
    prefKey,
    prefValue,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'user_preference';
  @override
  VerificationContext validateIntegrity(
    Insertable<UserPreferenceRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('preference_id')) {
      context.handle(
        _preferenceIdMeta,
        preferenceId.isAcceptableOrUnknown(
          data['preference_id']!,
          _preferenceIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_preferenceIdMeta);
    }
    if (data.containsKey('user_id')) {
      context.handle(
        _userIdMeta,
        userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta),
      );
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('pref_key')) {
      context.handle(
        _prefKeyMeta,
        prefKey.isAcceptableOrUnknown(data['pref_key']!, _prefKeyMeta),
      );
    }
    if (data.containsKey('pref_value')) {
      context.handle(
        _prefValueMeta,
        prefValue.isAcceptableOrUnknown(data['pref_value']!, _prefValueMeta),
      );
    } else if (isInserting) {
      context.missing(_prefValueMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {preferenceId};
  @override
  UserPreferenceRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return UserPreferenceRow(
      preferenceId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}preference_id'],
      )!,
      userId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}user_id'],
      )!,
      prefType: $UserPreferencesTable.$converterprefType.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}pref_type'],
        )!,
      ),
      prefKey: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}pref_key'],
      ),
      prefValue: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}pref_value'],
      )!,
    );
  }

  @override
  $UserPreferencesTable createAlias(String alias) {
    return $UserPreferencesTable(attachedDatabase, alias);
  }

  static TypeConverter<PreferenceType, String> $converterprefType =
      preferenceTypeConverter;
}

class UserPreferenceRow extends DataClass
    implements Insertable<UserPreferenceRow> {
  final String preferenceId;
  final String userId;
  final PreferenceType prefType;

  /// The question id, for QUESTIONNAIRE rows.
  final String? prefKey;
  final String prefValue;
  const UserPreferenceRow({
    required this.preferenceId,
    required this.userId,
    required this.prefType,
    this.prefKey,
    required this.prefValue,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['preference_id'] = Variable<String>(preferenceId);
    map['user_id'] = Variable<String>(userId);
    {
      map['pref_type'] = Variable<String>(
        $UserPreferencesTable.$converterprefType.toSql(prefType),
      );
    }
    if (!nullToAbsent || prefKey != null) {
      map['pref_key'] = Variable<String>(prefKey);
    }
    map['pref_value'] = Variable<String>(prefValue);
    return map;
  }

  UserPreferencesCompanion toCompanion(bool nullToAbsent) {
    return UserPreferencesCompanion(
      preferenceId: Value(preferenceId),
      userId: Value(userId),
      prefType: Value(prefType),
      prefKey: prefKey == null && nullToAbsent
          ? const Value.absent()
          : Value(prefKey),
      prefValue: Value(prefValue),
    );
  }

  factory UserPreferenceRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return UserPreferenceRow(
      preferenceId: serializer.fromJson<String>(json['preferenceId']),
      userId: serializer.fromJson<String>(json['userId']),
      prefType: serializer.fromJson<PreferenceType>(json['prefType']),
      prefKey: serializer.fromJson<String?>(json['prefKey']),
      prefValue: serializer.fromJson<String>(json['prefValue']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'preferenceId': serializer.toJson<String>(preferenceId),
      'userId': serializer.toJson<String>(userId),
      'prefType': serializer.toJson<PreferenceType>(prefType),
      'prefKey': serializer.toJson<String?>(prefKey),
      'prefValue': serializer.toJson<String>(prefValue),
    };
  }

  UserPreferenceRow copyWith({
    String? preferenceId,
    String? userId,
    PreferenceType? prefType,
    Value<String?> prefKey = const Value.absent(),
    String? prefValue,
  }) => UserPreferenceRow(
    preferenceId: preferenceId ?? this.preferenceId,
    userId: userId ?? this.userId,
    prefType: prefType ?? this.prefType,
    prefKey: prefKey.present ? prefKey.value : this.prefKey,
    prefValue: prefValue ?? this.prefValue,
  );
  UserPreferenceRow copyWithCompanion(UserPreferencesCompanion data) {
    return UserPreferenceRow(
      preferenceId: data.preferenceId.present
          ? data.preferenceId.value
          : this.preferenceId,
      userId: data.userId.present ? data.userId.value : this.userId,
      prefType: data.prefType.present ? data.prefType.value : this.prefType,
      prefKey: data.prefKey.present ? data.prefKey.value : this.prefKey,
      prefValue: data.prefValue.present ? data.prefValue.value : this.prefValue,
    );
  }

  @override
  String toString() {
    return (StringBuffer('UserPreferenceRow(')
          ..write('preferenceId: $preferenceId, ')
          ..write('userId: $userId, ')
          ..write('prefType: $prefType, ')
          ..write('prefKey: $prefKey, ')
          ..write('prefValue: $prefValue')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode =>
      Object.hash(preferenceId, userId, prefType, prefKey, prefValue);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserPreferenceRow &&
          other.preferenceId == this.preferenceId &&
          other.userId == this.userId &&
          other.prefType == this.prefType &&
          other.prefKey == this.prefKey &&
          other.prefValue == this.prefValue);
}

class UserPreferencesCompanion extends UpdateCompanion<UserPreferenceRow> {
  final Value<String> preferenceId;
  final Value<String> userId;
  final Value<PreferenceType> prefType;
  final Value<String?> prefKey;
  final Value<String> prefValue;
  final Value<int> rowid;
  const UserPreferencesCompanion({
    this.preferenceId = const Value.absent(),
    this.userId = const Value.absent(),
    this.prefType = const Value.absent(),
    this.prefKey = const Value.absent(),
    this.prefValue = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  UserPreferencesCompanion.insert({
    required String preferenceId,
    required String userId,
    required PreferenceType prefType,
    this.prefKey = const Value.absent(),
    required String prefValue,
    this.rowid = const Value.absent(),
  }) : preferenceId = Value(preferenceId),
       userId = Value(userId),
       prefType = Value(prefType),
       prefValue = Value(prefValue);
  static Insertable<UserPreferenceRow> custom({
    Expression<String>? preferenceId,
    Expression<String>? userId,
    Expression<String>? prefType,
    Expression<String>? prefKey,
    Expression<String>? prefValue,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (preferenceId != null) 'preference_id': preferenceId,
      if (userId != null) 'user_id': userId,
      if (prefType != null) 'pref_type': prefType,
      if (prefKey != null) 'pref_key': prefKey,
      if (prefValue != null) 'pref_value': prefValue,
      if (rowid != null) 'rowid': rowid,
    });
  }

  UserPreferencesCompanion copyWith({
    Value<String>? preferenceId,
    Value<String>? userId,
    Value<PreferenceType>? prefType,
    Value<String?>? prefKey,
    Value<String>? prefValue,
    Value<int>? rowid,
  }) {
    return UserPreferencesCompanion(
      preferenceId: preferenceId ?? this.preferenceId,
      userId: userId ?? this.userId,
      prefType: prefType ?? this.prefType,
      prefKey: prefKey ?? this.prefKey,
      prefValue: prefValue ?? this.prefValue,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (preferenceId.present) {
      map['preference_id'] = Variable<String>(preferenceId.value);
    }
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (prefType.present) {
      map['pref_type'] = Variable<String>(
        $UserPreferencesTable.$converterprefType.toSql(prefType.value),
      );
    }
    if (prefKey.present) {
      map['pref_key'] = Variable<String>(prefKey.value);
    }
    if (prefValue.present) {
      map['pref_value'] = Variable<String>(prefValue.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('UserPreferencesCompanion(')
          ..write('preferenceId: $preferenceId, ')
          ..write('userId: $userId, ')
          ..write('prefType: $prefType, ')
          ..write('prefKey: $prefKey, ')
          ..write('prefValue: $prefValue, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $SavingsGoalsTable extends SavingsGoals
    with TableInfo<$SavingsGoalsTable, SavingsGoalRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $SavingsGoalsTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _goalIdMeta = const VerificationMeta('goalId');
  @override
  late final GeneratedColumn<String> goalId = GeneratedColumn<String>(
    'goal_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>(
    'user_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES app_user (user_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _nameMeta = const VerificationMeta('name');
  @override
  late final GeneratedColumn<String> name = GeneratedColumn<String>(
    'name',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _targetAmountCentsMeta = const VerificationMeta(
    'targetAmountCents',
  );
  @override
  late final GeneratedColumn<int> targetAmountCents = GeneratedColumn<int>(
    'target_amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _savedAmountCentsMeta = const VerificationMeta(
    'savedAmountCents',
  );
  @override
  late final GeneratedColumn<int> savedAmountCents = GeneratedColumn<int>(
    'saved_amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _targetDateMeta = const VerificationMeta(
    'targetDate',
  );
  @override
  late final GeneratedColumn<String> targetDate = GeneratedColumn<String>(
    'target_date',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _isDefaultSweepMeta = const VerificationMeta(
    'isDefaultSweep',
  );
  @override
  late final GeneratedColumn<bool> isDefaultSweep = GeneratedColumn<bool>(
    'is_default_sweep',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("is_default_sweep" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _createdAtMeta = const VerificationMeta(
    'createdAt',
  );
  @override
  late final GeneratedColumn<String> createdAt = GeneratedColumn<String>(
    'created_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    goalId,
    userId,
    name,
    targetAmountCents,
    savedAmountCents,
    targetDate,
    isDefaultSweep,
    createdAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'savings_goal';
  @override
  VerificationContext validateIntegrity(
    Insertable<SavingsGoalRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('goal_id')) {
      context.handle(
        _goalIdMeta,
        goalId.isAcceptableOrUnknown(data['goal_id']!, _goalIdMeta),
      );
    } else if (isInserting) {
      context.missing(_goalIdMeta);
    }
    if (data.containsKey('user_id')) {
      context.handle(
        _userIdMeta,
        userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta),
      );
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('name')) {
      context.handle(
        _nameMeta,
        name.isAcceptableOrUnknown(data['name']!, _nameMeta),
      );
    } else if (isInserting) {
      context.missing(_nameMeta);
    }
    if (data.containsKey('target_amount')) {
      context.handle(
        _targetAmountCentsMeta,
        targetAmountCents.isAcceptableOrUnknown(
          data['target_amount']!,
          _targetAmountCentsMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_targetAmountCentsMeta);
    }
    if (data.containsKey('saved_amount')) {
      context.handle(
        _savedAmountCentsMeta,
        savedAmountCents.isAcceptableOrUnknown(
          data['saved_amount']!,
          _savedAmountCentsMeta,
        ),
      );
    }
    if (data.containsKey('target_date')) {
      context.handle(
        _targetDateMeta,
        targetDate.isAcceptableOrUnknown(data['target_date']!, _targetDateMeta),
      );
    }
    if (data.containsKey('is_default_sweep')) {
      context.handle(
        _isDefaultSweepMeta,
        isDefaultSweep.isAcceptableOrUnknown(
          data['is_default_sweep']!,
          _isDefaultSweepMeta,
        ),
      );
    }
    if (data.containsKey('created_at')) {
      context.handle(
        _createdAtMeta,
        createdAt.isAcceptableOrUnknown(data['created_at']!, _createdAtMeta),
      );
    } else if (isInserting) {
      context.missing(_createdAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {goalId};
  @override
  SavingsGoalRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return SavingsGoalRow(
      goalId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}goal_id'],
      )!,
      userId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}user_id'],
      )!,
      name: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}name'],
      )!,
      targetAmountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}target_amount'],
      )!,
      savedAmountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}saved_amount'],
      )!,
      targetDate: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}target_date'],
      ),
      isDefaultSweep: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}is_default_sweep'],
      )!,
      createdAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}created_at'],
      )!,
    );
  }

  @override
  $SavingsGoalsTable createAlias(String alias) {
    return $SavingsGoalsTable(attachedDatabase, alias);
  }
}

class SavingsGoalRow extends DataClass implements Insertable<SavingsGoalRow> {
  final String goalId;
  final String userId;
  final String name;
  final int targetAmountCents;
  final int savedAmountCents;
  final String? targetDate;

  /// Where surplus goes when the student nominated no goal.
  final bool isDefaultSweep;
  final String createdAt;
  const SavingsGoalRow({
    required this.goalId,
    required this.userId,
    required this.name,
    required this.targetAmountCents,
    required this.savedAmountCents,
    this.targetDate,
    required this.isDefaultSweep,
    required this.createdAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['goal_id'] = Variable<String>(goalId);
    map['user_id'] = Variable<String>(userId);
    map['name'] = Variable<String>(name);
    map['target_amount'] = Variable<int>(targetAmountCents);
    map['saved_amount'] = Variable<int>(savedAmountCents);
    if (!nullToAbsent || targetDate != null) {
      map['target_date'] = Variable<String>(targetDate);
    }
    map['is_default_sweep'] = Variable<bool>(isDefaultSweep);
    map['created_at'] = Variable<String>(createdAt);
    return map;
  }

  SavingsGoalsCompanion toCompanion(bool nullToAbsent) {
    return SavingsGoalsCompanion(
      goalId: Value(goalId),
      userId: Value(userId),
      name: Value(name),
      targetAmountCents: Value(targetAmountCents),
      savedAmountCents: Value(savedAmountCents),
      targetDate: targetDate == null && nullToAbsent
          ? const Value.absent()
          : Value(targetDate),
      isDefaultSweep: Value(isDefaultSweep),
      createdAt: Value(createdAt),
    );
  }

  factory SavingsGoalRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return SavingsGoalRow(
      goalId: serializer.fromJson<String>(json['goalId']),
      userId: serializer.fromJson<String>(json['userId']),
      name: serializer.fromJson<String>(json['name']),
      targetAmountCents: serializer.fromJson<int>(json['targetAmountCents']),
      savedAmountCents: serializer.fromJson<int>(json['savedAmountCents']),
      targetDate: serializer.fromJson<String?>(json['targetDate']),
      isDefaultSweep: serializer.fromJson<bool>(json['isDefaultSweep']),
      createdAt: serializer.fromJson<String>(json['createdAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'goalId': serializer.toJson<String>(goalId),
      'userId': serializer.toJson<String>(userId),
      'name': serializer.toJson<String>(name),
      'targetAmountCents': serializer.toJson<int>(targetAmountCents),
      'savedAmountCents': serializer.toJson<int>(savedAmountCents),
      'targetDate': serializer.toJson<String?>(targetDate),
      'isDefaultSweep': serializer.toJson<bool>(isDefaultSweep),
      'createdAt': serializer.toJson<String>(createdAt),
    };
  }

  SavingsGoalRow copyWith({
    String? goalId,
    String? userId,
    String? name,
    int? targetAmountCents,
    int? savedAmountCents,
    Value<String?> targetDate = const Value.absent(),
    bool? isDefaultSweep,
    String? createdAt,
  }) => SavingsGoalRow(
    goalId: goalId ?? this.goalId,
    userId: userId ?? this.userId,
    name: name ?? this.name,
    targetAmountCents: targetAmountCents ?? this.targetAmountCents,
    savedAmountCents: savedAmountCents ?? this.savedAmountCents,
    targetDate: targetDate.present ? targetDate.value : this.targetDate,
    isDefaultSweep: isDefaultSweep ?? this.isDefaultSweep,
    createdAt: createdAt ?? this.createdAt,
  );
  SavingsGoalRow copyWithCompanion(SavingsGoalsCompanion data) {
    return SavingsGoalRow(
      goalId: data.goalId.present ? data.goalId.value : this.goalId,
      userId: data.userId.present ? data.userId.value : this.userId,
      name: data.name.present ? data.name.value : this.name,
      targetAmountCents: data.targetAmountCents.present
          ? data.targetAmountCents.value
          : this.targetAmountCents,
      savedAmountCents: data.savedAmountCents.present
          ? data.savedAmountCents.value
          : this.savedAmountCents,
      targetDate: data.targetDate.present
          ? data.targetDate.value
          : this.targetDate,
      isDefaultSweep: data.isDefaultSweep.present
          ? data.isDefaultSweep.value
          : this.isDefaultSweep,
      createdAt: data.createdAt.present ? data.createdAt.value : this.createdAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('SavingsGoalRow(')
          ..write('goalId: $goalId, ')
          ..write('userId: $userId, ')
          ..write('name: $name, ')
          ..write('targetAmountCents: $targetAmountCents, ')
          ..write('savedAmountCents: $savedAmountCents, ')
          ..write('targetDate: $targetDate, ')
          ..write('isDefaultSweep: $isDefaultSweep, ')
          ..write('createdAt: $createdAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    goalId,
    userId,
    name,
    targetAmountCents,
    savedAmountCents,
    targetDate,
    isDefaultSweep,
    createdAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SavingsGoalRow &&
          other.goalId == this.goalId &&
          other.userId == this.userId &&
          other.name == this.name &&
          other.targetAmountCents == this.targetAmountCents &&
          other.savedAmountCents == this.savedAmountCents &&
          other.targetDate == this.targetDate &&
          other.isDefaultSweep == this.isDefaultSweep &&
          other.createdAt == this.createdAt);
}

class SavingsGoalsCompanion extends UpdateCompanion<SavingsGoalRow> {
  final Value<String> goalId;
  final Value<String> userId;
  final Value<String> name;
  final Value<int> targetAmountCents;
  final Value<int> savedAmountCents;
  final Value<String?> targetDate;
  final Value<bool> isDefaultSweep;
  final Value<String> createdAt;
  final Value<int> rowid;
  const SavingsGoalsCompanion({
    this.goalId = const Value.absent(),
    this.userId = const Value.absent(),
    this.name = const Value.absent(),
    this.targetAmountCents = const Value.absent(),
    this.savedAmountCents = const Value.absent(),
    this.targetDate = const Value.absent(),
    this.isDefaultSweep = const Value.absent(),
    this.createdAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  SavingsGoalsCompanion.insert({
    required String goalId,
    required String userId,
    required String name,
    required int targetAmountCents,
    this.savedAmountCents = const Value.absent(),
    this.targetDate = const Value.absent(),
    this.isDefaultSweep = const Value.absent(),
    required String createdAt,
    this.rowid = const Value.absent(),
  }) : goalId = Value(goalId),
       userId = Value(userId),
       name = Value(name),
       targetAmountCents = Value(targetAmountCents),
       createdAt = Value(createdAt);
  static Insertable<SavingsGoalRow> custom({
    Expression<String>? goalId,
    Expression<String>? userId,
    Expression<String>? name,
    Expression<int>? targetAmountCents,
    Expression<int>? savedAmountCents,
    Expression<String>? targetDate,
    Expression<bool>? isDefaultSweep,
    Expression<String>? createdAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (goalId != null) 'goal_id': goalId,
      if (userId != null) 'user_id': userId,
      if (name != null) 'name': name,
      if (targetAmountCents != null) 'target_amount': targetAmountCents,
      if (savedAmountCents != null) 'saved_amount': savedAmountCents,
      if (targetDate != null) 'target_date': targetDate,
      if (isDefaultSweep != null) 'is_default_sweep': isDefaultSweep,
      if (createdAt != null) 'created_at': createdAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  SavingsGoalsCompanion copyWith({
    Value<String>? goalId,
    Value<String>? userId,
    Value<String>? name,
    Value<int>? targetAmountCents,
    Value<int>? savedAmountCents,
    Value<String?>? targetDate,
    Value<bool>? isDefaultSweep,
    Value<String>? createdAt,
    Value<int>? rowid,
  }) {
    return SavingsGoalsCompanion(
      goalId: goalId ?? this.goalId,
      userId: userId ?? this.userId,
      name: name ?? this.name,
      targetAmountCents: targetAmountCents ?? this.targetAmountCents,
      savedAmountCents: savedAmountCents ?? this.savedAmountCents,
      targetDate: targetDate ?? this.targetDate,
      isDefaultSweep: isDefaultSweep ?? this.isDefaultSweep,
      createdAt: createdAt ?? this.createdAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (goalId.present) {
      map['goal_id'] = Variable<String>(goalId.value);
    }
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (name.present) {
      map['name'] = Variable<String>(name.value);
    }
    if (targetAmountCents.present) {
      map['target_amount'] = Variable<int>(targetAmountCents.value);
    }
    if (savedAmountCents.present) {
      map['saved_amount'] = Variable<int>(savedAmountCents.value);
    }
    if (targetDate.present) {
      map['target_date'] = Variable<String>(targetDate.value);
    }
    if (isDefaultSweep.present) {
      map['is_default_sweep'] = Variable<bool>(isDefaultSweep.value);
    }
    if (createdAt.present) {
      map['created_at'] = Variable<String>(createdAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('SavingsGoalsCompanion(')
          ..write('goalId: $goalId, ')
          ..write('userId: $userId, ')
          ..write('name: $name, ')
          ..write('targetAmountCents: $targetAmountCents, ')
          ..write('savedAmountCents: $savedAmountCents, ')
          ..write('targetDate: $targetDate, ')
          ..write('isDefaultSweep: $isDefaultSweep, ')
          ..write('createdAt: $createdAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $PocketCatalogueEntriesTable extends PocketCatalogueEntries
    with TableInfo<$PocketCatalogueEntriesTable, PocketCatalogueRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $PocketCatalogueEntriesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _catalogueIdMeta = const VerificationMeta(
    'catalogueId',
  );
  @override
  late final GeneratedColumn<String> catalogueId = GeneratedColumn<String>(
    'catalogue_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _nameMeta = const VerificationMeta('name');
  @override
  late final GeneratedColumn<String> name = GeneratedColumn<String>(
    'name',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways('UNIQUE'),
  );
  static const VerificationMeta _descriptionMeta = const VerificationMeta(
    'description',
  );
  @override
  late final GeneratedColumn<String> description = GeneratedColumn<String>(
    'description',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _defaultEssentialMeta = const VerificationMeta(
    'defaultEssential',
  );
  @override
  late final GeneratedColumn<bool> defaultEssential = GeneratedColumn<bool>(
    'default_essential',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("default_essential" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _suggestWhenMeta = const VerificationMeta(
    'suggestWhen',
  );
  @override
  late final GeneratedColumn<String> suggestWhen = GeneratedColumn<String>(
    'suggest_when',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _displayOrderMeta = const VerificationMeta(
    'displayOrder',
  );
  @override
  late final GeneratedColumn<int> displayOrder = GeneratedColumn<int>(
    'display_order',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    catalogueId,
    name,
    description,
    defaultEssential,
    suggestWhen,
    displayOrder,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'pocket_catalogue';
  @override
  VerificationContext validateIntegrity(
    Insertable<PocketCatalogueRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('catalogue_id')) {
      context.handle(
        _catalogueIdMeta,
        catalogueId.isAcceptableOrUnknown(
          data['catalogue_id']!,
          _catalogueIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_catalogueIdMeta);
    }
    if (data.containsKey('name')) {
      context.handle(
        _nameMeta,
        name.isAcceptableOrUnknown(data['name']!, _nameMeta),
      );
    } else if (isInserting) {
      context.missing(_nameMeta);
    }
    if (data.containsKey('description')) {
      context.handle(
        _descriptionMeta,
        description.isAcceptableOrUnknown(
          data['description']!,
          _descriptionMeta,
        ),
      );
    }
    if (data.containsKey('default_essential')) {
      context.handle(
        _defaultEssentialMeta,
        defaultEssential.isAcceptableOrUnknown(
          data['default_essential']!,
          _defaultEssentialMeta,
        ),
      );
    }
    if (data.containsKey('suggest_when')) {
      context.handle(
        _suggestWhenMeta,
        suggestWhen.isAcceptableOrUnknown(
          data['suggest_when']!,
          _suggestWhenMeta,
        ),
      );
    }
    if (data.containsKey('display_order')) {
      context.handle(
        _displayOrderMeta,
        displayOrder.isAcceptableOrUnknown(
          data['display_order']!,
          _displayOrderMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_displayOrderMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {catalogueId};
  @override
  PocketCatalogueRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return PocketCatalogueRow(
      catalogueId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}catalogue_id'],
      )!,
      name: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}name'],
      )!,
      description: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}description'],
      ),
      defaultEssential: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}default_essential'],
      )!,
      suggestWhen: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}suggest_when'],
      ),
      displayOrder: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}display_order'],
      )!,
    );
  }

  @override
  $PocketCatalogueEntriesTable createAlias(String alias) {
    return $PocketCatalogueEntriesTable(attachedDatabase, alias);
  }
}

class PocketCatalogueRow extends DataClass
    implements Insertable<PocketCatalogueRow> {
  final String catalogueId;
  final String name;
  final String? description;

  /// Whether a student genuinely cannot skip this one. Only a suggestion — the
  /// student sets `is_essential` on their own template.
  final bool defaultEssential;

  /// Comma-separated questionnaire answer keys; matched in application logic.
  final String? suggestWhen;
  final int displayOrder;
  const PocketCatalogueRow({
    required this.catalogueId,
    required this.name,
    this.description,
    required this.defaultEssential,
    this.suggestWhen,
    required this.displayOrder,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['catalogue_id'] = Variable<String>(catalogueId);
    map['name'] = Variable<String>(name);
    if (!nullToAbsent || description != null) {
      map['description'] = Variable<String>(description);
    }
    map['default_essential'] = Variable<bool>(defaultEssential);
    if (!nullToAbsent || suggestWhen != null) {
      map['suggest_when'] = Variable<String>(suggestWhen);
    }
    map['display_order'] = Variable<int>(displayOrder);
    return map;
  }

  PocketCatalogueEntriesCompanion toCompanion(bool nullToAbsent) {
    return PocketCatalogueEntriesCompanion(
      catalogueId: Value(catalogueId),
      name: Value(name),
      description: description == null && nullToAbsent
          ? const Value.absent()
          : Value(description),
      defaultEssential: Value(defaultEssential),
      suggestWhen: suggestWhen == null && nullToAbsent
          ? const Value.absent()
          : Value(suggestWhen),
      displayOrder: Value(displayOrder),
    );
  }

  factory PocketCatalogueRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return PocketCatalogueRow(
      catalogueId: serializer.fromJson<String>(json['catalogueId']),
      name: serializer.fromJson<String>(json['name']),
      description: serializer.fromJson<String?>(json['description']),
      defaultEssential: serializer.fromJson<bool>(json['defaultEssential']),
      suggestWhen: serializer.fromJson<String?>(json['suggestWhen']),
      displayOrder: serializer.fromJson<int>(json['displayOrder']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'catalogueId': serializer.toJson<String>(catalogueId),
      'name': serializer.toJson<String>(name),
      'description': serializer.toJson<String?>(description),
      'defaultEssential': serializer.toJson<bool>(defaultEssential),
      'suggestWhen': serializer.toJson<String?>(suggestWhen),
      'displayOrder': serializer.toJson<int>(displayOrder),
    };
  }

  PocketCatalogueRow copyWith({
    String? catalogueId,
    String? name,
    Value<String?> description = const Value.absent(),
    bool? defaultEssential,
    Value<String?> suggestWhen = const Value.absent(),
    int? displayOrder,
  }) => PocketCatalogueRow(
    catalogueId: catalogueId ?? this.catalogueId,
    name: name ?? this.name,
    description: description.present ? description.value : this.description,
    defaultEssential: defaultEssential ?? this.defaultEssential,
    suggestWhen: suggestWhen.present ? suggestWhen.value : this.suggestWhen,
    displayOrder: displayOrder ?? this.displayOrder,
  );
  PocketCatalogueRow copyWithCompanion(PocketCatalogueEntriesCompanion data) {
    return PocketCatalogueRow(
      catalogueId: data.catalogueId.present
          ? data.catalogueId.value
          : this.catalogueId,
      name: data.name.present ? data.name.value : this.name,
      description: data.description.present
          ? data.description.value
          : this.description,
      defaultEssential: data.defaultEssential.present
          ? data.defaultEssential.value
          : this.defaultEssential,
      suggestWhen: data.suggestWhen.present
          ? data.suggestWhen.value
          : this.suggestWhen,
      displayOrder: data.displayOrder.present
          ? data.displayOrder.value
          : this.displayOrder,
    );
  }

  @override
  String toString() {
    return (StringBuffer('PocketCatalogueRow(')
          ..write('catalogueId: $catalogueId, ')
          ..write('name: $name, ')
          ..write('description: $description, ')
          ..write('defaultEssential: $defaultEssential, ')
          ..write('suggestWhen: $suggestWhen, ')
          ..write('displayOrder: $displayOrder')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    catalogueId,
    name,
    description,
    defaultEssential,
    suggestWhen,
    displayOrder,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PocketCatalogueRow &&
          other.catalogueId == this.catalogueId &&
          other.name == this.name &&
          other.description == this.description &&
          other.defaultEssential == this.defaultEssential &&
          other.suggestWhen == this.suggestWhen &&
          other.displayOrder == this.displayOrder);
}

class PocketCatalogueEntriesCompanion
    extends UpdateCompanion<PocketCatalogueRow> {
  final Value<String> catalogueId;
  final Value<String> name;
  final Value<String?> description;
  final Value<bool> defaultEssential;
  final Value<String?> suggestWhen;
  final Value<int> displayOrder;
  final Value<int> rowid;
  const PocketCatalogueEntriesCompanion({
    this.catalogueId = const Value.absent(),
    this.name = const Value.absent(),
    this.description = const Value.absent(),
    this.defaultEssential = const Value.absent(),
    this.suggestWhen = const Value.absent(),
    this.displayOrder = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  PocketCatalogueEntriesCompanion.insert({
    required String catalogueId,
    required String name,
    this.description = const Value.absent(),
    this.defaultEssential = const Value.absent(),
    this.suggestWhen = const Value.absent(),
    required int displayOrder,
    this.rowid = const Value.absent(),
  }) : catalogueId = Value(catalogueId),
       name = Value(name),
       displayOrder = Value(displayOrder);
  static Insertable<PocketCatalogueRow> custom({
    Expression<String>? catalogueId,
    Expression<String>? name,
    Expression<String>? description,
    Expression<bool>? defaultEssential,
    Expression<String>? suggestWhen,
    Expression<int>? displayOrder,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (catalogueId != null) 'catalogue_id': catalogueId,
      if (name != null) 'name': name,
      if (description != null) 'description': description,
      if (defaultEssential != null) 'default_essential': defaultEssential,
      if (suggestWhen != null) 'suggest_when': suggestWhen,
      if (displayOrder != null) 'display_order': displayOrder,
      if (rowid != null) 'rowid': rowid,
    });
  }

  PocketCatalogueEntriesCompanion copyWith({
    Value<String>? catalogueId,
    Value<String>? name,
    Value<String?>? description,
    Value<bool>? defaultEssential,
    Value<String?>? suggestWhen,
    Value<int>? displayOrder,
    Value<int>? rowid,
  }) {
    return PocketCatalogueEntriesCompanion(
      catalogueId: catalogueId ?? this.catalogueId,
      name: name ?? this.name,
      description: description ?? this.description,
      defaultEssential: defaultEssential ?? this.defaultEssential,
      suggestWhen: suggestWhen ?? this.suggestWhen,
      displayOrder: displayOrder ?? this.displayOrder,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (catalogueId.present) {
      map['catalogue_id'] = Variable<String>(catalogueId.value);
    }
    if (name.present) {
      map['name'] = Variable<String>(name.value);
    }
    if (description.present) {
      map['description'] = Variable<String>(description.value);
    }
    if (defaultEssential.present) {
      map['default_essential'] = Variable<bool>(defaultEssential.value);
    }
    if (suggestWhen.present) {
      map['suggest_when'] = Variable<String>(suggestWhen.value);
    }
    if (displayOrder.present) {
      map['display_order'] = Variable<int>(displayOrder.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('PocketCatalogueEntriesCompanion(')
          ..write('catalogueId: $catalogueId, ')
          ..write('name: $name, ')
          ..write('description: $description, ')
          ..write('defaultEssential: $defaultEssential, ')
          ..write('suggestWhen: $suggestWhen, ')
          ..write('displayOrder: $displayOrder, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $UserPocketTemplatesTable extends UserPocketTemplates
    with TableInfo<$UserPocketTemplatesTable, PocketTemplateRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $UserPocketTemplatesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _templateIdMeta = const VerificationMeta(
    'templateId',
  );
  @override
  late final GeneratedColumn<String> templateId = GeneratedColumn<String>(
    'template_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>(
    'user_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES app_user (user_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _catalogueIdMeta = const VerificationMeta(
    'catalogueId',
  );
  @override
  late final GeneratedColumn<String> catalogueId = GeneratedColumn<String>(
    'catalogue_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES pocket_catalogue (catalogue_id) ON DELETE SET NULL',
    ),
  );
  static const VerificationMeta _nameMeta = const VerificationMeta('name');
  @override
  late final GeneratedColumn<String> name = GeneratedColumn<String>(
    'name',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _isEssentialMeta = const VerificationMeta(
    'isEssential',
  );
  @override
  late final GeneratedColumn<bool> isEssential = GeneratedColumn<bool>(
    'is_essential',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("is_essential" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _colourIndexMeta = const VerificationMeta(
    'colourIndex',
  );
  @override
  late final GeneratedColumn<int> colourIndex = GeneratedColumn<int>(
    'colour_index',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _displayOrderMeta = const VerificationMeta(
    'displayOrder',
  );
  @override
  late final GeneratedColumn<int> displayOrder = GeneratedColumn<int>(
    'display_order',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  @override
  late final GeneratedColumnWithTypeConverter<RolloverPolicy, String>
  rolloverPolicy =
      GeneratedColumn<String>(
        'rollover_policy',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: false,
        defaultValue: const Constant('CARRY_OVER'),
      ).withConverter<RolloverPolicy>(
        $UserPocketTemplatesTable.$converterrolloverPolicy,
      );
  static const VerificationMeta _isActiveMeta = const VerificationMeta(
    'isActive',
  );
  @override
  late final GeneratedColumn<bool> isActive = GeneratedColumn<bool>(
    'is_active',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("is_active" IN (0, 1))',
    ),
    defaultValue: const Constant(true),
  );
  static const VerificationMeta _archivedAtMeta = const VerificationMeta(
    'archivedAt',
  );
  @override
  late final GeneratedColumn<String> archivedAt = GeneratedColumn<String>(
    'archived_at',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _createdAtMeta = const VerificationMeta(
    'createdAt',
  );
  @override
  late final GeneratedColumn<String> createdAt = GeneratedColumn<String>(
    'created_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _updatedAtMeta = const VerificationMeta(
    'updatedAt',
  );
  @override
  late final GeneratedColumn<String> updatedAt = GeneratedColumn<String>(
    'updated_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    templateId,
    userId,
    catalogueId,
    name,
    isEssential,
    colourIndex,
    displayOrder,
    rolloverPolicy,
    isActive,
    archivedAt,
    createdAt,
    updatedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'user_pocket_template';
  @override
  VerificationContext validateIntegrity(
    Insertable<PocketTemplateRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('template_id')) {
      context.handle(
        _templateIdMeta,
        templateId.isAcceptableOrUnknown(data['template_id']!, _templateIdMeta),
      );
    } else if (isInserting) {
      context.missing(_templateIdMeta);
    }
    if (data.containsKey('user_id')) {
      context.handle(
        _userIdMeta,
        userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta),
      );
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('catalogue_id')) {
      context.handle(
        _catalogueIdMeta,
        catalogueId.isAcceptableOrUnknown(
          data['catalogue_id']!,
          _catalogueIdMeta,
        ),
      );
    }
    if (data.containsKey('name')) {
      context.handle(
        _nameMeta,
        name.isAcceptableOrUnknown(data['name']!, _nameMeta),
      );
    } else if (isInserting) {
      context.missing(_nameMeta);
    }
    if (data.containsKey('is_essential')) {
      context.handle(
        _isEssentialMeta,
        isEssential.isAcceptableOrUnknown(
          data['is_essential']!,
          _isEssentialMeta,
        ),
      );
    }
    if (data.containsKey('colour_index')) {
      context.handle(
        _colourIndexMeta,
        colourIndex.isAcceptableOrUnknown(
          data['colour_index']!,
          _colourIndexMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_colourIndexMeta);
    }
    if (data.containsKey('display_order')) {
      context.handle(
        _displayOrderMeta,
        displayOrder.isAcceptableOrUnknown(
          data['display_order']!,
          _displayOrderMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_displayOrderMeta);
    }
    if (data.containsKey('is_active')) {
      context.handle(
        _isActiveMeta,
        isActive.isAcceptableOrUnknown(data['is_active']!, _isActiveMeta),
      );
    }
    if (data.containsKey('archived_at')) {
      context.handle(
        _archivedAtMeta,
        archivedAt.isAcceptableOrUnknown(data['archived_at']!, _archivedAtMeta),
      );
    }
    if (data.containsKey('created_at')) {
      context.handle(
        _createdAtMeta,
        createdAt.isAcceptableOrUnknown(data['created_at']!, _createdAtMeta),
      );
    } else if (isInserting) {
      context.missing(_createdAtMeta);
    }
    if (data.containsKey('updated_at')) {
      context.handle(
        _updatedAtMeta,
        updatedAt.isAcceptableOrUnknown(data['updated_at']!, _updatedAtMeta),
      );
    } else if (isInserting) {
      context.missing(_updatedAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {templateId};
  @override
  PocketTemplateRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return PocketTemplateRow(
      templateId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}template_id'],
      )!,
      userId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}user_id'],
      )!,
      catalogueId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}catalogue_id'],
      ),
      name: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}name'],
      )!,
      isEssential: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}is_essential'],
      )!,
      colourIndex: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}colour_index'],
      )!,
      displayOrder: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}display_order'],
      )!,
      rolloverPolicy: $UserPocketTemplatesTable.$converterrolloverPolicy
          .fromSql(
            attachedDatabase.typeMapping.read(
              DriftSqlType.string,
              data['${effectivePrefix}rollover_policy'],
            )!,
          ),
      isActive: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}is_active'],
      )!,
      archivedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}archived_at'],
      ),
      createdAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}created_at'],
      )!,
      updatedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}updated_at'],
      )!,
    );
  }

  @override
  $UserPocketTemplatesTable createAlias(String alias) {
    return $UserPocketTemplatesTable(attachedDatabase, alias);
  }

  static TypeConverter<RolloverPolicy, String> $converterrolloverPolicy =
      rolloverPolicyConverter;
}

class PocketTemplateRow extends DataClass
    implements Insertable<PocketTemplateRow> {
  final String templateId;
  final String userId;
  final String? catalogueId;
  final String name;
  final bool isEssential;

  /// Index into the ten-hue category ramp.
  final int colourIndex;
  final int displayOrder;

  /// What happens to money left in this pocket when the period closes. The
  /// student sets it; it is the default applied if they skip the review.
  final RolloverPolicy rolloverPolicy;
  final bool isActive;

  /// Retired rather than deleted, so historical pockets keep their name.
  final String? archivedAt;
  final String createdAt;
  final String updatedAt;
  const PocketTemplateRow({
    required this.templateId,
    required this.userId,
    this.catalogueId,
    required this.name,
    required this.isEssential,
    required this.colourIndex,
    required this.displayOrder,
    required this.rolloverPolicy,
    required this.isActive,
    this.archivedAt,
    required this.createdAt,
    required this.updatedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['template_id'] = Variable<String>(templateId);
    map['user_id'] = Variable<String>(userId);
    if (!nullToAbsent || catalogueId != null) {
      map['catalogue_id'] = Variable<String>(catalogueId);
    }
    map['name'] = Variable<String>(name);
    map['is_essential'] = Variable<bool>(isEssential);
    map['colour_index'] = Variable<int>(colourIndex);
    map['display_order'] = Variable<int>(displayOrder);
    {
      map['rollover_policy'] = Variable<String>(
        $UserPocketTemplatesTable.$converterrolloverPolicy.toSql(
          rolloverPolicy,
        ),
      );
    }
    map['is_active'] = Variable<bool>(isActive);
    if (!nullToAbsent || archivedAt != null) {
      map['archived_at'] = Variable<String>(archivedAt);
    }
    map['created_at'] = Variable<String>(createdAt);
    map['updated_at'] = Variable<String>(updatedAt);
    return map;
  }

  UserPocketTemplatesCompanion toCompanion(bool nullToAbsent) {
    return UserPocketTemplatesCompanion(
      templateId: Value(templateId),
      userId: Value(userId),
      catalogueId: catalogueId == null && nullToAbsent
          ? const Value.absent()
          : Value(catalogueId),
      name: Value(name),
      isEssential: Value(isEssential),
      colourIndex: Value(colourIndex),
      displayOrder: Value(displayOrder),
      rolloverPolicy: Value(rolloverPolicy),
      isActive: Value(isActive),
      archivedAt: archivedAt == null && nullToAbsent
          ? const Value.absent()
          : Value(archivedAt),
      createdAt: Value(createdAt),
      updatedAt: Value(updatedAt),
    );
  }

  factory PocketTemplateRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return PocketTemplateRow(
      templateId: serializer.fromJson<String>(json['templateId']),
      userId: serializer.fromJson<String>(json['userId']),
      catalogueId: serializer.fromJson<String?>(json['catalogueId']),
      name: serializer.fromJson<String>(json['name']),
      isEssential: serializer.fromJson<bool>(json['isEssential']),
      colourIndex: serializer.fromJson<int>(json['colourIndex']),
      displayOrder: serializer.fromJson<int>(json['displayOrder']),
      rolloverPolicy: serializer.fromJson<RolloverPolicy>(
        json['rolloverPolicy'],
      ),
      isActive: serializer.fromJson<bool>(json['isActive']),
      archivedAt: serializer.fromJson<String?>(json['archivedAt']),
      createdAt: serializer.fromJson<String>(json['createdAt']),
      updatedAt: serializer.fromJson<String>(json['updatedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'templateId': serializer.toJson<String>(templateId),
      'userId': serializer.toJson<String>(userId),
      'catalogueId': serializer.toJson<String?>(catalogueId),
      'name': serializer.toJson<String>(name),
      'isEssential': serializer.toJson<bool>(isEssential),
      'colourIndex': serializer.toJson<int>(colourIndex),
      'displayOrder': serializer.toJson<int>(displayOrder),
      'rolloverPolicy': serializer.toJson<RolloverPolicy>(rolloverPolicy),
      'isActive': serializer.toJson<bool>(isActive),
      'archivedAt': serializer.toJson<String?>(archivedAt),
      'createdAt': serializer.toJson<String>(createdAt),
      'updatedAt': serializer.toJson<String>(updatedAt),
    };
  }

  PocketTemplateRow copyWith({
    String? templateId,
    String? userId,
    Value<String?> catalogueId = const Value.absent(),
    String? name,
    bool? isEssential,
    int? colourIndex,
    int? displayOrder,
    RolloverPolicy? rolloverPolicy,
    bool? isActive,
    Value<String?> archivedAt = const Value.absent(),
    String? createdAt,
    String? updatedAt,
  }) => PocketTemplateRow(
    templateId: templateId ?? this.templateId,
    userId: userId ?? this.userId,
    catalogueId: catalogueId.present ? catalogueId.value : this.catalogueId,
    name: name ?? this.name,
    isEssential: isEssential ?? this.isEssential,
    colourIndex: colourIndex ?? this.colourIndex,
    displayOrder: displayOrder ?? this.displayOrder,
    rolloverPolicy: rolloverPolicy ?? this.rolloverPolicy,
    isActive: isActive ?? this.isActive,
    archivedAt: archivedAt.present ? archivedAt.value : this.archivedAt,
    createdAt: createdAt ?? this.createdAt,
    updatedAt: updatedAt ?? this.updatedAt,
  );
  PocketTemplateRow copyWithCompanion(UserPocketTemplatesCompanion data) {
    return PocketTemplateRow(
      templateId: data.templateId.present
          ? data.templateId.value
          : this.templateId,
      userId: data.userId.present ? data.userId.value : this.userId,
      catalogueId: data.catalogueId.present
          ? data.catalogueId.value
          : this.catalogueId,
      name: data.name.present ? data.name.value : this.name,
      isEssential: data.isEssential.present
          ? data.isEssential.value
          : this.isEssential,
      colourIndex: data.colourIndex.present
          ? data.colourIndex.value
          : this.colourIndex,
      displayOrder: data.displayOrder.present
          ? data.displayOrder.value
          : this.displayOrder,
      rolloverPolicy: data.rolloverPolicy.present
          ? data.rolloverPolicy.value
          : this.rolloverPolicy,
      isActive: data.isActive.present ? data.isActive.value : this.isActive,
      archivedAt: data.archivedAt.present
          ? data.archivedAt.value
          : this.archivedAt,
      createdAt: data.createdAt.present ? data.createdAt.value : this.createdAt,
      updatedAt: data.updatedAt.present ? data.updatedAt.value : this.updatedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('PocketTemplateRow(')
          ..write('templateId: $templateId, ')
          ..write('userId: $userId, ')
          ..write('catalogueId: $catalogueId, ')
          ..write('name: $name, ')
          ..write('isEssential: $isEssential, ')
          ..write('colourIndex: $colourIndex, ')
          ..write('displayOrder: $displayOrder, ')
          ..write('rolloverPolicy: $rolloverPolicy, ')
          ..write('isActive: $isActive, ')
          ..write('archivedAt: $archivedAt, ')
          ..write('createdAt: $createdAt, ')
          ..write('updatedAt: $updatedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    templateId,
    userId,
    catalogueId,
    name,
    isEssential,
    colourIndex,
    displayOrder,
    rolloverPolicy,
    isActive,
    archivedAt,
    createdAt,
    updatedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PocketTemplateRow &&
          other.templateId == this.templateId &&
          other.userId == this.userId &&
          other.catalogueId == this.catalogueId &&
          other.name == this.name &&
          other.isEssential == this.isEssential &&
          other.colourIndex == this.colourIndex &&
          other.displayOrder == this.displayOrder &&
          other.rolloverPolicy == this.rolloverPolicy &&
          other.isActive == this.isActive &&
          other.archivedAt == this.archivedAt &&
          other.createdAt == this.createdAt &&
          other.updatedAt == this.updatedAt);
}

class UserPocketTemplatesCompanion extends UpdateCompanion<PocketTemplateRow> {
  final Value<String> templateId;
  final Value<String> userId;
  final Value<String?> catalogueId;
  final Value<String> name;
  final Value<bool> isEssential;
  final Value<int> colourIndex;
  final Value<int> displayOrder;
  final Value<RolloverPolicy> rolloverPolicy;
  final Value<bool> isActive;
  final Value<String?> archivedAt;
  final Value<String> createdAt;
  final Value<String> updatedAt;
  final Value<int> rowid;
  const UserPocketTemplatesCompanion({
    this.templateId = const Value.absent(),
    this.userId = const Value.absent(),
    this.catalogueId = const Value.absent(),
    this.name = const Value.absent(),
    this.isEssential = const Value.absent(),
    this.colourIndex = const Value.absent(),
    this.displayOrder = const Value.absent(),
    this.rolloverPolicy = const Value.absent(),
    this.isActive = const Value.absent(),
    this.archivedAt = const Value.absent(),
    this.createdAt = const Value.absent(),
    this.updatedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  UserPocketTemplatesCompanion.insert({
    required String templateId,
    required String userId,
    this.catalogueId = const Value.absent(),
    required String name,
    this.isEssential = const Value.absent(),
    required int colourIndex,
    required int displayOrder,
    this.rolloverPolicy = const Value.absent(),
    this.isActive = const Value.absent(),
    this.archivedAt = const Value.absent(),
    required String createdAt,
    required String updatedAt,
    this.rowid = const Value.absent(),
  }) : templateId = Value(templateId),
       userId = Value(userId),
       name = Value(name),
       colourIndex = Value(colourIndex),
       displayOrder = Value(displayOrder),
       createdAt = Value(createdAt),
       updatedAt = Value(updatedAt);
  static Insertable<PocketTemplateRow> custom({
    Expression<String>? templateId,
    Expression<String>? userId,
    Expression<String>? catalogueId,
    Expression<String>? name,
    Expression<bool>? isEssential,
    Expression<int>? colourIndex,
    Expression<int>? displayOrder,
    Expression<String>? rolloverPolicy,
    Expression<bool>? isActive,
    Expression<String>? archivedAt,
    Expression<String>? createdAt,
    Expression<String>? updatedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (templateId != null) 'template_id': templateId,
      if (userId != null) 'user_id': userId,
      if (catalogueId != null) 'catalogue_id': catalogueId,
      if (name != null) 'name': name,
      if (isEssential != null) 'is_essential': isEssential,
      if (colourIndex != null) 'colour_index': colourIndex,
      if (displayOrder != null) 'display_order': displayOrder,
      if (rolloverPolicy != null) 'rollover_policy': rolloverPolicy,
      if (isActive != null) 'is_active': isActive,
      if (archivedAt != null) 'archived_at': archivedAt,
      if (createdAt != null) 'created_at': createdAt,
      if (updatedAt != null) 'updated_at': updatedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  UserPocketTemplatesCompanion copyWith({
    Value<String>? templateId,
    Value<String>? userId,
    Value<String?>? catalogueId,
    Value<String>? name,
    Value<bool>? isEssential,
    Value<int>? colourIndex,
    Value<int>? displayOrder,
    Value<RolloverPolicy>? rolloverPolicy,
    Value<bool>? isActive,
    Value<String?>? archivedAt,
    Value<String>? createdAt,
    Value<String>? updatedAt,
    Value<int>? rowid,
  }) {
    return UserPocketTemplatesCompanion(
      templateId: templateId ?? this.templateId,
      userId: userId ?? this.userId,
      catalogueId: catalogueId ?? this.catalogueId,
      name: name ?? this.name,
      isEssential: isEssential ?? this.isEssential,
      colourIndex: colourIndex ?? this.colourIndex,
      displayOrder: displayOrder ?? this.displayOrder,
      rolloverPolicy: rolloverPolicy ?? this.rolloverPolicy,
      isActive: isActive ?? this.isActive,
      archivedAt: archivedAt ?? this.archivedAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (templateId.present) {
      map['template_id'] = Variable<String>(templateId.value);
    }
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (catalogueId.present) {
      map['catalogue_id'] = Variable<String>(catalogueId.value);
    }
    if (name.present) {
      map['name'] = Variable<String>(name.value);
    }
    if (isEssential.present) {
      map['is_essential'] = Variable<bool>(isEssential.value);
    }
    if (colourIndex.present) {
      map['colour_index'] = Variable<int>(colourIndex.value);
    }
    if (displayOrder.present) {
      map['display_order'] = Variable<int>(displayOrder.value);
    }
    if (rolloverPolicy.present) {
      map['rollover_policy'] = Variable<String>(
        $UserPocketTemplatesTable.$converterrolloverPolicy.toSql(
          rolloverPolicy.value,
        ),
      );
    }
    if (isActive.present) {
      map['is_active'] = Variable<bool>(isActive.value);
    }
    if (archivedAt.present) {
      map['archived_at'] = Variable<String>(archivedAt.value);
    }
    if (createdAt.present) {
      map['created_at'] = Variable<String>(createdAt.value);
    }
    if (updatedAt.present) {
      map['updated_at'] = Variable<String>(updatedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('UserPocketTemplatesCompanion(')
          ..write('templateId: $templateId, ')
          ..write('userId: $userId, ')
          ..write('catalogueId: $catalogueId, ')
          ..write('name: $name, ')
          ..write('isEssential: $isEssential, ')
          ..write('colourIndex: $colourIndex, ')
          ..write('displayOrder: $displayOrder, ')
          ..write('rolloverPolicy: $rolloverPolicy, ')
          ..write('isActive: $isActive, ')
          ..write('archivedAt: $archivedAt, ')
          ..write('createdAt: $createdAt, ')
          ..write('updatedAt: $updatedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $BudgetPocketsTable extends BudgetPockets
    with TableInfo<$BudgetPocketsTable, BudgetPocketRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $BudgetPocketsTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _pocketIdMeta = const VerificationMeta(
    'pocketId',
  );
  @override
  late final GeneratedColumn<String> pocketId = GeneratedColumn<String>(
    'pocket_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _allowanceIdMeta = const VerificationMeta(
    'allowanceId',
  );
  @override
  late final GeneratedColumn<String> allowanceId = GeneratedColumn<String>(
    'allowance_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES allowance (allowance_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _templateIdMeta = const VerificationMeta(
    'templateId',
  );
  @override
  late final GeneratedColumn<String> templateId = GeneratedColumn<String>(
    'template_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES user_pocket_template (template_id)',
    ),
  );
  static const VerificationMeta _allocatedAmountCentsMeta =
      const VerificationMeta('allocatedAmountCents');
  @override
  late final GeneratedColumn<int> allocatedAmountCents = GeneratedColumn<int>(
    'allocated_amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _carriedInAmountCentsMeta =
      const VerificationMeta('carriedInAmountCents');
  @override
  late final GeneratedColumn<int> carriedInAmountCents = GeneratedColumn<int>(
    'carried_in_amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _spentAmountCentsMeta = const VerificationMeta(
    'spentAmountCents',
  );
  @override
  late final GeneratedColumn<int> spentAmountCents = GeneratedColumn<int>(
    'spent_amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _updatedAtMeta = const VerificationMeta(
    'updatedAt',
  );
  @override
  late final GeneratedColumn<String> updatedAt = GeneratedColumn<String>(
    'updated_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    pocketId,
    allowanceId,
    templateId,
    allocatedAmountCents,
    carriedInAmountCents,
    spentAmountCents,
    updatedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'budget_pocket';
  @override
  VerificationContext validateIntegrity(
    Insertable<BudgetPocketRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('pocket_id')) {
      context.handle(
        _pocketIdMeta,
        pocketId.isAcceptableOrUnknown(data['pocket_id']!, _pocketIdMeta),
      );
    } else if (isInserting) {
      context.missing(_pocketIdMeta);
    }
    if (data.containsKey('allowance_id')) {
      context.handle(
        _allowanceIdMeta,
        allowanceId.isAcceptableOrUnknown(
          data['allowance_id']!,
          _allowanceIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_allowanceIdMeta);
    }
    if (data.containsKey('template_id')) {
      context.handle(
        _templateIdMeta,
        templateId.isAcceptableOrUnknown(data['template_id']!, _templateIdMeta),
      );
    } else if (isInserting) {
      context.missing(_templateIdMeta);
    }
    if (data.containsKey('allocated_amount')) {
      context.handle(
        _allocatedAmountCentsMeta,
        allocatedAmountCents.isAcceptableOrUnknown(
          data['allocated_amount']!,
          _allocatedAmountCentsMeta,
        ),
      );
    }
    if (data.containsKey('carried_in_amount')) {
      context.handle(
        _carriedInAmountCentsMeta,
        carriedInAmountCents.isAcceptableOrUnknown(
          data['carried_in_amount']!,
          _carriedInAmountCentsMeta,
        ),
      );
    }
    if (data.containsKey('spent_amount')) {
      context.handle(
        _spentAmountCentsMeta,
        spentAmountCents.isAcceptableOrUnknown(
          data['spent_amount']!,
          _spentAmountCentsMeta,
        ),
      );
    }
    if (data.containsKey('updated_at')) {
      context.handle(
        _updatedAtMeta,
        updatedAt.isAcceptableOrUnknown(data['updated_at']!, _updatedAtMeta),
      );
    } else if (isInserting) {
      context.missing(_updatedAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {pocketId};
  @override
  BudgetPocketRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return BudgetPocketRow(
      pocketId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}pocket_id'],
      )!,
      allowanceId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}allowance_id'],
      )!,
      templateId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}template_id'],
      )!,
      allocatedAmountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}allocated_amount'],
      )!,
      carriedInAmountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}carried_in_amount'],
      )!,
      spentAmountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}spent_amount'],
      )!,
      updatedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}updated_at'],
      )!,
    );
  }

  @override
  $BudgetPocketsTable createAlias(String alias) {
    return $BudgetPocketsTable(attachedDatabase, alias);
  }
}

class BudgetPocketRow extends DataClass implements Insertable<BudgetPocketRow> {
  final String pocketId;
  final String allowanceId;
  final String templateId;
  final int allocatedAmountCents;
  final int carriedInAmountCents;
  final int spentAmountCents;
  final String updatedAt;
  const BudgetPocketRow({
    required this.pocketId,
    required this.allowanceId,
    required this.templateId,
    required this.allocatedAmountCents,
    required this.carriedInAmountCents,
    required this.spentAmountCents,
    required this.updatedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['pocket_id'] = Variable<String>(pocketId);
    map['allowance_id'] = Variable<String>(allowanceId);
    map['template_id'] = Variable<String>(templateId);
    map['allocated_amount'] = Variable<int>(allocatedAmountCents);
    map['carried_in_amount'] = Variable<int>(carriedInAmountCents);
    map['spent_amount'] = Variable<int>(spentAmountCents);
    map['updated_at'] = Variable<String>(updatedAt);
    return map;
  }

  BudgetPocketsCompanion toCompanion(bool nullToAbsent) {
    return BudgetPocketsCompanion(
      pocketId: Value(pocketId),
      allowanceId: Value(allowanceId),
      templateId: Value(templateId),
      allocatedAmountCents: Value(allocatedAmountCents),
      carriedInAmountCents: Value(carriedInAmountCents),
      spentAmountCents: Value(spentAmountCents),
      updatedAt: Value(updatedAt),
    );
  }

  factory BudgetPocketRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return BudgetPocketRow(
      pocketId: serializer.fromJson<String>(json['pocketId']),
      allowanceId: serializer.fromJson<String>(json['allowanceId']),
      templateId: serializer.fromJson<String>(json['templateId']),
      allocatedAmountCents: serializer.fromJson<int>(
        json['allocatedAmountCents'],
      ),
      carriedInAmountCents: serializer.fromJson<int>(
        json['carriedInAmountCents'],
      ),
      spentAmountCents: serializer.fromJson<int>(json['spentAmountCents']),
      updatedAt: serializer.fromJson<String>(json['updatedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'pocketId': serializer.toJson<String>(pocketId),
      'allowanceId': serializer.toJson<String>(allowanceId),
      'templateId': serializer.toJson<String>(templateId),
      'allocatedAmountCents': serializer.toJson<int>(allocatedAmountCents),
      'carriedInAmountCents': serializer.toJson<int>(carriedInAmountCents),
      'spentAmountCents': serializer.toJson<int>(spentAmountCents),
      'updatedAt': serializer.toJson<String>(updatedAt),
    };
  }

  BudgetPocketRow copyWith({
    String? pocketId,
    String? allowanceId,
    String? templateId,
    int? allocatedAmountCents,
    int? carriedInAmountCents,
    int? spentAmountCents,
    String? updatedAt,
  }) => BudgetPocketRow(
    pocketId: pocketId ?? this.pocketId,
    allowanceId: allowanceId ?? this.allowanceId,
    templateId: templateId ?? this.templateId,
    allocatedAmountCents: allocatedAmountCents ?? this.allocatedAmountCents,
    carriedInAmountCents: carriedInAmountCents ?? this.carriedInAmountCents,
    spentAmountCents: spentAmountCents ?? this.spentAmountCents,
    updatedAt: updatedAt ?? this.updatedAt,
  );
  BudgetPocketRow copyWithCompanion(BudgetPocketsCompanion data) {
    return BudgetPocketRow(
      pocketId: data.pocketId.present ? data.pocketId.value : this.pocketId,
      allowanceId: data.allowanceId.present
          ? data.allowanceId.value
          : this.allowanceId,
      templateId: data.templateId.present
          ? data.templateId.value
          : this.templateId,
      allocatedAmountCents: data.allocatedAmountCents.present
          ? data.allocatedAmountCents.value
          : this.allocatedAmountCents,
      carriedInAmountCents: data.carriedInAmountCents.present
          ? data.carriedInAmountCents.value
          : this.carriedInAmountCents,
      spentAmountCents: data.spentAmountCents.present
          ? data.spentAmountCents.value
          : this.spentAmountCents,
      updatedAt: data.updatedAt.present ? data.updatedAt.value : this.updatedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('BudgetPocketRow(')
          ..write('pocketId: $pocketId, ')
          ..write('allowanceId: $allowanceId, ')
          ..write('templateId: $templateId, ')
          ..write('allocatedAmountCents: $allocatedAmountCents, ')
          ..write('carriedInAmountCents: $carriedInAmountCents, ')
          ..write('spentAmountCents: $spentAmountCents, ')
          ..write('updatedAt: $updatedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    pocketId,
    allowanceId,
    templateId,
    allocatedAmountCents,
    carriedInAmountCents,
    spentAmountCents,
    updatedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BudgetPocketRow &&
          other.pocketId == this.pocketId &&
          other.allowanceId == this.allowanceId &&
          other.templateId == this.templateId &&
          other.allocatedAmountCents == this.allocatedAmountCents &&
          other.carriedInAmountCents == this.carriedInAmountCents &&
          other.spentAmountCents == this.spentAmountCents &&
          other.updatedAt == this.updatedAt);
}

class BudgetPocketsCompanion extends UpdateCompanion<BudgetPocketRow> {
  final Value<String> pocketId;
  final Value<String> allowanceId;
  final Value<String> templateId;
  final Value<int> allocatedAmountCents;
  final Value<int> carriedInAmountCents;
  final Value<int> spentAmountCents;
  final Value<String> updatedAt;
  final Value<int> rowid;
  const BudgetPocketsCompanion({
    this.pocketId = const Value.absent(),
    this.allowanceId = const Value.absent(),
    this.templateId = const Value.absent(),
    this.allocatedAmountCents = const Value.absent(),
    this.carriedInAmountCents = const Value.absent(),
    this.spentAmountCents = const Value.absent(),
    this.updatedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  BudgetPocketsCompanion.insert({
    required String pocketId,
    required String allowanceId,
    required String templateId,
    this.allocatedAmountCents = const Value.absent(),
    this.carriedInAmountCents = const Value.absent(),
    this.spentAmountCents = const Value.absent(),
    required String updatedAt,
    this.rowid = const Value.absent(),
  }) : pocketId = Value(pocketId),
       allowanceId = Value(allowanceId),
       templateId = Value(templateId),
       updatedAt = Value(updatedAt);
  static Insertable<BudgetPocketRow> custom({
    Expression<String>? pocketId,
    Expression<String>? allowanceId,
    Expression<String>? templateId,
    Expression<int>? allocatedAmountCents,
    Expression<int>? carriedInAmountCents,
    Expression<int>? spentAmountCents,
    Expression<String>? updatedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (pocketId != null) 'pocket_id': pocketId,
      if (allowanceId != null) 'allowance_id': allowanceId,
      if (templateId != null) 'template_id': templateId,
      if (allocatedAmountCents != null)
        'allocated_amount': allocatedAmountCents,
      if (carriedInAmountCents != null)
        'carried_in_amount': carriedInAmountCents,
      if (spentAmountCents != null) 'spent_amount': spentAmountCents,
      if (updatedAt != null) 'updated_at': updatedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  BudgetPocketsCompanion copyWith({
    Value<String>? pocketId,
    Value<String>? allowanceId,
    Value<String>? templateId,
    Value<int>? allocatedAmountCents,
    Value<int>? carriedInAmountCents,
    Value<int>? spentAmountCents,
    Value<String>? updatedAt,
    Value<int>? rowid,
  }) {
    return BudgetPocketsCompanion(
      pocketId: pocketId ?? this.pocketId,
      allowanceId: allowanceId ?? this.allowanceId,
      templateId: templateId ?? this.templateId,
      allocatedAmountCents: allocatedAmountCents ?? this.allocatedAmountCents,
      carriedInAmountCents: carriedInAmountCents ?? this.carriedInAmountCents,
      spentAmountCents: spentAmountCents ?? this.spentAmountCents,
      updatedAt: updatedAt ?? this.updatedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (pocketId.present) {
      map['pocket_id'] = Variable<String>(pocketId.value);
    }
    if (allowanceId.present) {
      map['allowance_id'] = Variable<String>(allowanceId.value);
    }
    if (templateId.present) {
      map['template_id'] = Variable<String>(templateId.value);
    }
    if (allocatedAmountCents.present) {
      map['allocated_amount'] = Variable<int>(allocatedAmountCents.value);
    }
    if (carriedInAmountCents.present) {
      map['carried_in_amount'] = Variable<int>(carriedInAmountCents.value);
    }
    if (spentAmountCents.present) {
      map['spent_amount'] = Variable<int>(spentAmountCents.value);
    }
    if (updatedAt.present) {
      map['updated_at'] = Variable<String>(updatedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('BudgetPocketsCompanion(')
          ..write('pocketId: $pocketId, ')
          ..write('allowanceId: $allowanceId, ')
          ..write('templateId: $templateId, ')
          ..write('allocatedAmountCents: $allocatedAmountCents, ')
          ..write('carriedInAmountCents: $carriedInAmountCents, ')
          ..write('spentAmountCents: $spentAmountCents, ')
          ..write('updatedAt: $updatedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $PocketRolloversTable extends PocketRollovers
    with TableInfo<$PocketRolloversTable, PocketRolloverRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $PocketRolloversTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _rolloverIdMeta = const VerificationMeta(
    'rolloverId',
  );
  @override
  late final GeneratedColumn<String> rolloverId = GeneratedColumn<String>(
    'rollover_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _fromPocketIdMeta = const VerificationMeta(
    'fromPocketId',
  );
  @override
  late final GeneratedColumn<String> fromPocketId = GeneratedColumn<String>(
    'from_pocket_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES budget_pocket (pocket_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _toPocketIdMeta = const VerificationMeta(
    'toPocketId',
  );
  @override
  late final GeneratedColumn<String> toPocketId = GeneratedColumn<String>(
    'to_pocket_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES budget_pocket (pocket_id) ON DELETE SET NULL',
    ),
  );
  static const VerificationMeta _goalIdMeta = const VerificationMeta('goalId');
  @override
  late final GeneratedColumn<String> goalId = GeneratedColumn<String>(
    'goal_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _surplusAmountCentsMeta =
      const VerificationMeta('surplusAmountCents');
  @override
  late final GeneratedColumn<int> surplusAmountCents = GeneratedColumn<int>(
    'surplus_amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  @override
  late final GeneratedColumnWithTypeConverter<RolloverAction, String>
  actionTaken = GeneratedColumn<String>(
    'action_taken',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  ).withConverter<RolloverAction>($PocketRolloversTable.$converteractionTaken);
  static const VerificationMeta _wasUserOverrideMeta = const VerificationMeta(
    'wasUserOverride',
  );
  @override
  late final GeneratedColumn<bool> wasUserOverride = GeneratedColumn<bool>(
    'was_user_override',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("was_user_override" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _appliedAtMeta = const VerificationMeta(
    'appliedAt',
  );
  @override
  late final GeneratedColumn<String> appliedAt = GeneratedColumn<String>(
    'applied_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    rolloverId,
    fromPocketId,
    toPocketId,
    goalId,
    surplusAmountCents,
    actionTaken,
    wasUserOverride,
    appliedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'pocket_rollover';
  @override
  VerificationContext validateIntegrity(
    Insertable<PocketRolloverRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('rollover_id')) {
      context.handle(
        _rolloverIdMeta,
        rolloverId.isAcceptableOrUnknown(data['rollover_id']!, _rolloverIdMeta),
      );
    } else if (isInserting) {
      context.missing(_rolloverIdMeta);
    }
    if (data.containsKey('from_pocket_id')) {
      context.handle(
        _fromPocketIdMeta,
        fromPocketId.isAcceptableOrUnknown(
          data['from_pocket_id']!,
          _fromPocketIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_fromPocketIdMeta);
    }
    if (data.containsKey('to_pocket_id')) {
      context.handle(
        _toPocketIdMeta,
        toPocketId.isAcceptableOrUnknown(
          data['to_pocket_id']!,
          _toPocketIdMeta,
        ),
      );
    }
    if (data.containsKey('goal_id')) {
      context.handle(
        _goalIdMeta,
        goalId.isAcceptableOrUnknown(data['goal_id']!, _goalIdMeta),
      );
    }
    if (data.containsKey('surplus_amount')) {
      context.handle(
        _surplusAmountCentsMeta,
        surplusAmountCents.isAcceptableOrUnknown(
          data['surplus_amount']!,
          _surplusAmountCentsMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_surplusAmountCentsMeta);
    }
    if (data.containsKey('was_user_override')) {
      context.handle(
        _wasUserOverrideMeta,
        wasUserOverride.isAcceptableOrUnknown(
          data['was_user_override']!,
          _wasUserOverrideMeta,
        ),
      );
    }
    if (data.containsKey('applied_at')) {
      context.handle(
        _appliedAtMeta,
        appliedAt.isAcceptableOrUnknown(data['applied_at']!, _appliedAtMeta),
      );
    } else if (isInserting) {
      context.missing(_appliedAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {rolloverId};
  @override
  PocketRolloverRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return PocketRolloverRow(
      rolloverId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}rollover_id'],
      )!,
      fromPocketId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}from_pocket_id'],
      )!,
      toPocketId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}to_pocket_id'],
      ),
      goalId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}goal_id'],
      ),
      surplusAmountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}surplus_amount'],
      )!,
      actionTaken: $PocketRolloversTable.$converteractionTaken.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}action_taken'],
        )!,
      ),
      wasUserOverride: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}was_user_override'],
      )!,
      appliedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}applied_at'],
      )!,
    );
  }

  @override
  $PocketRolloversTable createAlias(String alias) {
    return $PocketRolloversTable(attachedDatabase, alias);
  }

  static TypeConverter<RolloverAction, String> $converteractionTaken =
      rolloverActionConverter;
}

class PocketRolloverRow extends DataClass
    implements Insertable<PocketRolloverRow> {
  final String rolloverId;
  final String fromPocketId;
  final String? toPocketId;

  /// Set when the action was `SWEEP_TO_SAVINGS`.
  final String? goalId;
  final int surplusAmountCents;
  final RolloverAction actionTaken;

  /// True when the student changed the policy at the review prompt.
  final bool wasUserOverride;
  final String appliedAt;
  const PocketRolloverRow({
    required this.rolloverId,
    required this.fromPocketId,
    this.toPocketId,
    this.goalId,
    required this.surplusAmountCents,
    required this.actionTaken,
    required this.wasUserOverride,
    required this.appliedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['rollover_id'] = Variable<String>(rolloverId);
    map['from_pocket_id'] = Variable<String>(fromPocketId);
    if (!nullToAbsent || toPocketId != null) {
      map['to_pocket_id'] = Variable<String>(toPocketId);
    }
    if (!nullToAbsent || goalId != null) {
      map['goal_id'] = Variable<String>(goalId);
    }
    map['surplus_amount'] = Variable<int>(surplusAmountCents);
    {
      map['action_taken'] = Variable<String>(
        $PocketRolloversTable.$converteractionTaken.toSql(actionTaken),
      );
    }
    map['was_user_override'] = Variable<bool>(wasUserOverride);
    map['applied_at'] = Variable<String>(appliedAt);
    return map;
  }

  PocketRolloversCompanion toCompanion(bool nullToAbsent) {
    return PocketRolloversCompanion(
      rolloverId: Value(rolloverId),
      fromPocketId: Value(fromPocketId),
      toPocketId: toPocketId == null && nullToAbsent
          ? const Value.absent()
          : Value(toPocketId),
      goalId: goalId == null && nullToAbsent
          ? const Value.absent()
          : Value(goalId),
      surplusAmountCents: Value(surplusAmountCents),
      actionTaken: Value(actionTaken),
      wasUserOverride: Value(wasUserOverride),
      appliedAt: Value(appliedAt),
    );
  }

  factory PocketRolloverRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return PocketRolloverRow(
      rolloverId: serializer.fromJson<String>(json['rolloverId']),
      fromPocketId: serializer.fromJson<String>(json['fromPocketId']),
      toPocketId: serializer.fromJson<String?>(json['toPocketId']),
      goalId: serializer.fromJson<String?>(json['goalId']),
      surplusAmountCents: serializer.fromJson<int>(json['surplusAmountCents']),
      actionTaken: serializer.fromJson<RolloverAction>(json['actionTaken']),
      wasUserOverride: serializer.fromJson<bool>(json['wasUserOverride']),
      appliedAt: serializer.fromJson<String>(json['appliedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'rolloverId': serializer.toJson<String>(rolloverId),
      'fromPocketId': serializer.toJson<String>(fromPocketId),
      'toPocketId': serializer.toJson<String?>(toPocketId),
      'goalId': serializer.toJson<String?>(goalId),
      'surplusAmountCents': serializer.toJson<int>(surplusAmountCents),
      'actionTaken': serializer.toJson<RolloverAction>(actionTaken),
      'wasUserOverride': serializer.toJson<bool>(wasUserOverride),
      'appliedAt': serializer.toJson<String>(appliedAt),
    };
  }

  PocketRolloverRow copyWith({
    String? rolloverId,
    String? fromPocketId,
    Value<String?> toPocketId = const Value.absent(),
    Value<String?> goalId = const Value.absent(),
    int? surplusAmountCents,
    RolloverAction? actionTaken,
    bool? wasUserOverride,
    String? appliedAt,
  }) => PocketRolloverRow(
    rolloverId: rolloverId ?? this.rolloverId,
    fromPocketId: fromPocketId ?? this.fromPocketId,
    toPocketId: toPocketId.present ? toPocketId.value : this.toPocketId,
    goalId: goalId.present ? goalId.value : this.goalId,
    surplusAmountCents: surplusAmountCents ?? this.surplusAmountCents,
    actionTaken: actionTaken ?? this.actionTaken,
    wasUserOverride: wasUserOverride ?? this.wasUserOverride,
    appliedAt: appliedAt ?? this.appliedAt,
  );
  PocketRolloverRow copyWithCompanion(PocketRolloversCompanion data) {
    return PocketRolloverRow(
      rolloverId: data.rolloverId.present
          ? data.rolloverId.value
          : this.rolloverId,
      fromPocketId: data.fromPocketId.present
          ? data.fromPocketId.value
          : this.fromPocketId,
      toPocketId: data.toPocketId.present
          ? data.toPocketId.value
          : this.toPocketId,
      goalId: data.goalId.present ? data.goalId.value : this.goalId,
      surplusAmountCents: data.surplusAmountCents.present
          ? data.surplusAmountCents.value
          : this.surplusAmountCents,
      actionTaken: data.actionTaken.present
          ? data.actionTaken.value
          : this.actionTaken,
      wasUserOverride: data.wasUserOverride.present
          ? data.wasUserOverride.value
          : this.wasUserOverride,
      appliedAt: data.appliedAt.present ? data.appliedAt.value : this.appliedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('PocketRolloverRow(')
          ..write('rolloverId: $rolloverId, ')
          ..write('fromPocketId: $fromPocketId, ')
          ..write('toPocketId: $toPocketId, ')
          ..write('goalId: $goalId, ')
          ..write('surplusAmountCents: $surplusAmountCents, ')
          ..write('actionTaken: $actionTaken, ')
          ..write('wasUserOverride: $wasUserOverride, ')
          ..write('appliedAt: $appliedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    rolloverId,
    fromPocketId,
    toPocketId,
    goalId,
    surplusAmountCents,
    actionTaken,
    wasUserOverride,
    appliedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PocketRolloverRow &&
          other.rolloverId == this.rolloverId &&
          other.fromPocketId == this.fromPocketId &&
          other.toPocketId == this.toPocketId &&
          other.goalId == this.goalId &&
          other.surplusAmountCents == this.surplusAmountCents &&
          other.actionTaken == this.actionTaken &&
          other.wasUserOverride == this.wasUserOverride &&
          other.appliedAt == this.appliedAt);
}

class PocketRolloversCompanion extends UpdateCompanion<PocketRolloverRow> {
  final Value<String> rolloverId;
  final Value<String> fromPocketId;
  final Value<String?> toPocketId;
  final Value<String?> goalId;
  final Value<int> surplusAmountCents;
  final Value<RolloverAction> actionTaken;
  final Value<bool> wasUserOverride;
  final Value<String> appliedAt;
  final Value<int> rowid;
  const PocketRolloversCompanion({
    this.rolloverId = const Value.absent(),
    this.fromPocketId = const Value.absent(),
    this.toPocketId = const Value.absent(),
    this.goalId = const Value.absent(),
    this.surplusAmountCents = const Value.absent(),
    this.actionTaken = const Value.absent(),
    this.wasUserOverride = const Value.absent(),
    this.appliedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  PocketRolloversCompanion.insert({
    required String rolloverId,
    required String fromPocketId,
    this.toPocketId = const Value.absent(),
    this.goalId = const Value.absent(),
    required int surplusAmountCents,
    required RolloverAction actionTaken,
    this.wasUserOverride = const Value.absent(),
    required String appliedAt,
    this.rowid = const Value.absent(),
  }) : rolloverId = Value(rolloverId),
       fromPocketId = Value(fromPocketId),
       surplusAmountCents = Value(surplusAmountCents),
       actionTaken = Value(actionTaken),
       appliedAt = Value(appliedAt);
  static Insertable<PocketRolloverRow> custom({
    Expression<String>? rolloverId,
    Expression<String>? fromPocketId,
    Expression<String>? toPocketId,
    Expression<String>? goalId,
    Expression<int>? surplusAmountCents,
    Expression<String>? actionTaken,
    Expression<bool>? wasUserOverride,
    Expression<String>? appliedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (rolloverId != null) 'rollover_id': rolloverId,
      if (fromPocketId != null) 'from_pocket_id': fromPocketId,
      if (toPocketId != null) 'to_pocket_id': toPocketId,
      if (goalId != null) 'goal_id': goalId,
      if (surplusAmountCents != null) 'surplus_amount': surplusAmountCents,
      if (actionTaken != null) 'action_taken': actionTaken,
      if (wasUserOverride != null) 'was_user_override': wasUserOverride,
      if (appliedAt != null) 'applied_at': appliedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  PocketRolloversCompanion copyWith({
    Value<String>? rolloverId,
    Value<String>? fromPocketId,
    Value<String?>? toPocketId,
    Value<String?>? goalId,
    Value<int>? surplusAmountCents,
    Value<RolloverAction>? actionTaken,
    Value<bool>? wasUserOverride,
    Value<String>? appliedAt,
    Value<int>? rowid,
  }) {
    return PocketRolloversCompanion(
      rolloverId: rolloverId ?? this.rolloverId,
      fromPocketId: fromPocketId ?? this.fromPocketId,
      toPocketId: toPocketId ?? this.toPocketId,
      goalId: goalId ?? this.goalId,
      surplusAmountCents: surplusAmountCents ?? this.surplusAmountCents,
      actionTaken: actionTaken ?? this.actionTaken,
      wasUserOverride: wasUserOverride ?? this.wasUserOverride,
      appliedAt: appliedAt ?? this.appliedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (rolloverId.present) {
      map['rollover_id'] = Variable<String>(rolloverId.value);
    }
    if (fromPocketId.present) {
      map['from_pocket_id'] = Variable<String>(fromPocketId.value);
    }
    if (toPocketId.present) {
      map['to_pocket_id'] = Variable<String>(toPocketId.value);
    }
    if (goalId.present) {
      map['goal_id'] = Variable<String>(goalId.value);
    }
    if (surplusAmountCents.present) {
      map['surplus_amount'] = Variable<int>(surplusAmountCents.value);
    }
    if (actionTaken.present) {
      map['action_taken'] = Variable<String>(
        $PocketRolloversTable.$converteractionTaken.toSql(actionTaken.value),
      );
    }
    if (wasUserOverride.present) {
      map['was_user_override'] = Variable<bool>(wasUserOverride.value);
    }
    if (appliedAt.present) {
      map['applied_at'] = Variable<String>(appliedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('PocketRolloversCompanion(')
          ..write('rolloverId: $rolloverId, ')
          ..write('fromPocketId: $fromPocketId, ')
          ..write('toPocketId: $toPocketId, ')
          ..write('goalId: $goalId, ')
          ..write('surplusAmountCents: $surplusAmountCents, ')
          ..write('actionTaken: $actionTaken, ')
          ..write('wasUserOverride: $wasUserOverride, ')
          ..write('appliedAt: $appliedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $TransactionRecordsTable extends TransactionRecords
    with TableInfo<$TransactionRecordsTable, TransactionRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $TransactionRecordsTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _transactionIdMeta = const VerificationMeta(
    'transactionId',
  );
  @override
  late final GeneratedColumn<String> transactionId = GeneratedColumn<String>(
    'transaction_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>(
    'user_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES app_user (user_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _pocketIdMeta = const VerificationMeta(
    'pocketId',
  );
  @override
  late final GeneratedColumn<String> pocketId = GeneratedColumn<String>(
    'pocket_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES budget_pocket (pocket_id)',
    ),
  );
  static const VerificationMeta _amountCentsMeta = const VerificationMeta(
    'amountCents',
  );
  @override
  late final GeneratedColumn<int> amountCents = GeneratedColumn<int>(
    'amount',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _descriptionMeta = const VerificationMeta(
    'description',
  );
  @override
  late final GeneratedColumn<String> description = GeneratedColumn<String>(
    'description',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _occurredAtMeta = const VerificationMeta(
    'occurredAt',
  );
  @override
  late final GeneratedColumn<String> occurredAt = GeneratedColumn<String>(
    'occurred_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  late final GeneratedColumnWithTypeConverter<EntryMethod, String> entryMethod =
      GeneratedColumn<String>(
        'entry_method',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: true,
      ).withConverter<EntryMethod>(
        $TransactionRecordsTable.$converterentryMethod,
      );
  static const VerificationMeta _ocrConfidenceMeta = const VerificationMeta(
    'ocrConfidence',
  );
  @override
  late final GeneratedColumn<double> ocrConfidence = GeneratedColumn<double>(
    'ocr_confidence',
    aliasedName,
    true,
    type: DriftSqlType.double,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _wasOverrideMeta = const VerificationMeta(
    'wasOverride',
  );
  @override
  late final GeneratedColumn<bool> wasOverride = GeneratedColumn<bool>(
    'was_override',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("was_override" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _voidedAtMeta = const VerificationMeta(
    'voidedAt',
  );
  @override
  late final GeneratedColumn<String> voidedAt = GeneratedColumn<String>(
    'voided_at',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  @override
  late final GeneratedColumnWithTypeConverter<SyncStatus, String> syncStatus =
      GeneratedColumn<String>(
        'sync_status',
        aliasedName,
        false,
        type: DriftSqlType.string,
        requiredDuringInsert: false,
        defaultValue: const Constant('PENDING'),
      ).withConverter<SyncStatus>(
        $TransactionRecordsTable.$convertersyncStatus,
      );
  static const VerificationMeta _clientUpdatedAtMeta = const VerificationMeta(
    'clientUpdatedAt',
  );
  @override
  late final GeneratedColumn<String> clientUpdatedAt = GeneratedColumn<String>(
    'client_updated_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _createdAtMeta = const VerificationMeta(
    'createdAt',
  );
  @override
  late final GeneratedColumn<String> createdAt = GeneratedColumn<String>(
    'created_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    transactionId,
    userId,
    pocketId,
    amountCents,
    description,
    occurredAt,
    entryMethod,
    ocrConfidence,
    wasOverride,
    voidedAt,
    syncStatus,
    clientUpdatedAt,
    createdAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'transaction_record';
  @override
  VerificationContext validateIntegrity(
    Insertable<TransactionRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('transaction_id')) {
      context.handle(
        _transactionIdMeta,
        transactionId.isAcceptableOrUnknown(
          data['transaction_id']!,
          _transactionIdMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_transactionIdMeta);
    }
    if (data.containsKey('user_id')) {
      context.handle(
        _userIdMeta,
        userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta),
      );
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('pocket_id')) {
      context.handle(
        _pocketIdMeta,
        pocketId.isAcceptableOrUnknown(data['pocket_id']!, _pocketIdMeta),
      );
    } else if (isInserting) {
      context.missing(_pocketIdMeta);
    }
    if (data.containsKey('amount')) {
      context.handle(
        _amountCentsMeta,
        amountCents.isAcceptableOrUnknown(data['amount']!, _amountCentsMeta),
      );
    } else if (isInserting) {
      context.missing(_amountCentsMeta);
    }
    if (data.containsKey('description')) {
      context.handle(
        _descriptionMeta,
        description.isAcceptableOrUnknown(
          data['description']!,
          _descriptionMeta,
        ),
      );
    }
    if (data.containsKey('occurred_at')) {
      context.handle(
        _occurredAtMeta,
        occurredAt.isAcceptableOrUnknown(data['occurred_at']!, _occurredAtMeta),
      );
    } else if (isInserting) {
      context.missing(_occurredAtMeta);
    }
    if (data.containsKey('ocr_confidence')) {
      context.handle(
        _ocrConfidenceMeta,
        ocrConfidence.isAcceptableOrUnknown(
          data['ocr_confidence']!,
          _ocrConfidenceMeta,
        ),
      );
    }
    if (data.containsKey('was_override')) {
      context.handle(
        _wasOverrideMeta,
        wasOverride.isAcceptableOrUnknown(
          data['was_override']!,
          _wasOverrideMeta,
        ),
      );
    }
    if (data.containsKey('voided_at')) {
      context.handle(
        _voidedAtMeta,
        voidedAt.isAcceptableOrUnknown(data['voided_at']!, _voidedAtMeta),
      );
    }
    if (data.containsKey('client_updated_at')) {
      context.handle(
        _clientUpdatedAtMeta,
        clientUpdatedAt.isAcceptableOrUnknown(
          data['client_updated_at']!,
          _clientUpdatedAtMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_clientUpdatedAtMeta);
    }
    if (data.containsKey('created_at')) {
      context.handle(
        _createdAtMeta,
        createdAt.isAcceptableOrUnknown(data['created_at']!, _createdAtMeta),
      );
    } else if (isInserting) {
      context.missing(_createdAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {transactionId};
  @override
  TransactionRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return TransactionRow(
      transactionId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}transaction_id'],
      )!,
      userId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}user_id'],
      )!,
      pocketId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}pocket_id'],
      )!,
      amountCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}amount'],
      )!,
      description: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}description'],
      ),
      occurredAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}occurred_at'],
      )!,
      entryMethod: $TransactionRecordsTable.$converterentryMethod.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}entry_method'],
        )!,
      ),
      ocrConfidence: attachedDatabase.typeMapping.read(
        DriftSqlType.double,
        data['${effectivePrefix}ocr_confidence'],
      ),
      wasOverride: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}was_override'],
      )!,
      voidedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}voided_at'],
      ),
      syncStatus: $TransactionRecordsTable.$convertersyncStatus.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}sync_status'],
        )!,
      ),
      clientUpdatedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}client_updated_at'],
      )!,
      createdAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}created_at'],
      )!,
    );
  }

  @override
  $TransactionRecordsTable createAlias(String alias) {
    return $TransactionRecordsTable(attachedDatabase, alias);
  }

  static TypeConverter<EntryMethod, String> $converterentryMethod =
      entryMethodConverter;
  static TypeConverter<SyncStatus, String> $convertersyncStatus =
      syncStatusConverter;
}

class TransactionRow extends DataClass implements Insertable<TransactionRow> {
  final String transactionId;
  final String userId;
  final String pocketId;

  /// Cents. Strictly positive — a correction is a void plus a new row, not a
  /// negative one, so the ledger stays a list of things that happened.
  final int amountCents;
  final String? description;
  final String occurredAt;
  final EntryMethod entryMethod;
  final double? ocrConfidence;

  /// Set when the student used the two-step override to spend from a locked
  /// essential pocket. Surfaced back to them in the monthly review.
  final bool wasOverride;

  /// Soft delete. A corrected transaction stays in the ledger so that
  /// `spent_amount` recomputation remains auditable.
  final String? voidedAt;
  final SyncStatus syncStatus;

  /// NFR-08 collision detection.
  final String clientUpdatedAt;
  final String createdAt;
  const TransactionRow({
    required this.transactionId,
    required this.userId,
    required this.pocketId,
    required this.amountCents,
    this.description,
    required this.occurredAt,
    required this.entryMethod,
    this.ocrConfidence,
    required this.wasOverride,
    this.voidedAt,
    required this.syncStatus,
    required this.clientUpdatedAt,
    required this.createdAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['transaction_id'] = Variable<String>(transactionId);
    map['user_id'] = Variable<String>(userId);
    map['pocket_id'] = Variable<String>(pocketId);
    map['amount'] = Variable<int>(amountCents);
    if (!nullToAbsent || description != null) {
      map['description'] = Variable<String>(description);
    }
    map['occurred_at'] = Variable<String>(occurredAt);
    {
      map['entry_method'] = Variable<String>(
        $TransactionRecordsTable.$converterentryMethod.toSql(entryMethod),
      );
    }
    if (!nullToAbsent || ocrConfidence != null) {
      map['ocr_confidence'] = Variable<double>(ocrConfidence);
    }
    map['was_override'] = Variable<bool>(wasOverride);
    if (!nullToAbsent || voidedAt != null) {
      map['voided_at'] = Variable<String>(voidedAt);
    }
    {
      map['sync_status'] = Variable<String>(
        $TransactionRecordsTable.$convertersyncStatus.toSql(syncStatus),
      );
    }
    map['client_updated_at'] = Variable<String>(clientUpdatedAt);
    map['created_at'] = Variable<String>(createdAt);
    return map;
  }

  TransactionRecordsCompanion toCompanion(bool nullToAbsent) {
    return TransactionRecordsCompanion(
      transactionId: Value(transactionId),
      userId: Value(userId),
      pocketId: Value(pocketId),
      amountCents: Value(amountCents),
      description: description == null && nullToAbsent
          ? const Value.absent()
          : Value(description),
      occurredAt: Value(occurredAt),
      entryMethod: Value(entryMethod),
      ocrConfidence: ocrConfidence == null && nullToAbsent
          ? const Value.absent()
          : Value(ocrConfidence),
      wasOverride: Value(wasOverride),
      voidedAt: voidedAt == null && nullToAbsent
          ? const Value.absent()
          : Value(voidedAt),
      syncStatus: Value(syncStatus),
      clientUpdatedAt: Value(clientUpdatedAt),
      createdAt: Value(createdAt),
    );
  }

  factory TransactionRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return TransactionRow(
      transactionId: serializer.fromJson<String>(json['transactionId']),
      userId: serializer.fromJson<String>(json['userId']),
      pocketId: serializer.fromJson<String>(json['pocketId']),
      amountCents: serializer.fromJson<int>(json['amountCents']),
      description: serializer.fromJson<String?>(json['description']),
      occurredAt: serializer.fromJson<String>(json['occurredAt']),
      entryMethod: serializer.fromJson<EntryMethod>(json['entryMethod']),
      ocrConfidence: serializer.fromJson<double?>(json['ocrConfidence']),
      wasOverride: serializer.fromJson<bool>(json['wasOverride']),
      voidedAt: serializer.fromJson<String?>(json['voidedAt']),
      syncStatus: serializer.fromJson<SyncStatus>(json['syncStatus']),
      clientUpdatedAt: serializer.fromJson<String>(json['clientUpdatedAt']),
      createdAt: serializer.fromJson<String>(json['createdAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'transactionId': serializer.toJson<String>(transactionId),
      'userId': serializer.toJson<String>(userId),
      'pocketId': serializer.toJson<String>(pocketId),
      'amountCents': serializer.toJson<int>(amountCents),
      'description': serializer.toJson<String?>(description),
      'occurredAt': serializer.toJson<String>(occurredAt),
      'entryMethod': serializer.toJson<EntryMethod>(entryMethod),
      'ocrConfidence': serializer.toJson<double?>(ocrConfidence),
      'wasOverride': serializer.toJson<bool>(wasOverride),
      'voidedAt': serializer.toJson<String?>(voidedAt),
      'syncStatus': serializer.toJson<SyncStatus>(syncStatus),
      'clientUpdatedAt': serializer.toJson<String>(clientUpdatedAt),
      'createdAt': serializer.toJson<String>(createdAt),
    };
  }

  TransactionRow copyWith({
    String? transactionId,
    String? userId,
    String? pocketId,
    int? amountCents,
    Value<String?> description = const Value.absent(),
    String? occurredAt,
    EntryMethod? entryMethod,
    Value<double?> ocrConfidence = const Value.absent(),
    bool? wasOverride,
    Value<String?> voidedAt = const Value.absent(),
    SyncStatus? syncStatus,
    String? clientUpdatedAt,
    String? createdAt,
  }) => TransactionRow(
    transactionId: transactionId ?? this.transactionId,
    userId: userId ?? this.userId,
    pocketId: pocketId ?? this.pocketId,
    amountCents: amountCents ?? this.amountCents,
    description: description.present ? description.value : this.description,
    occurredAt: occurredAt ?? this.occurredAt,
    entryMethod: entryMethod ?? this.entryMethod,
    ocrConfidence: ocrConfidence.present
        ? ocrConfidence.value
        : this.ocrConfidence,
    wasOverride: wasOverride ?? this.wasOverride,
    voidedAt: voidedAt.present ? voidedAt.value : this.voidedAt,
    syncStatus: syncStatus ?? this.syncStatus,
    clientUpdatedAt: clientUpdatedAt ?? this.clientUpdatedAt,
    createdAt: createdAt ?? this.createdAt,
  );
  TransactionRow copyWithCompanion(TransactionRecordsCompanion data) {
    return TransactionRow(
      transactionId: data.transactionId.present
          ? data.transactionId.value
          : this.transactionId,
      userId: data.userId.present ? data.userId.value : this.userId,
      pocketId: data.pocketId.present ? data.pocketId.value : this.pocketId,
      amountCents: data.amountCents.present
          ? data.amountCents.value
          : this.amountCents,
      description: data.description.present
          ? data.description.value
          : this.description,
      occurredAt: data.occurredAt.present
          ? data.occurredAt.value
          : this.occurredAt,
      entryMethod: data.entryMethod.present
          ? data.entryMethod.value
          : this.entryMethod,
      ocrConfidence: data.ocrConfidence.present
          ? data.ocrConfidence.value
          : this.ocrConfidence,
      wasOverride: data.wasOverride.present
          ? data.wasOverride.value
          : this.wasOverride,
      voidedAt: data.voidedAt.present ? data.voidedAt.value : this.voidedAt,
      syncStatus: data.syncStatus.present
          ? data.syncStatus.value
          : this.syncStatus,
      clientUpdatedAt: data.clientUpdatedAt.present
          ? data.clientUpdatedAt.value
          : this.clientUpdatedAt,
      createdAt: data.createdAt.present ? data.createdAt.value : this.createdAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('TransactionRow(')
          ..write('transactionId: $transactionId, ')
          ..write('userId: $userId, ')
          ..write('pocketId: $pocketId, ')
          ..write('amountCents: $amountCents, ')
          ..write('description: $description, ')
          ..write('occurredAt: $occurredAt, ')
          ..write('entryMethod: $entryMethod, ')
          ..write('ocrConfidence: $ocrConfidence, ')
          ..write('wasOverride: $wasOverride, ')
          ..write('voidedAt: $voidedAt, ')
          ..write('syncStatus: $syncStatus, ')
          ..write('clientUpdatedAt: $clientUpdatedAt, ')
          ..write('createdAt: $createdAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    transactionId,
    userId,
    pocketId,
    amountCents,
    description,
    occurredAt,
    entryMethod,
    ocrConfidence,
    wasOverride,
    voidedAt,
    syncStatus,
    clientUpdatedAt,
    createdAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is TransactionRow &&
          other.transactionId == this.transactionId &&
          other.userId == this.userId &&
          other.pocketId == this.pocketId &&
          other.amountCents == this.amountCents &&
          other.description == this.description &&
          other.occurredAt == this.occurredAt &&
          other.entryMethod == this.entryMethod &&
          other.ocrConfidence == this.ocrConfidence &&
          other.wasOverride == this.wasOverride &&
          other.voidedAt == this.voidedAt &&
          other.syncStatus == this.syncStatus &&
          other.clientUpdatedAt == this.clientUpdatedAt &&
          other.createdAt == this.createdAt);
}

class TransactionRecordsCompanion extends UpdateCompanion<TransactionRow> {
  final Value<String> transactionId;
  final Value<String> userId;
  final Value<String> pocketId;
  final Value<int> amountCents;
  final Value<String?> description;
  final Value<String> occurredAt;
  final Value<EntryMethod> entryMethod;
  final Value<double?> ocrConfidence;
  final Value<bool> wasOverride;
  final Value<String?> voidedAt;
  final Value<SyncStatus> syncStatus;
  final Value<String> clientUpdatedAt;
  final Value<String> createdAt;
  final Value<int> rowid;
  const TransactionRecordsCompanion({
    this.transactionId = const Value.absent(),
    this.userId = const Value.absent(),
    this.pocketId = const Value.absent(),
    this.amountCents = const Value.absent(),
    this.description = const Value.absent(),
    this.occurredAt = const Value.absent(),
    this.entryMethod = const Value.absent(),
    this.ocrConfidence = const Value.absent(),
    this.wasOverride = const Value.absent(),
    this.voidedAt = const Value.absent(),
    this.syncStatus = const Value.absent(),
    this.clientUpdatedAt = const Value.absent(),
    this.createdAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  TransactionRecordsCompanion.insert({
    required String transactionId,
    required String userId,
    required String pocketId,
    required int amountCents,
    this.description = const Value.absent(),
    required String occurredAt,
    required EntryMethod entryMethod,
    this.ocrConfidence = const Value.absent(),
    this.wasOverride = const Value.absent(),
    this.voidedAt = const Value.absent(),
    this.syncStatus = const Value.absent(),
    required String clientUpdatedAt,
    required String createdAt,
    this.rowid = const Value.absent(),
  }) : transactionId = Value(transactionId),
       userId = Value(userId),
       pocketId = Value(pocketId),
       amountCents = Value(amountCents),
       occurredAt = Value(occurredAt),
       entryMethod = Value(entryMethod),
       clientUpdatedAt = Value(clientUpdatedAt),
       createdAt = Value(createdAt);
  static Insertable<TransactionRow> custom({
    Expression<String>? transactionId,
    Expression<String>? userId,
    Expression<String>? pocketId,
    Expression<int>? amountCents,
    Expression<String>? description,
    Expression<String>? occurredAt,
    Expression<String>? entryMethod,
    Expression<double>? ocrConfidence,
    Expression<bool>? wasOverride,
    Expression<String>? voidedAt,
    Expression<String>? syncStatus,
    Expression<String>? clientUpdatedAt,
    Expression<String>? createdAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (transactionId != null) 'transaction_id': transactionId,
      if (userId != null) 'user_id': userId,
      if (pocketId != null) 'pocket_id': pocketId,
      if (amountCents != null) 'amount': amountCents,
      if (description != null) 'description': description,
      if (occurredAt != null) 'occurred_at': occurredAt,
      if (entryMethod != null) 'entry_method': entryMethod,
      if (ocrConfidence != null) 'ocr_confidence': ocrConfidence,
      if (wasOverride != null) 'was_override': wasOverride,
      if (voidedAt != null) 'voided_at': voidedAt,
      if (syncStatus != null) 'sync_status': syncStatus,
      if (clientUpdatedAt != null) 'client_updated_at': clientUpdatedAt,
      if (createdAt != null) 'created_at': createdAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  TransactionRecordsCompanion copyWith({
    Value<String>? transactionId,
    Value<String>? userId,
    Value<String>? pocketId,
    Value<int>? amountCents,
    Value<String?>? description,
    Value<String>? occurredAt,
    Value<EntryMethod>? entryMethod,
    Value<double?>? ocrConfidence,
    Value<bool>? wasOverride,
    Value<String?>? voidedAt,
    Value<SyncStatus>? syncStatus,
    Value<String>? clientUpdatedAt,
    Value<String>? createdAt,
    Value<int>? rowid,
  }) {
    return TransactionRecordsCompanion(
      transactionId: transactionId ?? this.transactionId,
      userId: userId ?? this.userId,
      pocketId: pocketId ?? this.pocketId,
      amountCents: amountCents ?? this.amountCents,
      description: description ?? this.description,
      occurredAt: occurredAt ?? this.occurredAt,
      entryMethod: entryMethod ?? this.entryMethod,
      ocrConfidence: ocrConfidence ?? this.ocrConfidence,
      wasOverride: wasOverride ?? this.wasOverride,
      voidedAt: voidedAt ?? this.voidedAt,
      syncStatus: syncStatus ?? this.syncStatus,
      clientUpdatedAt: clientUpdatedAt ?? this.clientUpdatedAt,
      createdAt: createdAt ?? this.createdAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (transactionId.present) {
      map['transaction_id'] = Variable<String>(transactionId.value);
    }
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (pocketId.present) {
      map['pocket_id'] = Variable<String>(pocketId.value);
    }
    if (amountCents.present) {
      map['amount'] = Variable<int>(amountCents.value);
    }
    if (description.present) {
      map['description'] = Variable<String>(description.value);
    }
    if (occurredAt.present) {
      map['occurred_at'] = Variable<String>(occurredAt.value);
    }
    if (entryMethod.present) {
      map['entry_method'] = Variable<String>(
        $TransactionRecordsTable.$converterentryMethod.toSql(entryMethod.value),
      );
    }
    if (ocrConfidence.present) {
      map['ocr_confidence'] = Variable<double>(ocrConfidence.value);
    }
    if (wasOverride.present) {
      map['was_override'] = Variable<bool>(wasOverride.value);
    }
    if (voidedAt.present) {
      map['voided_at'] = Variable<String>(voidedAt.value);
    }
    if (syncStatus.present) {
      map['sync_status'] = Variable<String>(
        $TransactionRecordsTable.$convertersyncStatus.toSql(syncStatus.value),
      );
    }
    if (clientUpdatedAt.present) {
      map['client_updated_at'] = Variable<String>(clientUpdatedAt.value);
    }
    if (createdAt.present) {
      map['created_at'] = Variable<String>(createdAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('TransactionRecordsCompanion(')
          ..write('transactionId: $transactionId, ')
          ..write('userId: $userId, ')
          ..write('pocketId: $pocketId, ')
          ..write('amountCents: $amountCents, ')
          ..write('description: $description, ')
          ..write('occurredAt: $occurredAt, ')
          ..write('entryMethod: $entryMethod, ')
          ..write('ocrConfidence: $ocrConfidence, ')
          ..write('wasOverride: $wasOverride, ')
          ..write('voidedAt: $voidedAt, ')
          ..write('syncStatus: $syncStatus, ')
          ..write('clientUpdatedAt: $clientUpdatedAt, ')
          ..write('createdAt: $createdAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $RetailersTable extends Retailers
    with TableInfo<$RetailersTable, RetailerRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $RetailersTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _retailerIdMeta = const VerificationMeta(
    'retailerId',
  );
  @override
  late final GeneratedColumn<String> retailerId = GeneratedColumn<String>(
    'retailer_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _nameMeta = const VerificationMeta('name');
  @override
  late final GeneratedColumn<String> name = GeneratedColumn<String>(
    'name',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  late final GeneratedColumnWithTypeConverter<RetailerType, String>
  retailerType = GeneratedColumn<String>(
    'retailer_type',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  ).withConverter<RetailerType>($RetailersTable.$converterretailerType);
  static const VerificationMeta _latitudeMeta = const VerificationMeta(
    'latitude',
  );
  @override
  late final GeneratedColumn<double> latitude = GeneratedColumn<double>(
    'latitude',
    aliasedName,
    false,
    type: DriftSqlType.double,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _longitudeMeta = const VerificationMeta(
    'longitude',
  );
  @override
  late final GeneratedColumn<double> longitude = GeneratedColumn<double>(
    'longitude',
    aliasedName,
    false,
    type: DriftSqlType.double,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    retailerId,
    name,
    retailerType,
    latitude,
    longitude,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'retailer';
  @override
  VerificationContext validateIntegrity(
    Insertable<RetailerRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('retailer_id')) {
      context.handle(
        _retailerIdMeta,
        retailerId.isAcceptableOrUnknown(data['retailer_id']!, _retailerIdMeta),
      );
    } else if (isInserting) {
      context.missing(_retailerIdMeta);
    }
    if (data.containsKey('name')) {
      context.handle(
        _nameMeta,
        name.isAcceptableOrUnknown(data['name']!, _nameMeta),
      );
    } else if (isInserting) {
      context.missing(_nameMeta);
    }
    if (data.containsKey('latitude')) {
      context.handle(
        _latitudeMeta,
        latitude.isAcceptableOrUnknown(data['latitude']!, _latitudeMeta),
      );
    } else if (isInserting) {
      context.missing(_latitudeMeta);
    }
    if (data.containsKey('longitude')) {
      context.handle(
        _longitudeMeta,
        longitude.isAcceptableOrUnknown(data['longitude']!, _longitudeMeta),
      );
    } else if (isInserting) {
      context.missing(_longitudeMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {retailerId};
  @override
  RetailerRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return RetailerRow(
      retailerId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}retailer_id'],
      )!,
      name: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}name'],
      )!,
      retailerType: $RetailersTable.$converterretailerType.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}retailer_type'],
        )!,
      ),
      latitude: attachedDatabase.typeMapping.read(
        DriftSqlType.double,
        data['${effectivePrefix}latitude'],
      )!,
      longitude: attachedDatabase.typeMapping.read(
        DriftSqlType.double,
        data['${effectivePrefix}longitude'],
      )!,
    );
  }

  @override
  $RetailersTable createAlias(String alias) {
    return $RetailersTable(attachedDatabase, alias);
  }

  static TypeConverter<RetailerType, String> $converterretailerType =
      retailerTypeConverter;
}

class RetailerRow extends DataClass implements Insertable<RetailerRow> {
  final String retailerId;
  final String name;
  final RetailerType retailerType;

  /// FR-16 radius filter.
  final double latitude;
  final double longitude;
  const RetailerRow({
    required this.retailerId,
    required this.name,
    required this.retailerType,
    required this.latitude,
    required this.longitude,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['retailer_id'] = Variable<String>(retailerId);
    map['name'] = Variable<String>(name);
    {
      map['retailer_type'] = Variable<String>(
        $RetailersTable.$converterretailerType.toSql(retailerType),
      );
    }
    map['latitude'] = Variable<double>(latitude);
    map['longitude'] = Variable<double>(longitude);
    return map;
  }

  RetailersCompanion toCompanion(bool nullToAbsent) {
    return RetailersCompanion(
      retailerId: Value(retailerId),
      name: Value(name),
      retailerType: Value(retailerType),
      latitude: Value(latitude),
      longitude: Value(longitude),
    );
  }

  factory RetailerRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return RetailerRow(
      retailerId: serializer.fromJson<String>(json['retailerId']),
      name: serializer.fromJson<String>(json['name']),
      retailerType: serializer.fromJson<RetailerType>(json['retailerType']),
      latitude: serializer.fromJson<double>(json['latitude']),
      longitude: serializer.fromJson<double>(json['longitude']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'retailerId': serializer.toJson<String>(retailerId),
      'name': serializer.toJson<String>(name),
      'retailerType': serializer.toJson<RetailerType>(retailerType),
      'latitude': serializer.toJson<double>(latitude),
      'longitude': serializer.toJson<double>(longitude),
    };
  }

  RetailerRow copyWith({
    String? retailerId,
    String? name,
    RetailerType? retailerType,
    double? latitude,
    double? longitude,
  }) => RetailerRow(
    retailerId: retailerId ?? this.retailerId,
    name: name ?? this.name,
    retailerType: retailerType ?? this.retailerType,
    latitude: latitude ?? this.latitude,
    longitude: longitude ?? this.longitude,
  );
  RetailerRow copyWithCompanion(RetailersCompanion data) {
    return RetailerRow(
      retailerId: data.retailerId.present
          ? data.retailerId.value
          : this.retailerId,
      name: data.name.present ? data.name.value : this.name,
      retailerType: data.retailerType.present
          ? data.retailerType.value
          : this.retailerType,
      latitude: data.latitude.present ? data.latitude.value : this.latitude,
      longitude: data.longitude.present ? data.longitude.value : this.longitude,
    );
  }

  @override
  String toString() {
    return (StringBuffer('RetailerRow(')
          ..write('retailerId: $retailerId, ')
          ..write('name: $name, ')
          ..write('retailerType: $retailerType, ')
          ..write('latitude: $latitude, ')
          ..write('longitude: $longitude')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode =>
      Object.hash(retailerId, name, retailerType, latitude, longitude);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RetailerRow &&
          other.retailerId == this.retailerId &&
          other.name == this.name &&
          other.retailerType == this.retailerType &&
          other.latitude == this.latitude &&
          other.longitude == this.longitude);
}

class RetailersCompanion extends UpdateCompanion<RetailerRow> {
  final Value<String> retailerId;
  final Value<String> name;
  final Value<RetailerType> retailerType;
  final Value<double> latitude;
  final Value<double> longitude;
  final Value<int> rowid;
  const RetailersCompanion({
    this.retailerId = const Value.absent(),
    this.name = const Value.absent(),
    this.retailerType = const Value.absent(),
    this.latitude = const Value.absent(),
    this.longitude = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  RetailersCompanion.insert({
    required String retailerId,
    required String name,
    required RetailerType retailerType,
    required double latitude,
    required double longitude,
    this.rowid = const Value.absent(),
  }) : retailerId = Value(retailerId),
       name = Value(name),
       retailerType = Value(retailerType),
       latitude = Value(latitude),
       longitude = Value(longitude);
  static Insertable<RetailerRow> custom({
    Expression<String>? retailerId,
    Expression<String>? name,
    Expression<String>? retailerType,
    Expression<double>? latitude,
    Expression<double>? longitude,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (retailerId != null) 'retailer_id': retailerId,
      if (name != null) 'name': name,
      if (retailerType != null) 'retailer_type': retailerType,
      if (latitude != null) 'latitude': latitude,
      if (longitude != null) 'longitude': longitude,
      if (rowid != null) 'rowid': rowid,
    });
  }

  RetailersCompanion copyWith({
    Value<String>? retailerId,
    Value<String>? name,
    Value<RetailerType>? retailerType,
    Value<double>? latitude,
    Value<double>? longitude,
    Value<int>? rowid,
  }) {
    return RetailersCompanion(
      retailerId: retailerId ?? this.retailerId,
      name: name ?? this.name,
      retailerType: retailerType ?? this.retailerType,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (retailerId.present) {
      map['retailer_id'] = Variable<String>(retailerId.value);
    }
    if (name.present) {
      map['name'] = Variable<String>(name.value);
    }
    if (retailerType.present) {
      map['retailer_type'] = Variable<String>(
        $RetailersTable.$converterretailerType.toSql(retailerType.value),
      );
    }
    if (latitude.present) {
      map['latitude'] = Variable<double>(latitude.value);
    }
    if (longitude.present) {
      map['longitude'] = Variable<double>(longitude.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('RetailersCompanion(')
          ..write('retailerId: $retailerId, ')
          ..write('name: $name, ')
          ..write('retailerType: $retailerType, ')
          ..write('latitude: $latitude, ')
          ..write('longitude: $longitude, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $ProductsTable extends Products
    with TableInfo<$ProductsTable, ProductRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $ProductsTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _productIdMeta = const VerificationMeta(
    'productId',
  );
  @override
  late final GeneratedColumn<String> productId = GeneratedColumn<String>(
    'product_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _nameMeta = const VerificationMeta('name');
  @override
  late final GeneratedColumn<String> name = GeneratedColumn<String>(
    'name',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _brandMeta = const VerificationMeta('brand');
  @override
  late final GeneratedColumn<String> brand = GeneratedColumn<String>(
    'brand',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _categoryMeta = const VerificationMeta(
    'category',
  );
  @override
  late final GeneratedColumn<String> category = GeneratedColumn<String>(
    'category',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _packSizeMeta = const VerificationMeta(
    'packSize',
  );
  @override
  late final GeneratedColumn<double> packSize = GeneratedColumn<double>(
    'pack_size',
    aliasedName,
    true,
    type: DriftSqlType.double,
    requiredDuringInsert: false,
  );
  @override
  late final GeneratedColumnWithTypeConverter<PackUnit?, String> packUnit =
      GeneratedColumn<String>(
        'pack_unit',
        aliasedName,
        true,
        type: DriftSqlType.string,
        requiredDuringInsert: false,
      ).withConverter<PackUnit?>($ProductsTable.$converterpackUnitn);
  static const VerificationMeta _colourMeta = const VerificationMeta('colour');
  @override
  late final GeneratedColumn<String> colour = GeneratedColumn<String>(
    'colour',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _sizeLabelMeta = const VerificationMeta(
    'sizeLabel',
  );
  @override
  late final GeneratedColumn<String> sizeLabel = GeneratedColumn<String>(
    'size_label',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _searchTextMeta = const VerificationMeta(
    'searchText',
  );
  @override
  late final GeneratedColumn<String> searchText = GeneratedColumn<String>(
    'search_text',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _createdAtMeta = const VerificationMeta(
    'createdAt',
  );
  @override
  late final GeneratedColumn<String> createdAt = GeneratedColumn<String>(
    'created_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    productId,
    name,
    brand,
    category,
    packSize,
    packUnit,
    colour,
    sizeLabel,
    searchText,
    createdAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'product';
  @override
  VerificationContext validateIntegrity(
    Insertable<ProductRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('product_id')) {
      context.handle(
        _productIdMeta,
        productId.isAcceptableOrUnknown(data['product_id']!, _productIdMeta),
      );
    } else if (isInserting) {
      context.missing(_productIdMeta);
    }
    if (data.containsKey('name')) {
      context.handle(
        _nameMeta,
        name.isAcceptableOrUnknown(data['name']!, _nameMeta),
      );
    } else if (isInserting) {
      context.missing(_nameMeta);
    }
    if (data.containsKey('brand')) {
      context.handle(
        _brandMeta,
        brand.isAcceptableOrUnknown(data['brand']!, _brandMeta),
      );
    }
    if (data.containsKey('category')) {
      context.handle(
        _categoryMeta,
        category.isAcceptableOrUnknown(data['category']!, _categoryMeta),
      );
    }
    if (data.containsKey('pack_size')) {
      context.handle(
        _packSizeMeta,
        packSize.isAcceptableOrUnknown(data['pack_size']!, _packSizeMeta),
      );
    }
    if (data.containsKey('colour')) {
      context.handle(
        _colourMeta,
        colour.isAcceptableOrUnknown(data['colour']!, _colourMeta),
      );
    }
    if (data.containsKey('size_label')) {
      context.handle(
        _sizeLabelMeta,
        sizeLabel.isAcceptableOrUnknown(data['size_label']!, _sizeLabelMeta),
      );
    }
    if (data.containsKey('search_text')) {
      context.handle(
        _searchTextMeta,
        searchText.isAcceptableOrUnknown(data['search_text']!, _searchTextMeta),
      );
    } else if (isInserting) {
      context.missing(_searchTextMeta);
    }
    if (data.containsKey('created_at')) {
      context.handle(
        _createdAtMeta,
        createdAt.isAcceptableOrUnknown(data['created_at']!, _createdAtMeta),
      );
    } else if (isInserting) {
      context.missing(_createdAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {productId};
  @override
  ProductRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return ProductRow(
      productId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}product_id'],
      )!,
      name: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}name'],
      )!,
      brand: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}brand'],
      ),
      category: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}category'],
      ),
      packSize: attachedDatabase.typeMapping.read(
        DriftSqlType.double,
        data['${effectivePrefix}pack_size'],
      ),
      packUnit: $ProductsTable.$converterpackUnitn.fromSql(
        attachedDatabase.typeMapping.read(
          DriftSqlType.string,
          data['${effectivePrefix}pack_unit'],
        ),
      ),
      colour: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}colour'],
      ),
      sizeLabel: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}size_label'],
      ),
      searchText: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}search_text'],
      )!,
      createdAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}created_at'],
      )!,
    );
  }

  @override
  $ProductsTable createAlias(String alias) {
    return $ProductsTable(attachedDatabase, alias);
  }

  static TypeConverter<PackUnit, String> $converterpackUnit = packUnitConverter;
  static TypeConverter<PackUnit?, String?> $converterpackUnitn =
      NullAwareTypeConverter.wrap($converterpackUnit);
}

class ProductRow extends DataClass implements Insertable<ProductRow> {
  final String productId;
  final String name;
  final String? brand;
  final String? category;
  final double? packSize;
  final PackUnit? packUnit;

  /// FR-16 filter.
  final String? colour;

  /// FR-16 filter.
  final String? sizeLabel;

  /// Lowercased name, brand and category concatenated. Backs the FTS index,
  /// which is created in raw SQL — drift has no annotation for `fts5`.
  final String searchText;
  final String createdAt;
  const ProductRow({
    required this.productId,
    required this.name,
    this.brand,
    this.category,
    this.packSize,
    this.packUnit,
    this.colour,
    this.sizeLabel,
    required this.searchText,
    required this.createdAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['product_id'] = Variable<String>(productId);
    map['name'] = Variable<String>(name);
    if (!nullToAbsent || brand != null) {
      map['brand'] = Variable<String>(brand);
    }
    if (!nullToAbsent || category != null) {
      map['category'] = Variable<String>(category);
    }
    if (!nullToAbsent || packSize != null) {
      map['pack_size'] = Variable<double>(packSize);
    }
    if (!nullToAbsent || packUnit != null) {
      map['pack_unit'] = Variable<String>(
        $ProductsTable.$converterpackUnitn.toSql(packUnit),
      );
    }
    if (!nullToAbsent || colour != null) {
      map['colour'] = Variable<String>(colour);
    }
    if (!nullToAbsent || sizeLabel != null) {
      map['size_label'] = Variable<String>(sizeLabel);
    }
    map['search_text'] = Variable<String>(searchText);
    map['created_at'] = Variable<String>(createdAt);
    return map;
  }

  ProductsCompanion toCompanion(bool nullToAbsent) {
    return ProductsCompanion(
      productId: Value(productId),
      name: Value(name),
      brand: brand == null && nullToAbsent
          ? const Value.absent()
          : Value(brand),
      category: category == null && nullToAbsent
          ? const Value.absent()
          : Value(category),
      packSize: packSize == null && nullToAbsent
          ? const Value.absent()
          : Value(packSize),
      packUnit: packUnit == null && nullToAbsent
          ? const Value.absent()
          : Value(packUnit),
      colour: colour == null && nullToAbsent
          ? const Value.absent()
          : Value(colour),
      sizeLabel: sizeLabel == null && nullToAbsent
          ? const Value.absent()
          : Value(sizeLabel),
      searchText: Value(searchText),
      createdAt: Value(createdAt),
    );
  }

  factory ProductRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return ProductRow(
      productId: serializer.fromJson<String>(json['productId']),
      name: serializer.fromJson<String>(json['name']),
      brand: serializer.fromJson<String?>(json['brand']),
      category: serializer.fromJson<String?>(json['category']),
      packSize: serializer.fromJson<double?>(json['packSize']),
      packUnit: serializer.fromJson<PackUnit?>(json['packUnit']),
      colour: serializer.fromJson<String?>(json['colour']),
      sizeLabel: serializer.fromJson<String?>(json['sizeLabel']),
      searchText: serializer.fromJson<String>(json['searchText']),
      createdAt: serializer.fromJson<String>(json['createdAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'productId': serializer.toJson<String>(productId),
      'name': serializer.toJson<String>(name),
      'brand': serializer.toJson<String?>(brand),
      'category': serializer.toJson<String?>(category),
      'packSize': serializer.toJson<double?>(packSize),
      'packUnit': serializer.toJson<PackUnit?>(packUnit),
      'colour': serializer.toJson<String?>(colour),
      'sizeLabel': serializer.toJson<String?>(sizeLabel),
      'searchText': serializer.toJson<String>(searchText),
      'createdAt': serializer.toJson<String>(createdAt),
    };
  }

  ProductRow copyWith({
    String? productId,
    String? name,
    Value<String?> brand = const Value.absent(),
    Value<String?> category = const Value.absent(),
    Value<double?> packSize = const Value.absent(),
    Value<PackUnit?> packUnit = const Value.absent(),
    Value<String?> colour = const Value.absent(),
    Value<String?> sizeLabel = const Value.absent(),
    String? searchText,
    String? createdAt,
  }) => ProductRow(
    productId: productId ?? this.productId,
    name: name ?? this.name,
    brand: brand.present ? brand.value : this.brand,
    category: category.present ? category.value : this.category,
    packSize: packSize.present ? packSize.value : this.packSize,
    packUnit: packUnit.present ? packUnit.value : this.packUnit,
    colour: colour.present ? colour.value : this.colour,
    sizeLabel: sizeLabel.present ? sizeLabel.value : this.sizeLabel,
    searchText: searchText ?? this.searchText,
    createdAt: createdAt ?? this.createdAt,
  );
  ProductRow copyWithCompanion(ProductsCompanion data) {
    return ProductRow(
      productId: data.productId.present ? data.productId.value : this.productId,
      name: data.name.present ? data.name.value : this.name,
      brand: data.brand.present ? data.brand.value : this.brand,
      category: data.category.present ? data.category.value : this.category,
      packSize: data.packSize.present ? data.packSize.value : this.packSize,
      packUnit: data.packUnit.present ? data.packUnit.value : this.packUnit,
      colour: data.colour.present ? data.colour.value : this.colour,
      sizeLabel: data.sizeLabel.present ? data.sizeLabel.value : this.sizeLabel,
      searchText: data.searchText.present
          ? data.searchText.value
          : this.searchText,
      createdAt: data.createdAt.present ? data.createdAt.value : this.createdAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('ProductRow(')
          ..write('productId: $productId, ')
          ..write('name: $name, ')
          ..write('brand: $brand, ')
          ..write('category: $category, ')
          ..write('packSize: $packSize, ')
          ..write('packUnit: $packUnit, ')
          ..write('colour: $colour, ')
          ..write('sizeLabel: $sizeLabel, ')
          ..write('searchText: $searchText, ')
          ..write('createdAt: $createdAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    productId,
    name,
    brand,
    category,
    packSize,
    packUnit,
    colour,
    sizeLabel,
    searchText,
    createdAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ProductRow &&
          other.productId == this.productId &&
          other.name == this.name &&
          other.brand == this.brand &&
          other.category == this.category &&
          other.packSize == this.packSize &&
          other.packUnit == this.packUnit &&
          other.colour == this.colour &&
          other.sizeLabel == this.sizeLabel &&
          other.searchText == this.searchText &&
          other.createdAt == this.createdAt);
}

class ProductsCompanion extends UpdateCompanion<ProductRow> {
  final Value<String> productId;
  final Value<String> name;
  final Value<String?> brand;
  final Value<String?> category;
  final Value<double?> packSize;
  final Value<PackUnit?> packUnit;
  final Value<String?> colour;
  final Value<String?> sizeLabel;
  final Value<String> searchText;
  final Value<String> createdAt;
  final Value<int> rowid;
  const ProductsCompanion({
    this.productId = const Value.absent(),
    this.name = const Value.absent(),
    this.brand = const Value.absent(),
    this.category = const Value.absent(),
    this.packSize = const Value.absent(),
    this.packUnit = const Value.absent(),
    this.colour = const Value.absent(),
    this.sizeLabel = const Value.absent(),
    this.searchText = const Value.absent(),
    this.createdAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  ProductsCompanion.insert({
    required String productId,
    required String name,
    this.brand = const Value.absent(),
    this.category = const Value.absent(),
    this.packSize = const Value.absent(),
    this.packUnit = const Value.absent(),
    this.colour = const Value.absent(),
    this.sizeLabel = const Value.absent(),
    required String searchText,
    required String createdAt,
    this.rowid = const Value.absent(),
  }) : productId = Value(productId),
       name = Value(name),
       searchText = Value(searchText),
       createdAt = Value(createdAt);
  static Insertable<ProductRow> custom({
    Expression<String>? productId,
    Expression<String>? name,
    Expression<String>? brand,
    Expression<String>? category,
    Expression<double>? packSize,
    Expression<String>? packUnit,
    Expression<String>? colour,
    Expression<String>? sizeLabel,
    Expression<String>? searchText,
    Expression<String>? createdAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (productId != null) 'product_id': productId,
      if (name != null) 'name': name,
      if (brand != null) 'brand': brand,
      if (category != null) 'category': category,
      if (packSize != null) 'pack_size': packSize,
      if (packUnit != null) 'pack_unit': packUnit,
      if (colour != null) 'colour': colour,
      if (sizeLabel != null) 'size_label': sizeLabel,
      if (searchText != null) 'search_text': searchText,
      if (createdAt != null) 'created_at': createdAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  ProductsCompanion copyWith({
    Value<String>? productId,
    Value<String>? name,
    Value<String?>? brand,
    Value<String?>? category,
    Value<double?>? packSize,
    Value<PackUnit?>? packUnit,
    Value<String?>? colour,
    Value<String?>? sizeLabel,
    Value<String>? searchText,
    Value<String>? createdAt,
    Value<int>? rowid,
  }) {
    return ProductsCompanion(
      productId: productId ?? this.productId,
      name: name ?? this.name,
      brand: brand ?? this.brand,
      category: category ?? this.category,
      packSize: packSize ?? this.packSize,
      packUnit: packUnit ?? this.packUnit,
      colour: colour ?? this.colour,
      sizeLabel: sizeLabel ?? this.sizeLabel,
      searchText: searchText ?? this.searchText,
      createdAt: createdAt ?? this.createdAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (productId.present) {
      map['product_id'] = Variable<String>(productId.value);
    }
    if (name.present) {
      map['name'] = Variable<String>(name.value);
    }
    if (brand.present) {
      map['brand'] = Variable<String>(brand.value);
    }
    if (category.present) {
      map['category'] = Variable<String>(category.value);
    }
    if (packSize.present) {
      map['pack_size'] = Variable<double>(packSize.value);
    }
    if (packUnit.present) {
      map['pack_unit'] = Variable<String>(
        $ProductsTable.$converterpackUnitn.toSql(packUnit.value),
      );
    }
    if (colour.present) {
      map['colour'] = Variable<String>(colour.value);
    }
    if (sizeLabel.present) {
      map['size_label'] = Variable<String>(sizeLabel.value);
    }
    if (searchText.present) {
      map['search_text'] = Variable<String>(searchText.value);
    }
    if (createdAt.present) {
      map['created_at'] = Variable<String>(createdAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('ProductsCompanion(')
          ..write('productId: $productId, ')
          ..write('name: $name, ')
          ..write('brand: $brand, ')
          ..write('category: $category, ')
          ..write('packSize: $packSize, ')
          ..write('packUnit: $packUnit, ')
          ..write('colour: $colour, ')
          ..write('sizeLabel: $sizeLabel, ')
          ..write('searchText: $searchText, ')
          ..write('createdAt: $createdAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $ProductPricesTable extends ProductPrices
    with TableInfo<$ProductPricesTable, ProductPriceRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $ProductPricesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _priceIdMeta = const VerificationMeta(
    'priceId',
  );
  @override
  late final GeneratedColumn<String> priceId = GeneratedColumn<String>(
    'price_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _productIdMeta = const VerificationMeta(
    'productId',
  );
  @override
  late final GeneratedColumn<String> productId = GeneratedColumn<String>(
    'product_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES product (product_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _retailerIdMeta = const VerificationMeta(
    'retailerId',
  );
  @override
  late final GeneratedColumn<String> retailerId = GeneratedColumn<String>(
    'retailer_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES retailer (retailer_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _priceCentsMeta = const VerificationMeta(
    'priceCents',
  );
  @override
  late final GeneratedColumn<int> priceCents = GeneratedColumn<int>(
    'price',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _unitPriceTenThousandthsMeta =
      const VerificationMeta('unitPriceTenThousandths');
  @override
  late final GeneratedColumn<int> unitPriceTenThousandths =
      GeneratedColumn<int>(
        'unit_price',
        aliasedName,
        true,
        type: DriftSqlType.int,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _shippingCostCentsMeta = const VerificationMeta(
    'shippingCostCents',
  );
  @override
  late final GeneratedColumn<int> shippingCostCents = GeneratedColumn<int>(
    'shipping_cost',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _inStockMeta = const VerificationMeta(
    'inStock',
  );
  @override
  late final GeneratedColumn<bool> inStock = GeneratedColumn<bool>(
    'in_stock',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("in_stock" IN (0, 1))',
    ),
    defaultValue: const Constant(true),
  );
  static const VerificationMeta _isSponsoredMeta = const VerificationMeta(
    'isSponsored',
  );
  @override
  late final GeneratedColumn<bool> isSponsored = GeneratedColumn<bool>(
    'is_sponsored',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("is_sponsored" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _scrapedAtMeta = const VerificationMeta(
    'scrapedAt',
  );
  @override
  late final GeneratedColumn<String> scrapedAt = GeneratedColumn<String>(
    'scraped_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    priceId,
    productId,
    retailerId,
    priceCents,
    unitPriceTenThousandths,
    shippingCostCents,
    inStock,
    isSponsored,
    scrapedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'product_price';
  @override
  VerificationContext validateIntegrity(
    Insertable<ProductPriceRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('price_id')) {
      context.handle(
        _priceIdMeta,
        priceId.isAcceptableOrUnknown(data['price_id']!, _priceIdMeta),
      );
    } else if (isInserting) {
      context.missing(_priceIdMeta);
    }
    if (data.containsKey('product_id')) {
      context.handle(
        _productIdMeta,
        productId.isAcceptableOrUnknown(data['product_id']!, _productIdMeta),
      );
    } else if (isInserting) {
      context.missing(_productIdMeta);
    }
    if (data.containsKey('retailer_id')) {
      context.handle(
        _retailerIdMeta,
        retailerId.isAcceptableOrUnknown(data['retailer_id']!, _retailerIdMeta),
      );
    } else if (isInserting) {
      context.missing(_retailerIdMeta);
    }
    if (data.containsKey('price')) {
      context.handle(
        _priceCentsMeta,
        priceCents.isAcceptableOrUnknown(data['price']!, _priceCentsMeta),
      );
    } else if (isInserting) {
      context.missing(_priceCentsMeta);
    }
    if (data.containsKey('unit_price')) {
      context.handle(
        _unitPriceTenThousandthsMeta,
        unitPriceTenThousandths.isAcceptableOrUnknown(
          data['unit_price']!,
          _unitPriceTenThousandthsMeta,
        ),
      );
    }
    if (data.containsKey('shipping_cost')) {
      context.handle(
        _shippingCostCentsMeta,
        shippingCostCents.isAcceptableOrUnknown(
          data['shipping_cost']!,
          _shippingCostCentsMeta,
        ),
      );
    }
    if (data.containsKey('in_stock')) {
      context.handle(
        _inStockMeta,
        inStock.isAcceptableOrUnknown(data['in_stock']!, _inStockMeta),
      );
    }
    if (data.containsKey('is_sponsored')) {
      context.handle(
        _isSponsoredMeta,
        isSponsored.isAcceptableOrUnknown(
          data['is_sponsored']!,
          _isSponsoredMeta,
        ),
      );
    }
    if (data.containsKey('scraped_at')) {
      context.handle(
        _scrapedAtMeta,
        scrapedAt.isAcceptableOrUnknown(data['scraped_at']!, _scrapedAtMeta),
      );
    } else if (isInserting) {
      context.missing(_scrapedAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {priceId};
  @override
  ProductPriceRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return ProductPriceRow(
      priceId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}price_id'],
      )!,
      productId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}product_id'],
      )!,
      retailerId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}retailer_id'],
      )!,
      priceCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}price'],
      )!,
      unitPriceTenThousandths: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}unit_price'],
      ),
      shippingCostCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}shipping_cost'],
      )!,
      inStock: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}in_stock'],
      )!,
      isSponsored: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}is_sponsored'],
      )!,
      scrapedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}scraped_at'],
      )!,
    );
  }

  @override
  $ProductPricesTable createAlias(String alias) {
    return $ProductPricesTable(attachedDatabase, alias);
  }
}

class ProductPriceRow extends DataClass implements Insertable<ProductPriceRow> {
  final String priceId;
  final String productId;
  final String retailerId;
  final int priceCents;
  final int? unitPriceTenThousandths;

  /// FR-16 filter.
  final int shippingCostCents;
  final bool inStock;

  /// FR-09. Demoted in ranking.
  final bool isSponsored;
  final String scrapedAt;
  const ProductPriceRow({
    required this.priceId,
    required this.productId,
    required this.retailerId,
    required this.priceCents,
    this.unitPriceTenThousandths,
    required this.shippingCostCents,
    required this.inStock,
    required this.isSponsored,
    required this.scrapedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['price_id'] = Variable<String>(priceId);
    map['product_id'] = Variable<String>(productId);
    map['retailer_id'] = Variable<String>(retailerId);
    map['price'] = Variable<int>(priceCents);
    if (!nullToAbsent || unitPriceTenThousandths != null) {
      map['unit_price'] = Variable<int>(unitPriceTenThousandths);
    }
    map['shipping_cost'] = Variable<int>(shippingCostCents);
    map['in_stock'] = Variable<bool>(inStock);
    map['is_sponsored'] = Variable<bool>(isSponsored);
    map['scraped_at'] = Variable<String>(scrapedAt);
    return map;
  }

  ProductPricesCompanion toCompanion(bool nullToAbsent) {
    return ProductPricesCompanion(
      priceId: Value(priceId),
      productId: Value(productId),
      retailerId: Value(retailerId),
      priceCents: Value(priceCents),
      unitPriceTenThousandths: unitPriceTenThousandths == null && nullToAbsent
          ? const Value.absent()
          : Value(unitPriceTenThousandths),
      shippingCostCents: Value(shippingCostCents),
      inStock: Value(inStock),
      isSponsored: Value(isSponsored),
      scrapedAt: Value(scrapedAt),
    );
  }

  factory ProductPriceRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return ProductPriceRow(
      priceId: serializer.fromJson<String>(json['priceId']),
      productId: serializer.fromJson<String>(json['productId']),
      retailerId: serializer.fromJson<String>(json['retailerId']),
      priceCents: serializer.fromJson<int>(json['priceCents']),
      unitPriceTenThousandths: serializer.fromJson<int?>(
        json['unitPriceTenThousandths'],
      ),
      shippingCostCents: serializer.fromJson<int>(json['shippingCostCents']),
      inStock: serializer.fromJson<bool>(json['inStock']),
      isSponsored: serializer.fromJson<bool>(json['isSponsored']),
      scrapedAt: serializer.fromJson<String>(json['scrapedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'priceId': serializer.toJson<String>(priceId),
      'productId': serializer.toJson<String>(productId),
      'retailerId': serializer.toJson<String>(retailerId),
      'priceCents': serializer.toJson<int>(priceCents),
      'unitPriceTenThousandths': serializer.toJson<int?>(
        unitPriceTenThousandths,
      ),
      'shippingCostCents': serializer.toJson<int>(shippingCostCents),
      'inStock': serializer.toJson<bool>(inStock),
      'isSponsored': serializer.toJson<bool>(isSponsored),
      'scrapedAt': serializer.toJson<String>(scrapedAt),
    };
  }

  ProductPriceRow copyWith({
    String? priceId,
    String? productId,
    String? retailerId,
    int? priceCents,
    Value<int?> unitPriceTenThousandths = const Value.absent(),
    int? shippingCostCents,
    bool? inStock,
    bool? isSponsored,
    String? scrapedAt,
  }) => ProductPriceRow(
    priceId: priceId ?? this.priceId,
    productId: productId ?? this.productId,
    retailerId: retailerId ?? this.retailerId,
    priceCents: priceCents ?? this.priceCents,
    unitPriceTenThousandths: unitPriceTenThousandths.present
        ? unitPriceTenThousandths.value
        : this.unitPriceTenThousandths,
    shippingCostCents: shippingCostCents ?? this.shippingCostCents,
    inStock: inStock ?? this.inStock,
    isSponsored: isSponsored ?? this.isSponsored,
    scrapedAt: scrapedAt ?? this.scrapedAt,
  );
  ProductPriceRow copyWithCompanion(ProductPricesCompanion data) {
    return ProductPriceRow(
      priceId: data.priceId.present ? data.priceId.value : this.priceId,
      productId: data.productId.present ? data.productId.value : this.productId,
      retailerId: data.retailerId.present
          ? data.retailerId.value
          : this.retailerId,
      priceCents: data.priceCents.present
          ? data.priceCents.value
          : this.priceCents,
      unitPriceTenThousandths: data.unitPriceTenThousandths.present
          ? data.unitPriceTenThousandths.value
          : this.unitPriceTenThousandths,
      shippingCostCents: data.shippingCostCents.present
          ? data.shippingCostCents.value
          : this.shippingCostCents,
      inStock: data.inStock.present ? data.inStock.value : this.inStock,
      isSponsored: data.isSponsored.present
          ? data.isSponsored.value
          : this.isSponsored,
      scrapedAt: data.scrapedAt.present ? data.scrapedAt.value : this.scrapedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('ProductPriceRow(')
          ..write('priceId: $priceId, ')
          ..write('productId: $productId, ')
          ..write('retailerId: $retailerId, ')
          ..write('priceCents: $priceCents, ')
          ..write('unitPriceTenThousandths: $unitPriceTenThousandths, ')
          ..write('shippingCostCents: $shippingCostCents, ')
          ..write('inStock: $inStock, ')
          ..write('isSponsored: $isSponsored, ')
          ..write('scrapedAt: $scrapedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    priceId,
    productId,
    retailerId,
    priceCents,
    unitPriceTenThousandths,
    shippingCostCents,
    inStock,
    isSponsored,
    scrapedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ProductPriceRow &&
          other.priceId == this.priceId &&
          other.productId == this.productId &&
          other.retailerId == this.retailerId &&
          other.priceCents == this.priceCents &&
          other.unitPriceTenThousandths == this.unitPriceTenThousandths &&
          other.shippingCostCents == this.shippingCostCents &&
          other.inStock == this.inStock &&
          other.isSponsored == this.isSponsored &&
          other.scrapedAt == this.scrapedAt);
}

class ProductPricesCompanion extends UpdateCompanion<ProductPriceRow> {
  final Value<String> priceId;
  final Value<String> productId;
  final Value<String> retailerId;
  final Value<int> priceCents;
  final Value<int?> unitPriceTenThousandths;
  final Value<int> shippingCostCents;
  final Value<bool> inStock;
  final Value<bool> isSponsored;
  final Value<String> scrapedAt;
  final Value<int> rowid;
  const ProductPricesCompanion({
    this.priceId = const Value.absent(),
    this.productId = const Value.absent(),
    this.retailerId = const Value.absent(),
    this.priceCents = const Value.absent(),
    this.unitPriceTenThousandths = const Value.absent(),
    this.shippingCostCents = const Value.absent(),
    this.inStock = const Value.absent(),
    this.isSponsored = const Value.absent(),
    this.scrapedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  ProductPricesCompanion.insert({
    required String priceId,
    required String productId,
    required String retailerId,
    required int priceCents,
    this.unitPriceTenThousandths = const Value.absent(),
    this.shippingCostCents = const Value.absent(),
    this.inStock = const Value.absent(),
    this.isSponsored = const Value.absent(),
    required String scrapedAt,
    this.rowid = const Value.absent(),
  }) : priceId = Value(priceId),
       productId = Value(productId),
       retailerId = Value(retailerId),
       priceCents = Value(priceCents),
       scrapedAt = Value(scrapedAt);
  static Insertable<ProductPriceRow> custom({
    Expression<String>? priceId,
    Expression<String>? productId,
    Expression<String>? retailerId,
    Expression<int>? priceCents,
    Expression<int>? unitPriceTenThousandths,
    Expression<int>? shippingCostCents,
    Expression<bool>? inStock,
    Expression<bool>? isSponsored,
    Expression<String>? scrapedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (priceId != null) 'price_id': priceId,
      if (productId != null) 'product_id': productId,
      if (retailerId != null) 'retailer_id': retailerId,
      if (priceCents != null) 'price': priceCents,
      if (unitPriceTenThousandths != null)
        'unit_price': unitPriceTenThousandths,
      if (shippingCostCents != null) 'shipping_cost': shippingCostCents,
      if (inStock != null) 'in_stock': inStock,
      if (isSponsored != null) 'is_sponsored': isSponsored,
      if (scrapedAt != null) 'scraped_at': scrapedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  ProductPricesCompanion copyWith({
    Value<String>? priceId,
    Value<String>? productId,
    Value<String>? retailerId,
    Value<int>? priceCents,
    Value<int?>? unitPriceTenThousandths,
    Value<int>? shippingCostCents,
    Value<bool>? inStock,
    Value<bool>? isSponsored,
    Value<String>? scrapedAt,
    Value<int>? rowid,
  }) {
    return ProductPricesCompanion(
      priceId: priceId ?? this.priceId,
      productId: productId ?? this.productId,
      retailerId: retailerId ?? this.retailerId,
      priceCents: priceCents ?? this.priceCents,
      unitPriceTenThousandths:
          unitPriceTenThousandths ?? this.unitPriceTenThousandths,
      shippingCostCents: shippingCostCents ?? this.shippingCostCents,
      inStock: inStock ?? this.inStock,
      isSponsored: isSponsored ?? this.isSponsored,
      scrapedAt: scrapedAt ?? this.scrapedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (priceId.present) {
      map['price_id'] = Variable<String>(priceId.value);
    }
    if (productId.present) {
      map['product_id'] = Variable<String>(productId.value);
    }
    if (retailerId.present) {
      map['retailer_id'] = Variable<String>(retailerId.value);
    }
    if (priceCents.present) {
      map['price'] = Variable<int>(priceCents.value);
    }
    if (unitPriceTenThousandths.present) {
      map['unit_price'] = Variable<int>(unitPriceTenThousandths.value);
    }
    if (shippingCostCents.present) {
      map['shipping_cost'] = Variable<int>(shippingCostCents.value);
    }
    if (inStock.present) {
      map['in_stock'] = Variable<bool>(inStock.value);
    }
    if (isSponsored.present) {
      map['is_sponsored'] = Variable<bool>(isSponsored.value);
    }
    if (scrapedAt.present) {
      map['scraped_at'] = Variable<String>(scrapedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('ProductPricesCompanion(')
          ..write('priceId: $priceId, ')
          ..write('productId: $productId, ')
          ..write('retailerId: $retailerId, ')
          ..write('priceCents: $priceCents, ')
          ..write('unitPriceTenThousandths: $unitPriceTenThousandths, ')
          ..write('shippingCostCents: $shippingCostCents, ')
          ..write('inStock: $inStock, ')
          ..write('isSponsored: $isSponsored, ')
          ..write('scrapedAt: $scrapedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $PurchaseHistoriesTable extends PurchaseHistories
    with TableInfo<$PurchaseHistoriesTable, PurchaseHistoryRow> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $PurchaseHistoriesTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _purchaseIdMeta = const VerificationMeta(
    'purchaseId',
  );
  @override
  late final GeneratedColumn<String> purchaseId = GeneratedColumn<String>(
    'purchase_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _userIdMeta = const VerificationMeta('userId');
  @override
  late final GeneratedColumn<String> userId = GeneratedColumn<String>(
    'user_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES app_user (user_id) ON DELETE CASCADE',
    ),
  );
  static const VerificationMeta _productIdMeta = const VerificationMeta(
    'productId',
  );
  @override
  late final GeneratedColumn<String> productId = GeneratedColumn<String>(
    'product_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES product (product_id) ON DELETE SET NULL',
    ),
  );
  static const VerificationMeta _retailerIdMeta = const VerificationMeta(
    'retailerId',
  );
  @override
  late final GeneratedColumn<String> retailerId = GeneratedColumn<String>(
    'retailer_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'REFERENCES retailer (retailer_id) ON DELETE SET NULL',
    ),
  );
  static const VerificationMeta _productNameMeta = const VerificationMeta(
    'productName',
  );
  @override
  late final GeneratedColumn<String> productName = GeneratedColumn<String>(
    'product_name',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _categoryMeta = const VerificationMeta(
    'category',
  );
  @override
  late final GeneratedColumn<String> category = GeneratedColumn<String>(
    'category',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _pricePaidCentsMeta = const VerificationMeta(
    'pricePaidCents',
  );
  @override
  late final GeneratedColumn<int> pricePaidCents = GeneratedColumn<int>(
    'price_paid',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _unitPricePaidTenThousandthsMeta =
      const VerificationMeta('unitPricePaidTenThousandths');
  @override
  late final GeneratedColumn<int> unitPricePaidTenThousandths =
      GeneratedColumn<int>(
        'unit_price_paid',
        aliasedName,
        true,
        type: DriftSqlType.int,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _purchasedAtMeta = const VerificationMeta(
    'purchasedAt',
  );
  @override
  late final GeneratedColumn<String> purchasedAt = GeneratedColumn<String>(
    'purchased_at',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    purchaseId,
    userId,
    productId,
    retailerId,
    productName,
    category,
    pricePaidCents,
    unitPricePaidTenThousandths,
    purchasedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'purchase_history';
  @override
  VerificationContext validateIntegrity(
    Insertable<PurchaseHistoryRow> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('purchase_id')) {
      context.handle(
        _purchaseIdMeta,
        purchaseId.isAcceptableOrUnknown(data['purchase_id']!, _purchaseIdMeta),
      );
    } else if (isInserting) {
      context.missing(_purchaseIdMeta);
    }
    if (data.containsKey('user_id')) {
      context.handle(
        _userIdMeta,
        userId.isAcceptableOrUnknown(data['user_id']!, _userIdMeta),
      );
    } else if (isInserting) {
      context.missing(_userIdMeta);
    }
    if (data.containsKey('product_id')) {
      context.handle(
        _productIdMeta,
        productId.isAcceptableOrUnknown(data['product_id']!, _productIdMeta),
      );
    }
    if (data.containsKey('retailer_id')) {
      context.handle(
        _retailerIdMeta,
        retailerId.isAcceptableOrUnknown(data['retailer_id']!, _retailerIdMeta),
      );
    }
    if (data.containsKey('product_name')) {
      context.handle(
        _productNameMeta,
        productName.isAcceptableOrUnknown(
          data['product_name']!,
          _productNameMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_productNameMeta);
    }
    if (data.containsKey('category')) {
      context.handle(
        _categoryMeta,
        category.isAcceptableOrUnknown(data['category']!, _categoryMeta),
      );
    }
    if (data.containsKey('price_paid')) {
      context.handle(
        _pricePaidCentsMeta,
        pricePaidCents.isAcceptableOrUnknown(
          data['price_paid']!,
          _pricePaidCentsMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_pricePaidCentsMeta);
    }
    if (data.containsKey('unit_price_paid')) {
      context.handle(
        _unitPricePaidTenThousandthsMeta,
        unitPricePaidTenThousandths.isAcceptableOrUnknown(
          data['unit_price_paid']!,
          _unitPricePaidTenThousandthsMeta,
        ),
      );
    }
    if (data.containsKey('purchased_at')) {
      context.handle(
        _purchasedAtMeta,
        purchasedAt.isAcceptableOrUnknown(
          data['purchased_at']!,
          _purchasedAtMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_purchasedAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {purchaseId};
  @override
  PurchaseHistoryRow map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return PurchaseHistoryRow(
      purchaseId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}purchase_id'],
      )!,
      userId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}user_id'],
      )!,
      productId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}product_id'],
      ),
      retailerId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}retailer_id'],
      ),
      productName: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}product_name'],
      )!,
      category: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}category'],
      ),
      pricePaidCents: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}price_paid'],
      )!,
      unitPricePaidTenThousandths: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}unit_price_paid'],
      ),
      purchasedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}purchased_at'],
      )!,
    );
  }

  @override
  $PurchaseHistoriesTable createAlias(String alias) {
    return $PurchaseHistoriesTable(attachedDatabase, alias);
  }
}

class PurchaseHistoryRow extends DataClass
    implements Insertable<PurchaseHistoryRow> {
  final String purchaseId;
  final String userId;
  final String? productId;
  final String? retailerId;

  /// Snapshot. Survives deletion of the product row.
  final String productName;
  final String? category;
  final int pricePaidCents;
  final int? unitPricePaidTenThousandths;
  final String purchasedAt;
  const PurchaseHistoryRow({
    required this.purchaseId,
    required this.userId,
    this.productId,
    this.retailerId,
    required this.productName,
    this.category,
    required this.pricePaidCents,
    this.unitPricePaidTenThousandths,
    required this.purchasedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['purchase_id'] = Variable<String>(purchaseId);
    map['user_id'] = Variable<String>(userId);
    if (!nullToAbsent || productId != null) {
      map['product_id'] = Variable<String>(productId);
    }
    if (!nullToAbsent || retailerId != null) {
      map['retailer_id'] = Variable<String>(retailerId);
    }
    map['product_name'] = Variable<String>(productName);
    if (!nullToAbsent || category != null) {
      map['category'] = Variable<String>(category);
    }
    map['price_paid'] = Variable<int>(pricePaidCents);
    if (!nullToAbsent || unitPricePaidTenThousandths != null) {
      map['unit_price_paid'] = Variable<int>(unitPricePaidTenThousandths);
    }
    map['purchased_at'] = Variable<String>(purchasedAt);
    return map;
  }

  PurchaseHistoriesCompanion toCompanion(bool nullToAbsent) {
    return PurchaseHistoriesCompanion(
      purchaseId: Value(purchaseId),
      userId: Value(userId),
      productId: productId == null && nullToAbsent
          ? const Value.absent()
          : Value(productId),
      retailerId: retailerId == null && nullToAbsent
          ? const Value.absent()
          : Value(retailerId),
      productName: Value(productName),
      category: category == null && nullToAbsent
          ? const Value.absent()
          : Value(category),
      pricePaidCents: Value(pricePaidCents),
      unitPricePaidTenThousandths:
          unitPricePaidTenThousandths == null && nullToAbsent
          ? const Value.absent()
          : Value(unitPricePaidTenThousandths),
      purchasedAt: Value(purchasedAt),
    );
  }

  factory PurchaseHistoryRow.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return PurchaseHistoryRow(
      purchaseId: serializer.fromJson<String>(json['purchaseId']),
      userId: serializer.fromJson<String>(json['userId']),
      productId: serializer.fromJson<String?>(json['productId']),
      retailerId: serializer.fromJson<String?>(json['retailerId']),
      productName: serializer.fromJson<String>(json['productName']),
      category: serializer.fromJson<String?>(json['category']),
      pricePaidCents: serializer.fromJson<int>(json['pricePaidCents']),
      unitPricePaidTenThousandths: serializer.fromJson<int?>(
        json['unitPricePaidTenThousandths'],
      ),
      purchasedAt: serializer.fromJson<String>(json['purchasedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'purchaseId': serializer.toJson<String>(purchaseId),
      'userId': serializer.toJson<String>(userId),
      'productId': serializer.toJson<String?>(productId),
      'retailerId': serializer.toJson<String?>(retailerId),
      'productName': serializer.toJson<String>(productName),
      'category': serializer.toJson<String?>(category),
      'pricePaidCents': serializer.toJson<int>(pricePaidCents),
      'unitPricePaidTenThousandths': serializer.toJson<int?>(
        unitPricePaidTenThousandths,
      ),
      'purchasedAt': serializer.toJson<String>(purchasedAt),
    };
  }

  PurchaseHistoryRow copyWith({
    String? purchaseId,
    String? userId,
    Value<String?> productId = const Value.absent(),
    Value<String?> retailerId = const Value.absent(),
    String? productName,
    Value<String?> category = const Value.absent(),
    int? pricePaidCents,
    Value<int?> unitPricePaidTenThousandths = const Value.absent(),
    String? purchasedAt,
  }) => PurchaseHistoryRow(
    purchaseId: purchaseId ?? this.purchaseId,
    userId: userId ?? this.userId,
    productId: productId.present ? productId.value : this.productId,
    retailerId: retailerId.present ? retailerId.value : this.retailerId,
    productName: productName ?? this.productName,
    category: category.present ? category.value : this.category,
    pricePaidCents: pricePaidCents ?? this.pricePaidCents,
    unitPricePaidTenThousandths: unitPricePaidTenThousandths.present
        ? unitPricePaidTenThousandths.value
        : this.unitPricePaidTenThousandths,
    purchasedAt: purchasedAt ?? this.purchasedAt,
  );
  PurchaseHistoryRow copyWithCompanion(PurchaseHistoriesCompanion data) {
    return PurchaseHistoryRow(
      purchaseId: data.purchaseId.present
          ? data.purchaseId.value
          : this.purchaseId,
      userId: data.userId.present ? data.userId.value : this.userId,
      productId: data.productId.present ? data.productId.value : this.productId,
      retailerId: data.retailerId.present
          ? data.retailerId.value
          : this.retailerId,
      productName: data.productName.present
          ? data.productName.value
          : this.productName,
      category: data.category.present ? data.category.value : this.category,
      pricePaidCents: data.pricePaidCents.present
          ? data.pricePaidCents.value
          : this.pricePaidCents,
      unitPricePaidTenThousandths: data.unitPricePaidTenThousandths.present
          ? data.unitPricePaidTenThousandths.value
          : this.unitPricePaidTenThousandths,
      purchasedAt: data.purchasedAt.present
          ? data.purchasedAt.value
          : this.purchasedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('PurchaseHistoryRow(')
          ..write('purchaseId: $purchaseId, ')
          ..write('userId: $userId, ')
          ..write('productId: $productId, ')
          ..write('retailerId: $retailerId, ')
          ..write('productName: $productName, ')
          ..write('category: $category, ')
          ..write('pricePaidCents: $pricePaidCents, ')
          ..write('unitPricePaidTenThousandths: $unitPricePaidTenThousandths, ')
          ..write('purchasedAt: $purchasedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    purchaseId,
    userId,
    productId,
    retailerId,
    productName,
    category,
    pricePaidCents,
    unitPricePaidTenThousandths,
    purchasedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PurchaseHistoryRow &&
          other.purchaseId == this.purchaseId &&
          other.userId == this.userId &&
          other.productId == this.productId &&
          other.retailerId == this.retailerId &&
          other.productName == this.productName &&
          other.category == this.category &&
          other.pricePaidCents == this.pricePaidCents &&
          other.unitPricePaidTenThousandths ==
              this.unitPricePaidTenThousandths &&
          other.purchasedAt == this.purchasedAt);
}

class PurchaseHistoriesCompanion extends UpdateCompanion<PurchaseHistoryRow> {
  final Value<String> purchaseId;
  final Value<String> userId;
  final Value<String?> productId;
  final Value<String?> retailerId;
  final Value<String> productName;
  final Value<String?> category;
  final Value<int> pricePaidCents;
  final Value<int?> unitPricePaidTenThousandths;
  final Value<String> purchasedAt;
  final Value<int> rowid;
  const PurchaseHistoriesCompanion({
    this.purchaseId = const Value.absent(),
    this.userId = const Value.absent(),
    this.productId = const Value.absent(),
    this.retailerId = const Value.absent(),
    this.productName = const Value.absent(),
    this.category = const Value.absent(),
    this.pricePaidCents = const Value.absent(),
    this.unitPricePaidTenThousandths = const Value.absent(),
    this.purchasedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  PurchaseHistoriesCompanion.insert({
    required String purchaseId,
    required String userId,
    this.productId = const Value.absent(),
    this.retailerId = const Value.absent(),
    required String productName,
    this.category = const Value.absent(),
    required int pricePaidCents,
    this.unitPricePaidTenThousandths = const Value.absent(),
    required String purchasedAt,
    this.rowid = const Value.absent(),
  }) : purchaseId = Value(purchaseId),
       userId = Value(userId),
       productName = Value(productName),
       pricePaidCents = Value(pricePaidCents),
       purchasedAt = Value(purchasedAt);
  static Insertable<PurchaseHistoryRow> custom({
    Expression<String>? purchaseId,
    Expression<String>? userId,
    Expression<String>? productId,
    Expression<String>? retailerId,
    Expression<String>? productName,
    Expression<String>? category,
    Expression<int>? pricePaidCents,
    Expression<int>? unitPricePaidTenThousandths,
    Expression<String>? purchasedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (purchaseId != null) 'purchase_id': purchaseId,
      if (userId != null) 'user_id': userId,
      if (productId != null) 'product_id': productId,
      if (retailerId != null) 'retailer_id': retailerId,
      if (productName != null) 'product_name': productName,
      if (category != null) 'category': category,
      if (pricePaidCents != null) 'price_paid': pricePaidCents,
      if (unitPricePaidTenThousandths != null)
        'unit_price_paid': unitPricePaidTenThousandths,
      if (purchasedAt != null) 'purchased_at': purchasedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  PurchaseHistoriesCompanion copyWith({
    Value<String>? purchaseId,
    Value<String>? userId,
    Value<String?>? productId,
    Value<String?>? retailerId,
    Value<String>? productName,
    Value<String?>? category,
    Value<int>? pricePaidCents,
    Value<int?>? unitPricePaidTenThousandths,
    Value<String>? purchasedAt,
    Value<int>? rowid,
  }) {
    return PurchaseHistoriesCompanion(
      purchaseId: purchaseId ?? this.purchaseId,
      userId: userId ?? this.userId,
      productId: productId ?? this.productId,
      retailerId: retailerId ?? this.retailerId,
      productName: productName ?? this.productName,
      category: category ?? this.category,
      pricePaidCents: pricePaidCents ?? this.pricePaidCents,
      unitPricePaidTenThousandths:
          unitPricePaidTenThousandths ?? this.unitPricePaidTenThousandths,
      purchasedAt: purchasedAt ?? this.purchasedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (purchaseId.present) {
      map['purchase_id'] = Variable<String>(purchaseId.value);
    }
    if (userId.present) {
      map['user_id'] = Variable<String>(userId.value);
    }
    if (productId.present) {
      map['product_id'] = Variable<String>(productId.value);
    }
    if (retailerId.present) {
      map['retailer_id'] = Variable<String>(retailerId.value);
    }
    if (productName.present) {
      map['product_name'] = Variable<String>(productName.value);
    }
    if (category.present) {
      map['category'] = Variable<String>(category.value);
    }
    if (pricePaidCents.present) {
      map['price_paid'] = Variable<int>(pricePaidCents.value);
    }
    if (unitPricePaidTenThousandths.present) {
      map['unit_price_paid'] = Variable<int>(unitPricePaidTenThousandths.value);
    }
    if (purchasedAt.present) {
      map['purchased_at'] = Variable<String>(purchasedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('PurchaseHistoriesCompanion(')
          ..write('purchaseId: $purchaseId, ')
          ..write('userId: $userId, ')
          ..write('productId: $productId, ')
          ..write('retailerId: $retailerId, ')
          ..write('productName: $productName, ')
          ..write('category: $category, ')
          ..write('pricePaidCents: $pricePaidCents, ')
          ..write('unitPricePaidTenThousandths: $unitPricePaidTenThousandths, ')
          ..write('purchasedAt: $purchasedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

abstract class _$DeepPocketsDatabase extends GeneratedDatabase {
  _$DeepPocketsDatabase(QueryExecutor e) : super(e);
  $DeepPocketsDatabaseManager get managers => $DeepPocketsDatabaseManager(this);
  late final $AppUsersTable appUsers = $AppUsersTable(this);
  late final $AllowancesTable allowances = $AllowancesTable(this);
  late final $UserPreferencesTable userPreferences = $UserPreferencesTable(
    this,
  );
  late final $SavingsGoalsTable savingsGoals = $SavingsGoalsTable(this);
  late final $PocketCatalogueEntriesTable pocketCatalogueEntries =
      $PocketCatalogueEntriesTable(this);
  late final $UserPocketTemplatesTable userPocketTemplates =
      $UserPocketTemplatesTable(this);
  late final $BudgetPocketsTable budgetPockets = $BudgetPocketsTable(this);
  late final $PocketRolloversTable pocketRollovers = $PocketRolloversTable(
    this,
  );
  late final $TransactionRecordsTable transactionRecords =
      $TransactionRecordsTable(this);
  late final $RetailersTable retailers = $RetailersTable(this);
  late final $ProductsTable products = $ProductsTable(this);
  late final $ProductPricesTable productPrices = $ProductPricesTable(this);
  late final $PurchaseHistoriesTable purchaseHistories =
      $PurchaseHistoriesTable(this);
  late final Index idxAllowanceOnePerPeriod = Index(
    'idx_allowance_one_per_period',
    'CREATE UNIQUE INDEX idx_allowance_one_per_period ON allowance (user_id, period_start)',
  );
  late final Index idxPrefUser = Index(
    'idx_pref_user',
    'CREATE INDEX idx_pref_user ON user_preference (user_id)',
  );
  late final Index idxGoalUser = Index(
    'idx_goal_user',
    'CREATE INDEX idx_goal_user ON savings_goal (user_id)',
  );
  late final Index idxTemplateUserActive = Index(
    'idx_template_user_active',
    'CREATE INDEX idx_template_user_active ON user_pocket_template (user_id, is_active, display_order)',
  );
  late final Index idxPocketAllowance = Index(
    'idx_pocket_allowance',
    'CREATE INDEX idx_pocket_allowance ON budget_pocket (allowance_id)',
  );
  late final Index idxRolloverTo = Index(
    'idx_rollover_to',
    'CREATE INDEX idx_rollover_to ON pocket_rollover (to_pocket_id)',
  );
  late final Index idxRetailerGeo = Index(
    'idx_retailer_geo',
    'CREATE INDEX idx_retailer_geo ON retailer (latitude, longitude)',
  );
  late final Index idxProductCategory = Index(
    'idx_product_category',
    'CREATE INDEX idx_product_category ON product (category)',
  );
  late final Index idxPriceRetailer = Index(
    'idx_price_retailer',
    'CREATE INDEX idx_price_retailer ON product_price (retailer_id)',
  );
  late final Index idxPriceProduct = Index(
    'idx_price_product',
    'CREATE INDEX idx_price_product ON product_price (product_id, unit_price)',
  );
  late final UserDao userDao = UserDao(this as DeepPocketsDatabase);
  late final AllowanceDao allowanceDao = AllowanceDao(
    this as DeepPocketsDatabase,
  );
  late final PocketTemplateDao pocketTemplateDao = PocketTemplateDao(
    this as DeepPocketsDatabase,
  );
  late final BudgetPocketDao budgetPocketDao = BudgetPocketDao(
    this as DeepPocketsDatabase,
  );
  late final ProductDao productDao = ProductDao(this as DeepPocketsDatabase);
  late final TransactionDao transactionDao = TransactionDao(
    this as DeepPocketsDatabase,
  );
  @override
  Iterable<TableInfo<Table, Object?>> get allTables =>
      allSchemaEntities.whereType<TableInfo<Table, Object?>>();
  @override
  List<DatabaseSchemaEntity> get allSchemaEntities => [
    appUsers,
    allowances,
    userPreferences,
    savingsGoals,
    pocketCatalogueEntries,
    userPocketTemplates,
    budgetPockets,
    pocketRollovers,
    transactionRecords,
    retailers,
    products,
    productPrices,
    purchaseHistories,
    idxAllowanceOnePerPeriod,
    idxPrefUser,
    idxGoalUser,
    idxTemplateUserActive,
    idxPocketAllowance,
    idxRolloverTo,
    idxRetailerGeo,
    idxProductCategory,
    idxPriceRetailer,
    idxPriceProduct,
  ];
  @override
  StreamQueryUpdateRules get streamUpdateRules => const StreamQueryUpdateRules([
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'app_user',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('allowance', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'app_user',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('user_preference', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'app_user',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('savings_goal', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'app_user',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('user_pocket_template', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'pocket_catalogue',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('user_pocket_template', kind: UpdateKind.update)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'allowance',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('budget_pocket', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'budget_pocket',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('pocket_rollover', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'budget_pocket',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('pocket_rollover', kind: UpdateKind.update)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'app_user',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('transaction_record', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'product',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('product_price', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'retailer',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('product_price', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'app_user',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('purchase_history', kind: UpdateKind.delete)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'product',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('purchase_history', kind: UpdateKind.update)],
    ),
    WritePropagation(
      on: TableUpdateQuery.onTableName(
        'retailer',
        limitUpdateKind: UpdateKind.delete,
      ),
      result: [TableUpdate('purchase_history', kind: UpdateKind.update)],
    ),
  ]);
}

typedef $$AppUsersTableCreateCompanionBuilder = AppUsersCompanion Function({
  required String userId,
  required String displayName,
  required String pinHash,
  Value<bool> biometricEnabled,
  Value<bool> onboardingComplete,
  required String createdAt,
  required String updatedAt,
  Value<int> rowid,
});
typedef $$AppUsersTableUpdateCompanionBuilder = AppUsersCompanion Function({
  Value<String> userId,
  Value<String> displayName,
  Value<String> pinHash,
  Value<bool> biometricEnabled,
  Value<bool> onboardingComplete,
  Value<String> createdAt,
  Value<String> updatedAt,
  Value<int> rowid,
});

final class $$AppUsersTableReferences
    extends BaseReferences<_$DeepPocketsDatabase, $AppUsersTable, AppUserRow> {
  $$AppUsersTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static MultiTypedResultKey<$AllowancesTable, List<AllowanceRow>>
  _allowancesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.allowances,
        aliasName: 'app_user__user_id__allowance__user_id',
      );

  $$AllowancesTableProcessedTableManager get allowancesRefs {
    final manager = $$AllowancesTableTableManager($_db, $_db.allowances).filter(
      (f) => f.userId.userId.sqlEquals($_itemColumn<String>('user_id')!),
    );

    final cache = $_typedResult.readTableOrNull(_allowancesRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$UserPreferencesTable, List<UserPreferenceRow>>
  _userPreferencesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.userPreferences,
        aliasName: 'app_user__user_id__user_preference__user_id',
      );

  $$UserPreferencesTableProcessedTableManager get userPreferencesRefs {
    final manager =
        $$UserPreferencesTableTableManager($_db, $_db.userPreferences).filter(
          (f) => f.userId.userId.sqlEquals($_itemColumn<String>('user_id')!),
        );

    final cache = $_typedResult.readTableOrNull(
      _userPreferencesRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$SavingsGoalsTable, List<SavingsGoalRow>>
  _savingsGoalsRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.savingsGoals,
        aliasName: 'app_user__user_id__savings_goal__user_id',
      );

  $$SavingsGoalsTableProcessedTableManager get savingsGoalsRefs {
    final manager = $$SavingsGoalsTableTableManager($_db, $_db.savingsGoals)
        .filter(
          (f) => f.userId.userId.sqlEquals($_itemColumn<String>('user_id')!),
        );

    final cache = $_typedResult.readTableOrNull(_savingsGoalsRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$UserPocketTemplatesTable, List<PocketTemplateRow>>
  _userPocketTemplatesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.userPocketTemplates,
        aliasName: 'app_user__user_id__user_pocket_template__user_id',
      );

  $$UserPocketTemplatesTableProcessedTableManager get userPocketTemplatesRefs {
    final manager =
        $$UserPocketTemplatesTableTableManager(
          $_db,
          $_db.userPocketTemplates,
        ).filter(
          (f) => f.userId.userId.sqlEquals($_itemColumn<String>('user_id')!),
        );

    final cache = $_typedResult.readTableOrNull(
      _userPocketTemplatesRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$TransactionRecordsTable, List<TransactionRow>>
  _transactionRecordsRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.transactionRecords,
        aliasName: 'app_user__user_id__transaction_record__user_id',
      );

  $$TransactionRecordsTableProcessedTableManager get transactionRecordsRefs {
    final manager =
        $$TransactionRecordsTableTableManager(
          $_db,
          $_db.transactionRecords,
        ).filter(
          (f) => f.userId.userId.sqlEquals($_itemColumn<String>('user_id')!),
        );

    final cache = $_typedResult.readTableOrNull(
      _transactionRecordsRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$PurchaseHistoriesTable, List<PurchaseHistoryRow>>
  _purchaseHistoriesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.purchaseHistories,
        aliasName: 'app_user__user_id__purchase_history__user_id',
      );

  $$PurchaseHistoriesTableProcessedTableManager get purchaseHistoriesRefs {
    final manager =
        $$PurchaseHistoriesTableTableManager(
          $_db,
          $_db.purchaseHistories,
        ).filter(
          (f) => f.userId.userId.sqlEquals($_itemColumn<String>('user_id')!),
        );

    final cache = $_typedResult.readTableOrNull(
      _purchaseHistoriesRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$AppUsersTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $AppUsersTable> {
  $$AppUsersTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get userId => $composableBuilder(
    column: $table.userId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get displayName => $composableBuilder(
    column: $table.displayName,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get pinHash => $composableBuilder(
    column: $table.pinHash,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get biometricEnabled => $composableBuilder(
    column: $table.biometricEnabled,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get onboardingComplete => $composableBuilder(
    column: $table.onboardingComplete,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnFilters(column),
  );

  Expression<bool> allowancesRefs(
    Expression<bool> Function($$AllowancesTableFilterComposer f) f,
  ) {
    final $$AllowancesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.allowances,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AllowancesTableFilterComposer(
            $db: $db,
            $table: $db.allowances,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> userPreferencesRefs(
    Expression<bool> Function($$UserPreferencesTableFilterComposer f) f,
  ) {
    final $$UserPreferencesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.userPreferences,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$UserPreferencesTableFilterComposer(
            $db: $db,
            $table: $db.userPreferences,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> savingsGoalsRefs(
    Expression<bool> Function($$SavingsGoalsTableFilterComposer f) f,
  ) {
    final $$SavingsGoalsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.savingsGoals,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$SavingsGoalsTableFilterComposer(
            $db: $db,
            $table: $db.savingsGoals,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> userPocketTemplatesRefs(
    Expression<bool> Function($$UserPocketTemplatesTableFilterComposer f) f,
  ) {
    final $$UserPocketTemplatesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.userPocketTemplates,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$UserPocketTemplatesTableFilterComposer(
            $db: $db,
            $table: $db.userPocketTemplates,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> transactionRecordsRefs(
    Expression<bool> Function($$TransactionRecordsTableFilterComposer f) f,
  ) {
    final $$TransactionRecordsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.transactionRecords,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$TransactionRecordsTableFilterComposer(
            $db: $db,
            $table: $db.transactionRecords,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> purchaseHistoriesRefs(
    Expression<bool> Function($$PurchaseHistoriesTableFilterComposer f) f,
  ) {
    final $$PurchaseHistoriesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.purchaseHistories,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$PurchaseHistoriesTableFilterComposer(
            $db: $db,
            $table: $db.purchaseHistories,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$AppUsersTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $AppUsersTable> {
  $$AppUsersTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get userId => $composableBuilder(
    column: $table.userId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get displayName => $composableBuilder(
    column: $table.displayName,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get pinHash => $composableBuilder(
    column: $table.pinHash,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get biometricEnabled => $composableBuilder(
    column: $table.biometricEnabled,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get onboardingComplete => $composableBuilder(
    column: $table.onboardingComplete,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$AppUsersTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $AppUsersTable> {
  $$AppUsersTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get userId =>
      $composableBuilder(column: $table.userId, builder: (column) => column);

  GeneratedColumn<String> get displayName => $composableBuilder(
    column: $table.displayName,
    builder: (column) => column,
  );

  GeneratedColumn<String> get pinHash =>
      $composableBuilder(column: $table.pinHash, builder: (column) => column);

  GeneratedColumn<bool> get biometricEnabled => $composableBuilder(
    column: $table.biometricEnabled,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get onboardingComplete => $composableBuilder(
    column: $table.onboardingComplete,
    builder: (column) => column,
  );

  GeneratedColumn<String> get createdAt =>
      $composableBuilder(column: $table.createdAt, builder: (column) => column);

  GeneratedColumn<String> get updatedAt =>
      $composableBuilder(column: $table.updatedAt, builder: (column) => column);

  Expression<T> allowancesRefs<T extends Object>(
    Expression<T> Function($$AllowancesTableAnnotationComposer a) f,
  ) {
    final $$AllowancesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.allowances,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AllowancesTableAnnotationComposer(
            $db: $db,
            $table: $db.allowances,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<T> userPreferencesRefs<T extends Object>(
    Expression<T> Function($$UserPreferencesTableAnnotationComposer a) f,
  ) {
    final $$UserPreferencesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.userPreferences,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$UserPreferencesTableAnnotationComposer(
            $db: $db,
            $table: $db.userPreferences,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<T> savingsGoalsRefs<T extends Object>(
    Expression<T> Function($$SavingsGoalsTableAnnotationComposer a) f,
  ) {
    final $$SavingsGoalsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.savingsGoals,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$SavingsGoalsTableAnnotationComposer(
            $db: $db,
            $table: $db.savingsGoals,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<T> userPocketTemplatesRefs<T extends Object>(
    Expression<T> Function($$UserPocketTemplatesTableAnnotationComposer a) f,
  ) {
    final $$UserPocketTemplatesTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.userId,
          referencedTable: $db.userPocketTemplates,
          getReferencedColumn: (t) => t.userId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$UserPocketTemplatesTableAnnotationComposer(
                $db: $db,
                $table: $db.userPocketTemplates,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return f(composer);
  }

  Expression<T> transactionRecordsRefs<T extends Object>(
    Expression<T> Function($$TransactionRecordsTableAnnotationComposer a) f,
  ) {
    final $$TransactionRecordsTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.userId,
          referencedTable: $db.transactionRecords,
          getReferencedColumn: (t) => t.userId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$TransactionRecordsTableAnnotationComposer(
                $db: $db,
                $table: $db.transactionRecords,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return f(composer);
  }

  Expression<T> purchaseHistoriesRefs<T extends Object>(
    Expression<T> Function($$PurchaseHistoriesTableAnnotationComposer a) f,
  ) {
    final $$PurchaseHistoriesTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.userId,
          referencedTable: $db.purchaseHistories,
          getReferencedColumn: (t) => t.userId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$PurchaseHistoriesTableAnnotationComposer(
                $db: $db,
                $table: $db.purchaseHistories,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return f(composer);
  }
}

class $$AppUsersTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $AppUsersTable,
          AppUserRow,
          $$AppUsersTableFilterComposer,
          $$AppUsersTableOrderingComposer,
          $$AppUsersTableAnnotationComposer,
          $$AppUsersTableCreateCompanionBuilder,
          $$AppUsersTableUpdateCompanionBuilder,
          (AppUserRow, $$AppUsersTableReferences),
          AppUserRow,
          PrefetchHooks Function({
            bool allowancesRefs,
            bool userPreferencesRefs,
            bool savingsGoalsRefs,
            bool userPocketTemplatesRefs,
            bool transactionRecordsRefs,
            bool purchaseHistoriesRefs,
          })
        > {
  $$AppUsersTableTableManager(_$DeepPocketsDatabase db, $AppUsersTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$AppUsersTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$AppUsersTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$AppUsersTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> userId = const Value.absent(),
                Value<String> displayName = const Value.absent(),
                Value<String> pinHash = const Value.absent(),
                Value<bool> biometricEnabled = const Value.absent(),
                Value<bool> onboardingComplete = const Value.absent(),
                Value<String> createdAt = const Value.absent(),
                Value<String> updatedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => AppUsersCompanion(
                userId: userId,
                displayName: displayName,
                pinHash: pinHash,
                biometricEnabled: biometricEnabled,
                onboardingComplete: onboardingComplete,
                createdAt: createdAt,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String userId,
                required String displayName,
                required String pinHash,
                Value<bool> biometricEnabled = const Value.absent(),
                Value<bool> onboardingComplete = const Value.absent(),
                required String createdAt,
                required String updatedAt,
                Value<int> rowid = const Value.absent(),
              }) => AppUsersCompanion.insert(
                userId: userId,
                displayName: displayName,
                pinHash: pinHash,
                biometricEnabled: biometricEnabled,
                onboardingComplete: onboardingComplete,
                createdAt: createdAt,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$AppUsersTable, AppUserRow>(table),
                  $$AppUsersTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback:
              ({
                allowancesRefs = false,
                userPreferencesRefs = false,
                savingsGoalsRefs = false,
                userPocketTemplatesRefs = false,
                transactionRecordsRefs = false,
                purchaseHistoriesRefs = false,
              }) {
                return PrefetchHooks(
                  db: db,
                  explicitlyWatchedTables: [
                    if (allowancesRefs) db.allowances,
                    if (userPreferencesRefs) db.userPreferences,
                    if (savingsGoalsRefs) db.savingsGoals,
                    if (userPocketTemplatesRefs) db.userPocketTemplates,
                    if (transactionRecordsRefs) db.transactionRecords,
                    if (purchaseHistoriesRefs) db.purchaseHistories,
                  ],
                  addJoins: null,
                  getPrefetchedDataCallback: (items) async {
                    return [
                      if (allowancesRefs)
                        await $_getPrefetchedData<
                          AppUserRow,
                          $AppUsersTable,
                          AllowanceRow
                        >(
                          currentTable: table,
                          referencedTable: $$AppUsersTableReferences
                              ._allowancesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$AppUsersTableReferences(
                                db,
                                table,
                                p0,
                              ).allowancesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.userId == item.userId,
                              ),
                          typedResults: items,
                        ),
                      if (userPreferencesRefs)
                        await $_getPrefetchedData<
                          AppUserRow,
                          $AppUsersTable,
                          UserPreferenceRow
                        >(
                          currentTable: table,
                          referencedTable: $$AppUsersTableReferences
                              ._userPreferencesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$AppUsersTableReferences(
                                db,
                                table,
                                p0,
                              ).userPreferencesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.userId == item.userId,
                              ),
                          typedResults: items,
                        ),
                      if (savingsGoalsRefs)
                        await $_getPrefetchedData<
                          AppUserRow,
                          $AppUsersTable,
                          SavingsGoalRow
                        >(
                          currentTable: table,
                          referencedTable: $$AppUsersTableReferences
                              ._savingsGoalsRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$AppUsersTableReferences(
                                db,
                                table,
                                p0,
                              ).savingsGoalsRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.userId == item.userId,
                              ),
                          typedResults: items,
                        ),
                      if (userPocketTemplatesRefs)
                        await $_getPrefetchedData<
                          AppUserRow,
                          $AppUsersTable,
                          PocketTemplateRow
                        >(
                          currentTable: table,
                          referencedTable: $$AppUsersTableReferences
                              ._userPocketTemplatesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$AppUsersTableReferences(
                                db,
                                table,
                                p0,
                              ).userPocketTemplatesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.userId == item.userId,
                              ),
                          typedResults: items,
                        ),
                      if (transactionRecordsRefs)
                        await $_getPrefetchedData<
                          AppUserRow,
                          $AppUsersTable,
                          TransactionRow
                        >(
                          currentTable: table,
                          referencedTable: $$AppUsersTableReferences
                              ._transactionRecordsRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$AppUsersTableReferences(
                                db,
                                table,
                                p0,
                              ).transactionRecordsRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.userId == item.userId,
                              ),
                          typedResults: items,
                        ),
                      if (purchaseHistoriesRefs)
                        await $_getPrefetchedData<
                          AppUserRow,
                          $AppUsersTable,
                          PurchaseHistoryRow
                        >(
                          currentTable: table,
                          referencedTable: $$AppUsersTableReferences
                              ._purchaseHistoriesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$AppUsersTableReferences(
                                db,
                                table,
                                p0,
                              ).purchaseHistoriesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.userId == item.userId,
                              ),
                          typedResults: items,
                        ),
                    ];
                  },
                );
              },
        ),
      );
}

typedef $$AppUsersTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $AppUsersTable,
      AppUserRow,
      $$AppUsersTableFilterComposer,
      $$AppUsersTableOrderingComposer,
      $$AppUsersTableAnnotationComposer,
      $$AppUsersTableCreateCompanionBuilder,
      $$AppUsersTableUpdateCompanionBuilder,
      (AppUserRow, $$AppUsersTableReferences),
      AppUserRow,
      PrefetchHooks Function({
        bool allowancesRefs,
        bool userPreferencesRefs,
        bool savingsGoalsRefs,
        bool userPocketTemplatesRefs,
        bool transactionRecordsRefs,
        bool purchaseHistoriesRefs,
      })
    >;
typedef $$AllowancesTableCreateCompanionBuilder = AllowancesCompanion Function({
  required String allowanceId,
  required String userId,
  required String periodStart,
  required String periodEnd,
  required int totalAmountCents,
  Value<String?> disbursedOn,
  required PayoutStatus payoutStatus,
  Value<AllowanceSource> source,
  Value<bool> isClosed,
  Value<String?> closedAt,
  required String createdAt,
  required String updatedAt,
  Value<int> rowid,
});
typedef $$AllowancesTableUpdateCompanionBuilder = AllowancesCompanion Function({
  Value<String> allowanceId,
  Value<String> userId,
  Value<String> periodStart,
  Value<String> periodEnd,
  Value<int> totalAmountCents,
  Value<String?> disbursedOn,
  Value<PayoutStatus> payoutStatus,
  Value<AllowanceSource> source,
  Value<bool> isClosed,
  Value<String?> closedAt,
  Value<String> createdAt,
  Value<String> updatedAt,
  Value<int> rowid,
});

final class $$AllowancesTableReferences
    extends
        BaseReferences<_$DeepPocketsDatabase, $AllowancesTable, AllowanceRow> {
  $$AllowancesTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static $AppUsersTable _userIdTable(_$DeepPocketsDatabase db) =>
      db.appUsers.createAlias('allowance__user_id__app_user__user_id');

  $$AppUsersTableProcessedTableManager get userId {
    final $_column = $_itemColumn<String>('user_id')!;

    final manager = $$AppUsersTableTableManager(
      $_db,
      $_db.appUsers,
    ).filter((f) => f.userId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_userIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static MultiTypedResultKey<$BudgetPocketsTable, List<BudgetPocketRow>>
  _budgetPocketsRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.budgetPockets,
        aliasName: 'allowance__allowance_id__budget_pocket__allowance_id',
      );

  $$BudgetPocketsTableProcessedTableManager get budgetPocketsRefs {
    final manager = $$BudgetPocketsTableTableManager($_db, $_db.budgetPockets)
        .filter(
          (f) => f.allowanceId.allowanceId.sqlEquals(
            $_itemColumn<String>('allowance_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(_budgetPocketsRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$AllowancesTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $AllowancesTable> {
  $$AllowancesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get allowanceId => $composableBuilder(
    column: $table.allowanceId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get periodStart => $composableBuilder(
    column: $table.periodStart,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get periodEnd => $composableBuilder(
    column: $table.periodEnd,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get totalAmountCents => $composableBuilder(
    column: $table.totalAmountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get disbursedOn => $composableBuilder(
    column: $table.disbursedOn,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<PayoutStatus, PayoutStatus, String>
  get payoutStatus => $composableBuilder(
    column: $table.payoutStatus,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnWithTypeConverterFilters<AllowanceSource, AllowanceSource, String>
  get source => $composableBuilder(
    column: $table.source,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<bool> get isClosed => $composableBuilder(
    column: $table.isClosed,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get closedAt => $composableBuilder(
    column: $table.closedAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnFilters(column),
  );

  $$AppUsersTableFilterComposer get userId {
    final $$AppUsersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableFilterComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  Expression<bool> budgetPocketsRefs(
    Expression<bool> Function($$BudgetPocketsTableFilterComposer f) f,
  ) {
    final $$BudgetPocketsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.allowanceId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.allowanceId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableFilterComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$AllowancesTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $AllowancesTable> {
  $$AllowancesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get allowanceId => $composableBuilder(
    column: $table.allowanceId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get periodStart => $composableBuilder(
    column: $table.periodStart,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get periodEnd => $composableBuilder(
    column: $table.periodEnd,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get totalAmountCents => $composableBuilder(
    column: $table.totalAmountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get disbursedOn => $composableBuilder(
    column: $table.disbursedOn,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get payoutStatus => $composableBuilder(
    column: $table.payoutStatus,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get source => $composableBuilder(
    column: $table.source,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get isClosed => $composableBuilder(
    column: $table.isClosed,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get closedAt => $composableBuilder(
    column: $table.closedAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$AppUsersTableOrderingComposer get userId {
    final $$AppUsersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableOrderingComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$AllowancesTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $AllowancesTable> {
  $$AllowancesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get allowanceId => $composableBuilder(
    column: $table.allowanceId,
    builder: (column) => column,
  );

  GeneratedColumn<String> get periodStart => $composableBuilder(
    column: $table.periodStart,
    builder: (column) => column,
  );

  GeneratedColumn<String> get periodEnd =>
      $composableBuilder(column: $table.periodEnd, builder: (column) => column);

  GeneratedColumn<int> get totalAmountCents => $composableBuilder(
    column: $table.totalAmountCents,
    builder: (column) => column,
  );

  GeneratedColumn<String> get disbursedOn => $composableBuilder(
    column: $table.disbursedOn,
    builder: (column) => column,
  );

  GeneratedColumnWithTypeConverter<PayoutStatus, String> get payoutStatus =>
      $composableBuilder(
        column: $table.payoutStatus,
        builder: (column) => column,
      );

  GeneratedColumnWithTypeConverter<AllowanceSource, String> get source =>
      $composableBuilder(column: $table.source, builder: (column) => column);

  GeneratedColumn<bool> get isClosed =>
      $composableBuilder(column: $table.isClosed, builder: (column) => column);

  GeneratedColumn<String> get closedAt =>
      $composableBuilder(column: $table.closedAt, builder: (column) => column);

  GeneratedColumn<String> get createdAt =>
      $composableBuilder(column: $table.createdAt, builder: (column) => column);

  GeneratedColumn<String> get updatedAt =>
      $composableBuilder(column: $table.updatedAt, builder: (column) => column);

  $$AppUsersTableAnnotationComposer get userId {
    final $$AppUsersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableAnnotationComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  Expression<T> budgetPocketsRefs<T extends Object>(
    Expression<T> Function($$BudgetPocketsTableAnnotationComposer a) f,
  ) {
    final $$BudgetPocketsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.allowanceId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.allowanceId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableAnnotationComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$AllowancesTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $AllowancesTable,
          AllowanceRow,
          $$AllowancesTableFilterComposer,
          $$AllowancesTableOrderingComposer,
          $$AllowancesTableAnnotationComposer,
          $$AllowancesTableCreateCompanionBuilder,
          $$AllowancesTableUpdateCompanionBuilder,
          (AllowanceRow, $$AllowancesTableReferences),
          AllowanceRow,
          PrefetchHooks Function({bool userId, bool budgetPocketsRefs})
        > {
  $$AllowancesTableTableManager(
    _$DeepPocketsDatabase db,
    $AllowancesTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$AllowancesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$AllowancesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$AllowancesTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> allowanceId = const Value.absent(),
                Value<String> userId = const Value.absent(),
                Value<String> periodStart = const Value.absent(),
                Value<String> periodEnd = const Value.absent(),
                Value<int> totalAmountCents = const Value.absent(),
                Value<String?> disbursedOn = const Value.absent(),
                Value<PayoutStatus> payoutStatus = const Value.absent(),
                Value<AllowanceSource> source = const Value.absent(),
                Value<bool> isClosed = const Value.absent(),
                Value<String?> closedAt = const Value.absent(),
                Value<String> createdAt = const Value.absent(),
                Value<String> updatedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => AllowancesCompanion(
                allowanceId: allowanceId,
                userId: userId,
                periodStart: periodStart,
                periodEnd: periodEnd,
                totalAmountCents: totalAmountCents,
                disbursedOn: disbursedOn,
                payoutStatus: payoutStatus,
                source: source,
                isClosed: isClosed,
                closedAt: closedAt,
                createdAt: createdAt,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String allowanceId,
                required String userId,
                required String periodStart,
                required String periodEnd,
                required int totalAmountCents,
                Value<String?> disbursedOn = const Value.absent(),
                required PayoutStatus payoutStatus,
                Value<AllowanceSource> source = const Value.absent(),
                Value<bool> isClosed = const Value.absent(),
                Value<String?> closedAt = const Value.absent(),
                required String createdAt,
                required String updatedAt,
                Value<int> rowid = const Value.absent(),
              }) => AllowancesCompanion.insert(
                allowanceId: allowanceId,
                userId: userId,
                periodStart: periodStart,
                periodEnd: periodEnd,
                totalAmountCents: totalAmountCents,
                disbursedOn: disbursedOn,
                payoutStatus: payoutStatus,
                source: source,
                isClosed: isClosed,
                closedAt: closedAt,
                createdAt: createdAt,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$AllowancesTable, AllowanceRow>(table),
                  $$AllowancesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({userId = false, budgetPocketsRefs = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [
                if (budgetPocketsRefs) db.budgetPockets,
              ],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (userId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.userId,
                        referencedTable: $$AllowancesTableReferences
                            ._userIdTable(db),
                        referencedColumn: $$AllowancesTableReferences
                            ._userIdTable(db)
                            .userId,
                      ) as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [
                  if (budgetPocketsRefs)
                    await $_getPrefetchedData<
                      AllowanceRow,
                      $AllowancesTable,
                      BudgetPocketRow
                    >(
                      currentTable: table,
                      referencedTable: $$AllowancesTableReferences
                          ._budgetPocketsRefsTable(db),
                      managerFromTypedResult: (p0) =>
                          $$AllowancesTableReferences(
                            db,
                            table,
                            p0,
                          ).budgetPocketsRefs,
                      referencedItemsForCurrentItem: (item, referencedItems) =>
                          referencedItems.where(
                            (e) => e.allowanceId == item.allowanceId,
                          ),
                      typedResults: items,
                    ),
                ];
              },
            );
          },
        ),
      );
}

typedef $$AllowancesTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $AllowancesTable,
      AllowanceRow,
      $$AllowancesTableFilterComposer,
      $$AllowancesTableOrderingComposer,
      $$AllowancesTableAnnotationComposer,
      $$AllowancesTableCreateCompanionBuilder,
      $$AllowancesTableUpdateCompanionBuilder,
      (AllowanceRow, $$AllowancesTableReferences),
      AllowanceRow,
      PrefetchHooks Function({bool userId, bool budgetPocketsRefs})
    >;
typedef $$UserPreferencesTableCreateCompanionBuilder =
    UserPreferencesCompanion Function({
      required String preferenceId,
      required String userId,
      required PreferenceType prefType,
      Value<String?> prefKey,
      required String prefValue,
      Value<int> rowid,
    });
typedef $$UserPreferencesTableUpdateCompanionBuilder =
    UserPreferencesCompanion Function({
      Value<String> preferenceId,
      Value<String> userId,
      Value<PreferenceType> prefType,
      Value<String?> prefKey,
      Value<String> prefValue,
      Value<int> rowid,
    });

final class $$UserPreferencesTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $UserPreferencesTable,
          UserPreferenceRow
        > {
  $$UserPreferencesTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $AppUsersTable _userIdTable(_$DeepPocketsDatabase db) =>
      db.appUsers.createAlias('user_preference__user_id__app_user__user_id');

  $$AppUsersTableProcessedTableManager get userId {
    final $_column = $_itemColumn<String>('user_id')!;

    final manager = $$AppUsersTableTableManager(
      $_db,
      $_db.appUsers,
    ).filter((f) => f.userId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_userIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$UserPreferencesTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $UserPreferencesTable> {
  $$UserPreferencesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get preferenceId => $composableBuilder(
    column: $table.preferenceId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<PreferenceType, PreferenceType, String>
  get prefType => $composableBuilder(
    column: $table.prefType,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<String> get prefKey => $composableBuilder(
    column: $table.prefKey,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get prefValue => $composableBuilder(
    column: $table.prefValue,
    builder: (column) => ColumnFilters(column),
  );

  $$AppUsersTableFilterComposer get userId {
    final $$AppUsersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableFilterComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$UserPreferencesTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $UserPreferencesTable> {
  $$UserPreferencesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get preferenceId => $composableBuilder(
    column: $table.preferenceId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get prefType => $composableBuilder(
    column: $table.prefType,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get prefKey => $composableBuilder(
    column: $table.prefKey,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get prefValue => $composableBuilder(
    column: $table.prefValue,
    builder: (column) => ColumnOrderings(column),
  );

  $$AppUsersTableOrderingComposer get userId {
    final $$AppUsersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableOrderingComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$UserPreferencesTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $UserPreferencesTable> {
  $$UserPreferencesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get preferenceId => $composableBuilder(
    column: $table.preferenceId,
    builder: (column) => column,
  );

  GeneratedColumnWithTypeConverter<PreferenceType, String> get prefType =>
      $composableBuilder(column: $table.prefType, builder: (column) => column);

  GeneratedColumn<String> get prefKey =>
      $composableBuilder(column: $table.prefKey, builder: (column) => column);

  GeneratedColumn<String> get prefValue =>
      $composableBuilder(column: $table.prefValue, builder: (column) => column);

  $$AppUsersTableAnnotationComposer get userId {
    final $$AppUsersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableAnnotationComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$UserPreferencesTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $UserPreferencesTable,
          UserPreferenceRow,
          $$UserPreferencesTableFilterComposer,
          $$UserPreferencesTableOrderingComposer,
          $$UserPreferencesTableAnnotationComposer,
          $$UserPreferencesTableCreateCompanionBuilder,
          $$UserPreferencesTableUpdateCompanionBuilder,
          (UserPreferenceRow, $$UserPreferencesTableReferences),
          UserPreferenceRow,
          PrefetchHooks Function({bool userId})
        > {
  $$UserPreferencesTableTableManager(
    _$DeepPocketsDatabase db,
    $UserPreferencesTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$UserPreferencesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$UserPreferencesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$UserPreferencesTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> preferenceId = const Value.absent(),
                Value<String> userId = const Value.absent(),
                Value<PreferenceType> prefType = const Value.absent(),
                Value<String?> prefKey = const Value.absent(),
                Value<String> prefValue = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => UserPreferencesCompanion(
                preferenceId: preferenceId,
                userId: userId,
                prefType: prefType,
                prefKey: prefKey,
                prefValue: prefValue,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String preferenceId,
                required String userId,
                required PreferenceType prefType,
                Value<String?> prefKey = const Value.absent(),
                required String prefValue,
                Value<int> rowid = const Value.absent(),
              }) => UserPreferencesCompanion.insert(
                preferenceId: preferenceId,
                userId: userId,
                prefType: prefType,
                prefKey: prefKey,
                prefValue: prefValue,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$UserPreferencesTable, UserPreferenceRow>(table),
                  $$UserPreferencesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({userId = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (userId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.userId,
                        referencedTable: $$UserPreferencesTableReferences
                            ._userIdTable(db),
                        referencedColumn: $$UserPreferencesTableReferences
                            ._userIdTable(db)
                            .userId,
                      ) as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [];
              },
            );
          },
        ),
      );
}

typedef $$UserPreferencesTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $UserPreferencesTable,
      UserPreferenceRow,
      $$UserPreferencesTableFilterComposer,
      $$UserPreferencesTableOrderingComposer,
      $$UserPreferencesTableAnnotationComposer,
      $$UserPreferencesTableCreateCompanionBuilder,
      $$UserPreferencesTableUpdateCompanionBuilder,
      (UserPreferenceRow, $$UserPreferencesTableReferences),
      UserPreferenceRow,
      PrefetchHooks Function({bool userId})
    >;
typedef $$SavingsGoalsTableCreateCompanionBuilder =
    SavingsGoalsCompanion Function({
      required String goalId,
      required String userId,
      required String name,
      required int targetAmountCents,
      Value<int> savedAmountCents,
      Value<String?> targetDate,
      Value<bool> isDefaultSweep,
      required String createdAt,
      Value<int> rowid,
    });
typedef $$SavingsGoalsTableUpdateCompanionBuilder =
    SavingsGoalsCompanion Function({
      Value<String> goalId,
      Value<String> userId,
      Value<String> name,
      Value<int> targetAmountCents,
      Value<int> savedAmountCents,
      Value<String?> targetDate,
      Value<bool> isDefaultSweep,
      Value<String> createdAt,
      Value<int> rowid,
    });

final class $$SavingsGoalsTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $SavingsGoalsTable,
          SavingsGoalRow
        > {
  $$SavingsGoalsTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static $AppUsersTable _userIdTable(_$DeepPocketsDatabase db) =>
      db.appUsers.createAlias('savings_goal__user_id__app_user__user_id');

  $$AppUsersTableProcessedTableManager get userId {
    final $_column = $_itemColumn<String>('user_id')!;

    final manager = $$AppUsersTableTableManager(
      $_db,
      $_db.appUsers,
    ).filter((f) => f.userId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_userIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$SavingsGoalsTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $SavingsGoalsTable> {
  $$SavingsGoalsTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get goalId => $composableBuilder(
    column: $table.goalId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get targetAmountCents => $composableBuilder(
    column: $table.targetAmountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get savedAmountCents => $composableBuilder(
    column: $table.savedAmountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get targetDate => $composableBuilder(
    column: $table.targetDate,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get isDefaultSweep => $composableBuilder(
    column: $table.isDefaultSweep,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnFilters(column),
  );

  $$AppUsersTableFilterComposer get userId {
    final $$AppUsersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableFilterComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$SavingsGoalsTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $SavingsGoalsTable> {
  $$SavingsGoalsTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get goalId => $composableBuilder(
    column: $table.goalId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get targetAmountCents => $composableBuilder(
    column: $table.targetAmountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get savedAmountCents => $composableBuilder(
    column: $table.savedAmountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get targetDate => $composableBuilder(
    column: $table.targetDate,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get isDefaultSweep => $composableBuilder(
    column: $table.isDefaultSweep,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$AppUsersTableOrderingComposer get userId {
    final $$AppUsersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableOrderingComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$SavingsGoalsTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $SavingsGoalsTable> {
  $$SavingsGoalsTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get goalId =>
      $composableBuilder(column: $table.goalId, builder: (column) => column);

  GeneratedColumn<String> get name =>
      $composableBuilder(column: $table.name, builder: (column) => column);

  GeneratedColumn<int> get targetAmountCents => $composableBuilder(
    column: $table.targetAmountCents,
    builder: (column) => column,
  );

  GeneratedColumn<int> get savedAmountCents => $composableBuilder(
    column: $table.savedAmountCents,
    builder: (column) => column,
  );

  GeneratedColumn<String> get targetDate => $composableBuilder(
    column: $table.targetDate,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get isDefaultSweep => $composableBuilder(
    column: $table.isDefaultSweep,
    builder: (column) => column,
  );

  GeneratedColumn<String> get createdAt =>
      $composableBuilder(column: $table.createdAt, builder: (column) => column);

  $$AppUsersTableAnnotationComposer get userId {
    final $$AppUsersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableAnnotationComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$SavingsGoalsTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $SavingsGoalsTable,
          SavingsGoalRow,
          $$SavingsGoalsTableFilterComposer,
          $$SavingsGoalsTableOrderingComposer,
          $$SavingsGoalsTableAnnotationComposer,
          $$SavingsGoalsTableCreateCompanionBuilder,
          $$SavingsGoalsTableUpdateCompanionBuilder,
          (SavingsGoalRow, $$SavingsGoalsTableReferences),
          SavingsGoalRow,
          PrefetchHooks Function({bool userId})
        > {
  $$SavingsGoalsTableTableManager(
    _$DeepPocketsDatabase db,
    $SavingsGoalsTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$SavingsGoalsTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$SavingsGoalsTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$SavingsGoalsTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> goalId = const Value.absent(),
                Value<String> userId = const Value.absent(),
                Value<String> name = const Value.absent(),
                Value<int> targetAmountCents = const Value.absent(),
                Value<int> savedAmountCents = const Value.absent(),
                Value<String?> targetDate = const Value.absent(),
                Value<bool> isDefaultSweep = const Value.absent(),
                Value<String> createdAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => SavingsGoalsCompanion(
                goalId: goalId,
                userId: userId,
                name: name,
                targetAmountCents: targetAmountCents,
                savedAmountCents: savedAmountCents,
                targetDate: targetDate,
                isDefaultSweep: isDefaultSweep,
                createdAt: createdAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String goalId,
                required String userId,
                required String name,
                required int targetAmountCents,
                Value<int> savedAmountCents = const Value.absent(),
                Value<String?> targetDate = const Value.absent(),
                Value<bool> isDefaultSweep = const Value.absent(),
                required String createdAt,
                Value<int> rowid = const Value.absent(),
              }) => SavingsGoalsCompanion.insert(
                goalId: goalId,
                userId: userId,
                name: name,
                targetAmountCents: targetAmountCents,
                savedAmountCents: savedAmountCents,
                targetDate: targetDate,
                isDefaultSweep: isDefaultSweep,
                createdAt: createdAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$SavingsGoalsTable, SavingsGoalRow>(table),
                  $$SavingsGoalsTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({userId = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (userId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.userId,
                        referencedTable: $$SavingsGoalsTableReferences
                            ._userIdTable(db),
                        referencedColumn: $$SavingsGoalsTableReferences
                            ._userIdTable(db)
                            .userId,
                      ) as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [];
              },
            );
          },
        ),
      );
}

typedef $$SavingsGoalsTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $SavingsGoalsTable,
      SavingsGoalRow,
      $$SavingsGoalsTableFilterComposer,
      $$SavingsGoalsTableOrderingComposer,
      $$SavingsGoalsTableAnnotationComposer,
      $$SavingsGoalsTableCreateCompanionBuilder,
      $$SavingsGoalsTableUpdateCompanionBuilder,
      (SavingsGoalRow, $$SavingsGoalsTableReferences),
      SavingsGoalRow,
      PrefetchHooks Function({bool userId})
    >;
typedef $$PocketCatalogueEntriesTableCreateCompanionBuilder =
    PocketCatalogueEntriesCompanion Function({
      required String catalogueId,
      required String name,
      Value<String?> description,
      Value<bool> defaultEssential,
      Value<String?> suggestWhen,
      required int displayOrder,
      Value<int> rowid,
    });
typedef $$PocketCatalogueEntriesTableUpdateCompanionBuilder =
    PocketCatalogueEntriesCompanion Function({
      Value<String> catalogueId,
      Value<String> name,
      Value<String?> description,
      Value<bool> defaultEssential,
      Value<String?> suggestWhen,
      Value<int> displayOrder,
      Value<int> rowid,
    });

final class $$PocketCatalogueEntriesTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $PocketCatalogueEntriesTable,
          PocketCatalogueRow
        > {
  $$PocketCatalogueEntriesTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static MultiTypedResultKey<$UserPocketTemplatesTable, List<PocketTemplateRow>>
  _userPocketTemplatesRefsTable(
    _$DeepPocketsDatabase db,
  ) => MultiTypedResultKey.fromTable(
    db.userPocketTemplates,
    aliasName:
        'pocket_catalogue__catalogue_id__user_pocket_template__catalogue_id',
  );

  $$UserPocketTemplatesTableProcessedTableManager get userPocketTemplatesRefs {
    final manager =
        $$UserPocketTemplatesTableTableManager(
          $_db,
          $_db.userPocketTemplates,
        ).filter(
          (f) => f.catalogueId.catalogueId.sqlEquals(
            $_itemColumn<String>('catalogue_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(
      _userPocketTemplatesRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$PocketCatalogueEntriesTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $PocketCatalogueEntriesTable> {
  $$PocketCatalogueEntriesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get catalogueId => $composableBuilder(
    column: $table.catalogueId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get description => $composableBuilder(
    column: $table.description,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get defaultEssential => $composableBuilder(
    column: $table.defaultEssential,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get suggestWhen => $composableBuilder(
    column: $table.suggestWhen,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get displayOrder => $composableBuilder(
    column: $table.displayOrder,
    builder: (column) => ColumnFilters(column),
  );

  Expression<bool> userPocketTemplatesRefs(
    Expression<bool> Function($$UserPocketTemplatesTableFilterComposer f) f,
  ) {
    final $$UserPocketTemplatesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.catalogueId,
      referencedTable: $db.userPocketTemplates,
      getReferencedColumn: (t) => t.catalogueId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$UserPocketTemplatesTableFilterComposer(
            $db: $db,
            $table: $db.userPocketTemplates,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$PocketCatalogueEntriesTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $PocketCatalogueEntriesTable> {
  $$PocketCatalogueEntriesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get catalogueId => $composableBuilder(
    column: $table.catalogueId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get description => $composableBuilder(
    column: $table.description,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get defaultEssential => $composableBuilder(
    column: $table.defaultEssential,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get suggestWhen => $composableBuilder(
    column: $table.suggestWhen,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get displayOrder => $composableBuilder(
    column: $table.displayOrder,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$PocketCatalogueEntriesTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $PocketCatalogueEntriesTable> {
  $$PocketCatalogueEntriesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get catalogueId => $composableBuilder(
    column: $table.catalogueId,
    builder: (column) => column,
  );

  GeneratedColumn<String> get name =>
      $composableBuilder(column: $table.name, builder: (column) => column);

  GeneratedColumn<String> get description => $composableBuilder(
    column: $table.description,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get defaultEssential => $composableBuilder(
    column: $table.defaultEssential,
    builder: (column) => column,
  );

  GeneratedColumn<String> get suggestWhen => $composableBuilder(
    column: $table.suggestWhen,
    builder: (column) => column,
  );

  GeneratedColumn<int> get displayOrder => $composableBuilder(
    column: $table.displayOrder,
    builder: (column) => column,
  );

  Expression<T> userPocketTemplatesRefs<T extends Object>(
    Expression<T> Function($$UserPocketTemplatesTableAnnotationComposer a) f,
  ) {
    final $$UserPocketTemplatesTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.catalogueId,
          referencedTable: $db.userPocketTemplates,
          getReferencedColumn: (t) => t.catalogueId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$UserPocketTemplatesTableAnnotationComposer(
                $db: $db,
                $table: $db.userPocketTemplates,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return f(composer);
  }
}

class $$PocketCatalogueEntriesTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $PocketCatalogueEntriesTable,
          PocketCatalogueRow,
          $$PocketCatalogueEntriesTableFilterComposer,
          $$PocketCatalogueEntriesTableOrderingComposer,
          $$PocketCatalogueEntriesTableAnnotationComposer,
          $$PocketCatalogueEntriesTableCreateCompanionBuilder,
          $$PocketCatalogueEntriesTableUpdateCompanionBuilder,
          (PocketCatalogueRow, $$PocketCatalogueEntriesTableReferences),
          PocketCatalogueRow,
          PrefetchHooks Function({bool userPocketTemplatesRefs})
        > {
  $$PocketCatalogueEntriesTableTableManager(
    _$DeepPocketsDatabase db,
    $PocketCatalogueEntriesTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$PocketCatalogueEntriesTableFilterComposer(
                $db: db,
                $table: table,
              ),
          createOrderingComposer: () =>
              $$PocketCatalogueEntriesTableOrderingComposer(
                $db: db,
                $table: table,
              ),
          createComputedFieldComposer: () =>
              $$PocketCatalogueEntriesTableAnnotationComposer(
                $db: db,
                $table: table,
              ),
          updateCompanionCallback:
              ({
                Value<String> catalogueId = const Value.absent(),
                Value<String> name = const Value.absent(),
                Value<String?> description = const Value.absent(),
                Value<bool> defaultEssential = const Value.absent(),
                Value<String?> suggestWhen = const Value.absent(),
                Value<int> displayOrder = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => PocketCatalogueEntriesCompanion(
                catalogueId: catalogueId,
                name: name,
                description: description,
                defaultEssential: defaultEssential,
                suggestWhen: suggestWhen,
                displayOrder: displayOrder,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String catalogueId,
                required String name,
                Value<String?> description = const Value.absent(),
                Value<bool> defaultEssential = const Value.absent(),
                Value<String?> suggestWhen = const Value.absent(),
                required int displayOrder,
                Value<int> rowid = const Value.absent(),
              }) => PocketCatalogueEntriesCompanion.insert(
                catalogueId: catalogueId,
                name: name,
                description: description,
                defaultEssential: defaultEssential,
                suggestWhen: suggestWhen,
                displayOrder: displayOrder,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$PocketCatalogueEntriesTable, PocketCatalogueRow>(
                    table,
                  ),
                  $$PocketCatalogueEntriesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({userPocketTemplatesRefs = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [
                if (userPocketTemplatesRefs) db.userPocketTemplates,
              ],
              addJoins: null,
              getPrefetchedDataCallback: (items) async {
                return [
                  if (userPocketTemplatesRefs)
                    await $_getPrefetchedData<
                      PocketCatalogueRow,
                      $PocketCatalogueEntriesTable,
                      PocketTemplateRow
                    >(
                      currentTable: table,
                      referencedTable: $$PocketCatalogueEntriesTableReferences
                          ._userPocketTemplatesRefsTable(db),
                      managerFromTypedResult: (p0) =>
                          $$PocketCatalogueEntriesTableReferences(
                            db,
                            table,
                            p0,
                          ).userPocketTemplatesRefs,
                      referencedItemsForCurrentItem: (item, referencedItems) =>
                          referencedItems.where(
                            (e) => e.catalogueId == item.catalogueId,
                          ),
                      typedResults: items,
                    ),
                ];
              },
            );
          },
        ),
      );
}

typedef $$PocketCatalogueEntriesTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $PocketCatalogueEntriesTable,
      PocketCatalogueRow,
      $$PocketCatalogueEntriesTableFilterComposer,
      $$PocketCatalogueEntriesTableOrderingComposer,
      $$PocketCatalogueEntriesTableAnnotationComposer,
      $$PocketCatalogueEntriesTableCreateCompanionBuilder,
      $$PocketCatalogueEntriesTableUpdateCompanionBuilder,
      (PocketCatalogueRow, $$PocketCatalogueEntriesTableReferences),
      PocketCatalogueRow,
      PrefetchHooks Function({bool userPocketTemplatesRefs})
    >;
typedef $$UserPocketTemplatesTableCreateCompanionBuilder =
    UserPocketTemplatesCompanion Function({
      required String templateId,
      required String userId,
      Value<String?> catalogueId,
      required String name,
      Value<bool> isEssential,
      required int colourIndex,
      required int displayOrder,
      Value<RolloverPolicy> rolloverPolicy,
      Value<bool> isActive,
      Value<String?> archivedAt,
      required String createdAt,
      required String updatedAt,
      Value<int> rowid,
    });
typedef $$UserPocketTemplatesTableUpdateCompanionBuilder =
    UserPocketTemplatesCompanion Function({
      Value<String> templateId,
      Value<String> userId,
      Value<String?> catalogueId,
      Value<String> name,
      Value<bool> isEssential,
      Value<int> colourIndex,
      Value<int> displayOrder,
      Value<RolloverPolicy> rolloverPolicy,
      Value<bool> isActive,
      Value<String?> archivedAt,
      Value<String> createdAt,
      Value<String> updatedAt,
      Value<int> rowid,
    });

final class $$UserPocketTemplatesTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $UserPocketTemplatesTable,
          PocketTemplateRow
        > {
  $$UserPocketTemplatesTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $AppUsersTable _userIdTable(_$DeepPocketsDatabase db) => db.appUsers
      .createAlias('user_pocket_template__user_id__app_user__user_id');

  $$AppUsersTableProcessedTableManager get userId {
    final $_column = $_itemColumn<String>('user_id')!;

    final manager = $$AppUsersTableTableManager(
      $_db,
      $_db.appUsers,
    ).filter((f) => f.userId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_userIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $PocketCatalogueEntriesTable _catalogueIdTable(
    _$DeepPocketsDatabase db,
  ) => db.pocketCatalogueEntries.createAlias(
    'user_pocket_template__catalogue_id__pocket_catalogue__catalogue_id',
  );

  $$PocketCatalogueEntriesTableProcessedTableManager? get catalogueId {
    final $_column = $_itemColumn<String>('catalogue_id');
    if ($_column == null) return null;
    final manager = $$PocketCatalogueEntriesTableTableManager(
      $_db,
      $_db.pocketCatalogueEntries,
    ).filter((f) => f.catalogueId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_catalogueIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static MultiTypedResultKey<$BudgetPocketsTable, List<BudgetPocketRow>>
  _budgetPocketsRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.budgetPockets,
        aliasName:
            'user_pocket_template__template_id__budget_pocket__template_id',
      );

  $$BudgetPocketsTableProcessedTableManager get budgetPocketsRefs {
    final manager = $$BudgetPocketsTableTableManager($_db, $_db.budgetPockets)
        .filter(
          (f) => f.templateId.templateId.sqlEquals(
            $_itemColumn<String>('template_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(_budgetPocketsRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$UserPocketTemplatesTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $UserPocketTemplatesTable> {
  $$UserPocketTemplatesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get templateId => $composableBuilder(
    column: $table.templateId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get isEssential => $composableBuilder(
    column: $table.isEssential,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get colourIndex => $composableBuilder(
    column: $table.colourIndex,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get displayOrder => $composableBuilder(
    column: $table.displayOrder,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<RolloverPolicy, RolloverPolicy, String>
  get rolloverPolicy => $composableBuilder(
    column: $table.rolloverPolicy,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<bool> get isActive => $composableBuilder(
    column: $table.isActive,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get archivedAt => $composableBuilder(
    column: $table.archivedAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnFilters(column),
  );

  $$AppUsersTableFilterComposer get userId {
    final $$AppUsersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableFilterComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$PocketCatalogueEntriesTableFilterComposer get catalogueId {
    final $$PocketCatalogueEntriesTableFilterComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.catalogueId,
          referencedTable: $db.pocketCatalogueEntries,
          getReferencedColumn: (t) => t.catalogueId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$PocketCatalogueEntriesTableFilterComposer(
                $db: $db,
                $table: $db.pocketCatalogueEntries,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return composer;
  }

  Expression<bool> budgetPocketsRefs(
    Expression<bool> Function($$BudgetPocketsTableFilterComposer f) f,
  ) {
    final $$BudgetPocketsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.templateId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.templateId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableFilterComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$UserPocketTemplatesTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $UserPocketTemplatesTable> {
  $$UserPocketTemplatesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get templateId => $composableBuilder(
    column: $table.templateId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get isEssential => $composableBuilder(
    column: $table.isEssential,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get colourIndex => $composableBuilder(
    column: $table.colourIndex,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get displayOrder => $composableBuilder(
    column: $table.displayOrder,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get rolloverPolicy => $composableBuilder(
    column: $table.rolloverPolicy,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get isActive => $composableBuilder(
    column: $table.isActive,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get archivedAt => $composableBuilder(
    column: $table.archivedAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$AppUsersTableOrderingComposer get userId {
    final $$AppUsersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableOrderingComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$PocketCatalogueEntriesTableOrderingComposer get catalogueId {
    final $$PocketCatalogueEntriesTableOrderingComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.catalogueId,
          referencedTable: $db.pocketCatalogueEntries,
          getReferencedColumn: (t) => t.catalogueId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$PocketCatalogueEntriesTableOrderingComposer(
                $db: $db,
                $table: $db.pocketCatalogueEntries,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return composer;
  }
}

class $$UserPocketTemplatesTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $UserPocketTemplatesTable> {
  $$UserPocketTemplatesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get templateId => $composableBuilder(
    column: $table.templateId,
    builder: (column) => column,
  );

  GeneratedColumn<String> get name =>
      $composableBuilder(column: $table.name, builder: (column) => column);

  GeneratedColumn<bool> get isEssential => $composableBuilder(
    column: $table.isEssential,
    builder: (column) => column,
  );

  GeneratedColumn<int> get colourIndex => $composableBuilder(
    column: $table.colourIndex,
    builder: (column) => column,
  );

  GeneratedColumn<int> get displayOrder => $composableBuilder(
    column: $table.displayOrder,
    builder: (column) => column,
  );

  GeneratedColumnWithTypeConverter<RolloverPolicy, String> get rolloverPolicy =>
      $composableBuilder(
        column: $table.rolloverPolicy,
        builder: (column) => column,
      );

  GeneratedColumn<bool> get isActive =>
      $composableBuilder(column: $table.isActive, builder: (column) => column);

  GeneratedColumn<String> get archivedAt => $composableBuilder(
    column: $table.archivedAt,
    builder: (column) => column,
  );

  GeneratedColumn<String> get createdAt =>
      $composableBuilder(column: $table.createdAt, builder: (column) => column);

  GeneratedColumn<String> get updatedAt =>
      $composableBuilder(column: $table.updatedAt, builder: (column) => column);

  $$AppUsersTableAnnotationComposer get userId {
    final $$AppUsersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableAnnotationComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$PocketCatalogueEntriesTableAnnotationComposer get catalogueId {
    final $$PocketCatalogueEntriesTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.catalogueId,
          referencedTable: $db.pocketCatalogueEntries,
          getReferencedColumn: (t) => t.catalogueId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$PocketCatalogueEntriesTableAnnotationComposer(
                $db: $db,
                $table: $db.pocketCatalogueEntries,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return composer;
  }

  Expression<T> budgetPocketsRefs<T extends Object>(
    Expression<T> Function($$BudgetPocketsTableAnnotationComposer a) f,
  ) {
    final $$BudgetPocketsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.templateId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.templateId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableAnnotationComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$UserPocketTemplatesTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $UserPocketTemplatesTable,
          PocketTemplateRow,
          $$UserPocketTemplatesTableFilterComposer,
          $$UserPocketTemplatesTableOrderingComposer,
          $$UserPocketTemplatesTableAnnotationComposer,
          $$UserPocketTemplatesTableCreateCompanionBuilder,
          $$UserPocketTemplatesTableUpdateCompanionBuilder,
          (PocketTemplateRow, $$UserPocketTemplatesTableReferences),
          PocketTemplateRow,
          PrefetchHooks Function({
            bool userId,
            bool catalogueId,
            bool budgetPocketsRefs,
          })
        > {
  $$UserPocketTemplatesTableTableManager(
    _$DeepPocketsDatabase db,
    $UserPocketTemplatesTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$UserPocketTemplatesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$UserPocketTemplatesTableOrderingComposer(
                $db: db,
                $table: table,
              ),
          createComputedFieldComposer: () =>
              $$UserPocketTemplatesTableAnnotationComposer(
                $db: db,
                $table: table,
              ),
          updateCompanionCallback:
              ({
                Value<String> templateId = const Value.absent(),
                Value<String> userId = const Value.absent(),
                Value<String?> catalogueId = const Value.absent(),
                Value<String> name = const Value.absent(),
                Value<bool> isEssential = const Value.absent(),
                Value<int> colourIndex = const Value.absent(),
                Value<int> displayOrder = const Value.absent(),
                Value<RolloverPolicy> rolloverPolicy = const Value.absent(),
                Value<bool> isActive = const Value.absent(),
                Value<String?> archivedAt = const Value.absent(),
                Value<String> createdAt = const Value.absent(),
                Value<String> updatedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => UserPocketTemplatesCompanion(
                templateId: templateId,
                userId: userId,
                catalogueId: catalogueId,
                name: name,
                isEssential: isEssential,
                colourIndex: colourIndex,
                displayOrder: displayOrder,
                rolloverPolicy: rolloverPolicy,
                isActive: isActive,
                archivedAt: archivedAt,
                createdAt: createdAt,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String templateId,
                required String userId,
                Value<String?> catalogueId = const Value.absent(),
                required String name,
                Value<bool> isEssential = const Value.absent(),
                required int colourIndex,
                required int displayOrder,
                Value<RolloverPolicy> rolloverPolicy = const Value.absent(),
                Value<bool> isActive = const Value.absent(),
                Value<String?> archivedAt = const Value.absent(),
                required String createdAt,
                required String updatedAt,
                Value<int> rowid = const Value.absent(),
              }) => UserPocketTemplatesCompanion.insert(
                templateId: templateId,
                userId: userId,
                catalogueId: catalogueId,
                name: name,
                isEssential: isEssential,
                colourIndex: colourIndex,
                displayOrder: displayOrder,
                rolloverPolicy: rolloverPolicy,
                isActive: isActive,
                archivedAt: archivedAt,
                createdAt: createdAt,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$UserPocketTemplatesTable, PocketTemplateRow>(
                    table,
                  ),
                  $$UserPocketTemplatesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback:
              ({
                userId = false,
                catalogueId = false,
                budgetPocketsRefs = false,
              }) {
                return PrefetchHooks(
                  db: db,
                  explicitlyWatchedTables: [
                    if (budgetPocketsRefs) db.budgetPockets,
                  ],
                  addJoins:
                      <
                        T extends TableManagerState<
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic
                        >
                      >(state) {
                        if (userId) {
                          state = state.withJoin(
                            currentTable: table,
                            currentColumn: table.userId,
                            referencedTable:
                                $$UserPocketTemplatesTableReferences
                                    ._userIdTable(db),
                            referencedColumn:
                                $$UserPocketTemplatesTableReferences
                                    ._userIdTable(db)
                                    .userId,
                          ) as T;
                        }
                        if (catalogueId) {
                          state = state.withJoin(
                            currentTable: table,
                            currentColumn: table.catalogueId,
                            referencedTable:
                                $$UserPocketTemplatesTableReferences
                                    ._catalogueIdTable(db),
                            referencedColumn:
                                $$UserPocketTemplatesTableReferences
                                    ._catalogueIdTable(db)
                                    .catalogueId,
                          ) as T;
                        }

                        return state;
                      },
                  getPrefetchedDataCallback: (items) async {
                    return [
                      if (budgetPocketsRefs)
                        await $_getPrefetchedData<
                          PocketTemplateRow,
                          $UserPocketTemplatesTable,
                          BudgetPocketRow
                        >(
                          currentTable: table,
                          referencedTable: $$UserPocketTemplatesTableReferences
                              ._budgetPocketsRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$UserPocketTemplatesTableReferences(
                                db,
                                table,
                                p0,
                              ).budgetPocketsRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.templateId == item.templateId,
                              ),
                          typedResults: items,
                        ),
                    ];
                  },
                );
              },
        ),
      );
}

typedef $$UserPocketTemplatesTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $UserPocketTemplatesTable,
      PocketTemplateRow,
      $$UserPocketTemplatesTableFilterComposer,
      $$UserPocketTemplatesTableOrderingComposer,
      $$UserPocketTemplatesTableAnnotationComposer,
      $$UserPocketTemplatesTableCreateCompanionBuilder,
      $$UserPocketTemplatesTableUpdateCompanionBuilder,
      (PocketTemplateRow, $$UserPocketTemplatesTableReferences),
      PocketTemplateRow,
      PrefetchHooks Function({
        bool userId,
        bool catalogueId,
        bool budgetPocketsRefs,
      })
    >;
typedef $$BudgetPocketsTableCreateCompanionBuilder =
    BudgetPocketsCompanion Function({
      required String pocketId,
      required String allowanceId,
      required String templateId,
      Value<int> allocatedAmountCents,
      Value<int> carriedInAmountCents,
      Value<int> spentAmountCents,
      required String updatedAt,
      Value<int> rowid,
    });
typedef $$BudgetPocketsTableUpdateCompanionBuilder =
    BudgetPocketsCompanion Function({
      Value<String> pocketId,
      Value<String> allowanceId,
      Value<String> templateId,
      Value<int> allocatedAmountCents,
      Value<int> carriedInAmountCents,
      Value<int> spentAmountCents,
      Value<String> updatedAt,
      Value<int> rowid,
    });

final class $$BudgetPocketsTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $BudgetPocketsTable,
          BudgetPocketRow
        > {
  $$BudgetPocketsTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $AllowancesTable _allowanceIdTable(_$DeepPocketsDatabase db) => db
      .allowances
      .createAlias('budget_pocket__allowance_id__allowance__allowance_id');

  $$AllowancesTableProcessedTableManager get allowanceId {
    final $_column = $_itemColumn<String>('allowance_id')!;

    final manager = $$AllowancesTableTableManager(
      $_db,
      $_db.allowances,
    ).filter((f) => f.allowanceId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_allowanceIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $UserPocketTemplatesTable _templateIdTable(_$DeepPocketsDatabase db) =>
      db.userPocketTemplates.createAlias(
        'budget_pocket__template_id__user_pocket_template__template_id',
      );

  $$UserPocketTemplatesTableProcessedTableManager get templateId {
    final $_column = $_itemColumn<String>('template_id')!;

    final manager = $$UserPocketTemplatesTableTableManager(
      $_db,
      $_db.userPocketTemplates,
    ).filter((f) => f.templateId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_templateIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static MultiTypedResultKey<$PocketRolloversTable, List<PocketRolloverRow>>
  _rolloversFromTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.pocketRollovers,
        aliasName: 'budget_pocket__pocket_id__pocket_rollover__from_pocket_id',
      );

  $$PocketRolloversTableProcessedTableManager get rolloversFrom {
    final manager =
        $$PocketRolloversTableTableManager($_db, $_db.pocketRollovers).filter(
          (f) => f.fromPocketId.pocketId.sqlEquals(
            $_itemColumn<String>('pocket_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(_rolloversFromTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$PocketRolloversTable, List<PocketRolloverRow>>
  _rolloversIntoTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.pocketRollovers,
        aliasName: 'budget_pocket__pocket_id__pocket_rollover__to_pocket_id',
      );

  $$PocketRolloversTableProcessedTableManager get rolloversInto {
    final manager =
        $$PocketRolloversTableTableManager($_db, $_db.pocketRollovers).filter(
          (f) => f.toPocketId.pocketId.sqlEquals(
            $_itemColumn<String>('pocket_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(_rolloversIntoTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$TransactionRecordsTable, List<TransactionRow>>
  _transactionRecordsRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.transactionRecords,
        aliasName: 'budget_pocket__pocket_id__transaction_record__pocket_id',
      );

  $$TransactionRecordsTableProcessedTableManager get transactionRecordsRefs {
    final manager =
        $$TransactionRecordsTableTableManager(
          $_db,
          $_db.transactionRecords,
        ).filter(
          (f) =>
              f.pocketId.pocketId.sqlEquals($_itemColumn<String>('pocket_id')!),
        );

    final cache = $_typedResult.readTableOrNull(
      _transactionRecordsRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$BudgetPocketsTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $BudgetPocketsTable> {
  $$BudgetPocketsTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get pocketId => $composableBuilder(
    column: $table.pocketId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get allocatedAmountCents => $composableBuilder(
    column: $table.allocatedAmountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get carriedInAmountCents => $composableBuilder(
    column: $table.carriedInAmountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get spentAmountCents => $composableBuilder(
    column: $table.spentAmountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnFilters(column),
  );

  $$AllowancesTableFilterComposer get allowanceId {
    final $$AllowancesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.allowanceId,
      referencedTable: $db.allowances,
      getReferencedColumn: (t) => t.allowanceId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AllowancesTableFilterComposer(
            $db: $db,
            $table: $db.allowances,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$UserPocketTemplatesTableFilterComposer get templateId {
    final $$UserPocketTemplatesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.templateId,
      referencedTable: $db.userPocketTemplates,
      getReferencedColumn: (t) => t.templateId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$UserPocketTemplatesTableFilterComposer(
            $db: $db,
            $table: $db.userPocketTemplates,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  Expression<bool> rolloversFrom(
    Expression<bool> Function($$PocketRolloversTableFilterComposer f) f,
  ) {
    final $$PocketRolloversTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.pocketRollovers,
      getReferencedColumn: (t) => t.fromPocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$PocketRolloversTableFilterComposer(
            $db: $db,
            $table: $db.pocketRollovers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> rolloversInto(
    Expression<bool> Function($$PocketRolloversTableFilterComposer f) f,
  ) {
    final $$PocketRolloversTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.pocketRollovers,
      getReferencedColumn: (t) => t.toPocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$PocketRolloversTableFilterComposer(
            $db: $db,
            $table: $db.pocketRollovers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> transactionRecordsRefs(
    Expression<bool> Function($$TransactionRecordsTableFilterComposer f) f,
  ) {
    final $$TransactionRecordsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.transactionRecords,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$TransactionRecordsTableFilterComposer(
            $db: $db,
            $table: $db.transactionRecords,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$BudgetPocketsTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $BudgetPocketsTable> {
  $$BudgetPocketsTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get pocketId => $composableBuilder(
    column: $table.pocketId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get allocatedAmountCents => $composableBuilder(
    column: $table.allocatedAmountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get carriedInAmountCents => $composableBuilder(
    column: $table.carriedInAmountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get spentAmountCents => $composableBuilder(
    column: $table.spentAmountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$AllowancesTableOrderingComposer get allowanceId {
    final $$AllowancesTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.allowanceId,
      referencedTable: $db.allowances,
      getReferencedColumn: (t) => t.allowanceId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AllowancesTableOrderingComposer(
            $db: $db,
            $table: $db.allowances,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$UserPocketTemplatesTableOrderingComposer get templateId {
    final $$UserPocketTemplatesTableOrderingComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.templateId,
          referencedTable: $db.userPocketTemplates,
          getReferencedColumn: (t) => t.templateId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$UserPocketTemplatesTableOrderingComposer(
                $db: $db,
                $table: $db.userPocketTemplates,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return composer;
  }
}

class $$BudgetPocketsTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $BudgetPocketsTable> {
  $$BudgetPocketsTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get pocketId =>
      $composableBuilder(column: $table.pocketId, builder: (column) => column);

  GeneratedColumn<int> get allocatedAmountCents => $composableBuilder(
    column: $table.allocatedAmountCents,
    builder: (column) => column,
  );

  GeneratedColumn<int> get carriedInAmountCents => $composableBuilder(
    column: $table.carriedInAmountCents,
    builder: (column) => column,
  );

  GeneratedColumn<int> get spentAmountCents => $composableBuilder(
    column: $table.spentAmountCents,
    builder: (column) => column,
  );

  GeneratedColumn<String> get updatedAt =>
      $composableBuilder(column: $table.updatedAt, builder: (column) => column);

  $$AllowancesTableAnnotationComposer get allowanceId {
    final $$AllowancesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.allowanceId,
      referencedTable: $db.allowances,
      getReferencedColumn: (t) => t.allowanceId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AllowancesTableAnnotationComposer(
            $db: $db,
            $table: $db.allowances,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$UserPocketTemplatesTableAnnotationComposer get templateId {
    final $$UserPocketTemplatesTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.templateId,
          referencedTable: $db.userPocketTemplates,
          getReferencedColumn: (t) => t.templateId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$UserPocketTemplatesTableAnnotationComposer(
                $db: $db,
                $table: $db.userPocketTemplates,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return composer;
  }

  Expression<T> rolloversFrom<T extends Object>(
    Expression<T> Function($$PocketRolloversTableAnnotationComposer a) f,
  ) {
    final $$PocketRolloversTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.pocketRollovers,
      getReferencedColumn: (t) => t.fromPocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$PocketRolloversTableAnnotationComposer(
            $db: $db,
            $table: $db.pocketRollovers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<T> rolloversInto<T extends Object>(
    Expression<T> Function($$PocketRolloversTableAnnotationComposer a) f,
  ) {
    final $$PocketRolloversTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.pocketRollovers,
      getReferencedColumn: (t) => t.toPocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$PocketRolloversTableAnnotationComposer(
            $db: $db,
            $table: $db.pocketRollovers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<T> transactionRecordsRefs<T extends Object>(
    Expression<T> Function($$TransactionRecordsTableAnnotationComposer a) f,
  ) {
    final $$TransactionRecordsTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.pocketId,
          referencedTable: $db.transactionRecords,
          getReferencedColumn: (t) => t.pocketId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$TransactionRecordsTableAnnotationComposer(
                $db: $db,
                $table: $db.transactionRecords,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return f(composer);
  }
}

class $$BudgetPocketsTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $BudgetPocketsTable,
          BudgetPocketRow,
          $$BudgetPocketsTableFilterComposer,
          $$BudgetPocketsTableOrderingComposer,
          $$BudgetPocketsTableAnnotationComposer,
          $$BudgetPocketsTableCreateCompanionBuilder,
          $$BudgetPocketsTableUpdateCompanionBuilder,
          (BudgetPocketRow, $$BudgetPocketsTableReferences),
          BudgetPocketRow,
          PrefetchHooks Function({
            bool allowanceId,
            bool templateId,
            bool rolloversFrom,
            bool rolloversInto,
            bool transactionRecordsRefs,
          })
        > {
  $$BudgetPocketsTableTableManager(
    _$DeepPocketsDatabase db,
    $BudgetPocketsTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$BudgetPocketsTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$BudgetPocketsTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$BudgetPocketsTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> pocketId = const Value.absent(),
                Value<String> allowanceId = const Value.absent(),
                Value<String> templateId = const Value.absent(),
                Value<int> allocatedAmountCents = const Value.absent(),
                Value<int> carriedInAmountCents = const Value.absent(),
                Value<int> spentAmountCents = const Value.absent(),
                Value<String> updatedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => BudgetPocketsCompanion(
                pocketId: pocketId,
                allowanceId: allowanceId,
                templateId: templateId,
                allocatedAmountCents: allocatedAmountCents,
                carriedInAmountCents: carriedInAmountCents,
                spentAmountCents: spentAmountCents,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String pocketId,
                required String allowanceId,
                required String templateId,
                Value<int> allocatedAmountCents = const Value.absent(),
                Value<int> carriedInAmountCents = const Value.absent(),
                Value<int> spentAmountCents = const Value.absent(),
                required String updatedAt,
                Value<int> rowid = const Value.absent(),
              }) => BudgetPocketsCompanion.insert(
                pocketId: pocketId,
                allowanceId: allowanceId,
                templateId: templateId,
                allocatedAmountCents: allocatedAmountCents,
                carriedInAmountCents: carriedInAmountCents,
                spentAmountCents: spentAmountCents,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$BudgetPocketsTable, BudgetPocketRow>(table),
                  $$BudgetPocketsTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback:
              ({
                allowanceId = false,
                templateId = false,
                rolloversFrom = false,
                rolloversInto = false,
                transactionRecordsRefs = false,
              }) {
                return PrefetchHooks(
                  db: db,
                  explicitlyWatchedTables: [
                    if (rolloversFrom) db.pocketRollovers,
                    if (rolloversInto) db.pocketRollovers,
                    if (transactionRecordsRefs) db.transactionRecords,
                  ],
                  addJoins:
                      <
                        T extends TableManagerState<
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic
                        >
                      >(state) {
                        if (allowanceId) {
                          state = state.withJoin(
                            currentTable: table,
                            currentColumn: table.allowanceId,
                            referencedTable: $$BudgetPocketsTableReferences
                                ._allowanceIdTable(db),
                            referencedColumn: $$BudgetPocketsTableReferences
                                ._allowanceIdTable(db)
                                .allowanceId,
                          ) as T;
                        }
                        if (templateId) {
                          state = state.withJoin(
                            currentTable: table,
                            currentColumn: table.templateId,
                            referencedTable: $$BudgetPocketsTableReferences
                                ._templateIdTable(db),
                            referencedColumn: $$BudgetPocketsTableReferences
                                ._templateIdTable(db)
                                .templateId,
                          ) as T;
                        }

                        return state;
                      },
                  getPrefetchedDataCallback: (items) async {
                    return [
                      if (rolloversFrom)
                        await $_getPrefetchedData<
                          BudgetPocketRow,
                          $BudgetPocketsTable,
                          PocketRolloverRow
                        >(
                          currentTable: table,
                          referencedTable: $$BudgetPocketsTableReferences
                              ._rolloversFromTable(db),
                          managerFromTypedResult: (p0) =>
                              $$BudgetPocketsTableReferences(
                                db,
                                table,
                                p0,
                              ).rolloversFrom,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.fromPocketId == item.pocketId,
                              ),
                          typedResults: items,
                        ),
                      if (rolloversInto)
                        await $_getPrefetchedData<
                          BudgetPocketRow,
                          $BudgetPocketsTable,
                          PocketRolloverRow
                        >(
                          currentTable: table,
                          referencedTable: $$BudgetPocketsTableReferences
                              ._rolloversIntoTable(db),
                          managerFromTypedResult: (p0) =>
                              $$BudgetPocketsTableReferences(
                                db,
                                table,
                                p0,
                              ).rolloversInto,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.toPocketId == item.pocketId,
                              ),
                          typedResults: items,
                        ),
                      if (transactionRecordsRefs)
                        await $_getPrefetchedData<
                          BudgetPocketRow,
                          $BudgetPocketsTable,
                          TransactionRow
                        >(
                          currentTable: table,
                          referencedTable: $$BudgetPocketsTableReferences
                              ._transactionRecordsRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$BudgetPocketsTableReferences(
                                db,
                                table,
                                p0,
                              ).transactionRecordsRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.pocketId == item.pocketId,
                              ),
                          typedResults: items,
                        ),
                    ];
                  },
                );
              },
        ),
      );
}

typedef $$BudgetPocketsTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $BudgetPocketsTable,
      BudgetPocketRow,
      $$BudgetPocketsTableFilterComposer,
      $$BudgetPocketsTableOrderingComposer,
      $$BudgetPocketsTableAnnotationComposer,
      $$BudgetPocketsTableCreateCompanionBuilder,
      $$BudgetPocketsTableUpdateCompanionBuilder,
      (BudgetPocketRow, $$BudgetPocketsTableReferences),
      BudgetPocketRow,
      PrefetchHooks Function({
        bool allowanceId,
        bool templateId,
        bool rolloversFrom,
        bool rolloversInto,
        bool transactionRecordsRefs,
      })
    >;
typedef $$PocketRolloversTableCreateCompanionBuilder =
    PocketRolloversCompanion Function({
      required String rolloverId,
      required String fromPocketId,
      Value<String?> toPocketId,
      Value<String?> goalId,
      required int surplusAmountCents,
      required RolloverAction actionTaken,
      Value<bool> wasUserOverride,
      required String appliedAt,
      Value<int> rowid,
    });
typedef $$PocketRolloversTableUpdateCompanionBuilder =
    PocketRolloversCompanion Function({
      Value<String> rolloverId,
      Value<String> fromPocketId,
      Value<String?> toPocketId,
      Value<String?> goalId,
      Value<int> surplusAmountCents,
      Value<RolloverAction> actionTaken,
      Value<bool> wasUserOverride,
      Value<String> appliedAt,
      Value<int> rowid,
    });

final class $$PocketRolloversTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $PocketRolloversTable,
          PocketRolloverRow
        > {
  $$PocketRolloversTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $BudgetPocketsTable _fromPocketIdTable(_$DeepPocketsDatabase db) => db
      .budgetPockets
      .createAlias('pocket_rollover__from_pocket_id__budget_pocket__pocket_id');

  $$BudgetPocketsTableProcessedTableManager get fromPocketId {
    final $_column = $_itemColumn<String>('from_pocket_id')!;

    final manager = $$BudgetPocketsTableTableManager(
      $_db,
      $_db.budgetPockets,
    ).filter((f) => f.pocketId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_fromPocketIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $BudgetPocketsTable _toPocketIdTable(_$DeepPocketsDatabase db) => db
      .budgetPockets
      .createAlias('pocket_rollover__to_pocket_id__budget_pocket__pocket_id');

  $$BudgetPocketsTableProcessedTableManager? get toPocketId {
    final $_column = $_itemColumn<String>('to_pocket_id');
    if ($_column == null) return null;
    final manager = $$BudgetPocketsTableTableManager(
      $_db,
      $_db.budgetPockets,
    ).filter((f) => f.pocketId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_toPocketIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$PocketRolloversTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $PocketRolloversTable> {
  $$PocketRolloversTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get rolloverId => $composableBuilder(
    column: $table.rolloverId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get goalId => $composableBuilder(
    column: $table.goalId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get surplusAmountCents => $composableBuilder(
    column: $table.surplusAmountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<RolloverAction, RolloverAction, String>
  get actionTaken => $composableBuilder(
    column: $table.actionTaken,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<bool> get wasUserOverride => $composableBuilder(
    column: $table.wasUserOverride,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get appliedAt => $composableBuilder(
    column: $table.appliedAt,
    builder: (column) => ColumnFilters(column),
  );

  $$BudgetPocketsTableFilterComposer get fromPocketId {
    final $$BudgetPocketsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.fromPocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableFilterComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$BudgetPocketsTableFilterComposer get toPocketId {
    final $$BudgetPocketsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.toPocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableFilterComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$PocketRolloversTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $PocketRolloversTable> {
  $$PocketRolloversTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get rolloverId => $composableBuilder(
    column: $table.rolloverId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get goalId => $composableBuilder(
    column: $table.goalId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get surplusAmountCents => $composableBuilder(
    column: $table.surplusAmountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get actionTaken => $composableBuilder(
    column: $table.actionTaken,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get wasUserOverride => $composableBuilder(
    column: $table.wasUserOverride,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get appliedAt => $composableBuilder(
    column: $table.appliedAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$BudgetPocketsTableOrderingComposer get fromPocketId {
    final $$BudgetPocketsTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.fromPocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableOrderingComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$BudgetPocketsTableOrderingComposer get toPocketId {
    final $$BudgetPocketsTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.toPocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableOrderingComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$PocketRolloversTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $PocketRolloversTable> {
  $$PocketRolloversTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get rolloverId => $composableBuilder(
    column: $table.rolloverId,
    builder: (column) => column,
  );

  GeneratedColumn<String> get goalId =>
      $composableBuilder(column: $table.goalId, builder: (column) => column);

  GeneratedColumn<int> get surplusAmountCents => $composableBuilder(
    column: $table.surplusAmountCents,
    builder: (column) => column,
  );

  GeneratedColumnWithTypeConverter<RolloverAction, String> get actionTaken =>
      $composableBuilder(
        column: $table.actionTaken,
        builder: (column) => column,
      );

  GeneratedColumn<bool> get wasUserOverride => $composableBuilder(
    column: $table.wasUserOverride,
    builder: (column) => column,
  );

  GeneratedColumn<String> get appliedAt =>
      $composableBuilder(column: $table.appliedAt, builder: (column) => column);

  $$BudgetPocketsTableAnnotationComposer get fromPocketId {
    final $$BudgetPocketsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.fromPocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableAnnotationComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$BudgetPocketsTableAnnotationComposer get toPocketId {
    final $$BudgetPocketsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.toPocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableAnnotationComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$PocketRolloversTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $PocketRolloversTable,
          PocketRolloverRow,
          $$PocketRolloversTableFilterComposer,
          $$PocketRolloversTableOrderingComposer,
          $$PocketRolloversTableAnnotationComposer,
          $$PocketRolloversTableCreateCompanionBuilder,
          $$PocketRolloversTableUpdateCompanionBuilder,
          (PocketRolloverRow, $$PocketRolloversTableReferences),
          PocketRolloverRow,
          PrefetchHooks Function({bool fromPocketId, bool toPocketId})
        > {
  $$PocketRolloversTableTableManager(
    _$DeepPocketsDatabase db,
    $PocketRolloversTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$PocketRolloversTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$PocketRolloversTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$PocketRolloversTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> rolloverId = const Value.absent(),
                Value<String> fromPocketId = const Value.absent(),
                Value<String?> toPocketId = const Value.absent(),
                Value<String?> goalId = const Value.absent(),
                Value<int> surplusAmountCents = const Value.absent(),
                Value<RolloverAction> actionTaken = const Value.absent(),
                Value<bool> wasUserOverride = const Value.absent(),
                Value<String> appliedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => PocketRolloversCompanion(
                rolloverId: rolloverId,
                fromPocketId: fromPocketId,
                toPocketId: toPocketId,
                goalId: goalId,
                surplusAmountCents: surplusAmountCents,
                actionTaken: actionTaken,
                wasUserOverride: wasUserOverride,
                appliedAt: appliedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String rolloverId,
                required String fromPocketId,
                Value<String?> toPocketId = const Value.absent(),
                Value<String?> goalId = const Value.absent(),
                required int surplusAmountCents,
                required RolloverAction actionTaken,
                Value<bool> wasUserOverride = const Value.absent(),
                required String appliedAt,
                Value<int> rowid = const Value.absent(),
              }) => PocketRolloversCompanion.insert(
                rolloverId: rolloverId,
                fromPocketId: fromPocketId,
                toPocketId: toPocketId,
                goalId: goalId,
                surplusAmountCents: surplusAmountCents,
                actionTaken: actionTaken,
                wasUserOverride: wasUserOverride,
                appliedAt: appliedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$PocketRolloversTable, PocketRolloverRow>(table),
                  $$PocketRolloversTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({fromPocketId = false, toPocketId = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (fromPocketId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.fromPocketId,
                        referencedTable: $$PocketRolloversTableReferences
                            ._fromPocketIdTable(db),
                        referencedColumn: $$PocketRolloversTableReferences
                            ._fromPocketIdTable(db)
                            .pocketId,
                      ) as T;
                    }
                    if (toPocketId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.toPocketId,
                        referencedTable: $$PocketRolloversTableReferences
                            ._toPocketIdTable(db),
                        referencedColumn: $$PocketRolloversTableReferences
                            ._toPocketIdTable(db)
                            .pocketId,
                      ) as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [];
              },
            );
          },
        ),
      );
}

typedef $$PocketRolloversTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $PocketRolloversTable,
      PocketRolloverRow,
      $$PocketRolloversTableFilterComposer,
      $$PocketRolloversTableOrderingComposer,
      $$PocketRolloversTableAnnotationComposer,
      $$PocketRolloversTableCreateCompanionBuilder,
      $$PocketRolloversTableUpdateCompanionBuilder,
      (PocketRolloverRow, $$PocketRolloversTableReferences),
      PocketRolloverRow,
      PrefetchHooks Function({bool fromPocketId, bool toPocketId})
    >;
typedef $$TransactionRecordsTableCreateCompanionBuilder =
    TransactionRecordsCompanion Function({
      required String transactionId,
      required String userId,
      required String pocketId,
      required int amountCents,
      Value<String?> description,
      required String occurredAt,
      required EntryMethod entryMethod,
      Value<double?> ocrConfidence,
      Value<bool> wasOverride,
      Value<String?> voidedAt,
      Value<SyncStatus> syncStatus,
      required String clientUpdatedAt,
      required String createdAt,
      Value<int> rowid,
    });
typedef $$TransactionRecordsTableUpdateCompanionBuilder =
    TransactionRecordsCompanion Function({
      Value<String> transactionId,
      Value<String> userId,
      Value<String> pocketId,
      Value<int> amountCents,
      Value<String?> description,
      Value<String> occurredAt,
      Value<EntryMethod> entryMethod,
      Value<double?> ocrConfidence,
      Value<bool> wasOverride,
      Value<String?> voidedAt,
      Value<SyncStatus> syncStatus,
      Value<String> clientUpdatedAt,
      Value<String> createdAt,
      Value<int> rowid,
    });

final class $$TransactionRecordsTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $TransactionRecordsTable,
          TransactionRow
        > {
  $$TransactionRecordsTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $AppUsersTable _userIdTable(_$DeepPocketsDatabase db) =>
      db.appUsers.createAlias('transaction_record__user_id__app_user__user_id');

  $$AppUsersTableProcessedTableManager get userId {
    final $_column = $_itemColumn<String>('user_id')!;

    final manager = $$AppUsersTableTableManager(
      $_db,
      $_db.appUsers,
    ).filter((f) => f.userId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_userIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $BudgetPocketsTable _pocketIdTable(_$DeepPocketsDatabase db) => db
      .budgetPockets
      .createAlias('transaction_record__pocket_id__budget_pocket__pocket_id');

  $$BudgetPocketsTableProcessedTableManager get pocketId {
    final $_column = $_itemColumn<String>('pocket_id')!;

    final manager = $$BudgetPocketsTableTableManager(
      $_db,
      $_db.budgetPockets,
    ).filter((f) => f.pocketId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_pocketIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$TransactionRecordsTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $TransactionRecordsTable> {
  $$TransactionRecordsTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get transactionId => $composableBuilder(
    column: $table.transactionId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get amountCents => $composableBuilder(
    column: $table.amountCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get description => $composableBuilder(
    column: $table.description,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get occurredAt => $composableBuilder(
    column: $table.occurredAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<EntryMethod, EntryMethod, String>
  get entryMethod => $composableBuilder(
    column: $table.entryMethod,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<double> get ocrConfidence => $composableBuilder(
    column: $table.ocrConfidence,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get wasOverride => $composableBuilder(
    column: $table.wasOverride,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get voidedAt => $composableBuilder(
    column: $table.voidedAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<SyncStatus, SyncStatus, String>
  get syncStatus => $composableBuilder(
    column: $table.syncStatus,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<String> get clientUpdatedAt => $composableBuilder(
    column: $table.clientUpdatedAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnFilters(column),
  );

  $$AppUsersTableFilterComposer get userId {
    final $$AppUsersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableFilterComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$BudgetPocketsTableFilterComposer get pocketId {
    final $$BudgetPocketsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableFilterComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$TransactionRecordsTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $TransactionRecordsTable> {
  $$TransactionRecordsTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get transactionId => $composableBuilder(
    column: $table.transactionId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get amountCents => $composableBuilder(
    column: $table.amountCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get description => $composableBuilder(
    column: $table.description,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get occurredAt => $composableBuilder(
    column: $table.occurredAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get entryMethod => $composableBuilder(
    column: $table.entryMethod,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<double> get ocrConfidence => $composableBuilder(
    column: $table.ocrConfidence,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get wasOverride => $composableBuilder(
    column: $table.wasOverride,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get voidedAt => $composableBuilder(
    column: $table.voidedAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get syncStatus => $composableBuilder(
    column: $table.syncStatus,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get clientUpdatedAt => $composableBuilder(
    column: $table.clientUpdatedAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$AppUsersTableOrderingComposer get userId {
    final $$AppUsersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableOrderingComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$BudgetPocketsTableOrderingComposer get pocketId {
    final $$BudgetPocketsTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableOrderingComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$TransactionRecordsTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $TransactionRecordsTable> {
  $$TransactionRecordsTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get transactionId => $composableBuilder(
    column: $table.transactionId,
    builder: (column) => column,
  );

  GeneratedColumn<int> get amountCents => $composableBuilder(
    column: $table.amountCents,
    builder: (column) => column,
  );

  GeneratedColumn<String> get description => $composableBuilder(
    column: $table.description,
    builder: (column) => column,
  );

  GeneratedColumn<String> get occurredAt => $composableBuilder(
    column: $table.occurredAt,
    builder: (column) => column,
  );

  GeneratedColumnWithTypeConverter<EntryMethod, String> get entryMethod =>
      $composableBuilder(
        column: $table.entryMethod,
        builder: (column) => column,
      );

  GeneratedColumn<double> get ocrConfidence => $composableBuilder(
    column: $table.ocrConfidence,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get wasOverride => $composableBuilder(
    column: $table.wasOverride,
    builder: (column) => column,
  );

  GeneratedColumn<String> get voidedAt =>
      $composableBuilder(column: $table.voidedAt, builder: (column) => column);

  GeneratedColumnWithTypeConverter<SyncStatus, String> get syncStatus =>
      $composableBuilder(
        column: $table.syncStatus,
        builder: (column) => column,
      );

  GeneratedColumn<String> get clientUpdatedAt => $composableBuilder(
    column: $table.clientUpdatedAt,
    builder: (column) => column,
  );

  GeneratedColumn<String> get createdAt =>
      $composableBuilder(column: $table.createdAt, builder: (column) => column);

  $$AppUsersTableAnnotationComposer get userId {
    final $$AppUsersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableAnnotationComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$BudgetPocketsTableAnnotationComposer get pocketId {
    final $$BudgetPocketsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.pocketId,
      referencedTable: $db.budgetPockets,
      getReferencedColumn: (t) => t.pocketId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$BudgetPocketsTableAnnotationComposer(
            $db: $db,
            $table: $db.budgetPockets,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$TransactionRecordsTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $TransactionRecordsTable,
          TransactionRow,
          $$TransactionRecordsTableFilterComposer,
          $$TransactionRecordsTableOrderingComposer,
          $$TransactionRecordsTableAnnotationComposer,
          $$TransactionRecordsTableCreateCompanionBuilder,
          $$TransactionRecordsTableUpdateCompanionBuilder,
          (TransactionRow, $$TransactionRecordsTableReferences),
          TransactionRow,
          PrefetchHooks Function({bool userId, bool pocketId})
        > {
  $$TransactionRecordsTableTableManager(
    _$DeepPocketsDatabase db,
    $TransactionRecordsTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$TransactionRecordsTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$TransactionRecordsTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$TransactionRecordsTableAnnotationComposer(
                $db: db,
                $table: table,
              ),
          updateCompanionCallback:
              ({
                Value<String> transactionId = const Value.absent(),
                Value<String> userId = const Value.absent(),
                Value<String> pocketId = const Value.absent(),
                Value<int> amountCents = const Value.absent(),
                Value<String?> description = const Value.absent(),
                Value<String> occurredAt = const Value.absent(),
                Value<EntryMethod> entryMethod = const Value.absent(),
                Value<double?> ocrConfidence = const Value.absent(),
                Value<bool> wasOverride = const Value.absent(),
                Value<String?> voidedAt = const Value.absent(),
                Value<SyncStatus> syncStatus = const Value.absent(),
                Value<String> clientUpdatedAt = const Value.absent(),
                Value<String> createdAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => TransactionRecordsCompanion(
                transactionId: transactionId,
                userId: userId,
                pocketId: pocketId,
                amountCents: amountCents,
                description: description,
                occurredAt: occurredAt,
                entryMethod: entryMethod,
                ocrConfidence: ocrConfidence,
                wasOverride: wasOverride,
                voidedAt: voidedAt,
                syncStatus: syncStatus,
                clientUpdatedAt: clientUpdatedAt,
                createdAt: createdAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String transactionId,
                required String userId,
                required String pocketId,
                required int amountCents,
                Value<String?> description = const Value.absent(),
                required String occurredAt,
                required EntryMethod entryMethod,
                Value<double?> ocrConfidence = const Value.absent(),
                Value<bool> wasOverride = const Value.absent(),
                Value<String?> voidedAt = const Value.absent(),
                Value<SyncStatus> syncStatus = const Value.absent(),
                required String clientUpdatedAt,
                required String createdAt,
                Value<int> rowid = const Value.absent(),
              }) => TransactionRecordsCompanion.insert(
                transactionId: transactionId,
                userId: userId,
                pocketId: pocketId,
                amountCents: amountCents,
                description: description,
                occurredAt: occurredAt,
                entryMethod: entryMethod,
                ocrConfidence: ocrConfidence,
                wasOverride: wasOverride,
                voidedAt: voidedAt,
                syncStatus: syncStatus,
                clientUpdatedAt: clientUpdatedAt,
                createdAt: createdAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$TransactionRecordsTable, TransactionRow>(table),
                  $$TransactionRecordsTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({userId = false, pocketId = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (userId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.userId,
                        referencedTable: $$TransactionRecordsTableReferences
                            ._userIdTable(db),
                        referencedColumn: $$TransactionRecordsTableReferences
                            ._userIdTable(db)
                            .userId,
                      ) as T;
                    }
                    if (pocketId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.pocketId,
                        referencedTable: $$TransactionRecordsTableReferences
                            ._pocketIdTable(db),
                        referencedColumn: $$TransactionRecordsTableReferences
                            ._pocketIdTable(db)
                            .pocketId,
                      ) as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [];
              },
            );
          },
        ),
      );
}

typedef $$TransactionRecordsTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $TransactionRecordsTable,
      TransactionRow,
      $$TransactionRecordsTableFilterComposer,
      $$TransactionRecordsTableOrderingComposer,
      $$TransactionRecordsTableAnnotationComposer,
      $$TransactionRecordsTableCreateCompanionBuilder,
      $$TransactionRecordsTableUpdateCompanionBuilder,
      (TransactionRow, $$TransactionRecordsTableReferences),
      TransactionRow,
      PrefetchHooks Function({bool userId, bool pocketId})
    >;
typedef $$RetailersTableCreateCompanionBuilder = RetailersCompanion Function({
  required String retailerId,
  required String name,
  required RetailerType retailerType,
  required double latitude,
  required double longitude,
  Value<int> rowid,
});
typedef $$RetailersTableUpdateCompanionBuilder = RetailersCompanion Function({
  Value<String> retailerId,
  Value<String> name,
  Value<RetailerType> retailerType,
  Value<double> latitude,
  Value<double> longitude,
  Value<int> rowid,
});

final class $$RetailersTableReferences
    extends
        BaseReferences<_$DeepPocketsDatabase, $RetailersTable, RetailerRow> {
  $$RetailersTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static MultiTypedResultKey<$ProductPricesTable, List<ProductPriceRow>>
  _productPricesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.productPrices,
        aliasName: 'retailer__retailer_id__product_price__retailer_id',
      );

  $$ProductPricesTableProcessedTableManager get productPricesRefs {
    final manager = $$ProductPricesTableTableManager($_db, $_db.productPrices)
        .filter(
          (f) => f.retailerId.retailerId.sqlEquals(
            $_itemColumn<String>('retailer_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(_productPricesRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$PurchaseHistoriesTable, List<PurchaseHistoryRow>>
  _purchaseHistoriesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.purchaseHistories,
        aliasName: 'retailer__retailer_id__purchase_history__retailer_id',
      );

  $$PurchaseHistoriesTableProcessedTableManager get purchaseHistoriesRefs {
    final manager =
        $$PurchaseHistoriesTableTableManager(
          $_db,
          $_db.purchaseHistories,
        ).filter(
          (f) => f.retailerId.retailerId.sqlEquals(
            $_itemColumn<String>('retailer_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(
      _purchaseHistoriesRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$RetailersTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $RetailersTable> {
  $$RetailersTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get retailerId => $composableBuilder(
    column: $table.retailerId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<RetailerType, RetailerType, String>
  get retailerType => $composableBuilder(
    column: $table.retailerType,
    builder: (column) => ColumnWithTypeConverterFilters(column),
  );

  ColumnFilters<double> get latitude => $composableBuilder(
    column: $table.latitude,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<double> get longitude => $composableBuilder(
    column: $table.longitude,
    builder: (column) => ColumnFilters(column),
  );

  Expression<bool> productPricesRefs(
    Expression<bool> Function($$ProductPricesTableFilterComposer f) f,
  ) {
    final $$ProductPricesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.productPrices,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductPricesTableFilterComposer(
            $db: $db,
            $table: $db.productPrices,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> purchaseHistoriesRefs(
    Expression<bool> Function($$PurchaseHistoriesTableFilterComposer f) f,
  ) {
    final $$PurchaseHistoriesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.purchaseHistories,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$PurchaseHistoriesTableFilterComposer(
            $db: $db,
            $table: $db.purchaseHistories,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$RetailersTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $RetailersTable> {
  $$RetailersTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get retailerId => $composableBuilder(
    column: $table.retailerId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get retailerType => $composableBuilder(
    column: $table.retailerType,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<double> get latitude => $composableBuilder(
    column: $table.latitude,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<double> get longitude => $composableBuilder(
    column: $table.longitude,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$RetailersTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $RetailersTable> {
  $$RetailersTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get retailerId => $composableBuilder(
    column: $table.retailerId,
    builder: (column) => column,
  );

  GeneratedColumn<String> get name =>
      $composableBuilder(column: $table.name, builder: (column) => column);

  GeneratedColumnWithTypeConverter<RetailerType, String> get retailerType =>
      $composableBuilder(
        column: $table.retailerType,
        builder: (column) => column,
      );

  GeneratedColumn<double> get latitude =>
      $composableBuilder(column: $table.latitude, builder: (column) => column);

  GeneratedColumn<double> get longitude =>
      $composableBuilder(column: $table.longitude, builder: (column) => column);

  Expression<T> productPricesRefs<T extends Object>(
    Expression<T> Function($$ProductPricesTableAnnotationComposer a) f,
  ) {
    final $$ProductPricesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.productPrices,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductPricesTableAnnotationComposer(
            $db: $db,
            $table: $db.productPrices,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<T> purchaseHistoriesRefs<T extends Object>(
    Expression<T> Function($$PurchaseHistoriesTableAnnotationComposer a) f,
  ) {
    final $$PurchaseHistoriesTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.retailerId,
          referencedTable: $db.purchaseHistories,
          getReferencedColumn: (t) => t.retailerId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$PurchaseHistoriesTableAnnotationComposer(
                $db: $db,
                $table: $db.purchaseHistories,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return f(composer);
  }
}

class $$RetailersTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $RetailersTable,
          RetailerRow,
          $$RetailersTableFilterComposer,
          $$RetailersTableOrderingComposer,
          $$RetailersTableAnnotationComposer,
          $$RetailersTableCreateCompanionBuilder,
          $$RetailersTableUpdateCompanionBuilder,
          (RetailerRow, $$RetailersTableReferences),
          RetailerRow,
          PrefetchHooks Function({
            bool productPricesRefs,
            bool purchaseHistoriesRefs,
          })
        > {
  $$RetailersTableTableManager(_$DeepPocketsDatabase db, $RetailersTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$RetailersTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$RetailersTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$RetailersTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> retailerId = const Value.absent(),
                Value<String> name = const Value.absent(),
                Value<RetailerType> retailerType = const Value.absent(),
                Value<double> latitude = const Value.absent(),
                Value<double> longitude = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => RetailersCompanion(
                retailerId: retailerId,
                name: name,
                retailerType: retailerType,
                latitude: latitude,
                longitude: longitude,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String retailerId,
                required String name,
                required RetailerType retailerType,
                required double latitude,
                required double longitude,
                Value<int> rowid = const Value.absent(),
              }) => RetailersCompanion.insert(
                retailerId: retailerId,
                name: name,
                retailerType: retailerType,
                latitude: latitude,
                longitude: longitude,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$RetailersTable, RetailerRow>(table),
                  $$RetailersTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback:
              ({productPricesRefs = false, purchaseHistoriesRefs = false}) {
                return PrefetchHooks(
                  db: db,
                  explicitlyWatchedTables: [
                    if (productPricesRefs) db.productPrices,
                    if (purchaseHistoriesRefs) db.purchaseHistories,
                  ],
                  addJoins: null,
                  getPrefetchedDataCallback: (items) async {
                    return [
                      if (productPricesRefs)
                        await $_getPrefetchedData<
                          RetailerRow,
                          $RetailersTable,
                          ProductPriceRow
                        >(
                          currentTable: table,
                          referencedTable: $$RetailersTableReferences
                              ._productPricesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$RetailersTableReferences(
                                db,
                                table,
                                p0,
                              ).productPricesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.retailerId == item.retailerId,
                              ),
                          typedResults: items,
                        ),
                      if (purchaseHistoriesRefs)
                        await $_getPrefetchedData<
                          RetailerRow,
                          $RetailersTable,
                          PurchaseHistoryRow
                        >(
                          currentTable: table,
                          referencedTable: $$RetailersTableReferences
                              ._purchaseHistoriesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$RetailersTableReferences(
                                db,
                                table,
                                p0,
                              ).purchaseHistoriesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.retailerId == item.retailerId,
                              ),
                          typedResults: items,
                        ),
                    ];
                  },
                );
              },
        ),
      );
}

typedef $$RetailersTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $RetailersTable,
      RetailerRow,
      $$RetailersTableFilterComposer,
      $$RetailersTableOrderingComposer,
      $$RetailersTableAnnotationComposer,
      $$RetailersTableCreateCompanionBuilder,
      $$RetailersTableUpdateCompanionBuilder,
      (RetailerRow, $$RetailersTableReferences),
      RetailerRow,
      PrefetchHooks Function({
        bool productPricesRefs,
        bool purchaseHistoriesRefs,
      })
    >;
typedef $$ProductsTableCreateCompanionBuilder = ProductsCompanion Function({
  required String productId,
  required String name,
  Value<String?> brand,
  Value<String?> category,
  Value<double?> packSize,
  Value<PackUnit?> packUnit,
  Value<String?> colour,
  Value<String?> sizeLabel,
  required String searchText,
  required String createdAt,
  Value<int> rowid,
});
typedef $$ProductsTableUpdateCompanionBuilder = ProductsCompanion Function({
  Value<String> productId,
  Value<String> name,
  Value<String?> brand,
  Value<String?> category,
  Value<double?> packSize,
  Value<PackUnit?> packUnit,
  Value<String?> colour,
  Value<String?> sizeLabel,
  Value<String> searchText,
  Value<String> createdAt,
  Value<int> rowid,
});

final class $$ProductsTableReferences
    extends BaseReferences<_$DeepPocketsDatabase, $ProductsTable, ProductRow> {
  $$ProductsTableReferences(super.$_db, super.$_table, super.$_typedResult);

  static MultiTypedResultKey<$ProductPricesTable, List<ProductPriceRow>>
  _productPricesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.productPrices,
        aliasName: 'product__product_id__product_price__product_id',
      );

  $$ProductPricesTableProcessedTableManager get productPricesRefs {
    final manager = $$ProductPricesTableTableManager($_db, $_db.productPrices)
        .filter(
          (f) => f.productId.productId.sqlEquals(
            $_itemColumn<String>('product_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(_productPricesRefsTable($_db));
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }

  static MultiTypedResultKey<$PurchaseHistoriesTable, List<PurchaseHistoryRow>>
  _purchaseHistoriesRefsTable(_$DeepPocketsDatabase db) =>
      MultiTypedResultKey.fromTable(
        db.purchaseHistories,
        aliasName: 'product__product_id__purchase_history__product_id',
      );

  $$PurchaseHistoriesTableProcessedTableManager get purchaseHistoriesRefs {
    final manager =
        $$PurchaseHistoriesTableTableManager(
          $_db,
          $_db.purchaseHistories,
        ).filter(
          (f) => f.productId.productId.sqlEquals(
            $_itemColumn<String>('product_id')!,
          ),
        );

    final cache = $_typedResult.readTableOrNull(
      _purchaseHistoriesRefsTable($_db),
    );
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: cache),
    );
  }
}

class $$ProductsTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $ProductsTable> {
  $$ProductsTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get productId => $composableBuilder(
    column: $table.productId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get brand => $composableBuilder(
    column: $table.brand,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get category => $composableBuilder(
    column: $table.category,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<double> get packSize => $composableBuilder(
    column: $table.packSize,
    builder: (column) => ColumnFilters(column),
  );

  ColumnWithTypeConverterFilters<PackUnit?, PackUnit, String> get packUnit =>
      $composableBuilder(
        column: $table.packUnit,
        builder: (column) => ColumnWithTypeConverterFilters(column),
      );

  ColumnFilters<String> get colour => $composableBuilder(
    column: $table.colour,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get sizeLabel => $composableBuilder(
    column: $table.sizeLabel,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get searchText => $composableBuilder(
    column: $table.searchText,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnFilters(column),
  );

  Expression<bool> productPricesRefs(
    Expression<bool> Function($$ProductPricesTableFilterComposer f) f,
  ) {
    final $$ProductPricesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.productPrices,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductPricesTableFilterComposer(
            $db: $db,
            $table: $db.productPrices,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<bool> purchaseHistoriesRefs(
    Expression<bool> Function($$PurchaseHistoriesTableFilterComposer f) f,
  ) {
    final $$PurchaseHistoriesTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.purchaseHistories,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$PurchaseHistoriesTableFilterComposer(
            $db: $db,
            $table: $db.purchaseHistories,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }
}

class $$ProductsTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $ProductsTable> {
  $$ProductsTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get productId => $composableBuilder(
    column: $table.productId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get name => $composableBuilder(
    column: $table.name,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get brand => $composableBuilder(
    column: $table.brand,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get category => $composableBuilder(
    column: $table.category,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<double> get packSize => $composableBuilder(
    column: $table.packSize,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get packUnit => $composableBuilder(
    column: $table.packUnit,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get colour => $composableBuilder(
    column: $table.colour,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get sizeLabel => $composableBuilder(
    column: $table.sizeLabel,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get searchText => $composableBuilder(
    column: $table.searchText,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get createdAt => $composableBuilder(
    column: $table.createdAt,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$ProductsTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $ProductsTable> {
  $$ProductsTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get productId =>
      $composableBuilder(column: $table.productId, builder: (column) => column);

  GeneratedColumn<String> get name =>
      $composableBuilder(column: $table.name, builder: (column) => column);

  GeneratedColumn<String> get brand =>
      $composableBuilder(column: $table.brand, builder: (column) => column);

  GeneratedColumn<String> get category =>
      $composableBuilder(column: $table.category, builder: (column) => column);

  GeneratedColumn<double> get packSize =>
      $composableBuilder(column: $table.packSize, builder: (column) => column);

  GeneratedColumnWithTypeConverter<PackUnit?, String> get packUnit =>
      $composableBuilder(column: $table.packUnit, builder: (column) => column);

  GeneratedColumn<String> get colour =>
      $composableBuilder(column: $table.colour, builder: (column) => column);

  GeneratedColumn<String> get sizeLabel =>
      $composableBuilder(column: $table.sizeLabel, builder: (column) => column);

  GeneratedColumn<String> get searchText => $composableBuilder(
    column: $table.searchText,
    builder: (column) => column,
  );

  GeneratedColumn<String> get createdAt =>
      $composableBuilder(column: $table.createdAt, builder: (column) => column);

  Expression<T> productPricesRefs<T extends Object>(
    Expression<T> Function($$ProductPricesTableAnnotationComposer a) f,
  ) {
    final $$ProductPricesTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.productPrices,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductPricesTableAnnotationComposer(
            $db: $db,
            $table: $db.productPrices,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return f(composer);
  }

  Expression<T> purchaseHistoriesRefs<T extends Object>(
    Expression<T> Function($$PurchaseHistoriesTableAnnotationComposer a) f,
  ) {
    final $$PurchaseHistoriesTableAnnotationComposer composer =
        $composerBuilder(
          composer: this,
          getCurrentColumn: (t) => t.productId,
          referencedTable: $db.purchaseHistories,
          getReferencedColumn: (t) => t.productId,
          builder:
              (
                joinBuilder, {
                $addJoinBuilderToRootComposer,
                $removeJoinBuilderFromRootComposer,
              }) => $$PurchaseHistoriesTableAnnotationComposer(
                $db: $db,
                $table: $db.purchaseHistories,
                $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
                joinBuilder: joinBuilder,
                $removeJoinBuilderFromRootComposer:
                    $removeJoinBuilderFromRootComposer,
              ),
        );
    return f(composer);
  }
}

class $$ProductsTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $ProductsTable,
          ProductRow,
          $$ProductsTableFilterComposer,
          $$ProductsTableOrderingComposer,
          $$ProductsTableAnnotationComposer,
          $$ProductsTableCreateCompanionBuilder,
          $$ProductsTableUpdateCompanionBuilder,
          (ProductRow, $$ProductsTableReferences),
          ProductRow,
          PrefetchHooks Function({
            bool productPricesRefs,
            bool purchaseHistoriesRefs,
          })
        > {
  $$ProductsTableTableManager(_$DeepPocketsDatabase db, $ProductsTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$ProductsTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$ProductsTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$ProductsTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> productId = const Value.absent(),
                Value<String> name = const Value.absent(),
                Value<String?> brand = const Value.absent(),
                Value<String?> category = const Value.absent(),
                Value<double?> packSize = const Value.absent(),
                Value<PackUnit?> packUnit = const Value.absent(),
                Value<String?> colour = const Value.absent(),
                Value<String?> sizeLabel = const Value.absent(),
                Value<String> searchText = const Value.absent(),
                Value<String> createdAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ProductsCompanion(
                productId: productId,
                name: name,
                brand: brand,
                category: category,
                packSize: packSize,
                packUnit: packUnit,
                colour: colour,
                sizeLabel: sizeLabel,
                searchText: searchText,
                createdAt: createdAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String productId,
                required String name,
                Value<String?> brand = const Value.absent(),
                Value<String?> category = const Value.absent(),
                Value<double?> packSize = const Value.absent(),
                Value<PackUnit?> packUnit = const Value.absent(),
                Value<String?> colour = const Value.absent(),
                Value<String?> sizeLabel = const Value.absent(),
                required String searchText,
                required String createdAt,
                Value<int> rowid = const Value.absent(),
              }) => ProductsCompanion.insert(
                productId: productId,
                name: name,
                brand: brand,
                category: category,
                packSize: packSize,
                packUnit: packUnit,
                colour: colour,
                sizeLabel: sizeLabel,
                searchText: searchText,
                createdAt: createdAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$ProductsTable, ProductRow>(table),
                  $$ProductsTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback:
              ({productPricesRefs = false, purchaseHistoriesRefs = false}) {
                return PrefetchHooks(
                  db: db,
                  explicitlyWatchedTables: [
                    if (productPricesRefs) db.productPrices,
                    if (purchaseHistoriesRefs) db.purchaseHistories,
                  ],
                  addJoins: null,
                  getPrefetchedDataCallback: (items) async {
                    return [
                      if (productPricesRefs)
                        await $_getPrefetchedData<
                          ProductRow,
                          $ProductsTable,
                          ProductPriceRow
                        >(
                          currentTable: table,
                          referencedTable: $$ProductsTableReferences
                              ._productPricesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$ProductsTableReferences(
                                db,
                                table,
                                p0,
                              ).productPricesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.productId == item.productId,
                              ),
                          typedResults: items,
                        ),
                      if (purchaseHistoriesRefs)
                        await $_getPrefetchedData<
                          ProductRow,
                          $ProductsTable,
                          PurchaseHistoryRow
                        >(
                          currentTable: table,
                          referencedTable: $$ProductsTableReferences
                              ._purchaseHistoriesRefsTable(db),
                          managerFromTypedResult: (p0) =>
                              $$ProductsTableReferences(
                                db,
                                table,
                                p0,
                              ).purchaseHistoriesRefs,
                          referencedItemsForCurrentItem:
                              (item, referencedItems) => referencedItems.where(
                                (e) => e.productId == item.productId,
                              ),
                          typedResults: items,
                        ),
                    ];
                  },
                );
              },
        ),
      );
}

typedef $$ProductsTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $ProductsTable,
      ProductRow,
      $$ProductsTableFilterComposer,
      $$ProductsTableOrderingComposer,
      $$ProductsTableAnnotationComposer,
      $$ProductsTableCreateCompanionBuilder,
      $$ProductsTableUpdateCompanionBuilder,
      (ProductRow, $$ProductsTableReferences),
      ProductRow,
      PrefetchHooks Function({
        bool productPricesRefs,
        bool purchaseHistoriesRefs,
      })
    >;
typedef $$ProductPricesTableCreateCompanionBuilder =
    ProductPricesCompanion Function({
      required String priceId,
      required String productId,
      required String retailerId,
      required int priceCents,
      Value<int?> unitPriceTenThousandths,
      Value<int> shippingCostCents,
      Value<bool> inStock,
      Value<bool> isSponsored,
      required String scrapedAt,
      Value<int> rowid,
    });
typedef $$ProductPricesTableUpdateCompanionBuilder =
    ProductPricesCompanion Function({
      Value<String> priceId,
      Value<String> productId,
      Value<String> retailerId,
      Value<int> priceCents,
      Value<int?> unitPriceTenThousandths,
      Value<int> shippingCostCents,
      Value<bool> inStock,
      Value<bool> isSponsored,
      Value<String> scrapedAt,
      Value<int> rowid,
    });

final class $$ProductPricesTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $ProductPricesTable,
          ProductPriceRow
        > {
  $$ProductPricesTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $ProductsTable _productIdTable(_$DeepPocketsDatabase db) =>
      db.products.createAlias('product_price__product_id__product__product_id');

  $$ProductsTableProcessedTableManager get productId {
    final $_column = $_itemColumn<String>('product_id')!;

    final manager = $$ProductsTableTableManager(
      $_db,
      $_db.products,
    ).filter((f) => f.productId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_productIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $RetailersTable _retailerIdTable(_$DeepPocketsDatabase db) => db
      .retailers
      .createAlias('product_price__retailer_id__retailer__retailer_id');

  $$RetailersTableProcessedTableManager get retailerId {
    final $_column = $_itemColumn<String>('retailer_id')!;

    final manager = $$RetailersTableTableManager(
      $_db,
      $_db.retailers,
    ).filter((f) => f.retailerId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_retailerIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$ProductPricesTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $ProductPricesTable> {
  $$ProductPricesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get priceId => $composableBuilder(
    column: $table.priceId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get priceCents => $composableBuilder(
    column: $table.priceCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get unitPriceTenThousandths => $composableBuilder(
    column: $table.unitPriceTenThousandths,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get shippingCostCents => $composableBuilder(
    column: $table.shippingCostCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get inStock => $composableBuilder(
    column: $table.inStock,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get isSponsored => $composableBuilder(
    column: $table.isSponsored,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get scrapedAt => $composableBuilder(
    column: $table.scrapedAt,
    builder: (column) => ColumnFilters(column),
  );

  $$ProductsTableFilterComposer get productId {
    final $$ProductsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.products,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductsTableFilterComposer(
            $db: $db,
            $table: $db.products,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$RetailersTableFilterComposer get retailerId {
    final $$RetailersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.retailers,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$RetailersTableFilterComposer(
            $db: $db,
            $table: $db.retailers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$ProductPricesTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $ProductPricesTable> {
  $$ProductPricesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get priceId => $composableBuilder(
    column: $table.priceId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get priceCents => $composableBuilder(
    column: $table.priceCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get unitPriceTenThousandths => $composableBuilder(
    column: $table.unitPriceTenThousandths,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get shippingCostCents => $composableBuilder(
    column: $table.shippingCostCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get inStock => $composableBuilder(
    column: $table.inStock,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get isSponsored => $composableBuilder(
    column: $table.isSponsored,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get scrapedAt => $composableBuilder(
    column: $table.scrapedAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$ProductsTableOrderingComposer get productId {
    final $$ProductsTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.products,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductsTableOrderingComposer(
            $db: $db,
            $table: $db.products,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$RetailersTableOrderingComposer get retailerId {
    final $$RetailersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.retailers,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$RetailersTableOrderingComposer(
            $db: $db,
            $table: $db.retailers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$ProductPricesTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $ProductPricesTable> {
  $$ProductPricesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get priceId =>
      $composableBuilder(column: $table.priceId, builder: (column) => column);

  GeneratedColumn<int> get priceCents => $composableBuilder(
    column: $table.priceCents,
    builder: (column) => column,
  );

  GeneratedColumn<int> get unitPriceTenThousandths => $composableBuilder(
    column: $table.unitPriceTenThousandths,
    builder: (column) => column,
  );

  GeneratedColumn<int> get shippingCostCents => $composableBuilder(
    column: $table.shippingCostCents,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get inStock =>
      $composableBuilder(column: $table.inStock, builder: (column) => column);

  GeneratedColumn<bool> get isSponsored => $composableBuilder(
    column: $table.isSponsored,
    builder: (column) => column,
  );

  GeneratedColumn<String> get scrapedAt =>
      $composableBuilder(column: $table.scrapedAt, builder: (column) => column);

  $$ProductsTableAnnotationComposer get productId {
    final $$ProductsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.products,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductsTableAnnotationComposer(
            $db: $db,
            $table: $db.products,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$RetailersTableAnnotationComposer get retailerId {
    final $$RetailersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.retailers,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$RetailersTableAnnotationComposer(
            $db: $db,
            $table: $db.retailers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$ProductPricesTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $ProductPricesTable,
          ProductPriceRow,
          $$ProductPricesTableFilterComposer,
          $$ProductPricesTableOrderingComposer,
          $$ProductPricesTableAnnotationComposer,
          $$ProductPricesTableCreateCompanionBuilder,
          $$ProductPricesTableUpdateCompanionBuilder,
          (ProductPriceRow, $$ProductPricesTableReferences),
          ProductPriceRow,
          PrefetchHooks Function({bool productId, bool retailerId})
        > {
  $$ProductPricesTableTableManager(
    _$DeepPocketsDatabase db,
    $ProductPricesTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$ProductPricesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$ProductPricesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$ProductPricesTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> priceId = const Value.absent(),
                Value<String> productId = const Value.absent(),
                Value<String> retailerId = const Value.absent(),
                Value<int> priceCents = const Value.absent(),
                Value<int?> unitPriceTenThousandths = const Value.absent(),
                Value<int> shippingCostCents = const Value.absent(),
                Value<bool> inStock = const Value.absent(),
                Value<bool> isSponsored = const Value.absent(),
                Value<String> scrapedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ProductPricesCompanion(
                priceId: priceId,
                productId: productId,
                retailerId: retailerId,
                priceCents: priceCents,
                unitPriceTenThousandths: unitPriceTenThousandths,
                shippingCostCents: shippingCostCents,
                inStock: inStock,
                isSponsored: isSponsored,
                scrapedAt: scrapedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String priceId,
                required String productId,
                required String retailerId,
                required int priceCents,
                Value<int?> unitPriceTenThousandths = const Value.absent(),
                Value<int> shippingCostCents = const Value.absent(),
                Value<bool> inStock = const Value.absent(),
                Value<bool> isSponsored = const Value.absent(),
                required String scrapedAt,
                Value<int> rowid = const Value.absent(),
              }) => ProductPricesCompanion.insert(
                priceId: priceId,
                productId: productId,
                retailerId: retailerId,
                priceCents: priceCents,
                unitPriceTenThousandths: unitPriceTenThousandths,
                shippingCostCents: shippingCostCents,
                inStock: inStock,
                isSponsored: isSponsored,
                scrapedAt: scrapedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$ProductPricesTable, ProductPriceRow>(table),
                  $$ProductPricesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: ({productId = false, retailerId = false}) {
            return PrefetchHooks(
              db: db,
              explicitlyWatchedTables: [],
              addJoins:
                  <
                    T extends TableManagerState<
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic,
                      dynamic
                    >
                  >(state) {
                    if (productId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.productId,
                        referencedTable: $$ProductPricesTableReferences
                            ._productIdTable(db),
                        referencedColumn: $$ProductPricesTableReferences
                            ._productIdTable(db)
                            .productId,
                      ) as T;
                    }
                    if (retailerId) {
                      state = state.withJoin(
                        currentTable: table,
                        currentColumn: table.retailerId,
                        referencedTable: $$ProductPricesTableReferences
                            ._retailerIdTable(db),
                        referencedColumn: $$ProductPricesTableReferences
                            ._retailerIdTable(db)
                            .retailerId,
                      ) as T;
                    }

                    return state;
                  },
              getPrefetchedDataCallback: (items) async {
                return [];
              },
            );
          },
        ),
      );
}

typedef $$ProductPricesTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $ProductPricesTable,
      ProductPriceRow,
      $$ProductPricesTableFilterComposer,
      $$ProductPricesTableOrderingComposer,
      $$ProductPricesTableAnnotationComposer,
      $$ProductPricesTableCreateCompanionBuilder,
      $$ProductPricesTableUpdateCompanionBuilder,
      (ProductPriceRow, $$ProductPricesTableReferences),
      ProductPriceRow,
      PrefetchHooks Function({bool productId, bool retailerId})
    >;
typedef $$PurchaseHistoriesTableCreateCompanionBuilder =
    PurchaseHistoriesCompanion Function({
      required String purchaseId,
      required String userId,
      Value<String?> productId,
      Value<String?> retailerId,
      required String productName,
      Value<String?> category,
      required int pricePaidCents,
      Value<int?> unitPricePaidTenThousandths,
      required String purchasedAt,
      Value<int> rowid,
    });
typedef $$PurchaseHistoriesTableUpdateCompanionBuilder =
    PurchaseHistoriesCompanion Function({
      Value<String> purchaseId,
      Value<String> userId,
      Value<String?> productId,
      Value<String?> retailerId,
      Value<String> productName,
      Value<String?> category,
      Value<int> pricePaidCents,
      Value<int?> unitPricePaidTenThousandths,
      Value<String> purchasedAt,
      Value<int> rowid,
    });

final class $$PurchaseHistoriesTableReferences
    extends
        BaseReferences<
          _$DeepPocketsDatabase,
          $PurchaseHistoriesTable,
          PurchaseHistoryRow
        > {
  $$PurchaseHistoriesTableReferences(
    super.$_db,
    super.$_table,
    super.$_typedResult,
  );

  static $AppUsersTable _userIdTable(_$DeepPocketsDatabase db) =>
      db.appUsers.createAlias('purchase_history__user_id__app_user__user_id');

  $$AppUsersTableProcessedTableManager get userId {
    final $_column = $_itemColumn<String>('user_id')!;

    final manager = $$AppUsersTableTableManager(
      $_db,
      $_db.appUsers,
    ).filter((f) => f.userId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_userIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $ProductsTable _productIdTable(_$DeepPocketsDatabase db) => db.products
      .createAlias('purchase_history__product_id__product__product_id');

  $$ProductsTableProcessedTableManager? get productId {
    final $_column = $_itemColumn<String>('product_id');
    if ($_column == null) return null;
    final manager = $$ProductsTableTableManager(
      $_db,
      $_db.products,
    ).filter((f) => f.productId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_productIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }

  static $RetailersTable _retailerIdTable(_$DeepPocketsDatabase db) => db
      .retailers
      .createAlias('purchase_history__retailer_id__retailer__retailer_id');

  $$RetailersTableProcessedTableManager? get retailerId {
    final $_column = $_itemColumn<String>('retailer_id');
    if ($_column == null) return null;
    final manager = $$RetailersTableTableManager(
      $_db,
      $_db.retailers,
    ).filter((f) => f.retailerId.sqlEquals($_column));
    final item = $_typedResult.readTableOrNull(_retailerIdTable($_db));
    if (item == null) return manager;
    return ProcessedTableManager(
      manager.$state.copyWith(prefetchedData: [item]),
    );
  }
}

class $$PurchaseHistoriesTableFilterComposer
    extends Composer<_$DeepPocketsDatabase, $PurchaseHistoriesTable> {
  $$PurchaseHistoriesTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get purchaseId => $composableBuilder(
    column: $table.purchaseId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get productName => $composableBuilder(
    column: $table.productName,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get category => $composableBuilder(
    column: $table.category,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get pricePaidCents => $composableBuilder(
    column: $table.pricePaidCents,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get unitPricePaidTenThousandths => $composableBuilder(
    column: $table.unitPricePaidTenThousandths,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get purchasedAt => $composableBuilder(
    column: $table.purchasedAt,
    builder: (column) => ColumnFilters(column),
  );

  $$AppUsersTableFilterComposer get userId {
    final $$AppUsersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableFilterComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$ProductsTableFilterComposer get productId {
    final $$ProductsTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.products,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductsTableFilterComposer(
            $db: $db,
            $table: $db.products,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$RetailersTableFilterComposer get retailerId {
    final $$RetailersTableFilterComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.retailers,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$RetailersTableFilterComposer(
            $db: $db,
            $table: $db.retailers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$PurchaseHistoriesTableOrderingComposer
    extends Composer<_$DeepPocketsDatabase, $PurchaseHistoriesTable> {
  $$PurchaseHistoriesTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get purchaseId => $composableBuilder(
    column: $table.purchaseId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get productName => $composableBuilder(
    column: $table.productName,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get category => $composableBuilder(
    column: $table.category,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get pricePaidCents => $composableBuilder(
    column: $table.pricePaidCents,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get unitPricePaidTenThousandths => $composableBuilder(
    column: $table.unitPricePaidTenThousandths,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get purchasedAt => $composableBuilder(
    column: $table.purchasedAt,
    builder: (column) => ColumnOrderings(column),
  );

  $$AppUsersTableOrderingComposer get userId {
    final $$AppUsersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableOrderingComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$ProductsTableOrderingComposer get productId {
    final $$ProductsTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.products,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductsTableOrderingComposer(
            $db: $db,
            $table: $db.products,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$RetailersTableOrderingComposer get retailerId {
    final $$RetailersTableOrderingComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.retailers,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$RetailersTableOrderingComposer(
            $db: $db,
            $table: $db.retailers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$PurchaseHistoriesTableAnnotationComposer
    extends Composer<_$DeepPocketsDatabase, $PurchaseHistoriesTable> {
  $$PurchaseHistoriesTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get purchaseId => $composableBuilder(
    column: $table.purchaseId,
    builder: (column) => column,
  );

  GeneratedColumn<String> get productName => $composableBuilder(
    column: $table.productName,
    builder: (column) => column,
  );

  GeneratedColumn<String> get category =>
      $composableBuilder(column: $table.category, builder: (column) => column);

  GeneratedColumn<int> get pricePaidCents => $composableBuilder(
    column: $table.pricePaidCents,
    builder: (column) => column,
  );

  GeneratedColumn<int> get unitPricePaidTenThousandths => $composableBuilder(
    column: $table.unitPricePaidTenThousandths,
    builder: (column) => column,
  );

  GeneratedColumn<String> get purchasedAt => $composableBuilder(
    column: $table.purchasedAt,
    builder: (column) => column,
  );

  $$AppUsersTableAnnotationComposer get userId {
    final $$AppUsersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.userId,
      referencedTable: $db.appUsers,
      getReferencedColumn: (t) => t.userId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$AppUsersTableAnnotationComposer(
            $db: $db,
            $table: $db.appUsers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$ProductsTableAnnotationComposer get productId {
    final $$ProductsTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.productId,
      referencedTable: $db.products,
      getReferencedColumn: (t) => t.productId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$ProductsTableAnnotationComposer(
            $db: $db,
            $table: $db.products,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }

  $$RetailersTableAnnotationComposer get retailerId {
    final $$RetailersTableAnnotationComposer composer = $composerBuilder(
      composer: this,
      getCurrentColumn: (t) => t.retailerId,
      referencedTable: $db.retailers,
      getReferencedColumn: (t) => t.retailerId,
      builder:
          (
            joinBuilder, {
            $addJoinBuilderToRootComposer,
            $removeJoinBuilderFromRootComposer,
          }) => $$RetailersTableAnnotationComposer(
            $db: $db,
            $table: $db.retailers,
            $addJoinBuilderToRootComposer: $addJoinBuilderToRootComposer,
            joinBuilder: joinBuilder,
            $removeJoinBuilderFromRootComposer:
                $removeJoinBuilderFromRootComposer,
          ),
    );
    return composer;
  }
}

class $$PurchaseHistoriesTableTableManager
    extends
        RootTableManager<
          _$DeepPocketsDatabase,
          $PurchaseHistoriesTable,
          PurchaseHistoryRow,
          $$PurchaseHistoriesTableFilterComposer,
          $$PurchaseHistoriesTableOrderingComposer,
          $$PurchaseHistoriesTableAnnotationComposer,
          $$PurchaseHistoriesTableCreateCompanionBuilder,
          $$PurchaseHistoriesTableUpdateCompanionBuilder,
          (PurchaseHistoryRow, $$PurchaseHistoriesTableReferences),
          PurchaseHistoryRow,
          PrefetchHooks Function({bool userId, bool productId, bool retailerId})
        > {
  $$PurchaseHistoriesTableTableManager(
    _$DeepPocketsDatabase db,
    $PurchaseHistoriesTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$PurchaseHistoriesTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$PurchaseHistoriesTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$PurchaseHistoriesTableAnnotationComposer(
                $db: db,
                $table: table,
              ),
          updateCompanionCallback:
              ({
                Value<String> purchaseId = const Value.absent(),
                Value<String> userId = const Value.absent(),
                Value<String?> productId = const Value.absent(),
                Value<String?> retailerId = const Value.absent(),
                Value<String> productName = const Value.absent(),
                Value<String?> category = const Value.absent(),
                Value<int> pricePaidCents = const Value.absent(),
                Value<int?> unitPricePaidTenThousandths = const Value.absent(),
                Value<String> purchasedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => PurchaseHistoriesCompanion(
                purchaseId: purchaseId,
                userId: userId,
                productId: productId,
                retailerId: retailerId,
                productName: productName,
                category: category,
                pricePaidCents: pricePaidCents,
                unitPricePaidTenThousandths: unitPricePaidTenThousandths,
                purchasedAt: purchasedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String purchaseId,
                required String userId,
                Value<String?> productId = const Value.absent(),
                Value<String?> retailerId = const Value.absent(),
                required String productName,
                Value<String?> category = const Value.absent(),
                required int pricePaidCents,
                Value<int?> unitPricePaidTenThousandths = const Value.absent(),
                required String purchasedAt,
                Value<int> rowid = const Value.absent(),
              }) => PurchaseHistoriesCompanion.insert(
                purchaseId: purchaseId,
                userId: userId,
                productId: productId,
                retailerId: retailerId,
                productName: productName,
                category: category,
                pricePaidCents: pricePaidCents,
                unitPricePaidTenThousandths: unitPricePaidTenThousandths,
                purchasedAt: purchasedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$PurchaseHistoriesTable, PurchaseHistoryRow>(
                    table,
                  ),
                  $$PurchaseHistoriesTableReferences(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback:
              ({userId = false, productId = false, retailerId = false}) {
                return PrefetchHooks(
                  db: db,
                  explicitlyWatchedTables: [],
                  addJoins:
                      <
                        T extends TableManagerState<
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic,
                          dynamic
                        >
                      >(state) {
                        if (userId) {
                          state = state.withJoin(
                            currentTable: table,
                            currentColumn: table.userId,
                            referencedTable: $$PurchaseHistoriesTableReferences
                                ._userIdTable(db),
                            referencedColumn: $$PurchaseHistoriesTableReferences
                                ._userIdTable(db)
                                .userId,
                          ) as T;
                        }
                        if (productId) {
                          state = state.withJoin(
                            currentTable: table,
                            currentColumn: table.productId,
                            referencedTable: $$PurchaseHistoriesTableReferences
                                ._productIdTable(db),
                            referencedColumn: $$PurchaseHistoriesTableReferences
                                ._productIdTable(db)
                                .productId,
                          ) as T;
                        }
                        if (retailerId) {
                          state = state.withJoin(
                            currentTable: table,
                            currentColumn: table.retailerId,
                            referencedTable: $$PurchaseHistoriesTableReferences
                                ._retailerIdTable(db),
                            referencedColumn: $$PurchaseHistoriesTableReferences
                                ._retailerIdTable(db)
                                .retailerId,
                          ) as T;
                        }

                        return state;
                      },
                  getPrefetchedDataCallback: (items) async {
                    return [];
                  },
                );
              },
        ),
      );
}

typedef $$PurchaseHistoriesTableProcessedTableManager =
    ProcessedTableManager<
      _$DeepPocketsDatabase,
      $PurchaseHistoriesTable,
      PurchaseHistoryRow,
      $$PurchaseHistoriesTableFilterComposer,
      $$PurchaseHistoriesTableOrderingComposer,
      $$PurchaseHistoriesTableAnnotationComposer,
      $$PurchaseHistoriesTableCreateCompanionBuilder,
      $$PurchaseHistoriesTableUpdateCompanionBuilder,
      (PurchaseHistoryRow, $$PurchaseHistoriesTableReferences),
      PurchaseHistoryRow,
      PrefetchHooks Function({bool userId, bool productId, bool retailerId})
    >;

class $DeepPocketsDatabaseManager {
  final _$DeepPocketsDatabase _db;
  $DeepPocketsDatabaseManager(this._db);
  $$AppUsersTableTableManager get appUsers =>
      $$AppUsersTableTableManager(_db, _db.appUsers);
  $$AllowancesTableTableManager get allowances =>
      $$AllowancesTableTableManager(_db, _db.allowances);
  $$UserPreferencesTableTableManager get userPreferences =>
      $$UserPreferencesTableTableManager(_db, _db.userPreferences);
  $$SavingsGoalsTableTableManager get savingsGoals =>
      $$SavingsGoalsTableTableManager(_db, _db.savingsGoals);
  $$PocketCatalogueEntriesTableTableManager get pocketCatalogueEntries =>
      $$PocketCatalogueEntriesTableTableManager(
        _db,
        _db.pocketCatalogueEntries,
      );
  $$UserPocketTemplatesTableTableManager get userPocketTemplates =>
      $$UserPocketTemplatesTableTableManager(_db, _db.userPocketTemplates);
  $$BudgetPocketsTableTableManager get budgetPockets =>
      $$BudgetPocketsTableTableManager(_db, _db.budgetPockets);
  $$PocketRolloversTableTableManager get pocketRollovers =>
      $$PocketRolloversTableTableManager(_db, _db.pocketRollovers);
  $$TransactionRecordsTableTableManager get transactionRecords =>
      $$TransactionRecordsTableTableManager(_db, _db.transactionRecords);
  $$RetailersTableTableManager get retailers =>
      $$RetailersTableTableManager(_db, _db.retailers);
  $$ProductsTableTableManager get products =>
      $$ProductsTableTableManager(_db, _db.products);
  $$ProductPricesTableTableManager get productPrices =>
      $$ProductPricesTableTableManager(_db, _db.productPrices);
  $$PurchaseHistoriesTableTableManager get purchaseHistories =>
      $$PurchaseHistoriesTableTableManager(_db, _db.purchaseHistories);
}
