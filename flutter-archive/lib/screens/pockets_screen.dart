import 'package:flutter/material.dart'
    show Dialog, InputDecoration, Material, RoundedRectangleBorder, TextField, showDialog;
import 'package:flutter/widgets.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../data/daos/pocket_template_dao.dart';
import '../data/database.dart';
import '../domain/models/enums.dart';
import '../domain/rules/allocation.dart';
import '../providers/database_providers.dart';
import '../providers/session_providers.dart';
import '../widgets/app_icons.dart';
import '../widgets/list_states.dart';
import '../widgets/overlays.dart';
import '../widgets/primitives.dart';

/// Managing the set of pockets a student keeps.
///
/// Pockets are the whole model — the adaptive design replaced a fixed seven
/// precisely so a student could invent their own — so adding, renaming,
/// recolouring and removing them needs a real screen rather than three buttons
/// buried on a detail page.
///
/// BR-09 is enforced here rather than mentioned: the remove action refuses to
/// take the student below three active pockets, and adding stops at ten.
class PocketsScreen extends ConsumerStatefulWidget {
  const PocketsScreen({super.key});

  static Route<void> route() => PageRouteBuilder<void>(
        pageBuilder: (_, _, _) => const PocketsScreen(),
        transitionsBuilder: (_, animation, _, child) => FadeTransition(
          opacity: animation,
          child: SlideTransition(
            position: Tween<Offset>(
              begin: const Offset(0, 0.03),
              end: Offset.zero,
            ).animate(CurvedAnimation(
              parent: animation,
              curve: Curves.easeOutCubic,
            )),
            child: child,
          ),
        ),
      );

  @override
  ConsumerState<PocketsScreen> createState() => _PocketsScreenState();
}

class _PocketsScreenState extends ConsumerState<PocketsScreen> {
  /// Template ids the student has ticked. Empty means normal browsing; a
  /// long-press starts a selection.
  final Set<String> _selected = {};

  bool get _selecting => _selected.isNotEmpty;

  @override
  Widget build(BuildContext context) {
    final templates = ref.watch(activeTemplatesProvider);

    return Material(
      color: AppColours.surface,
      child: SafeArea(
        child: switch (templates) {
          AsyncError(:final error) => ErrorState(error: error),
          AsyncLoading() => const LoadingState(),
          AsyncValue(:final value?) => _body(context, value),
        },
      ),
    );
  }

