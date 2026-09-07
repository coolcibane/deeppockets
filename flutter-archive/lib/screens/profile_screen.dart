import 'package:flutter/widgets.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../providers/session_providers.dart';
import '../widgets/app_icons.dart';
import '../widgets/list_states.dart';
import '../widgets/payday_calendar.dart';
import '../widgets/primitives.dart';
import 'pockets_screen.dart';

/// Profile: who the student is, when the money lands, and what they are saving
/// for.
///
/// The payday calendar is the reason this screen exists. A period runs from the
/// first Friday to the day before the next one, so it is 28 to 35 days and never
/// matches a calendar month. Told as a sentence that is a fact to memorise; laid
/// out on a real grid it is something a student can see.
class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    final period = ref.watch(currentPeriodProvider);
    final goals = ref.watch(savingsGoalsProvider);
    final templates = ref.watch(activeTemplatesProvider);
    final today = ref.watch(nowProvider)();

    return switch (user) {
      AsyncError(:final error) => ErrorState(error: error),
      AsyncLoading() => const LoadingState(),
      AsyncValue(value: null) => const EmptyState(
          icon: AppIconData.person,
          title: 'Not set up yet',
          message: 'Finish setting up and your details show here.',
        ),
      AsyncValue(:final value?) => ListView(
          padding: const EdgeInsets.only(bottom: AppSpacing.xxl),
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.lg,
                AppSpacing.pushedTop,
                AppSpacing.lg,
                AppSpacing.md,
              ),
              child: Row(
                children: [
                  _Avatar(name: value.displayName),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          value.displayName,
                          style: AppTypography.screenTitleLarge,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: AppSpacing.hair),
                        Text(
                          '${period.lengthInDays} days in this period',
                          style: AppTypography.caption,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ).animate().fadeIn(duration: 260.ms).slideY(begin: -0.1, end: 0),

            const SectionHeader(
              title: 'When your money lands',
              padding: AppInsets.sectionHeaderPushed,
            ),
            Padding(
              padding: AppInsets.gutter,
              child: PaydayCalendar(today: today, period: period),
            ).animate(delay: 80.ms).fadeIn(duration: 280.ms).slideY(
                  begin: 0.08,
                  end: 0,
                  curve: Curves.easeOutCubic,
                ),

            const SectionHeader(
              title: 'Next paydays',
              padding: AppInsets.sectionHeaderPushed,
            ),
            Padding(
              padding: AppInsets.gutter,
              child: UpcomingPaydays(today: today),
            ),

            SectionHeader(
              title: 'Your pockets',
              padding: AppInsets.sectionHeaderPushed,
              actionLabel: 'Manage',
              onAction: () =>
                  Navigator.of(context).push(PocketsScreen.route()),
            ),
            Padding(
              padding: AppInsets.gutter,
              child: AppCard(
                onTap: () => Navigator.of(context).push(PocketsScreen.route()),
                padding: AppInsets.txnRow,
                child: Row(
                  children: [
                    const AppIcon(
                      AppIconData.wallet,
                      size: AppSizes.iconSmall,
                      colour: AppColours.inkFaint,
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Text(
                        switch (templates) {
                          AsyncValue(:final value?) =>
                            '${value.length} active — add, rename, recolour '
                                'or remove',
                          _ => 'Add, rename, recolour or remove',
                        },
                        style: AppTypography.rowTitle,
                      ),
                    ),
                    const AppIcon(
                      AppIconData.chevronLeft,
                      size: AppSizes.iconSmall,
                      colour: AppColours.border,
                    ),
                  ],
                ),
              ),
            ),

            const SectionHeader(
              title: 'Savings goals',
              padding: AppInsets.sectionHeaderPushed,
            ),
            switch (goals) {
              AsyncValue(:final value?) when value.isEmpty => const Padding(
                  padding: AppInsets.gutter,
                  child: AppCard(
                    padding: AppInsets.txnRow,
                    child: Text(
                      'No goals yet. Without one, a pocket set to sweep its '
                      'surplus carries it over instead — the money is never '
                      'discarded.',
                      style: AppTypography.captionSmall,
                    ),
                  ),
                ),
              AsyncValue(:final value?) => Column(
                  children: [
                    for (final goal in value)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(
                          AppSpacing.md,
                          0,
                          AppSpacing.md,
                          AppSpacing.rowGap,
                        ),
                        child: AppCard(
                          padding: AppInsets.txnRow,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      goal.name,
                                      style: AppTypography.rowTitle,
                                    ),
                                  ),
                                  Text(
                                    Money(goal.savedAmountCents)
                                        .format(showCents: false),
                                    style: AppTypography.rowAmount,
                                  ),
                                  const SizedBox(width: AppSpacing.xxs),
                                  Text(
                                    '/ ${Money(goal.targetAmountCents).format(showCents: false)}',
                                    style: AppTypography.micro,
                                  ),
                                ],
                              ),
                              const SizedBox(height: AppSpacing.allocGap),
                              ProgressBar(
                                value: goal.targetAmountCents == 0
                                    ? 0
                                    : goal.savedAmountCents /
                                        goal.targetAmountCents,
                                fill: AppColours.actionDeep,
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              _ => const LoadingState(),
            },
          ],
        ),
    };
  }
}

/// The student's initials on a coloured ground.
///
/// No photograph: the app never asks for one, and a screen that looks like it
/// is missing an avatar is worse than one that never had a slot for it.
class _Avatar extends StatelessWidget {
  const _Avatar({required this.name});

  final String name;

  @override
  Widget build(BuildContext context) {
    final initials = name
        .trim()
        .split(RegExp(r'\s+'))
        .where((part) => part.isNotEmpty)
        .take(2)
        .map((part) => part[0].toUpperCase())
        .join();

    return Container(
      width: AppSizes.avatar,
      height: AppSizes.avatar,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: AppColours.ink,
        borderRadius: BorderRadius.circular(AppRadii.control),
      ),
      child: Text(
        initials.isEmpty ? '?' : initials,
        style: AppTypography.sectionHeader.copyWith(color: AppColours.onInk),
      ),
    );
  }
}
