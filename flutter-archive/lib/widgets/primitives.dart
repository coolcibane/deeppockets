import 'package:flutter/widgets.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../core/theme/pocket_health_colours.dart';
import '../domain/models/pocket_health.dart';
import 'app_icons.dart';

/// The square of category colour that identifies a pocket everywhere it appears.
class CategorySwatch extends StatelessWidget {
  const CategorySwatch({
    super.key,
    required this.colourIndex,
    this.size = AppSizes.swatch,
    this.radius = AppRadii.swatch,
  }) : _override = null;

  /// A literal colour, for the store swatch on a shop result, which is not a
  /// pocket.
  const CategorySwatch.colour({
    super.key,
    required Color colour,
    this.size = AppSizes.swatchMicro,
    this.radius = AppRadii.swatchSmall,
  })  : colourIndex = -1,
        _override = colour;

  final int colourIndex;
  final double size;
  final double radius;
  final Color? _override;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: _override ?? AppCategoryColours.at(colourIndex),
        borderRadius: BorderRadius.circular(radius),
      ),
    );
  }
}

/// The small uppercase pill that names a pocket's state.
///
/// The colours come from the [PocketHealth] the rules returned. Nothing here
/// re-derives a threshold.
class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.label, required this.health});

  final String label;
  final PocketHealth health;

  @override
  Widget build(BuildContext context) {
    final palette = PocketHealthColours.of(health);
    return Container(
      padding: AppInsets.badge,
      decoration: BoxDecoration(
        color: palette.tint,
        borderRadius: BorderRadius.circular(AppRadii.pill),
      ),
      child: Text(
        label.toUpperCase(),
        style: AppTypography.badge.copyWith(color: palette.on),
      ),
    );
  }
}

/// A rounded track with a proportional fill.
///
/// [value] is clamped, so an overspent pocket reads as a full bar rather than
/// one that runs off the end of its row.
class ProgressBar extends StatelessWidget {
  const ProgressBar({
    super.key,
    required this.value,
    required this.fill,
    this.height = AppSizes.barThin,
    this.track = AppColours.canvas,
  });

