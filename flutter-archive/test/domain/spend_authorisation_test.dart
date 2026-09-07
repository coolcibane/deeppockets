import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/rules/spend_authorisation.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/pocket_fixtures.dart';

/// T-65 .. T-76 — the isolation rule (Step 6).
void main() {
  /// An essential pocket in the acute band: R20 left of R350.
  final lockedPocket = PocketBuilder.named('Data & airtime', templateId: 'tpl-data')
      .essential()
      .allocatedRands(350)
      .spent(Money.rands(350) - Money(2000))
      .build();

  final healthyPocket = PocketBuilder.named('Groceries', templateId: 'tpl-groc')
      .essential()
      .allocatedRands(1400)
      .spentRands(880)
      .build();

  test('T-65 a spend against an unlocked pocket is permitted', () {
    final result = authoriseSpend(
      pocket: healthyPocket,
      amount: Money.rands(120),
      allPockets: mockupMonth(),
    );

    expect(result, isA<SpendPermitted>());
    expect(result.isPermitted, isTrue);
    expect(result.wasOverride, isFalse);
  });

  test('T-66 a spend against a locked pocket requires an override', () {
    final result = authoriseSpend(
      pocket: lockedPocket,
      amount: Money.rands(80),
      allPockets: mockupMonth(),
    );

    expect(result, isA<RequiresOverride>());
    expect(result.isPermitted, isFalse);
  });

  test('T-67 the refusal carries the pocket name and the shortfall', () {
    final result = authoriseSpend(
      pocket: lockedPocket,
      amount: Money.rands(80),
      allPockets: mockupMonth(),
    ) as RequiresOverride;

    expect(result.pocketName, 'Data & airtime');
    expect(result.remaining, Money.rands(20));
    // R80 wanted against R20 left.
    expect(result.shortfall, Money.rands(60));
  });

  test('T-68 a shortfall is never negative when the pocket can cover the line',
      () {
    // The lock is about the state of the pocket, not only about this purchase.
    final result = authoriseSpend(
      pocket: lockedPocket,
      amount: Money.rands(5),
      allPockets: mockupMonth(),
    ) as RequiresOverride;

    expect(result.shortfall, Money.zero);
    expect(result.shortfall.isNegative, isFalse);
  });

  test('T-69 the refusal offers the pockets with surplus, richest first', () {
    final result = authoriseSpend(
      pocket: lockedPocket,
      amount: Money.rands(80),
      allPockets: mockupMonth(),
    ) as RequiresOverride;

    expect(result.hasNoSources, isFalse);
    // Groceries R520, Printing R300, Takeaways R173, Toiletries R92.
    expect(result.sources.map((s) => s.name),
        ['Groceries', 'Printing & books', 'Takeaways & fun', 'Toiletries']);
    expect(result.sources.first.surplus, Money.rands(520));
  });

  test('T-70 a pocket that is itself struggling is not offered as a source', () {
    final result = authoriseSpend(
      pocket: lockedPocket,
      amount: Money.rands(80),
      allPockets: mockupMonth(),
    ) as RequiresOverride;

    // Transport is moderate and Rent is settled; taking money from either just
    // moves the problem.
    expect(result.sources.map((s) => s.name), isNot(contains('Transport')));
    expect(result.sources.map((s) => s.name), isNot(contains('Rent & res')));
  });

  test('T-71 the pocket being spent from is never offered as its own source',
      () {
    final result = authoriseSpend(
      pocket: healthyPocket,
      amount: Money.rands(2000),
      allPockets: mockupMonth(),
    );
    // Healthy pocket, so this warns rather than refusing — check the source
    // list on the locked path instead.
    expect(result, isA<SpendPermittedWithWarning>());

    final refused = authoriseSpend(
      pocket: lockedPocket,
      amount: Money.rands(80),
      allPockets: mockupMonth(),
    ) as RequiresOverride;
    expect(refused.sources.map((s) => s.templateId),
        isNot(contains('tpl-data')));
  });

  test('T-72 a confirmed override permits the spend and flags it', () {
    final result = authoriseSpend(
      pocket: lockedPocket,
      amount: Money.rands(80),
      allPockets: mockupMonth(),
      overrideConfirmed: true,
    );

    expect(result, isA<SpendPermitted>());
    expect(result.wasOverride, isTrue,
        reason: 'the ledger row must carry was_override = 1');
  });

  test('T-73 overspending a non-essential pocket warns but does not block', () {
    final fun = PocketBuilder.named('Takeaways & fun')
        .allocatedRands(500)
        .spentRands(480)
        .build();

    final result = authoriseSpend(
      pocket: fun,
      amount: Money.rands(60),
      allPockets: mockupMonth(),
    );

    expect(result, isA<SpendPermittedWithWarning>());
    expect(result.isPermitted, isTrue);
    expect(result.wasOverride, isFalse);
    expect((result as SpendPermittedWithWarning).overspend, Money.rands(40));
    expect(result.pocketName, 'Takeaways & fun');
  });

  test('T-74 a spend that exactly empties a pocket does not warn', () {
    final fun = PocketBuilder.named('Takeaways & fun')
        .allocatedRands(500)
        .spentRands(480)
        .build();

    final result = authoriseSpend(
      pocket: fun,
      amount: Money.rands(20),
      allPockets: mockupMonth(),
    );

    expect(result, isA<SpendPermitted>());
  });

  test('T-75 a refusal with nowhere to take the money from says so', () {
    final onlyPocket = PocketBuilder.named('Data', templateId: 'tpl-data')
        .essential()
        .allocatedRands(350)
        .spent(Money.rands(350) - Money(2000))
        .build();

    final result = authoriseSpend(
      pocket: onlyPocket,
      amount: Money.rands(80),
      allPockets: [onlyPocket],
    ) as RequiresOverride;

    expect(result.hasNoSources, isTrue);
    expect(result.sources, isEmpty);
  });

  test('T-76 the override transfer moves allocation, not spend', () {
    final from = PocketBuilder.named('Takeaways & fun')
        .allocatedRands(500)
        .spentRands(327)
        .build();
    final to = PocketBuilder.named('Data & airtime')
        .essential()
        .allocatedRands(350)
        .spentRands(330)
        .build();

    final moved = applyOverrideTransfer(
      from: from,
      to: to,
      amount: Money.rands(80),
    );

    expect(moved.from.allocated, Money.rands(420));
    expect(moved.to.allocated, Money.rands(430));
    // The ledger is untouched: what was bought did not change.
    expect(moved.from.spent, from.spent);
    expect(moved.to.spent, to.spent);
    // And the money is conserved.
    expect(
      moved.from.allocated + moved.to.allocated,
      from.allocated + to.allocated,
    );
  });

  test('T-77 an override must move a positive amount', () {
    final pockets = mockupMonth();
    expect(
      () => applyOverrideTransfer(
        from: pockets[1],
        to: pockets[3],
        amount: Money.zero,
      ),
      throwsArgumentError,
    );
  });
}
