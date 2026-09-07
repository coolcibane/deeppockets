import 'package:flutter/material.dart'
    show InputDecoration, Material, TextField;
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../data/database.dart';
import '../domain/rules/allocation.dart';
import '../providers/onboarding_controller.dart';
import '../providers/session_providers.dart';
import '../widgets/app_icons.dart';
import '../widgets/list_states.dart';
import '../widgets/number_pad.dart';
import '../widgets/primitives.dart';

/// First launch: who you are, what landed, and what you divide it into.
///
/// Not in the approved mockup, so it is deliberately plain — three questions
/// built from the standard primitives, no illustrations and no new layout
/// language. It has to do real work, though: without it there is no user, no
/// allowance and no pockets, and every other screen is an empty state.
class OnboardingScreen extends ConsumerWidget {
  const OnboardingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final draft = ref.watch(onboardingControllerProvider);
    final controller = ref.read(onboardingControllerProvider.notifier);

    // Material, not a bare ColoredBox: text fields, ink and text selection
    // all require a Material ancestor, and this screen owns several.
    return Material(
      color: AppColours.surface,
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: AppInsets.pushedHeader,
              child: Row(
                children: [
                  if (draft.step != OnboardingStep.name) ...[
                    CircleIconButton(
                      icon: AppIconData.chevronLeft,
                      semanticLabel: 'Back',
                      onPressed: controller.back,
                    ),
                    const SizedBox(width: AppSpacing.sm),
                  ],
                  Expanded(
                    child: Text(
                      switch (draft.step) {
                        OnboardingStep.name => 'Deep Pockets',
                        OnboardingStep.allowance => 'What landed?',
                        OnboardingStep.pockets => 'Pick your pockets',
                      },
                      style: AppTypography.screenTitle,
                    ),
                  ),
                  Text(
                    'Step ${draft.step.index + 1} of '
                    '${OnboardingStep.values.length}',
                    style: AppTypography.micro,
                  ),
                ],
              ),
            ),
            Expanded(
              child: switch (draft.step) {
                OnboardingStep.name => _NameStep(draft: draft),
                OnboardingStep.allowance => _AllowanceStep(draft: draft),
                OnboardingStep.pockets => _PocketsStep(draft: draft),
              },
            ),
            if (draft.error != null)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
                child: Text(
                  draft.error!,
                  textAlign: TextAlign.center,
                  style: AppTypography.captionSmall.copyWith(
                    color: AppColours.actionDeep,
                  ),
                ),
              ),
            Padding(
              padding: AppInsets.actionFooter,
              child: PrimaryButton(
                label: switch (draft.step) {
                  OnboardingStep.pockets =>
                    draft.submitting ? 'Setting up…' : 'Start budgeting',
                  _ => 'Continue',
                },
                enabled: draft.canAdvance && !draft.submitting,
                onPressed: () {
                  if (draft.step == OnboardingStep.pockets) {
                    controller.finish();
                  } else {
                    controller.next();
                  }
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _NameStep extends ConsumerWidget {
  const _NameStep({required this.draft});

  final OnboardingDraft draft;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.read(onboardingControllerProvider.notifier);

    return ListView(
      padding: AppInsets.gutter,
      children: [
        const _Prose(
          'Your money, divided into pockets you name yourself. Everything '
          'stays on this phone.',
        ),
        const SizedBox(height: AppSpacing.lg),
        _Field(
          label: 'What should we call you?',
          hint: 'Naledi',
          onChanged: controller.setName,
        ),
        const SizedBox(height: AppSpacing.lg),
        const Text('Choose a four-digit PIN', style: AppTypography.label),
        const SizedBox(height: AppSpacing.sm),
        PinDots(length: draft.pin.length),
        const SizedBox(height: AppSpacing.xs),
        const _Prose(
          'The PIN is hashed before it is stored. It is never kept as you '
          'typed it.',
        ),
        const SizedBox(height: AppSpacing.md),
        NumberPad(
          onDigit: (digit) {
            if (draft.pin.length < 4) controller.setPin('${draft.pin}$digit');
          },
          onBackspace: () {
            if (draft.pin.isNotEmpty) {
              controller.setPin(draft.pin.substring(0, draft.pin.length - 1));
            }
          },
        ),
      ],
    );
  }
}

class _AllowanceStep extends ConsumerWidget {
  const _AllowanceStep({required this.draft});

  final OnboardingDraft draft;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.read(onboardingControllerProvider.notifier);
    final period = ref.watch(currentPeriodProvider);

    return ListView(
      padding: AppInsets.gutter,
      children: [
        _Prose(
          'This period runs ${_date(period.start)} to ${_date(period.end)} — '
          '${period.lengthInDays} days. Allowances land on the first Friday, '
          'so a period is never exactly a month.',
        ),
        const SizedBox(height: AppSpacing.lg),
        const Text(
          'How much landed this period?',
          style: AppTypography.label,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: AppSpacing.sm),
        // The amount is the control. There is no box to fill in and no
        // separate preview of what was typed — what the student sees is the
        // figure itself, growing as they tap.
        Text(
          draft.allowance.format(),
          style: AppTypography.balanceLarge.copyWith(
            color: draft.allowance.isPositive
                ? AppColours.ink
                : AppColours.inkFaint,
          ),
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: AppSpacing.lg),
        NumberPad(
          onDigit: (digit) => controller.setAllowance(
            AmountEntry.digit(draft.allowance, digit),
          ),
          onDoubleZero: () => controller.setAllowance(
            AmountEntry.doubleZero(draft.allowance),
          ),
          onBackspace: () => controller.setAllowance(
            AmountEntry.backspace(draft.allowance),
          ),
        ),
      ],
    );
  }

  static String _date(DateTime date) =>
      '${date.day} ${_months[date.month - 1]}';

  static const List<String> _months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
}

class _PocketsStep extends ConsumerWidget {
  const _PocketsStep({required this.draft});

  final OnboardingDraft draft;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final catalogue = ref.watch(pocketCatalogueProvider);
    final controller = ref.read(onboardingControllerProvider.notifier);

    return switch (catalogue) {
      AsyncError(:final error) => ErrorState(error: error),
      AsyncLoading() => const LoadingState(),
      AsyncValue(:final value?) => _CatalogueList(
          catalogue: value,
          draft: draft,
          onToggle: controller.togglePocket,
        ),
    };
  }
}

