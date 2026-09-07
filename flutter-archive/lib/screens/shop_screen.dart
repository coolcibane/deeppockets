import 'package:flutter/material.dart' show InputDecoration, TextField;
import 'package:flutter/widgets.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../domain/models/pocket_health.dart';
import '../domain/rules/geo.dart';
import '../domain/rules/product_search.dart';
import '../providers/shop_controller.dart';
import '../widgets/app_icons.dart';
import '../widgets/list_states.dart';
import '../widgets/primitives.dart';

/// Screen 05. Unit price is the headline, not the shelf price.
///
/// R99,99 for 5 kg beats R24,99 for 1 kg, and a student cannot see that from
/// the shelf. Burying rand-per-kilogram as small grey text would defeat the one
/// thing this screen exists to do, so it is the biggest number on every card.
class ShopScreen extends ConsumerStatefulWidget {
  const ShopScreen({super.key});

  @override
  ConsumerState<ShopScreen> createState() => _ShopScreenState();
}

class _ShopScreenState extends ConsumerState<ShopScreen> {
  final _search = TextEditingController();

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = ref.watch(shopControllerProvider);
    final results = ref.watch(shopResultsProvider);
    final controller = ref.read(shopControllerProvider.notifier);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.md,
            AppSpacing.pushedTop,
            AppSpacing.md,
            0,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: AppInsets.searchPill,
                decoration: BoxDecoration(
                  color: AppColours.card,
                  border: Border.all(color: AppColours.border),
                  borderRadius: BorderRadius.circular(AppRadii.pill),
                ),
                child: Row(
                  children: [
                    const AppIcon(
                      AppIconData.search,
                      size: AppSizes.iconTiny,
                      colour: AppColours.inkFaint,
                    ),
                    const SizedBox(width: AppSpacing.pillGap),
                    Expanded(
                      // A product name is prose, so this is one of the few
                      // places a keyboard is the right control.
                      child: TextField(
                        controller: _search,
                        onChanged: controller.setText,
                        cursorColor: AppColours.action,
                        style: AppTypography.rowTitle,
                        decoration: InputDecoration.collapsed(
                          hintText: 'rice, maize meal, washing powder…',
                          hintStyle: AppTypography.rowTitle.copyWith(
                            color: AppColours.inkFaint,
                          ),
                        ),
                      ),
                    ),
                    if (query.filters.budgetCap != null)
                      Container(
                        padding: AppInsets.heroChip,
                        decoration: BoxDecoration(
                          color: AppColours.canvas,
                          borderRadius: BorderRadius.circular(AppRadii.pill),
                        ),
                        child: Text(
                          'Cap ${query.filters.budgetCap!.format(showCents: false)}',
                          style: AppTypography.micro.copyWith(
                            fontWeight: FontWeight.w700,
                            color: AppColours.inkMuted,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.rowInnerGap),
              _FilterRow(query: query),
            ],
          ),
        ),
        Expanded(
          child: switch (results) {
            AsyncError(:final error) => ErrorState(error: error),
            AsyncLoading() => const LoadingState(label: 'Searching'),
            AsyncValue() when query.isEmpty => const EmptyState(
                icon: AppIconData.search,
                title: 'What are you buying?',
                message: 'Search a product and every shop nearby is compared by '
                    'price per kilogram, not by the price on the shelf.',
              ),
            AsyncValue(:final value?) when value.isEmpty =>
              _NoResults(results: value, query: query),
            AsyncValue(:final value?) => _Results(results: value),
          },
        ),
      ],
    );
  }
}

/// The filters, as chips. Each one states what it does when it is on.
class _FilterRow extends ConsumerWidget {
  const _FilterRow({required this.query});

