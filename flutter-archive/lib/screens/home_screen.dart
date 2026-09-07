import 'package:flutter/widgets.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../providers/session_providers.dart';
import '../widgets/app_icons.dart';
import '../widgets/hero_card.dart';
import '../widgets/list_states.dart';
import '../widgets/pocket_row.dart';
import '../widgets/primitives.dart';
import 'allocate_screen.dart';
import 'pocket_detail_screen.dart';

/// Screen 01. Where the money went, at arm's length.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashboard = ref.watch(dashboardProvider);

    return switch (dashboard) {
      AsyncError(:final error) => ErrorState(
          error: error,
          onRetry: () => ref.invalidate(dashboardProvider),
        ),
      AsyncLoading() => const LoadingState(),
      AsyncValue(value: null) => const _NoAllowanceState(),
      AsyncValue(:final value?) => _HomeBody(dashboard: value),
    };
  }
}

/// The student has finished onboarding but this period has no allowance yet —
/// their money has not landed, or they have not entered it. A real state with a
/// name, not a spinner.
class _NoAllowanceState extends ConsumerWidget {
  const _NoAllowanceState();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final period = ref.watch(currentPeriodProvider);
    return EmptyState(
      icon: AppIconData.wallet,
      title: 'No allowance for this period',
      message: 'This period runs from ${_day(period.start)} to '
          '${_day(period.end)}. Add what landed and divide it into your '
          'pockets.',
    );
  }

  static String _day(DateTime date) => '${date.day} ${_months[date.month - 1]}';

  static const List<String> _months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
}

class _HomeBody extends ConsumerWidget {
  const _HomeBody({required this.dashboard});

  final Dashboard dashboard;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pockets = dashboard.pockets;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: AppInsets.homeHeader,
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Hi, ${dashboard.greetingName}',
                      style: AppTypography.screenTitleLarge,
                    ),
                    const SizedBox(height: AppSpacing.hair),
                    Text(
                      '${dashboard.periodLabel} allowance',
                      style: AppTypography.caption,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              // Sync is not built this session, so the pill states the truth
              // rather than claiming a sync that never happened.
              const DotPill(
                label: 'Saved on this phone',
                dotColour: AppColours.inkFaint,
              ),
            ],
          ),
        ),
        Padding(
          padding: AppInsets.gutter,
          child: HeroBalanceCard(
            snapshot: dashboard.velocity,
            allowanceTotal:
                (dashboard.allowanceTotal + _carriedIn(dashboard)).cents,
          ),
        )
            .animate()
            .fadeIn(duration: 320.ms)
            .slideY(begin: -0.06, end: 0, curve: Curves.easeOutCubic),
        SectionHeader(
          title: 'Your ${_countWord(pockets.length)} '
              '${pockets.length == 1 ? 'pocket' : 'pockets'}',
          actionLabel: 'Adjust split',
          onAction: () => Navigator.of(context).push(
            AllocateScreen.route(),
          ),
        ),
        Expanded(
          child: pockets.isEmpty
              ? const EmptyState(
                  icon: AppIconData.wallet,
                  title: 'No pockets yet',
                  message:
                      'Pockets are how the month gets divided. Add at least '
                      'three and give each one a share.',
                )
              : ListView.separated(
                  padding: AppInsets.gutter,
                  itemCount: pockets.length,
                  separatorBuilder: (_, _) =>
                      const SizedBox(height: AppSpacing.rowGap),
                  itemBuilder: (context, index) {
                    final pocket = pockets[index];
                    return PocketRow(
                      pocket: pocket,
                      // A pocket with no row on disk has nothing to show a
                      // detail screen for.
                      onTap: pocket.pocketId == null
                          ? null
                          : () => Navigator.of(context).push(
                                PocketDetailScreen.route(pocket.pocketId!),
                              ),
                    )
                        // Staggered, so the list arrives as a list rather than
                        // as one block. Short enough that a student opening the
                        // app to check a balance is not kept waiting.
                        .animate(delay: (40 * index).ms)
                        .fadeIn(duration: 240.ms)
                        .slideY(begin: 0.14, end: 0, curve: Curves.easeOutCubic);
                  },
                ),
        ),
      ],
    );
  }

  /// The bar shows the share spent of everything available this period, which
  /// is the allowance plus whatever last period carried in.
  static Money _carriedIn(Dashboard dashboard) =>
      Money.sum(dashboard.pockets.map((p) => p.carriedIn));

  /// The mockup says "Your seven pockets". BR-09 allows three to ten, so the
  /// number is written out rather than hardcoded.
  static String _countWord(int count) => switch (count) {
        3 => 'three',
        4 => 'four',
        5 => 'five',
        6 => 'six',
        7 => 'seven',
        8 => 'eight',
        9 => 'nine',
        10 => 'ten',
        _ => '$count',
      };
}