  final double value;
  final Color fill;
  final double height;
  final Color track;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppRadii.pill),
      child: SizedBox(
        height: height,
        child: Stack(
          // Without expand the fill has no intrinsic size and collapses to
          // nothing; without the Align it renders centred rather than growing
          // from the left.
          fit: StackFit.expand,
          children: [
            ColoredBox(color: track),
            Align(
              alignment: Alignment.centerLeft,
              child: FractionallySizedBox(
                widthFactor: value.clamp(0.0, 1.0),
                heightFactor: 1,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: fill,
                    borderRadius: BorderRadius.circular(AppRadii.pill),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// The hero card's two-tone bar: what has gone, and what is left.
class SplitBar extends StatelessWidget {
  const SplitBar({super.key, required this.spentFraction});

  final double spentFraction;

  @override
  Widget build(BuildContext context) {
    final spent = spentFraction.clamp(0.0, 1.0);
    return SizedBox(
      height: AppSizes.barHero,
      child: Row(
        children: [
          if (spent > 0)
            Expanded(
              flex: (spent * 1000).round(),
              child: Container(
                decoration: const BoxDecoration(
                  color: AppColours.heroTrack,
                  borderRadius: BorderRadius.horizontal(
                    left: Radius.circular(AppRadii.pill),
                    right: Radius.circular(AppRadii.barInner),
                  ),
                ),
              ),
            ),
          if (spent > 0 && spent < 1) const SizedBox(width: AppSpacing.split),
          if (spent < 1)
            Expanded(
              flex: ((1 - spent) * 1000).round(),
              child: Container(
                decoration: const BoxDecoration(
                  color: AppColours.accentAmber,
                  borderRadius: BorderRadius.horizontal(
                    left: Radius.circular(AppRadii.barInner),
                    right: Radius.circular(AppRadii.pill),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// A section title, optionally with a text action on the right.
class SectionHeader extends StatelessWidget {
  const SectionHeader({
    super.key,
    required this.title,
    this.actionLabel,
    this.onAction,
    this.padding = AppInsets.sectionHeader,
  });

  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: padding,
      child: Row(
        children: [
          Expanded(child: Text(title, style: AppTypography.sectionHeader)),
          if (actionLabel != null)
            GestureDetector(
              onTap: onAction,
              behavior: HitTestBehavior.opaque,
              child: Text(actionLabel!, style: AppTypography.link),
            ),
        ],
      ),
    );
  }
}

/// The full-width orange button that commits a screen's work.
///
/// The label is 16px at weight 800. White on [AppColours.action] is 3.1:1,
/// which clears WCAG AA only as large text — so this button's type size is not
/// a free parameter. Anything smaller has to use [CompactButton], which sits on
/// [AppColours.actionDeep] at 5.4:1.
class PrimaryButton extends StatelessWidget {
  const PrimaryButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.enabled = true,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final active = enabled && onPressed != null;
    return GestureDetector(
      onTap: active ? onPressed : null,
      behavior: HitTestBehavior.opaque,
      child: Container(
        width: double.infinity,
        padding: AppInsets.primaryButton,
        decoration: BoxDecoration(
          color: active ? AppColours.action : AppColours.border,
          borderRadius: BorderRadius.circular(AppRadii.row),
          boxShadow: active ? AppShadows.button : null,
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: AppTypography.button.copyWith(
            color: active ? AppColours.onAction : AppColours.inkMuted,
          ),
        ),
      ),
    );
  }
}

/// A smaller solid button. Sits on [AppColours.actionDeep] because its label is
/// below the size at which the lighter orange passes contrast.
class CompactButton extends StatelessWidget {
  const CompactButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.expand = true,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final button = GestureDetector(
      onTap: onPressed,
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: AppInsets.compactButton,
        decoration: BoxDecoration(
          color: AppColours.actionDeep,
          borderRadius: BorderRadius.circular(AppRadii.control),
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: AppTypography.buttonSmall,
        ),
      ),
    );
    return expand ? SizedBox(width: double.infinity, child: button) : button;
  }
}

/// The bordered pill used for a secondary action: Rename, Change colour, Cancel.
class SecondaryButton extends StatelessWidget {
  const SecondaryButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.muted = false,
    this.padding = AppInsets.pillButton,
    this.radius = AppRadii.pill,
    this.background = AppColours.card,
  });

  final String label;
  final VoidCallback? onPressed;

  /// A destructive or de-emphasised action reads a shade lighter.
  final bool muted;
  final EdgeInsets padding;
  final double radius;
  final Color background;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onPressed,
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: padding,
        decoration: BoxDecoration(
          color: background,
          border: Border.all(color: AppColours.border),
          borderRadius: BorderRadius.circular(radius),
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: AppTypography.caption.copyWith(
            fontWeight: FontWeight.w600,
            color: muted ? AppColours.inkMuted : AppColours.inkBody,
          ),
        ),
      ),
    );
  }
}

/// A selectable pill: the shop filters, and the presets on Allocate.
class AppChip extends StatelessWidget {
  const AppChip({
    super.key,
    required this.label,
    this.onTap,
    this.selected = false,
    this.trailingCaret = false,
    this.padding = AppInsets.chip,
  });

  final String label;
  final VoidCallback? onTap;
  final bool selected;

  /// The shop filters carry a caret to say they open something.
  final bool trailingCaret;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final foreground = selected ? AppColours.onInk : AppColours.inkBody;
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: padding,
        decoration: BoxDecoration(
          color: selected ? AppColours.ink : AppColours.canvas,
          border: Border.all(
            color: selected ? AppColours.ink : AppColours.border,
          ),
          borderRadius: BorderRadius.circular(AppRadii.pill),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              label,
              style: AppTypography.captionStrong.copyWith(color: foreground),
            ),
            if (trailingCaret) ...[
              const SizedBox(width: AppSpacing.tight),
              AppIcon(
                AppIconData.chevronDown,
                size: AppSpacing.pillGap,
                colour: foreground.withValues(alpha: 0.75),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// The plus and minus control on the allocation screen.
///
/// The value has a fixed width so a rand figure growing a digit does not shift
/// the two buttons under the student's thumb.
class StepperControl extends StatelessWidget {
  const StepperControl({
    super.key,
    required this.label,
    required this.onDecrement,
    required this.onIncrement,
  });

  final String label;
  final VoidCallback? onDecrement;
  final VoidCallback? onIncrement;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        _StepperButton(
          icon: AppIconData.minus,
          onPressed: onDecrement,
          semanticLabel: 'Decrease',
        ),
        SizedBox(
          width: AppSizes.stepperValue,
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: AppTypography.sectionHeader,
          ),
        ),
        _StepperButton(
          icon: AppIconData.plus,
          onPressed: onIncrement,
          semanticLabel: 'Increase',
        ),
      ],
    );
  }
}

class _StepperButton extends StatelessWidget {
  const _StepperButton({
    required this.icon,
    required this.onPressed,
    required this.semanticLabel,
  });

  final AppIconData icon;
  final VoidCallback? onPressed;
  final String semanticLabel;

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null;
    return Semantics(
      button: true,
      enabled: enabled,
      label: semanticLabel,
      child: GestureDetector(
        onTap: onPressed,
        behavior: HitTestBehavior.opaque,
        child: Container(
          width: AppSizes.stepper,
          height: AppSizes.stepper,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColours.canvas,
            border: Border.all(color: AppColours.border),
            borderRadius: BorderRadius.circular(AppRadii.stepper),
          ),
          child: AppIcon(
            icon,
            size: AppSizes.iconSmall * 0.72,
            colour: enabled ? AppColours.ink : AppColours.inkFaint,
          ),
        ),
      ),
    );
  }
}

/// The circular icon button in a pushed screen's header.
class CircleIconButton extends StatelessWidget {
  const CircleIconButton({
    super.key,
    required this.icon,
    required this.onPressed,
    required this.semanticLabel,
    this.size = AppSizes.iconButton,
    this.iconSize = AppSizes.iconTiny,
  });

  final AppIconData icon;
  final VoidCallback? onPressed;
  final String semanticLabel;
  final double size;
  final double iconSize;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: semanticLabel,
      child: GestureDetector(
        onTap: onPressed,
        behavior: HitTestBehavior.opaque,
        child: Container(
          width: size,
          height: size,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColours.card,
            border: Border.all(color: AppColours.border),
            shape: BoxShape.circle,
          ),
          child: AppIcon(icon, size: iconSize, colour: AppColours.ink),
        ),
      ),
    );
  }
}