  final ShopQuery query;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final controller = ref.read(shopControllerProvider.notifier);
    final filters = query.filters;

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final cap in const [60, 120, 250])
            Padding(
              padding: const EdgeInsets.only(right: AppSpacing.allocGap),
              child: AppChip(
                label: 'Under R$cap',
                selected: filters.budgetCap == Money.rands(cap),
                padding: AppInsets.chipSmall,
                onTap: () => controller.setBudgetCap(
                  filters.budgetCap == Money.rands(cap)
                      ? null
                      : Money.rands(cap),
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.only(right: AppSpacing.allocGap),
            child: AppChip(
              label: 'Within 2 km',
              selected: filters.radiusKm <= 2,
              padding: AppInsets.chipSmall,
              onTap: () => controller.setRadius(
                filters.radiusKm <= 2 ? SearchFilters.defaultRadiusKm : 2,
              ),
            ),
          ),
          if (!filters.isUnfiltered)
            AppChip(
              label: 'Clear',
              padding: AppInsets.chipSmall,
              onTap: controller.clearFilters,
            ),
        ],
      ),
    );
  }
}

class _Results extends StatelessWidget {
  const _Results({required this.results});

  final ShopResults results;

  /// The price id of the lowest unit price in the field, or null when nothing
  /// here can be compared.
  ///
  /// Only ever compares within one unit — rand per kilogram against rand per
  /// litre is not a comparison, so a mixed result set gets no badge at all
  /// rather than a wrong one.
  static String? _cheapestPerUnit(List<ShopResult> results) {
    final comparable =
        results.where((r) => r.offer.hasComparableUnitPrice).toList();
    if (comparable.isEmpty) return null;

    final units = comparable.map((r) => r.offer.unitPrice!.unit).toSet();
    if (units.length != 1) return null;

    return comparable
        .reduce((a, b) =>
            a.offer.unitPrice!.amount <= b.offer.unitPrice!.amount ? a : b)
        .offer
        .priceId;
  }

  @override
  Widget build(BuildContext context) {
    final excluded = results.matchedBeforeFilters - results.results.length;

    // The badge marks the genuinely cheapest per unit, which is not always the
    // top-ranked result — distance and budget fit can lift a slightly dearer
    // offer above it. Badging the leader regardless would put "BEST PER KG" on
    // a card whose own reason says something else is cheaper.
    final cheapestId = _cheapestPerUnit(results.results);

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.pillGap,
        AppSpacing.md,
        AppSpacing.xxl,
      ),
      itemCount: results.results.length + 2,
      separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.cardGap),
      itemBuilder: (context, index) {
        if (index == 0) {
          return Padding(
            padding: const EdgeInsets.only(
              left: AppSpacing.xxs,
              bottom: AppSpacing.xxs,
            ),
            child: Text(
              excluded > 0
                  ? '${results.results.length} of '
                      '${results.matchedBeforeFilters} fit your filters · '
                      'sorted by price per unit'
                  : '${results.results.length} results · sorted by price per unit',
              style: AppTypography.captionStrong.copyWith(
                fontWeight: FontWeight.w400,
                color: AppColours.inkFaint,
              ),
            ),
          );
        }
        if (index == results.results.length + 1) {
          return Padding(
            padding: const EdgeInsets.only(top: AppSpacing.xs),
            child: Text(
              'Prices are seeded demo data, not live from the shops.',
              style: AppTypography.micro,
            ),
          );
        }

        final result = results.results[index - 1];
        return ShopResultCard(
          result: result,
          isBest: result.offer.priceId == cheapestId,
        )
            .animate(delay: (40 * (index - 1)).ms)
            .fadeIn(duration: 220.ms)
            .slideY(begin: 0.12, end: 0, curve: Curves.easeOutCubic);
      },
    );
  }
}

/// One retailer's offer of one product.
class ShopResultCard extends StatelessWidget {
  const ShopResultCard({
    super.key,
    required this.result,
    this.isBest = false,
  });

  final ShopResult result;
  final bool isBest;

