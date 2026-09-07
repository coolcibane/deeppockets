import 'package:flutter/material.dart' show Material;
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/app_colours.dart';
import '../widgets/bottom_nav.dart';
import 'home_screen.dart';
import 'lists_screen.dart';
import 'log_spend_screen.dart';
import 'profile_screen.dart';
import 'shop_screen.dart';

/// The four tabs and the raised action button.
///
/// The action button is not a tab: it opens the log-spend flow modally over
/// whatever is on screen, which is why it has no selected state and why the
/// shell keeps its own [NavTab] rather than reading it from a route.
class AppShell extends ConsumerStatefulWidget {
  const AppShell({super.key});

  @override
  ConsumerState<AppShell> createState() => _AppShellState();
}

class _AppShellState extends ConsumerState<AppShell> {
  NavTab _tab = NavTab.home;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColours.surface,
      child: SafeArea(
        child: Column(
          children: [
            Expanded(
              // IndexedStack keeps each tab's scroll position, so coming back
              // from Shop does not dump the student at the top of Home.
              child: IndexedStack(
                index: _tab.index,
                children: const [
                  HomeScreen(),
                  ShopScreen(),
                  ListsScreen(),
                  ProfileScreen(),
                ],
              ),
            ),
            DeepPocketsNavBar(
              current: _tab,
              onSelect: (tab) => setState(() => _tab = tab),
              onAction: () => LogSpendScreen.open(context),
            ),
          ],
        ),
      ),
    );
  }
}
