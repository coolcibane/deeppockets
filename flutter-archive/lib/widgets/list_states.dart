import 'package:flutter/widgets.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import 'app_icons.dart';
import 'primitives.dart';

/// The designed empty state.
///
/// These are the first screens a marker sees on a fresh install, and the first
/// screens a student sees on theirs. A blank area with a spinner in it says the
/// app is broken; this says what the screen is for and what to do next.
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
  });

  final AppIconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.xxl,
          vertical: AppSpacing.xxxl,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: AppSpacing.xxxl,
              height: AppSpacing.xxxl,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: AppColours.canvas,
                border: Border.all(color: AppColours.border),
                borderRadius: BorderRadius.circular(AppRadii.row),
              ),
              child: AppIcon(
                icon,
                size: AppSizes.icon,
                colour: AppColours.inkFaint,
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            Text(
              title,
              textAlign: TextAlign.center,
              style: AppTypography.sectionHeader,
            ),
            const SizedBox(height: AppSpacing.rowGap),
            Text(
              message,
              textAlign: TextAlign.center,
              style: AppTypography.captionSmall,
            ),
            if (actionLabel != null) ...[
              const SizedBox(height: AppSpacing.lg),
              SecondaryButton(
                label: actionLabel!,
                onPressed: onAction,
                padding: AppInsets.chip,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// The loading state.
///
/// Deliberately quiet: the database is local, so this is on screen for a frame
/// or two and a spinner would flash rather than inform.
class LoadingState extends StatelessWidget {
  const LoadingState({super.key, this.label = 'Loading'});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xxl),
        child: Text(
          label,
          style: AppTypography.captionSmall,
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
}

/// The error state.
///
/// Shows what went wrong. A student who has just lost a transaction deserves
/// more than "something went wrong", and a marker deserves to see the exception.
class ErrorState extends StatelessWidget {
  const ErrorState({
    super.key,
    required this.error,
    this.title = 'That did not work',
    this.onRetry,
  });

  final Object error;
  final String title;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.xxl,
          vertical: AppSpacing.xxxl,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: AppSpacing.xxxl,
              height: AppSpacing.xxxl,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: AppColours.cardDanger,
                border: Border.all(color: AppColours.borderDanger),
                borderRadius: BorderRadius.circular(AppRadii.row),
              ),
              child: const AppIcon(
                AppIconData.close,
                size: AppSizes.iconSmall,
                colour: AppColours.actionDeep,
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            Text(title, style: AppTypography.sectionHeader),
            const SizedBox(height: AppSpacing.rowGap),
            Text(
              '$error',
              textAlign: TextAlign.center,
              style: AppTypography.captionSmall,
            ),
            if (onRetry != null) ...[
              const SizedBox(height: AppSpacing.lg),
              SecondaryButton(
                label: 'Try again',
                onPressed: onRetry,
                padding: AppInsets.chip,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
