import 'package:flutter/material.dart'
    show InputDecoration, TextField, showModalBottomSheet;
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../domain/models/pocket.dart';
import '../providers/log_spend_controller.dart';
import '../providers/session_providers.dart';
import '../widgets/app_icons.dart';
import '../widgets/list_states.dart';
import '../widgets/primitives.dart';

/// Screen 04. Opens over whatever the student was looking at, because logging a
/// spend is something you do to a screen, not somewhere you navigate to.
class LogSpendScreen extends ConsumerWidget {
  const LogSpendScreen({super.key, this.initialPocketId});

  final String? initialPocketId;

  static Future<void> open(BuildContext context, {String? initialPocketId}) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColours.surface,
      barrierColor: AppColours.ink.withValues(alpha: 0.45),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppRadii.screen),
        ),
      ),
      builder: (_) => FractionallySizedBox(
        heightFactor: 0.94,
        child: LogSpendScreen(initialPocketId: initialPocketId),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pockets = ref.watch(pocketsProvider);

    return SafeArea(
      top: false,
      child: switch (pockets) {
        AsyncError(:final error) => ErrorState(error: error),
        AsyncLoading() => const LoadingState(),
        AsyncValue(:final value?) when value.isEmpty => const EmptyState(
            icon: AppIconData.wallet,
            title: 'No pockets to spend from',
            message: 'Set up your pockets and divide the month first.',
          ),
        AsyncValue(:final value?) => _LogSpendBody(
            pockets: value,
            initialPocketId: initialPocketId,
          ),
      },
    );
  }
}

class _LogSpendBody extends ConsumerStatefulWidget {
  const _LogSpendBody({required this.pockets, this.initialPocketId});

  final List<Pocket> pockets;
  final String? initialPocketId;

  @override
  ConsumerState<_LogSpendBody> createState() => _LogSpendBodyState();
}

class _LogSpendBodyState extends ConsumerState<_LogSpendBody> {
  @override
  void initState() {
    super.initState();
    // A spend started from a pocket's own screen arrives with that pocket
    // already chosen.
    final pocketId = widget.initialPocketId;
    if (pocketId != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final controller = ref.read(logSpendControllerProvider.notifier);
        final first = ref.read(logSpendControllerProvider).lines.first;
        controller.setPocket(first.id, pocketId);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final draft = ref.watch(logSpendControllerProvider);
    final controller = ref.read(logSpendControllerProvider.notifier);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: AppInsets.modalHeader,
          child: Row(
            children: [
              const Expanded(
                child: Text('Log a spend', style: AppTypography.screenTitle),
              ),
              CircleIconButton(
                icon: AppIconData.close,
                semanticLabel: 'Close',
                size: AppSizes.iconButtonSmall,
                iconSize: AppSizes.iconTiny - 2,
                onPressed: () {
                  controller.reset();
                  Navigator.of(context).maybePop();
                },
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.md,
            0,
            AppSpacing.md,
            AppSpacing.sm,
          ),
          child: Row(
            children: [
              Expanded(
                child: _ModeButton(
                  icon: AppIconData.camera,
                  label: 'Scan receipt',
                  selected: draft.mode == SpendEntryMode.scan,
                  onTap: () => controller.setMode(SpendEntryMode.scan),
                ),
              ),
              const SizedBox(width: AppSpacing.cardGap),
              Expanded(
                child: _ModeButton(
                  icon: AppIconData.pencil,
                  label: 'Enter by hand',
                  selected: draft.mode == SpendEntryMode.byHand,
                  onTap: () => controller.setMode(SpendEntryMode.byHand),
                ),
              ),
            ],
          ),
        ),
        if (draft.mode == SpendEntryMode.scan)
          const Padding(
            padding: AppInsets.gutter,
            child: _ScanPlaceholder(),
          ),
        Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.lg,
            AppSpacing.md,
            AppSpacing.lg,
            AppSpacing.xs,
          ),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  '${draft.lines.length} '
                  '${draft.lines.length == 1 ? 'item' : 'items'}'
                  '${draft.reviewCount > 0 ? ' · ${draft.reviewCount} to check' : ''}',
                  style: AppTypography.rowAmount,
                ),
              ),
              GestureDetector(
                onTap: controller.addLine,
                behavior: HitTestBehavior.opaque,
                child: Text('Add another', style: AppTypography.link),
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView.separated(
            padding: AppInsets.gutter,
            itemCount: draft.lines.length,
            separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.allocGap),
            itemBuilder: (context, index) => _LineCard(
              key: ValueKey(draft.lines[index].id),
              line: draft.lines[index],
              pockets: widget.pockets,
              onRemove: draft.lines.length == 1
                  ? null
                  : () => controller.removeLine(draft.lines[index].id),
            ),
          ),
        ),
        if (draft.pendingOverride != null)
          Padding(
            padding: AppInsets.gutter,
            child: _OverridePanel(
              request: draft.pendingOverride!,
              onCancel: controller.dismissOverride,
              onNominate: controller.nominateSource,
              onConfirm: () async {
                final done = await controller.confirmOverride();
                if (done && context.mounted) Navigator.of(context).maybePop();
              },
            ),
          ),
        _Footer(draft: draft),
      ],
    );
  }
}