/// The white card every list row and content block is built on.
class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    required this.child,
    this.padding = AppInsets.pocketRow,
    this.background = AppColours.card,
    this.border = AppColours.borderCard,
    this.radius = AppRadii.row,
    this.onTap,
    this.clip = false,
  });

  final Widget child;
  final EdgeInsets padding;
  final Color background;
  final Color border;
  final double radius;
  final VoidCallback? onTap;

  /// Set when a child paints to the card's edge, as the pocket detail header
  /// does.
  final bool clip;

  @override
  Widget build(BuildContext context) {
    final card = Container(
      padding: padding,
      clipBehavior: clip ? Clip.antiAlias : Clip.none,
      decoration: BoxDecoration(
        color: background,
        border: Border.all(color: border),
        borderRadius: BorderRadius.circular(radius),
      ),
      child: child,
    );
    if (onTap == null) return card;
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: card,
    );
  }
}

/// The dark panel behind a headline figure.
class DarkPanel extends StatelessWidget {
  const DarkPanel({
    super.key,
    required this.child,
    this.padding = AppInsets.heroCard,
  });

  final Widget child;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(
        color: AppColours.ink,
        borderRadius: BorderRadius.circular(AppRadii.hero),
      ),
      child: child,
    );
  }
}

/// The pill that rides on a dark panel.
class DarkChip extends StatelessWidget {
  const DarkChip({super.key, required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: AppInsets.heroChip,
      decoration: BoxDecoration(
        color: AppColours.inkRaised,
        borderRadius: BorderRadius.circular(AppRadii.pill),
      ),
      child: Text(label, style: AppTypography.heroChip),
    );
  }
}

/// A pill with a coloured dot: the sync indicator in Home's header.
class DotPill extends StatelessWidget {
  const DotPill({super.key, required this.label, required this.dotColour});

  final String label;
  final Color dotColour;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: AppInsets.syncPill,
      decoration: BoxDecoration(
        color: AppColours.card,
        border: Border.all(color: AppColours.border),
        borderRadius: BorderRadius.circular(AppRadii.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: AppSizes.dot,
            height: AppSizes.dot,
            decoration: BoxDecoration(color: dotColour, shape: BoxShape.circle),
          ),
          const SizedBox(width: AppSpacing.rowGap),
          Text(
            label,
            style: AppTypography.micro.copyWith(
              fontWeight: FontWeight.w600,
              color: AppColours.inkMuted,
            ),
          ),
        ],
      ),
    );
  }
}
