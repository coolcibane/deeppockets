import 'package:flutter/material.dart';

import 'app_colours.dart';
import 'app_spacing.dart';
import 'app_typography.dart';

/// The app's single [ThemeData].
///
/// The mockup is a light, warm, paper-coloured design and commits to it — there
/// is no dark variant to translate, so the theme pins the brightness rather
/// than following the system and rendering something that was never reviewed.
class AppTheme {
  const AppTheme._();

  static ThemeData build() {
    const colourScheme = ColorScheme(
      brightness: Brightness.light,
      primary: AppColours.actionDeep,
      onPrimary: AppColours.onAction,
      secondary: AppColours.action,
      onSecondary: AppColours.onAction,
      error: AppColours.actionDeep,
      onError: AppColours.onAction,
      surface: AppColours.surface,
      onSurface: AppColours.ink,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colourScheme,
      scaffoldBackgroundColor: AppColours.surface,
      canvasColor: AppColours.surface,
      fontFamily: AppTypography.fontFamily,
      splashFactory: InkSparkle.splashFactory,
      textTheme: TextTheme(
        displayLarge: AppTypography.heroBalance,
        headlineLarge: AppTypography.balanceLarge,
        headlineMedium: AppTypography.screenTitleLarge,
        headlineSmall: AppTypography.screenTitle,
        titleMedium: AppTypography.sectionHeader,
        titleSmall: AppTypography.rowTitle,
        bodyLarge: AppTypography.bodyStrong,
        bodyMedium: AppTypography.body,
        bodySmall: AppTypography.caption,
        labelLarge: AppTypography.label,
        labelMedium: AppTypography.captionSmall,
        labelSmall: AppTypography.micro,
      ),
      dividerTheme: const DividerThemeData(
        color: AppColours.borderCard,
        thickness: 1,
        space: 1,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: AppColours.ink,
        contentTextStyle: AppTypography.bodyStrong.copyWith(
          color: AppColours.onInk,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.control),
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }
}
