import 'package:flutter/material.dart'
    show Dialog, InputDecoration, Material, RoundedRectangleBorder, TextField, showDialog;
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../core/theme/pocket_health_colours.dart';
import '../data/database.dart';
import '../domain/models/pocket.dart';
import '../domain/rules/pocket_calculations.dart';
import '../providers/database_providers.dart';
import '../providers/session_providers.dart';
import '../widgets/app_icons.dart';
import '../widgets/list_states.dart';
import '../widgets/pocket_row.dart';
import '../widgets/primitives.dart';
import 'log_spend_screen.dart';

/// Screen 02. One pocket, and — when it is locked — the two deliberate steps
/// out of that.
class PocketDetailScreen extends ConsumerWidget {
  const PocketDetailScreen({super.key, required this.pocketId});

  final String pocketId;

  static Route<void> route(String pocketId) => PageRouteBuilder<void>(
        pageBuilder: (_, _, _) => PocketDetailScreen(pocketId: pocketId),
        transitionsBuilder: (_, animation, _, child) => FadeTransition(
          opacity: animation,
          child: child,
        ),
      );

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pocket = ref.watch(pocketByIdProvider(pocketId));

    return Material(
      color: AppColours.surface,
      child: SafeArea(
        child: switch (pocket) {
          AsyncError(:final error) => ErrorState(error: error),
          AsyncLoading() => const LoadingState(),
          AsyncValue(value: null) => const EmptyState(
              icon: AppIconData.wallet,
              title: 'That pocket is gone',
              message: 'It may have been archived. Old periods keep their own '
                  'copy of the name.',
            ),
          AsyncValue(:final value?) => _DetailBody(pocket: value),
        },
      ),
    );
  }
}

class _DetailBody extends ConsumerWidget {
  const _DetailBody({required this.pocket});

