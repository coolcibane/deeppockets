import 'package:flutter/material.dart'
    show
        RoundedRectangleBorder,
        ScaffoldMessenger,
        SnackBar,
        SnackBarBehavior,
        showModalBottomSheet;
import 'package:flutter/widgets.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';

/// A short confirmation, in the app's own voice.
///
/// Wrapped rather than called directly so every message in the app has the same
/// shape, and so the one place that decides how long a message stays on screen
/// is here.
void showAppSnack(BuildContext context, String message) {
  final messenger = ScaffoldMessenger.maybeOf(context);
  if (messenger == null) return;

  messenger
    ..hideCurrentSnackBar()
    ..showSnackBar(
      SnackBar(
        content: Text(
          message,
          style: AppTypography.bodyStrong.copyWith(color: AppColours.onInk),
        ),
        backgroundColor: AppColours.ink,
        behavior: SnackBarBehavior.floating,
        margin: const EdgeInsets.all(AppSpacing.md),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.control),
        ),
        duration: const Duration(seconds: 4),
      ),
    );
}

/// A bottom sheet, styled once.
///
/// Every sheet in the app is a rounded panel on [AppColours.surface] over a
/// dimmed ink scrim. Centralising it means a new sheet cannot arrive with
/// different corners.
Future<T?> showAppSheet<T>({
  required BuildContext context,
  required Widget child,
  bool scrollControlled = true,
}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: scrollControlled,
    backgroundColor: AppColours.surface,
    barrierColor: AppColours.ink.withValues(alpha: 0.45),
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(AppRadii.hero)),
    ),
    builder: (_) => SafeArea(
      top: false,
      child: SingleChildScrollView(child: child),
    ),
  );
}
