import 'package:flutter/widgets.dart';

import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../widgets/app_icons.dart';
import '../widgets/list_states.dart';

/// Shopping lists.
///
/// Not in the approved mockup, so this is the shell, the navigation into it,
/// and a designed empty state — built from the same primitives as everything
/// else. A clean empty state is better than an unreviewed screen, so no layout
/// has been invented here.
class ListsScreen extends StatelessWidget {
  const ListsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: EdgeInsets.fromLTRB(
            AppSpacing.lg,
            AppSpacing.pushedTop,
            AppSpacing.lg,
            AppSpacing.sm,
          ),
          child: Text('Lists', style: AppTypography.screenTitleLarge),
        ),
        Expanded(
          child: EmptyState(
            icon: AppIconData.list,
            title: 'No lists yet',
            message: 'Build a shopping list from the Shop tab and it lands '
                'here, priced against the pocket it comes out of.',
          ),
        ),
      ],
    );
  }
}
