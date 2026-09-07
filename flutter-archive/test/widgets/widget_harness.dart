import 'package:deep_pockets/core/theme/app_theme.dart';
import 'package:flutter/material.dart';

/// Wraps a widget under test in the app's real theme.
///
/// Testing against a bare MaterialApp would test a widget that does not exist:
/// the typography, the colours and the font all come from [AppTheme], and a row
/// that looks right under Roboto at default weights may not under Inter at 800.
Widget harness(Widget child, {double width = 390}) {
  return MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: AppTheme.build(),
    home: Scaffold(
      body: Center(
        child: SizedBox(width: width, child: child),
      ),
    ),
  );
}
