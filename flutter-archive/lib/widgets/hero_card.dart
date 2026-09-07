import 'package:flutter/widgets.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../domain/rules/velocity.dart';
import 'primitives.dart';

/// The dark card at the top of Home.
///
/// It answers three questions in the order a student asks them: how much is
/// left, how long it has to last, and whether the current rate of spending gets
/// them there. The third line is what makes the card useful rather than
/// decorative, so it is never omitted.
class HeroBalanceCard extends StatelessWidget {
  const HeroBalanceCard({
    super.key,
    required this.snapshot,
    required this.allowanceTotal,
  });

  final VelocitySnapshot snapshot;

  /// The period's money, used for the split bar. Carried in separately because
  /// the bar shows the share spent of everything available, not of what is left.
  final int allowanceTotal;

  @override
  Widget build(BuildContext context) {
    final spentFraction =
        allowanceTotal <= 0 ? 0.0 : snapshot.spentSoFar.cents / allowanceTotal;

    final days = snapshot.daysRemaining;

    return DarkPanel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Expanded(
                child: Text('LEFT TO SPEND', style: AppTypography.eyebrow),
              ),
              DarkChip(label: '$days ${days == 1 ? 'day' : 'days'} to payday'),
            ],
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            snapshot.allowanceRemaining.format(showCents: false),
            style: AppTypography.heroBalance,
          ),
          const SizedBox(height: AppSpacing.rowGap),
          Text(
            _velocityLine(),
            style: AppTypography.bodyStrong.copyWith(
              color: snapshot.willRunShort
                  ? AppColours.accentCoral
                  : AppColours.accentAmber,
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          SplitBar(spentFraction: spentFraction),
          const SizedBox(height: AppSpacing.cardGap),
          Row(
            children: [
              Expanded(
                child: Text(
                  '${snapshot.spentSoFar.format(showCents: false)} spent',
                  style: AppTypography.captionStrong.copyWith(
                    fontWeight: FontWeight.w400,
                    color: AppColours.onInkMuted,
                  ),
                ),
              ),
              Text(
                '${snapshot.allowanceRemaining.format(showCents: false)} left',
                style: AppTypography.captionStrong.copyWith(
                  color: AppColours.onInk,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// The line under the balance.
  ///
  /// Says the daily budget when the student is on track, and names the
  /// shortfall when they are not — a number they can act on either way.
  String _velocityLine() {
    if (snapshot.allowanceRemaining.isNegative) {
      return '${snapshot.allowanceRemaining.abs.format(showCents: false)} '
          'over your allowance';
    }
    if (snapshot.willRunShort) {
      return '${snapshot.projectedShortfall.abs.format(showCents: false)} short '
          'at your current rate';
    }
    return '${snapshot.dailyBudget.format(showCents: false)} a day to reach '
        'payday';
  }
}

/// The dark card at the top of Allocate: the money to divide, and how far the
/// student has got.
class AllocationTotalCard extends StatelessWidget {
  const AllocationTotalCard({
    super.key,
    required this.totalLabel,
    required this.assignedLabel,
    required this.statusLabel,
    required this.statusColour,
    required this.assignedFraction,
    required this.pocketCount,
  });

  final String totalLabel;
  final String assignedLabel;
  final String statusLabel;
  final Color statusColour;
  final double assignedFraction;
  final int pocketCount;

  @override
  Widget build(BuildContext context) {
    return DarkPanel(
      padding: AppInsets.totalCard,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('TOTAL ALLOWANCE', style: AppTypography.eyebrow),
          const SizedBox(height: AppSpacing.rowGap),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Text(totalLabel, style: AppTypography.balanceMedium),
              ),
              Text(
                statusLabel,
                style: AppTypography.bodyStrong.copyWith(
                  fontWeight: FontWeight.w700,
                  color: statusColour,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.barGutter),
          ProgressBar(
            value: assignedFraction,
            fill: AppColours.accentLime,
            height: AppSizes.barAllocation,
            track: AppColours.inkRaised,
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            '$assignedLabel assigned across $pocketCount '
            '${pocketCount == 1 ? 'pocket' : 'pockets'}',
            style: AppTypography.captionStrong.copyWith(
              fontWeight: FontWeight.w400,
              color: AppColours.onInkMuted,
            ),
          ),
        ],
      ),
    );
  }
}
