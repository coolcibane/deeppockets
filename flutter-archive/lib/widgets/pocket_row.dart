import 'package:flutter/widgets.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../core/theme/pocket_health_colours.dart';
import '../domain/models/pocket.dart';
import '../domain/models/pocket_health.dart';
import '../domain/rules/pocket_calculations.dart';
import 'primitives.dart';

/// One pocket on Home: swatch, name, state, what is left of what.
///
/// Everything it shows is derived by [calculatePocket]. The row does no
/// arithmetic of its own and picks no colour with an `if` — the health state
/// comes out of the rules and the colours out of [PocketHealthColours], so a
/// threshold cannot be one value here and another on the detail screen.
class PocketRow extends StatelessWidget {
  const PocketRow({
    super.key,
    required this.pocket,
    this.onTap,
    this.dense = false,
  });

  final Pocket pocket;
  final VoidCallback? onTap;

  /// The mockup offers a denser row for a student with many pockets.
  final bool dense;

  /// The word shown on the badge for each state.
  ///
  /// A settled pocket that was never overspent is simply finished, so it says
  /// PAID; one in the red says OVER.
  static String? badgeFor(PocketCalculation calculation) =>
      switch (calculation.health) {
        PocketHealth.normal => null,
        PocketHealth.moderate => 'Close',
        PocketHealth.acute => 'At limit',
        PocketHealth.settled =>
          calculation.isOverspent ? 'Over' : 'Paid',
      };

  @override
  Widget build(BuildContext context) {
    final calculation = calculatePocket(pocket);
    final palette = PocketHealthColours.of(calculation.health);
    final badge = badgeFor(calculation);

    return Semantics(
      button: onTap != null,
      label: '${pocket.name}, '
          '${calculation.remaining.format()} left of '
          '${calculation.base.format()}'
          '${badge == null ? '' : ', $badge'}',
      child: ExcludeSemantics(
        child: AppCard(
          onTap: onTap,
          padding: dense ? AppInsets.pocketRowDense : AppInsets.pocketRow,
          background: PocketHealthColours.cardBackground(calculation.health),
          border: PocketHealthColours.cardBorder(calculation.health),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  CategorySwatch(colourIndex: pocket.colourIndex),
                  const SizedBox(width: AppSpacing.rowInnerGap),
                  // The name takes the slack. A Flexible name beside a Spacer
                  // splits the free space with it and truncates far too early.
                  Expanded(
                    child: Row(
                      children: [
                        Flexible(
                          child: Text(
                            pocket.name,
                            style: AppTypography.rowTitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (badge != null) ...[
                          const SizedBox(width: AppSpacing.xs),
                          StatusBadge(label: badge, health: calculation.health),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Text(
                    calculation.remaining.format(showCents: false),
                    style: AppTypography.rowAmount,
                  ),
                  const SizedBox(width: AppSpacing.xxs),
                  Text(
                    '/ ${calculation.base.format(showCents: false)}',
                    style: AppTypography.captionStrong.copyWith(
                      fontWeight: FontWeight.w400,
                      color: AppColours.inkFaint,
                    ),
                  ),
                ],
              ),
              Padding(
                // The bar starts under the name, not under the swatch, which is
                // what makes a column of rows read as a list rather than a grid.
                padding: const EdgeInsets.only(
                  top: AppSpacing.allocGap,
                  left: AppSizes.swatch + AppSpacing.rowInnerGap,
                ),
                child: ProgressBar(
                  value: calculation.spentFraction,
                  fill: palette.bar,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
