import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/domain/models/pocket.dart';

/// Builders for test data.
///
/// Every test that needs a pocket builds one here rather than writing the
/// constructor out, so a change to [Pocket] touches one file and so a test
/// reads as the thing it is checking rather than as a wall of fields.
class PocketBuilder {
  String? _pocketId;
  String _templateId;
  String _name;
  bool _isEssential = false;
  int _colourIndex = 0;
  int _displayOrder = 0;
  RolloverPolicy _policy = RolloverPolicy.carryOver;
  Money _allocated = Money.zero;
  Money _carriedIn = Money.zero;
  Money _spent = Money.zero;

  PocketBuilder._(this._templateId, this._name);

  /// A pocket with nothing set. Give it numbers with the methods below.
  factory PocketBuilder.named(String name, {String? templateId}) =>
      PocketBuilder._(templateId ?? 'tpl-${name.toLowerCase()}', name);

  PocketBuilder id(String value) => this.._pocketId = value;

  PocketBuilder template(String value) => this.._templateId = value;

  PocketBuilder essential([bool value = true]) => this.._isEssential = value;

  PocketBuilder colour(int index) => this.._colourIndex = index;

  PocketBuilder order(int value) => this.._displayOrder = value;

  PocketBuilder policy(RolloverPolicy value) => this.._policy = value;

  PocketBuilder allocated(Money value) => this.._allocated = value;

  PocketBuilder carriedIn(Money value) => this.._carriedIn = value;

  PocketBuilder spent(Money value) => this.._spent = value;

  /// Allocates whole rand — the unit the allocation steppers work in.
  PocketBuilder allocatedRands(int rands) =>
      this.._allocated = Money.rands(rands);

  PocketBuilder spentRands(int rands) => this.._spent = Money.rands(rands);

  PocketBuilder carriedInRands(int rands) =>
      this.._carriedIn = Money.rands(rands);

  /// Sets [spent] so that exactly [fraction] of the pocket is left.
  ///
  /// Used for the FR-05 boundary tests, where "exactly 25%" has to be exactly
  /// 25% and not 24.9997% because of a rounding step.
  PocketBuilder withFractionRemaining(double fraction) {
    final base = (_allocated + _carriedIn).cents;
    return this.._spent = Money(base - (base * fraction).round());
  }

  Pocket build() => Pocket(
        pocketId: _pocketId,
        templateId: _templateId,
        name: _name,
        isEssential: _isEssential,
        colourIndex: _colourIndex,
        displayOrder: _displayOrder,
        rolloverPolicy: _policy,
        allocated: _allocated,
        carriedIn: _carriedIn,
        spent: _spent,
      );
}

/// A realistic seven-pocket month for a DUT residence student, matching the
/// figures in the approved mockup.
///
/// Total allowance R6 400. Data & airtime is essential and at its limit, which
/// is the case the isolation rule exists for.
List<Pocket> mockupMonth() => [
      PocketBuilder.named('Rent & res', templateId: 'tpl-rent')
          .essential()
          .colour(0)
          .order(0)
          .allocatedRands(2800)
          .spentRands(2800)
          .build(),
      PocketBuilder.named('Groceries', templateId: 'tpl-groc')
          .essential()
          .colour(1)
          .order(1)
          .allocatedRands(1400)
          .spentRands(880)
          .build(),
      PocketBuilder.named('Transport', templateId: 'tpl-trans')
          .essential()
          .colour(2)
          .order(2)
          .allocatedRands(600)
          .spentRands(465)
          .build(),
      PocketBuilder.named('Data & airtime', templateId: 'tpl-data')
          .essential()
          .colour(3)
          .order(3)
          .allocatedRands(350)
          .spentRands(350)
          .build(),
      PocketBuilder.named('Printing & books', templateId: 'tpl-print')
          .colour(4)
          .order(4)
          .allocatedRands(450)
          .spentRands(150)
          .build(),
      PocketBuilder.named('Toiletries', templateId: 'tpl-toil')
          .colour(5)
          .order(5)
          .allocatedRands(300)
          .spentRands(208)
          .build(),
      PocketBuilder.named('Takeaways & fun', templateId: 'tpl-fun')
          .colour(6)
          .order(6)
          .allocatedRands(500)
          .spentRands(327)
          .build(),
    ];

/// A savings goal fixture.
SavingsGoal goal(
  String name, {
  String? id,
  int targetRands = 2000,
  int savedRands = 0,
  bool isDefaultSweep = false,
}) =>
    SavingsGoal(
      goalId: id ?? 'goal-${name.toLowerCase()}',
      name: name,
      target: Money.rands(targetRands),
      saved: Money.rands(savedRands),
      isDefaultSweep: isDefaultSweep,
    );
