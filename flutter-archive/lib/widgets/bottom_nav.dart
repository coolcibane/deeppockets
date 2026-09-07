import 'package:flutter/widgets.dart';

import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import 'app_icons.dart';

/// The four tabs. The fifth slot in the bar is the raised action button, which
/// is not a tab — it opens the log-spend flow over whatever is on screen.
enum NavTab {
  home(AppIconData.home, 'Home'),
  shop(AppIconData.bag, 'Shop'),
  lists(AppIconData.list, 'Lists'),
  profile(AppIconData.person, 'Profile');

  const NavTab(this.icon, this.label);
  final AppIconData icon;
  final String label;
}

/// The five-slot bottom bar.
///
/// Home, Shop, the action button, Lists, Profile. The action button sits in the
/// middle slot and lifts above the bar; it is a verb among nouns, so it is
/// deliberately not selectable and never shows a selected state.
class DeepPocketsNavBar extends StatelessWidget {
  const DeepPocketsNavBar({
    super.key,
    required this.current,
    required this.onSelect,
    required this.onAction,
  });

  final NavTab current;
  final ValueChanged<NavTab> onSelect;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.barGutter,
        0,
        AppSpacing.barGutter,
        AppSpacing.sm,
      ),
      child: SizedBox(
        height: AppSizes.navBar,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Container(
              decoration: BoxDecoration(
                color: AppColours.card,
                border: Border.all(color: AppColours.borderCard),
                borderRadius: BorderRadius.circular(AppRadii.bar),
                boxShadow: AppShadows.bar,
              ),
              child: Row(
                children: [
                  _NavSlot(
                    tab: NavTab.home,
                    selected: current == NavTab.home,
                    onTap: () => onSelect(NavTab.home),
                  ),
                  _NavSlot(
                    tab: NavTab.shop,
                    selected: current == NavTab.shop,
                    onTap: () => onSelect(NavTab.shop),
                  ),
                  // The action button's slot. Kept in the Row so the four tabs
                  // stay evenly spaced around it.
                  const Spacer(),
                  _NavSlot(
                    tab: NavTab.lists,
                    selected: current == NavTab.lists,
                    onTap: () => onSelect(NavTab.lists),
                  ),
                  _NavSlot(
                    tab: NavTab.profile,
                    selected: current == NavTab.profile,
                    onTap: () => onSelect(NavTab.profile),
                  ),
                ],
              ),
            ),
            Positioned(
              top: -AppSizes.actionLift,
              left: 0,
              right: 0,
              child: Center(child: _ActionButton(onPressed: onAction)),
            ),
          ],
        ),
      ),
    );
  }
}

class _NavSlot extends StatelessWidget {
  const _NavSlot({
    required this.tab,
    required this.selected,
    required this.onTap,
  });

  final NavTab tab;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colour = selected ? AppColours.action : AppColours.inkFaint;

    return Expanded(
      child: Semantics(
        button: true,
        selected: selected,
        label: tab.label,
        child: ExcludeSemantics(
          child: GestureDetector(
            onTap: onTap,
            behavior: HitTestBehavior.opaque,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: AppSizes.navIcon.width,
                  height: AppSizes.navIcon.height,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    // Only the selected tab gets the wash behind its icon.
                    color: selected ? AppColours.actionTint : null,
                    borderRadius: BorderRadius.circular(AppRadii.pill),
                  ),
                  child: AppIcon(
                    tab.icon,
                    size: AppSizes.icon,
                    colour: colour,
                    // The selected icon is drawn a hair heavier, as in the
                    // mockup.
                    strokeWidth: selected ? 2.1 : 2,
                  ),
                ),
                const SizedBox(height: AppSpacing.xxs),
                Text(
                  tab.label,
                  style: (selected
                          ? AppTypography.navLabelActive
                          : AppTypography.navLabel)
                      .copyWith(color: colour),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: 'Log a spend',
      child: GestureDetector(
        onTap: onPressed,
        behavior: HitTestBehavior.opaque,
        child: Container(
          width: AppSizes.actionButton,
          height: AppSizes.actionButton,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColours.action,
            borderRadius: BorderRadius.circular(AppRadii.action),
            boxShadow: AppShadows.action,
          ),
          child: const AppIcon(
            AppIconData.plus,
            size: AppSpacing.xl,
            colour: AppColours.onAction,
          ),
        ),
      ),
    );
  }
}