/// The scan affordance.
///
/// Receipt OCR is out of scope for this session. The frame is the mockup's, and
/// it says plainly that the feature is not here yet rather than pretending to
/// capture something.
class _ScanPlaceholder extends StatelessWidget {
  const _ScanPlaceholder();

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: AppSizes.captureCard,
      child: Stack(
        children: [
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: AppColours.ink,
                borderRadius: BorderRadius.circular(AppRadii.row),
              ),
            ),
          ),
          for (final corner in _Corner.values)
            Positioned(
              left: corner.isLeft ? AppSpacing.md + 2 : null,
              right: corner.isLeft ? null : AppSpacing.md + 2,
              top: corner.isTop ? AppSpacing.md : null,
              bottom: corner.isTop ? null : AppSpacing.md,
              child: _Bracket(corner: corner),
            ),
          const Center(
            child: Padding(
              padding: EdgeInsets.symmetric(horizontal: AppSpacing.xxl),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Scanning is not in this build',
                    style: AppTypography.rowAmount,
                    textAlign: TextAlign.center,
                  ),
                  SizedBox(height: AppSpacing.xxs),
                  Text(
                    'Enter the lines by hand for now.',
                    style: AppTypography.captionSmall,
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

enum _Corner {
  topLeft(true, true),
  topRight(false, true),
  bottomLeft(true, false),
  bottomRight(false, false);

  const _Corner(this.isLeft, this.isTop);
  final bool isLeft;
  final bool isTop;
}

class _Bracket extends StatelessWidget {
  const _Bracket({required this.corner});

  final _Corner corner;

  @override
  Widget build(BuildContext context) {
    const side = BorderSide(color: AppColours.accentLime, width: 2);
    return SizedBox(
      width: AppSizes.bracket,
      height: AppSizes.bracket,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: Border(
            left: corner.isLeft ? side : BorderSide.none,
            right: corner.isLeft ? BorderSide.none : side,
            top: corner.isTop ? side : BorderSide.none,
            bottom: corner.isTop ? BorderSide.none : side,
          ),
          borderRadius: BorderRadius.only(
            topLeft: Radius.circular(
              corner == _Corner.topLeft ? AppRadii.bracket : 0,
            ),
            topRight: Radius.circular(
              corner == _Corner.topRight ? AppRadii.bracket : 0,
            ),
            bottomLeft: Radius.circular(
              corner == _Corner.bottomLeft ? AppRadii.bracket : 0,
            ),
            bottomRight: Radius.circular(
              corner == _Corner.bottomRight ? AppRadii.bracket : 0,
            ),
          ),
        ),
      ),
    );
  }
}