  final Pocket pocket;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final calculation = calculatePocket(pocket);
    final palette = PocketHealthColours.of(calculation.health);
    final period = ref.watch(currentPeriodProvider);
    final daysLeft = ref
        .watch(dashboardProvider)
        .maybeWhen(data: (d) => d?.velocity.daysRemaining, orElse: () => null);
    final transactions = ref.watch(pocketTransactionsProvider(pocket.pocketId!));
    final badge = PocketRow.badgeFor(calculation);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: AppInsets.pushedHeader,
          child: Row(
            children: [
              CircleIconButton(
                icon: AppIconData.chevronLeft,
                semanticLabel: 'Back',
                onPressed: () => Navigator.of(context).maybePop(),
              ),
              const SizedBox(width: AppSpacing.sm),
              CategorySwatch(
                colourIndex: pocket.colourIndex,
                size: AppSizes.swatchTiny,
                radius: AppRadii.swatchSmall,
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Text(
                  pocket.name,
                  style: AppTypography.screenTitle,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: AppInsets.gutter,
          child: AppCard(
            padding: EdgeInsets.zero,
            clip: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  // A wash of the pocket's own colour, so the card belongs to
                  // this pocket without another swatch being needed.
                  color: AppCategoryColours.at(pocket.colourIndex)
                      .withValues(alpha: 0.09),
                  padding: AppInsets.detailHeader,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Expanded(
                            child: Text(
                              'THIS MONTH',
                              style: AppTypography.eyebrowDark,
                            ),
                          ),
                          if (badge != null)
                            StatusBadge(
                              label: badge,
                              health: calculation.health,
                            ),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.rowGap),
                      Text(
                        calculation.remaining.format(showCents: false),
                        style: AppTypography.balanceLarge,
                      ),
                      const SizedBox(height: AppSpacing.hair),
                      Text(
                        'remaining of '
                        '${calculation.base.format(showCents: false)} allocated',
                        style: AppTypography.label.copyWith(
                          fontWeight: FontWeight.w400,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.barGutter),
                      ProgressBar(
                        value: calculation.spentFraction,
                        fill: palette.bar,
                        height: AppSizes.barMedium,
                      ),
                    ],
                  ),
                ),
                const _Divider(),
                Row(
                  children: [
                    _Stat(
                      value: pocket.allocated.format(showCents: false),
                      caption: 'Allocated',
                    ),
                    const _VerticalDivider(),
                    _Stat(
                      value: pocket.spent.format(showCents: false),
                      caption: 'Spent',
                    ),
                    const _VerticalDivider(),
                    _Stat(
                      value: '${daysLeft ?? period.lengthInDays}',
                      caption: 'Days left',
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SectionHeader(
          title: 'Recent in this pocket',
          padding: AppInsets.sectionHeaderPushed,
        ),
        Expanded(
          child: switch (transactions) {
            AsyncError(:final error) => ErrorState(error: error),
            AsyncLoading() => const LoadingState(),
            AsyncValue(:final value?) when value.isEmpty => const EmptyState(
                icon: AppIconData.pencil,
                title: 'Nothing logged yet',
                message: 'Spends you log against this pocket show up here, '
                    'newest first.',
              ),
            AsyncValue(:final value?) => ListView.separated(
                padding: AppInsets.gutter,
                itemCount: value.length,
                separatorBuilder: (_, _) =>
                    const SizedBox(height: AppSpacing.rowGap),
                itemBuilder: (_, i) => _TransactionRow(row: value[i]),
              ),
          },
        ),
        _DetailFooter(pocket: pocket, calculation: calculation),
      ],
    );
  }
}

class _Divider extends StatelessWidget {
  const _Divider();

  @override
  Widget build(BuildContext context) => Container(
        height: 1,
        color: AppColours.borderCard,
      );
}

class _VerticalDivider extends StatelessWidget {
  const _VerticalDivider();

  @override
  Widget build(BuildContext context) => Container(
        width: 1,
        height: AppSpacing.xxl,
        color: AppColours.borderCard,
      );
}

class _Stat extends StatelessWidget {
  const _Stat({required this.value, required this.caption});

  final String value;
  final String caption;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Padding(
        padding: AppInsets.statCell,
        child: Column(
          children: [
            Text(value, style: AppTypography.sectionHeader),
            const SizedBox(height: AppSpacing.hair),
            Text(caption, style: AppTypography.statCaption),
          ],
        ),
      ),
    );
  }
}

class _TransactionRow extends StatelessWidget {
  const _TransactionRow({required this.row});

  final TransactionRow row;

