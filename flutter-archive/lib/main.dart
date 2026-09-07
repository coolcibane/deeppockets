import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/theme/app_theme.dart';
import 'data/database.dart';
import 'data/catalogue_loader.dart';
import 'data/seed.dart';
import 'providers/database_providers.dart';
import 'providers/session_providers.dart';
import 'screens/app_shell.dart';
import 'screens/onboarding_screen.dart';
import 'widgets/list_states.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Opening the database and seeding the suggestion catalogue happen before the
  // first frame, so no screen has to render a "still starting up" state. The
  // seed is insert-or-ignore, so this is safe on every launch, not just the
  // first.
  final database = DeepPocketsDatabase();
  await PocketCatalogueSeed.run(database);

  // The product catalogue too, or the Shop half has nothing to search. Both are
  // insert-or-ignore, so this is safe on every launch rather than only the
  // first, and both are cheap once loaded — the catalogue import returns
  // immediately when products already exist.
  await CatalogueLoader(database).loadIfEmpty();

  runApp(
    ProviderScope(
      overrides: [databaseProvider.overrideWithValue(database)],
      child: const DeepPocketsApp(),
    ),
  );
}

class DeepPocketsApp extends StatelessWidget {
  const DeepPocketsApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Deep Pockets',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.build(),
      home: const _Router(),
    );
  }
}

/// Onboarding on first launch, Home thereafter.
///
/// Decided from `app_user.onboarding_complete` rather than from a flag in
/// preferences, so a half-finished setup — a user row with no pockets — sends
/// the student back to finish it rather than into an app full of empty states.
class _Router extends ConsumerWidget {
  const _Router();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final complete = ref.watch(onboardingCompleteProvider);

    return switch (complete) {
      AsyncError(:final error) => Scaffold(body: ErrorState(error: error)),
      AsyncLoading() => const Scaffold(body: LoadingState(label: 'Opening')),
      AsyncValue(:final value?) =>
        value ? const AppShell() : const OnboardingScreen(),
    };
  }
}