  Widget _body(BuildContext context, List<PocketTemplateRow> templates) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: AppInsets.pushedHeader,
          child: Row(
            children: [
              CircleIconButton(
                icon: _selecting ? AppIconData.close : AppIconData.chevronLeft,
                semanticLabel: _selecting ? 'Cancel selection' : 'Back',
                onPressed: () {
                  if (_selecting) {
                    setState(_selected.clear);
                  } else {
                    Navigator.of(context).maybePop();
                  }
                },
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Text(
                  _selecting
                      ? '${_selected.length} selected'
                      : 'Your pockets',
                  style: AppTypography.screenTitle,
                ),
              ),
              Text(
                '${templates.length} of $maximumPockets',
                style: AppTypography.micro,
              ),
            ],
          ),
        ),
        if (!_selecting)
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.lg,
              0,
              AppSpacing.lg,
              AppSpacing.sm,
            ),
            child: Text(
              'Between $minimumPockets and $maximumPockets. Press and hold to '
              'select several.',
              style: AppTypography.captionSmall,
            ),
          ),
        Expanded(
          child: ListView(
            padding: AppInsets.gutter,
            children: [
              for (var i = 0; i < templates.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: AppSpacing.rowGap),
                  child: _TemplateRow(
                    template: templates[i],
                    selecting: _selecting,
                    selected: _selected.contains(templates[i].templateId),
                    onTap: () {
                      if (_selecting) {
                        _toggle(templates[i].templateId);
                      } else {
                        _edit(context, templates[i]);
                      }
                    },
                    onLongPress: () => _toggle(templates[i].templateId),
                  ),
                )
                    .animate(delay: (35 * i).ms)
                    .fadeIn(duration: 200.ms)
                    .slideY(begin: 0.12, end: 0, curve: Curves.easeOut),
              if (!_selecting && templates.length < maximumPockets)
                _AddRow(onTap: () => _add(context, templates.length)),
            ],
          ),
        ),
        if (_selecting) _removeBar(context, templates),
      ],
    );
  }

  Widget _removeBar(BuildContext context, List<PocketTemplateRow> templates) {
    final remaining = templates.length - _selected.length;
    final tooFew = remaining < minimumPockets;

    return Padding(
      padding: AppInsets.actionFooter,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (tooFew)
            Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.xs),
              child: Text(
                'That would leave $remaining. Keep at least $minimumPockets.',
                textAlign: TextAlign.center,
                style: AppTypography.captionSmall.copyWith(
                  color: AppColours.actionDeep,
                ),
              ),
            ),
          PrimaryButton(
            label: 'Remove ${_selected.length} '
                '${_selected.length == 1 ? 'pocket' : 'pockets'}',
            enabled: !tooFew,
            onPressed: () => _remove(context, _selected.toList()),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 160.ms).slideY(begin: 0.4, end: 0);
  }

  void _toggle(String templateId) => setState(() {
        if (!_selected.remove(templateId)) _selected.add(templateId);
      });

  Future<void> _remove(BuildContext context, List<String> ids) async {
    final confirmed = await _confirmRemoval(context, ids.length);
    if (!confirmed || !context.mounted) return;

    final outcome =
        await ref.read(pocketTemplateDaoProvider).removeAll(ids);
    if (!mounted) return;
    setState(_selected.clear);

    if (context.mounted) _announce(context, outcome);
  }

  /// Says what actually happened, because the two outcomes differ.
  ///
  /// A pocket that has been spent from is archived rather than deleted — the
  /// schema keeps it so that an old period still knows what its transactions
  /// were against. Telling the student "removed" when the name is still on last
  /// month's screen would be a lie they would catch.
  void _announce(BuildContext context, RemovalOutcome outcome) {
    final parts = <String>[
      if (outcome.deleted.isNotEmpty) '${outcome.deleted.length} deleted',
      if (outcome.archived.isNotEmpty)
        '${outcome.archived.length} archived, so past months keep their name',
    ];
    showAppSnack(context, parts.join(' · '));
  }

  Future<bool> _confirmRemoval(BuildContext context, int count) async {
    final result = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => _ConfirmDialog(
        title: 'Remove $count ${count == 1 ? 'pocket' : 'pockets'}?',
        message: 'Anything you have already spent from is archived rather than '
            'deleted, so past months still make sense. Pockets you have never '
            'used are removed for good.',
        confirmLabel: 'Remove',
        onConfirm: () => Navigator.of(dialogContext).pop(true),
        onCancel: () => Navigator.of(dialogContext).pop(false),
      ),
    );
    return result ?? false;
  }

  Future<void> _add(BuildContext context, int existingCount) async {
    final user = await ref.read(currentUserProvider.future);
    if (user == null || !context.mounted) return;

    final name = await _promptForName(context, title: 'New pocket');
    if (name == null || name.isEmpty || !context.mounted) return;

    await ref.read(pocketTemplateDaoProvider).createTemplate(
          userId: user.userId,
          name: name,
          isEssential: false,
          colourIndex: existingCount % 10,
          displayOrder: existingCount,
        );

    // A pocket added now has no budget_pocket row for this period, so make one
    // or it will not appear on Home until next month.
    final allowance = await ref.read(currentAllowanceProvider.future);
    if (allowance != null) {
      await ref.read(budgetPocketDaoProvider).instantiatePeriod(
            allowanceId: allowance.allowanceId,
            userId: user.userId,
          );
    }
  }

  Future<void> _edit(BuildContext context, PocketTemplateRow template) async {
    await showAppSheet<void>(
      context: context,
      child: _EditPocketSheet(template: template),
    );
  }

  Future<String?> _promptForName(
    BuildContext context, {
    required String title,
    String initial = '',
  }) async {
    final controller = TextEditingController(text: initial);
    final name = await showDialog<String>(
      context: context,
      builder: (dialogContext) => _NameDialog(
        title: title,
        controller: controller,
        onSave: () =>
            Navigator.of(dialogContext).pop(controller.text.trim()),
        onCancel: () => Navigator.of(dialogContext).pop(),
      ),
    );
    controller.dispose();
    return name;
  }
}

