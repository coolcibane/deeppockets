import 'package:flutter/material.dart' show Material;
import 'package:flutter/widgets.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../providers/allocation_controller.dart';
import '../providers/session_providers.dart';
import '../widgets/app_icons.dart';
import '../widgets/hero_card.dart';
import '../widgets/list_states.dart';
import '../widgets/primitives.dart';

/// Screen 03. Live — the steppers, the chips and the balance all work.
class AllocateScreen extends ConsumerStatefulWidget {
  const AllocateScreen({super.key});

  static Route<void> route() => PageRouteBuilder<void>(
        pageBuilder: (_, _, _) => const AllocateScreen(),
        transitionsBuilder: (_, animation, _, child) => FadeTransition(
          opacity: animation,
          child: child,
        ),
      );

  @override
  ConsumerState<AllocateScreen> createState() => _AllocateScreenState();
}

class _AllocateScreenState extends ConsumerState<AllocateScreen> {
  @override
  void initState() {
    super.initState();
    // Seeding writes to a provider, which is illegal during build and during
    // initState itself — hence the post-frame hop. The listener below covers
    // the case where the pockets have not resolved by the first frame.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _seed(ref.read(dashboardProvider).value);
    });
  }

  @override
  Widget build(BuildContext context) {
    final dashboard = ref.watch(dashboardProvider);

    // The controller ignores a second seed, so a rebuild cannot discard edits
    // the student is halfway through.
    ref.listen(dashboardProvider, (_, next) => _seed(next.value));

    final draft = ref.watch(allocationControllerProvider);

    return Material(
      color: AppColours.surface,
      child: SafeArea(
        child: switch (dashboard) {
          AsyncError(:final error) => ErrorState(error: error),
          AsyncLoading() => const LoadingState(),
          AsyncValue(value: null) => const EmptyState(
              icon: AppIconData.wallet,
              title: 'No allowance to divide',
              message: 'Add this period’s allowance first.',
            ),
          _ when draft == null => const LoadingState(),
          _ => _AllocateBody(
              draft: draft,
              monthLabel: dashboard.value!.periodLabel,
            ),
        },
      ),
    );
  }

  void _seed(Dashboard? dashboard) {
    if (dashboard == null) return;
    ref.read(allocationControllerProvider.notifier).seed(
          pockets: dashboard.pockets,
          allowanceTotal: dashboard.allowanceTotal,
        );
  }
}

class _AllocateBody extends ConsumerWidget {
  const _AllocateBody({required this.draft, required this.monthLabel});

  final AllocationDraft draft;
  final String monthLabel;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.read(allocationControllerProvider.notifier);
    final validation = draft.validation;
    final unallocated = validation.unallocated;

    final (statusLabel, statusColour) = switch (unallocated) {
      _ when unallocated.isZero => ('All allocated', AppColours.accentLime),
      _ when unallocated.isPositive => (
          '${unallocated.format(showCents: false)} still to allocate',
          AppColours.accentAmber,
        ),
      _ => (
          '${unallocated.abs.format(showCents: false)} over',
          AppColours.accentCoral,
        ),
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: AppInsets.pushedHeaderTight,
          child: Row(
            children: [
              CircleIconButton(
                icon: AppIconData.chevronLeft,
                semanticLabel: 'Back',
                onPressed: () {
                  controller.discard();
                  Navigator.of(context).maybePop();
                },
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Text(
                  'Divide $monthLabel',
                  style: AppTypography.screenTitle,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: AppInsets.gutter,
          child: AllocationTotalCard(
            totalLabel: draft.available.format(showCents: false),
            assignedLabel: draft.assigned.format(showCents: false),
            statusLabel: statusLabel,
            statusColour: statusColour,
            assignedFraction: draft.assignedFraction,
            pocketCount: draft.pockets.length,
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.md,
            AppSpacing.barGutter,
            AppSpacing.md,
            AppSpacing.rowGap,
          ),
          child: Row(
            children: [
              AppChip(label: 'Split evenly', onTap: controller.splitEvenly),
              const SizedBox(width: AppSpacing.xs),
              AppChip(label: 'Use last month', onTap: controller.useLastMonth),
              const SizedBox(width: AppSpacing.xs),
              AppChip(label: 'Reset', onTap: controller.reset),
              const Spacer(),
              // The step size is a stated control rather than a hidden
              // preference, because it changes what every tap below does.
              AppChip(
                label: draft.step.label,
                selected: true,
                padding: AppInsets.chipSmall,
                onTap: () => controller.setStep(
                  draft.step == AllocationStep.fifty
                      ? AllocationStep.hundred
                      : AllocationStep.fifty,
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.md,
              AppSpacing.xs,
              AppSpacing.md,
              0,
            ),
            itemCount: draft.pockets.length,
            separatorBuilder: (_, _) =>
                const SizedBox(height: AppSpacing.allocGap),
            itemBuilder: (context, index) {
              final pocket = draft.pockets[index];
              return AppCard(
                padding: AppInsets.allocRow,
                child: Row(
                  children: [
                    CategorySwatch(
                      colourIndex: pocket.colourIndex,
                      size: AppSizes.swatchSmall,
                      radius: AppRadii.swatchMedium,
                    ),
                    const SizedBox(width: AppSpacing.pillGap),
                    Expanded(
                      child: Text(
                        pocket.name,
                        style: AppTypography.bodyStrong,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.pillGap),
                    StepperControl(
                      label: pocket.allocated.format(showCents: false),
                      onDecrement: pocket.allocated.isZero
                          ? null
                          : () => controller.adjust(
                                pocket.templateId,
                                increase: false,
                              ),
                      onIncrement: () => controller.adjust(
                        pocket.templateId,
                        increase: true,
                      ),
                    ),
                  ],
                ),
              )
                  .animate(delay: (35 * index).ms)
                  .fadeIn(duration: 220.ms)
                  .slideY(begin: 0.12, end: 0, curve: Curves.easeOutCubic);
            },
          ),
        ),
        Padding(
          padding: AppInsets.actionFooter,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // BR-01 and BR-09 are not advisory: the button is off, and the
              // reason is stated rather than left for the student to work out.
              if (!validation.isValid) ...[
                for (final failure in validation.failures)
                  Padding(
                    padding: const EdgeInsets.only(bottom: AppSpacing.xs),
                    child: Text(
                      failure.message,
                      textAlign: TextAlign.center,
                      style: AppTypography.captionSmall.copyWith(
                        color: AppColours.actionDeep,
                      ),
                    ),
                  ),
              ],
              PrimaryButton(
                label: draft.saved ? 'Split saved' : 'Save this split',
                enabled: validation.isValid && !draft.saved,
                onPressed: () async {
                  final saved = await controller.save();
                  if (saved && context.mounted) {
                    Navigator.of(context).maybePop();
                  }
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}