class _ModeButton extends StatelessWidget {
  const _ModeButton({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final AppIconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.sm + 1,
          vertical: AppSpacing.sm,
        ),
        decoration: BoxDecoration(
          color: AppColours.card,
          border: Border.all(
            color: selected ? AppColours.action : AppColours.border,
            width: selected ? 2 : 1,
          ),
          borderRadius: BorderRadius.circular(AppRadii.row),
        ),
        child: Row(
          children: [
            AppIcon(
              icon,
              size: AppSizes.iconSmall,
              colour: selected ? AppColours.actionDeep : AppColours.inkBody,
            ),
            const SizedBox(width: AppSpacing.cardGap),
            Flexible(
              child: Text(
                label,
                style: AppTypography.label.copyWith(
                  fontWeight: FontWeight.w700,
                  color: selected ? AppColours.ink : AppColours.inkBody,
                ),
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// One line: what it was, how much, and which pocket it comes out of.
class _LineCard extends ConsumerStatefulWidget {
  const _LineCard({
    super.key,
    required this.line,
    required this.pockets,
    this.onRemove,
  });

  final SpendLine line;
  final List<Pocket> pockets;
  final VoidCallback? onRemove;

  @override
  ConsumerState<_LineCard> createState() => _LineCardState();
}

class _LineCardState extends ConsumerState<_LineCard> {
  late final TextEditingController _amount;
  late final TextEditingController _description;

  @override
  void initState() {
    super.initState();
    _amount = TextEditingController(
      text: widget.line.amount.isZero
          ? ''
          : widget.line.amount.format(showCents: true).replaceAll('R', ''),
    );
    _description = TextEditingController(text: widget.line.description);
  }

  @override
  void dispose() {
    _amount.dispose();
    _description.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = ref.read(logSpendControllerProvider.notifier);
    final line = widget.line;

    return AppCard(
      padding: AppInsets.itemRow,
      background: line.needsReview ? AppColours.cardDanger : AppColours.card,
      border: line.needsReview
          ? AppColours.borderDanger
          : AppColours.borderCard,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: _PlainField(
                  controller: _description,
                  hint: 'What was it?',
                  style: AppTypography.label.copyWith(
                    fontWeight: FontWeight.w600,
                    color: AppColours.ink,
                  ),
                  onChanged: (value) =>
                      controller.setDescription(line.id, value),
                ),
              ),
              if (line.needsReview) ...[
                const SizedBox(width: AppSpacing.xs),
                Container(
                  padding: AppInsets.badge,
                  decoration: BoxDecoration(
                    color: AppColours.borderDanger,
                    borderRadius: BorderRadius.circular(AppRadii.pill),
                  ),
                  child: Text(
                    'NEEDS REVIEW',
                    style: AppTypography.badge.copyWith(
                      color: AppColours.actionDeep,
                    ),
                  ),
                ),
              ],
              if (widget.onRemove != null) ...[
                const SizedBox(width: AppSpacing.xs),
                GestureDetector(
                  onTap: widget.onRemove,
                  behavior: HitTestBehavior.opaque,
                  child: const AppIcon(
                    AppIconData.close,
                    size: AppSpacing.sm,
                    colour: AppColours.inkFaint,
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: AppSpacing.cardGap),
          Row(
            children: [
              SizedBox(
                width: AppSizes.amountField,
                child: Container(
                  padding: AppInsets.input,
                  decoration: BoxDecoration(
                    color: AppColours.canvas,
                    border: Border.all(color: AppColours.border),
                    borderRadius: BorderRadius.circular(AppRadii.input),
                  ),
                  child: _PlainField(
                    controller: _amount,
                    hint: '0,00',
                    align: TextAlign.right,
                    keyboardType:
                        const TextInputType.numberWithOptions(decimal: true),
                    style: AppTypography.controlValue,
                    onChanged: (value) => controller.setAmount(
                      line.id,
                      Money.tryParse(value) ?? Money.zero,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: _PocketPicker(
                  pockets: widget.pockets,
                  selectedId: line.pocketId,
                  onSelected: (id) => controller.setPocket(line.id, id),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// A text field with the chrome stripped, so the card around it provides the
/// styling and no two inputs in the app can drift apart.
class _PlainField extends StatelessWidget {
  const _PlainField({
    required this.controller,
    required this.hint,
    required this.style,
    required this.onChanged,
    this.align = TextAlign.start,
    this.keyboardType,
  });

  final TextEditingController controller;
  final String hint;
  final TextStyle style;
  final ValueChanged<String> onChanged;
  final TextAlign align;
  final TextInputType? keyboardType;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      style: style,
      textAlign: align,
      keyboardType: keyboardType,
      cursorColor: AppColours.action,
      onChanged: onChanged,
      decoration: InputDecoration.collapsed(
        hintText: hint,
        hintStyle: style.copyWith(color: AppColours.inkFaint),
      ),
    );
  }
}

/// Which pocket the line comes out of.
class _PocketPicker extends StatelessWidget {
  const _PocketPicker({
    required this.pockets,
    required this.selectedId,
    required this.onSelected,
  });

  final List<Pocket> pockets;
  final String? selectedId;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final selected =
        pockets.where((p) => p.pocketId == selectedId).firstOrNull;

    return GestureDetector(
      onTap: () => _choose(context),
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: AppInsets.input,
        decoration: BoxDecoration(
          color: AppColours.canvas,
          border: Border.all(color: AppColours.border),
          borderRadius: BorderRadius.circular(AppRadii.input),
        ),
        child: Row(
          children: [
            if (selected != null) ...[
              CategorySwatch(
                colourIndex: selected.colourIndex,
                size: AppSpacing.sm,
                radius: AppRadii.bracket,
              ),
              const SizedBox(width: AppSpacing.rowGap),
            ],
            Expanded(
              child: Text(
                selected?.name ?? 'Choose a pocket',
                style: AppTypography.captionStrong.copyWith(
                  fontSize: 12,
                  color: selected == null
                      ? AppColours.inkFaint
                      : AppColours.ink,
                ),
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const AppIcon(
              AppIconData.chevronDown,
              size: AppSpacing.pillGap,
              colour: AppColours.inkFaint,
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _choose(BuildContext context) async {
    final chosen = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppColours.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(AppRadii.hero)),
      ),
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SectionHeader(title: 'Which pocket?'),
            Flexible(
              child: ListView.separated(
                shrinkWrap: true,
                padding: AppInsets.gutter,
                itemCount: pockets.length,
                separatorBuilder: (_, _) =>
                    const SizedBox(height: AppSpacing.rowGap),
                itemBuilder: (_, i) {
                  final pocket = pockets[i];
                  return AppCard(
                    onTap: () =>
                        Navigator.of(sheetContext).pop(pocket.pocketId),
                    child: Row(
                      children: [
                        CategorySwatch(colourIndex: pocket.colourIndex),
                        const SizedBox(width: AppSpacing.rowInnerGap),
                        Expanded(
                          child: Text(
                            pocket.name,
                            style: AppTypography.rowTitle,
                          ),
                        ),
                        Text(
                          pocket.pocketId == selectedId ? '✓' : '',
                          style: AppTypography.rowAmount,
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: AppSpacing.md),
          ],
        ),
      ),
    );
    if (chosen != null) onSelected(chosen);
  }
}

/// Step two of the override: name the pocket the money comes from.
class _OverridePanel extends StatelessWidget {
  const _OverridePanel({
    required this.request,
    required this.onCancel,
    required this.onNominate,
    required this.onConfirm,
  });

  final OverrideRequest request;
  final VoidCallback onCancel;
  final ValueChanged<String> onNominate;
  final VoidCallback onConfirm;

  @override
  Widget build(BuildContext context) {
    final refusal = request.refusal;
    final amount = refusal.shortfall.isPositive
        ? refusal.shortfall
        : Money.zero;

    return Container(
      padding: AppInsets.banner,
      decoration: BoxDecoration(
        color: AppColours.cardDanger,
        border: Border.all(color: AppColours.ink, width: 2),
        borderRadius: BorderRadius.circular(AppRadii.row),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            refusal.hasNoSources
                ? '${refusal.pocketName} is at its limit'
                : 'Step 2 — take it from another pocket',
            style: AppTypography.bannerTitle.copyWith(color: AppColours.ink),
          ),
          const SizedBox(height: AppSpacing.rowGap),
          Text(
            refusal.hasNoSources
                ? 'Nothing else has a surplus to move. Adjust your split, or '
                    'let this one wait.'
                : '${refusal.pocketName} is ${amount.format()} short. Choose '
                    'where that comes from.',
            style: AppTypography.captionSmall,
          ),
          if (!refusal.hasNoSources) ...[
            const SizedBox(height: AppSpacing.sm),
            Wrap(
              spacing: AppSpacing.xs,
              runSpacing: AppSpacing.xs,
              children: [
                for (final source in refusal.sources)
                  AppChip(
                    label: '${source.name} · '
                        '${source.surplus.format(showCents: false)}',
                    selected: request.sourceTemplateId == source.templateId,
                    padding: AppInsets.chipSmall,
                    onTap: () => onNominate(source.templateId),
                  ),
              ],
            ),
          ],
          const SizedBox(height: AppSpacing.sm),
          Row(
            children: [
              SecondaryButton(
                label: 'Cancel',
                onPressed: onCancel,
                background: AppColours.canvas,
                radius: AppRadii.control,
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.md,
                  vertical: AppSpacing.sm,
                ),
              ),
              const SizedBox(width: AppSpacing.cardGap),
              if (!refusal.hasNoSources)
                Expanded(
                  child: request.sourceTemplateId == null
                      ? const _DisabledConfirm()
                      : CompactButton(
                          label: 'Move ${amount.format(showCents: false)} '
                              'and unlock',
                          onPressed: onConfirm,
                        ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _DisabledConfirm extends StatelessWidget {
  const _DisabledConfirm();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: AppInsets.compactButton,
      decoration: BoxDecoration(
        color: AppColours.border,
        borderRadius: BorderRadius.circular(AppRadii.control),
      ),
      child: Text(
        'Choose a pocket first',
        textAlign: TextAlign.center,
        style: AppTypography.buttonSmall.copyWith(color: AppColours.inkMuted),
      ),
    );
  }
}

class _Footer extends ConsumerWidget {
  const _Footer({required this.draft});

  final LogSpendDraft draft;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.read(logSpendControllerProvider.notifier);

    return Container(
      color: AppColours.surface,
      padding: AppInsets.modalFooter,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (draft.warning != null)
            Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.xs),
              child: Text(
                draft.warning!,
                textAlign: TextAlign.center,
                style: AppTypography.captionSmall.copyWith(
                  color: AppColours.actionDeep,
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.xxs,
              0,
              AppSpacing.xxs,
              AppSpacing.rowInnerGap,
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Expanded(
                  child: Text(
                    'Total',
                    style: AppTypography.label.copyWith(
                      fontSize: 13,
                      color: AppColours.inkBody,
                    ),
                  ),
                ),
                Text(
                  draft.total.format(),
                  style: AppTypography.screenTitleLarge,
                ),
              ],
            ),
          ),
          PrimaryButton(
            label: draft.saving
                ? 'Saving…'
                : draft.saved
                    ? 'Logged'
                    : 'Confirm and split',
            enabled: draft.canConfirm,
            onPressed: () async {
              final done = await controller.confirm();
              if (done && context.mounted) {
                controller.reset();
                Navigator.of(context).maybePop();
              }
            },
          ),
        ],
      ),
    );
  }
}