class _TemplateRow extends ConsumerWidget {
  const _TemplateRow({
    required this.template,
    required this.selecting,
    required this.selected,
    required this.onTap,
    required this.onLongPress,
  });

  final PocketTemplateRow template;
  final bool selecting;
  final bool selected;
  final VoidCallback onTap;
  final VoidCallback onLongPress;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return GestureDetector(
      onLongPress: onLongPress,
      behavior: HitTestBehavior.opaque,
      child: AppCard(
        onTap: onTap,
        background: selected ? AppColours.canvas : AppColours.card,
        border: selected ? AppColours.ink : AppColours.borderCard,
        child: Row(
          children: [
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 160),
              child: selecting
                  ? _SelectionTick(key: ValueKey(selected), selected: selected)
                  : CategorySwatch(
                      key: const ValueKey('swatch'),
                      colourIndex: template.colourIndex,
                    ),
            ),
            const SizedBox(width: AppSpacing.rowInnerGap),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    template.name,
                    style: AppTypography.rowTitle,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: AppSpacing.hair),
                  Text(
                    [
                      if (template.isEssential) 'Essential' else 'Optional',
                      _policyLabel(template.rolloverPolicy),
                    ].join(' · '),
                    style: AppTypography.micro,
                  ),
                ],
              ),
            ),
            if (!selecting)
              const AppIcon(
                AppIconData.chevronLeft,
                size: AppSizes.iconSmall,
                colour: AppColours.border,
              ),
          ],
        ),
      ),
    );
  }

  static String _policyLabel(RolloverPolicy policy) => switch (policy) {
        RolloverPolicy.carryOver => 'Carries over',
        RolloverPolicy.sweepToSavings => 'Sweeps to savings',
        RolloverPolicy.reset => 'Resets',
      };
}

class _SelectionTick extends StatelessWidget {
  const _SelectionTick({super.key, required this.selected});

  final bool selected;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: AppSizes.swatch,
      height: AppSizes.swatch,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: selected ? AppColours.ink : AppColours.card,
        border: Border.all(
          color: selected ? AppColours.ink : AppColours.border,
          width: 2,
        ),
        borderRadius: BorderRadius.circular(AppRadii.swatch),
      ),
      child: selected
          ? const AppIcon(
              AppIconData.check,
              size: AppSpacing.md,
              colour: AppColours.onInk,
            )
          : null,
    );
  }
}