class _CatalogueList extends ConsumerStatefulWidget {
  const _CatalogueList({
    required this.catalogue,
    required this.draft,
    required this.onToggle,
  });

  final List<PocketCatalogueRow> catalogue;
  final OnboardingDraft draft;
  final ValueChanged<String> onToggle;

  @override
  ConsumerState<_CatalogueList> createState() => _CatalogueListState();
}

class _CatalogueListState extends ConsumerState<_CatalogueList> {
  @override
  void initState() {
    super.initState();
    // Start with the essentials ticked. The student can change any of it —
    // including whether a pocket is essential at all — but an empty list is a
    // worse starting point than a sensible one.
    if (widget.draft.chosenCatalogueIds.isEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        for (final id
            in OnboardingController.defaultSelection(widget.catalogue)) {
          widget.onToggle(id);
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final chosen = widget.draft.chosenCatalogueIds;

    return ListView(
      padding: AppInsets.gutter,
      children: [
        _Prose(
          'Between $minimumPockets and $maximumPockets pockets. These are '
          'suggestions — you can rename them, recolour them and add your own '
          'later.',
        ),
        const SizedBox(height: AppSpacing.sm),
        Text(
          '${chosen.length} chosen',
          style: AppTypography.captionStrong.copyWith(
            color: widget.draft.pocketsAreValid
                ? AppColours.inkMuted
                : AppColours.actionDeep,
          ),
        ),
        const SizedBox(height: AppSpacing.sm),
        for (final entry in widget.catalogue)
          Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.rowGap),
            child: AppCard(
              onTap: () => widget.onToggle(entry.catalogueId),
              background: chosen.contains(entry.catalogueId)
                  ? AppColours.card
                  : AppColours.canvas,
              border: chosen.contains(entry.catalogueId)
                  ? AppColours.ink
                  : AppColours.borderCard,
              child: Row(
                children: [
                  CategorySwatch(
                    colourIndex: widget.catalogue.indexOf(entry),
                    size: AppSizes.swatchSmall,
                    radius: AppRadii.swatchMedium,
                  ),
                  const SizedBox(width: AppSpacing.rowInnerGap),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                entry.name,
                                style: AppTypography.rowTitle,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            if (entry.defaultEssential) ...[
                              const SizedBox(width: AppSpacing.rowGap),
                              Container(
                                padding: AppInsets.badge,
                                decoration: BoxDecoration(
                                  color: AppColours.canvas,
                                  borderRadius:
                                      BorderRadius.circular(AppRadii.pill),
                                ),
                                child: Text(
                                  'ESSENTIAL',
                                  style: AppTypography.badge.copyWith(
                                    color: AppColours.inkMuted,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                        if (entry.description != null) ...[
                          const SizedBox(height: AppSpacing.hair),
                          Text(
                            entry.description!,
                            style: AppTypography.micro,
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  AppIcon(
                    AppIconData.check,
                    size: AppSizes.iconSmall,
                    colour: chosen.contains(entry.catalogueId)
                        ? AppColours.actionDeep
                        : AppColours.border,
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

class _Prose extends StatelessWidget {
  const _Prose(this.text);

  final String text;

  @override
  Widget build(BuildContext context) =>
      Text(text, style: AppTypography.captionSmall);
}

/// The one place onboarding still asks for text.
///
/// A name is prose, so it needs a keyboard. Everything numeric — the PIN, the
/// allowance — is entered on the pad instead.
class _Field extends StatelessWidget {
  const _Field({
    required this.label,
    required this.hint,
    required this.onChanged,
  });

  final String label;
  final String hint;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: AppTypography.label),
        const SizedBox(height: AppSpacing.rowGap),
        Container(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.sm,
          ),
          decoration: BoxDecoration(
            color: AppColours.card,
            border: Border.all(color: AppColours.border),
            borderRadius: BorderRadius.circular(AppRadii.control),
          ),
          child: TextField(
            onChanged: onChanged,
            cursorColor: AppColours.action,
            style: AppTypography.rowTitle,
            decoration: InputDecoration.collapsed(
              hintText: hint,
              hintStyle: AppTypography.rowTitle.copyWith(
                color: AppColours.inkFaint,
              ),
            ),
          ),
        ),
      ],
    );
  }
}