  @override
  Widget build(BuildContext context) {
    final offer = result.offer;
    final unitPrice = offer.unitPrice;

    return AppCard(
      padding: AppInsets.resultCard,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CategorySwatch.colour(
                colour: AppCategoryColours.at(offer.retailerName.hashCode),
              ),
              const SizedBox(width: AppSpacing.xs),
              Flexible(
                child: Text(
                  offer.retailerName,
                  style: AppTypography.captionStrong.copyWith(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: AppColours.inkBody,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(width: AppSpacing.xxs),
              Text(
                '· ${formatDistance(result.ranked.distanceKm)}',
                style: AppTypography.captionStrong.copyWith(
                  fontWeight: FontWeight.w400,
                  color: AppColours.inkFaint,
                ),
              ),
              const Spacer(),
              if (isBest && unitPrice != null)
                StatusBadge(
                  label: 'Best per ${unitPrice.unit.label}',
                  health: PocketHealth.normal,
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.pillGap),
          // The headline. Everything else on this card is supporting detail.
          Text(
            unitPrice?.label ?? offer.price.format(),
            style: AppTypography.unitPrice,
          ),
          const SizedBox(height: AppSpacing.tight),
          Text(
            _detailLine(offer),
            style: AppTypography.label.copyWith(fontWeight: FontWeight.w400),
          ),
          const SizedBox(height: AppSpacing.sm),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Text(result.reason, style: AppTypography.captionSmall),
              ),
              const SizedBox(width: AppSpacing.sm),
              if (!offer.inStock)
                Text(
                  'Out of stock',
                  style: AppTypography.micro.copyWith(
                    fontWeight: FontWeight.w700,
                    color: AppColours.actionDeep,
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  /// `Tastic Parboiled Rice · R36,80 for 2 kg`.
  ///
  /// The shelf price sits here, secondary, because it is the number that misled
  /// the student in the first place.
  static String _detailLine(ProductOffer offer) {
    final size = offer.packSize;
    final pack = size == null
        ? null
        : '${_trim(size.size)} ${size.unit.label}';
    return [
      offer.name,
      pack == null
          ? offer.price.format()
          : '${offer.price.format()} for $pack',
    ].join(' · ');
  }

  static String _trim(double value) =>
      value == value.roundToDouble() ? value.round().toString() : '$value';
}

/// Nothing came back — and the screen says which filter is responsible.
///
/// "No results" tells a student nothing they can act on. "Nothing under R60
/// within 2 km" tells them exactly what to loosen.
class _NoResults extends ConsumerWidget {
  const _NoResults({required this.results, required this.query});

  final ShopResults results;
  final ShopQuery query;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (results.nothingMatched) {
      return EmptyState(
        icon: AppIconData.search,
        title: 'Nothing matched “${query.text.trim()}”',
        message: 'Try a shorter word, or the everyday name — mielie meal finds '
            'maize meal.',
      );
    }

    final blocker = results.blockingFilter;
    return EmptyState(
      icon: AppIconData.bag,
      title: 'Your filters ruled everything out',
      message: blocker == null
          ? 'Loosen a filter and try again.'
          : '${results.matchedBeforeFilters} '
              '${results.matchedBeforeFilters == 1 ? 'option' : 'options'} '
              'matched, but the ${blocker.label} excluded '
              '${results.outcome.excludedBy[blocker]} of them. '
              '${_suggestion(blocker, query)}',
      actionLabel: 'Clear filters',
      onAction: ref.read(shopControllerProvider.notifier).clearFilters,
    );
  }

  static String _suggestion(SearchFilter blocker, ShopQuery query) =>
      switch (blocker) {
        SearchFilter.budget =>
          'Raise the cap above ${query.filters.budgetCap?.format(showCents: false) ?? 'it'}.',
        SearchFilter.distance =>
          'Widen the radius past ${query.filters.radiusKm.round()} km.',
        SearchFilter.stock => 'Include what is out of stock.',
        SearchFilter.retailer => 'Add another shop.',
        SearchFilter.category => 'Try another category.',
        SearchFilter.packSize => 'Allow other pack sizes.',
      };
}