class _AddRow extends StatelessWidget {
  const _AddRow({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: AppInsets.pocketRow,
        decoration: BoxDecoration(
          border: Border.all(color: AppColours.border),
          borderRadius: BorderRadius.circular(AppRadii.row),
        ),
        child: Row(
          children: [
            Container(
              width: AppSizes.swatch,
              height: AppSizes.swatch,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: AppColours.actionTint,
                borderRadius: BorderRadius.circular(AppRadii.swatch),
              ),
              child: const AppIcon(
                AppIconData.plus,
                size: AppSpacing.md,
                colour: AppColours.actionDeep,
              ),
            ),
            const SizedBox(width: AppSpacing.rowInnerGap),
            Text(
              'Add a pocket',
              style: AppTypography.rowTitle.copyWith(
                color: AppColours.actionDeep,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Everything about one pocket, in one sheet.
class _EditPocketSheet extends ConsumerWidget {
  const _EditPocketSheet({required this.template});

  final PocketTemplateRow template;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dao = ref.watch(pocketTemplateDaoProvider);

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionHeader(title: template.name),
        Padding(
          padding: AppInsets.gutter,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('COLOUR', style: AppTypography.eyebrowDark),
              const SizedBox(height: AppSpacing.sm),
              Wrap(
                spacing: AppSpacing.cardGap,
                runSpacing: AppSpacing.cardGap,
                children: [
                  for (var i = 0; i < AppCategoryColours.length; i++)
                    GestureDetector(
                      onTap: () => dao.setColour(template.templateId, i),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 150),
                        width: AppSizes.swatchPicker,
                        height: AppSizes.swatchPicker,
                        decoration: BoxDecoration(
                          color: AppCategoryColours.at(i),
                          borderRadius: BorderRadius.circular(AppRadii.control),
                          border: Border.all(
                            color: i == template.colourIndex
                                ? AppColours.ink
                                : AppColours.borderCard,
                            width: i == template.colourIndex ? 3 : 1,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: AppSpacing.lg),
              const Text('WHEN IT RUNS OUT', style: AppTypography.eyebrowDark),
              const SizedBox(height: AppSpacing.sm),
              SecondaryButton(
                label: template.isEssential
                    ? 'Essential · locks at the limit'
                    : 'Optional · warns only',
                radius: AppRadii.control,
                onPressed: () => dao.setEssential(
                  template.templateId,
                  !template.isEssential,
                ),
              ),
              const SizedBox(height: AppSpacing.lg),
              const Text('LEFTOVER MONEY', style: AppTypography.eyebrowDark),
              const SizedBox(height: AppSpacing.sm),
              for (final policy in RolloverPolicy.values)
                Padding(
                  padding: const EdgeInsets.only(bottom: AppSpacing.rowGap),
                  child: SecondaryButton(
                    label: _policyDescription(policy),
                    radius: AppRadii.control,
                    background: policy == template.rolloverPolicy
                        ? AppColours.canvas
                        : AppColours.card,
                    onPressed: () =>
                        dao.setRolloverPolicy(template.templateId, policy),
                  ),
                ),
              const SizedBox(height: AppSpacing.md),
            ],
          ),
        ),
      ],
    );
  }

  static String _policyDescription(RolloverPolicy policy) => switch (policy) {
        RolloverPolicy.carryOver => 'Carry it into next month',
        RolloverPolicy.sweepToSavings => 'Sweep it to savings',
        RolloverPolicy.reset => 'Start fresh each month',
      };
}

class _NameDialog extends StatelessWidget {
  const _NameDialog({
    required this.title,
    required this.controller,
    required this.onSave,
    required this.onCancel,
  });

  final String title;
  final TextEditingController controller;
  final VoidCallback onSave;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppColours.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadii.row),
      ),
      child: Padding(
        padding: AppInsets.banner,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: AppTypography.sectionHeader),
            const SizedBox(height: AppSpacing.sm),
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
              // A pocket name is prose, so this is one of the few places a
              // keyboard is the right control.
              child: TextField(
                controller: controller,
                autofocus: true,
                cursorColor: AppColours.action,
                style: AppTypography.rowTitle,
                decoration: const InputDecoration.collapsed(
                  hintText: 'Stokvel, Gym, Data…',
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            Row(
              children: [
                Expanded(
                  child: SecondaryButton(
                    label: 'Cancel',
                    radius: AppRadii.control,
                    onPressed: onCancel,
                  ),
                ),
                const SizedBox(width: AppSpacing.xs),
                Expanded(
                  child: CompactButton(label: 'Save', onPressed: onSave),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _ConfirmDialog extends StatelessWidget {
  const _ConfirmDialog({
    required this.title,
    required this.message,
    required this.confirmLabel,
    required this.onConfirm,
    required this.onCancel,
  });

  final String title;
  final String message;
  final String confirmLabel;
  final VoidCallback onConfirm;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: AppColours.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadii.row),
      ),
      child: Padding(
        padding: AppInsets.banner,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: AppTypography.sectionHeader),
            const SizedBox(height: AppSpacing.xs),
            Text(message, style: AppTypography.captionSmall),
            const SizedBox(height: AppSpacing.md),
            Row(
              children: [
                Expanded(
                  child: SecondaryButton(
                    label: 'Keep them',
                    radius: AppRadii.control,
                    onPressed: onCancel,
                  ),
                ),
                const SizedBox(width: AppSpacing.xs),
                Expanded(
                  child: CompactButton(
                    label: confirmLabel,
                    onPressed: onConfirm,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