  @override
  Widget build(BuildContext context) {
    final occurred = DateTime.parse(row.occurredAt);
    return AppCard(
      padding: AppInsets.txnRow,
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  row.description?.isNotEmpty == true
                      ? row.description!
                      : 'Spend',
                  style: AppTypography.bodyStrong,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: AppSpacing.hair),
                Row(
                  children: [
                    Text(_shortDate(occurred), style: AppTypography.micro),
                    if (row.wasOverride) ...[
                      const SizedBox(width: AppSpacing.rowGap),
                      Text(
                        'override',
                        style: AppTypography.micro.copyWith(
                          fontWeight: FontWeight.w700,
                          color: AppColours.actionDeep,
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Text(
            Money(row.amountCents).format(),
            style: AppTypography.rowAmount,
          ),
        ],
      ),
    );
  }

  static String _shortDate(DateTime date) =>
      '${date.day} ${_months[date.month - 1]}';

  static const List<String> _months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
}

/// The override call to action, and the pocket's own settings.
class _DetailFooter extends ConsumerWidget {
  const _DetailFooter({required this.pocket, required this.calculation});

  final Pocket pocket;
  final PocketCalculation calculation;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Padding(
      padding: AppInsets.actionFooter,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (calculation.isLocked)
            _OverrideCallToAction(pocket: pocket)
          else
            _LogSpendCallToAction(pocket: pocket),
          const SizedBox(height: AppSpacing.pillGap),
          // `is_essential` is the student's to set, on any pocket including one
          // they invented, and it is what turns the acute alert into a lock. The
          // mockup's own three actions are below, unchanged; this needed a place
          // and there was none.
          SecondaryButton(
            label: pocket.isEssential
                ? 'Essential · locks at the limit'
                : 'Not essential · warns only',
            onPressed: () => ref
                .read(pocketTemplateDaoProvider)
                .setEssential(pocket.templateId, !pocket.isEssential),
            radius: AppRadii.control,
            background: pocket.isEssential
                ? AppColours.canvas
                : AppColours.card,
          ),
          const SizedBox(height: AppSpacing.xs),
          Row(
            children: [
              Expanded(
                child: SecondaryButton(
                  label: 'Rename',
                  onPressed: () => _rename(context, ref, pocket),
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: SecondaryButton(
                  label: 'Change colour',
                  onPressed: () => ref.read(pocketTemplateDaoProvider).setColour(
                        pocket.templateId,
                        (pocket.colourIndex + 1) % AppCategoryColours.length,
                      ),
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: SecondaryButton(
                  label: 'Deactivate',
                  muted: true,
                  onPressed: () async {
                    await ref
                        .read(pocketTemplateDaoProvider)
                        .archive(pocket.templateId);
                    if (context.mounted) Navigator.of(context).maybePop();
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// A pocket keeps its identity across months, so renaming it renames it
  /// everywhere — including on periods that have already closed. That is the
  /// point of the template living at user level.
  Future<void> _rename(
    BuildContext context,
    WidgetRef ref,
    Pocket pocket,
  ) async {
    final controller = TextEditingController(text: pocket.name);
    final name = await showDialog<String>(
      context: context,
      builder: (dialogContext) => Dialog(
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
              const Text('Rename pocket', style: AppTypography.sectionHeader),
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
                child: TextField(
                  controller: controller,
                  autofocus: true,
                  cursorColor: AppColours.action,
                  style: AppTypography.rowTitle,
                  decoration: const InputDecoration.collapsed(hintText: 'Name'),
                ),
              ),
              const SizedBox(height: AppSpacing.sm),
              Row(
                children: [
                  Expanded(
                    child: SecondaryButton(
                      label: 'Cancel',
                      radius: AppRadii.control,
                      onPressed: () => Navigator.of(dialogContext).pop(),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: CompactButton(
                      label: 'Save',
                      onPressed: () =>
                          Navigator.of(dialogContext).pop(controller.text.trim()),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
    controller.dispose();

    if (name != null && name.isNotEmpty && name != pocket.name) {
      await ref.read(pocketTemplateDaoProvider).rename(pocket.templateId, name);
    }
  }
}

/// Step one of the override: a refusal that explains itself.
class _OverrideCallToAction extends StatelessWidget {
  const _OverrideCallToAction({required this.pocket});

  final Pocket pocket;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => LogSpendScreen.open(context, initialPocketId: pocket.pocketId),
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: AppInsets.bannerClosed,
        decoration: BoxDecoration(
          color: AppColours.actionDeep,
          border: Border.all(color: AppColours.ink, width: 2),
          borderRadius: BorderRadius.circular(AppRadii.row),
        ),
        child: Row(
          children: [
            const AppIcon(
              AppIconData.lock,
              size: AppSizes.iconSmall,
              colour: AppColours.onAction,
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Override this pocket',
                    style: AppTypography.bannerTitle,
                  ),
                  const SizedBox(height: 1),
                  Text(
                    'Two steps. Money has to come from somewhere.',
                    style: AppTypography.captionSmall.copyWith(
                      height: 1.2,
                      color: AppColours.onAction.withValues(alpha: 0.82),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LogSpendCallToAction extends StatelessWidget {
  const _LogSpendCallToAction({required this.pocket});

  final Pocket pocket;

  @override
  Widget build(BuildContext context) {
    return PrimaryButton(
      label: 'Log a spend here',
      onPressed: () =>
          LogSpendScreen.open(context, initialPocketId: pocket.pocketId),
    );
  }
}
