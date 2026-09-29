import { Tabs } from 'expo-router/js-tabs';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  IslandFootprint,
  TabBar,
  TabIslandProvider,
  navigatorSpec,
  tabScreens,
  useReducedMotion,
  useTabIsland,
  useTheme,
  type TabKey,
} from '@/theme';

/**
 * The app's tabs, drawn by the design system rather than by the platform.
 *
 * # Why this is no longer `NativeTabs`
 *
 * §4.3 splits glyphs into two families that may show the same object but never
 * share a family: pocket identity is Lucide outline on a hue disc, navigation
 * is Phosphor fill on no ground. A platform tab bar cannot hold that line — it
 * draws SF Symbols on iOS and Material Symbols on Android, and Android's `md`
 * set only has outlines, so a house on the Home tab and a house on a Rent
 * pocket read as the same mark. §7.13's floating island, its four fixed slots
 * around the "+ Spend" pill, and the highlight that glides between them
 * (behaviour 5) are likewise the platform's to decide and not ours.
 *
 * # The 967 KB font this did *not* remove
 *
 * `MaterialSymbols_400Regular.ttf` is still in every Android bundle, and an
 * earlier note here was wrong to say that leaving `NativeTabs` would drop it.
 * Checked against `expo export --platform android`: it is still listed.
 *
 * The chain is expo-router's, not ours. `layouts/withLayoutContext.js` — which
 * every JS navigator is built on, this one included — statically requires
 * `native-tabs/NativeTabTrigger`, which reaches `optionsIconConverter`, which
 * Metro resolves to its `.android` variant, which requires `expo-symbols`,
 * which imports the font. Nothing has to *use* an `md` icon; the require is
 * unconditional. iOS resolves the same converter to a stub and pays nothing.
 *
 * The one way out is `expo-router/ui`, whose headless `Tabs` does not go
 * through `withLayoutContext` at all. It would mean defining the routes as
 * `TabTrigger`s and driving `TabBar` from `useTabTrigger`, which is a change to
 * how this file is wired rather than to the design system. Worth doing — 967 KB
 * matters on the entry-level Android this app is built for — but not folded
 * into the commit that moves the glyphs.
 *
 * # Why the JS navigator and not `expo-router/ui`
 *
 * `Tabs` from `expo-router/js-tabs` takes a `tabBar` render prop, which is the
 * whole integration: React Navigation keeps the state, the back button and the
 * focus events, and hands this file the current route. The headless
 * `expo-router/ui` would need `TabBar` to render `TabTrigger` children, which
 * would put routing inside a design-system component.
 *
 * The bare `Tabs` from `expo-router` is deprecated in SDK 57 in favour of this
 * subpath.
 */

/**
 * Which slot lights up for a route.
 *
 * Only the four now. Settings, the kitchen sink, the detail screens and Log
 * spend used to be tabs, with entries here to keep a slot lit while they were
 * open; they are stack routes above this navigator now, so they cover the bar
 * rather than sharing it and there is nothing here to say about them.
 */
const SLOT_FOR_ROUTE: Record<string, TabKey> = {
  index: 'home',
  shop: 'shop',
  lists: 'lists',
  profile: 'profile',
};

const ROUTE_FOR_SLOT: Record<TabKey, string> = {
  home: 'index',
  shop: 'shop',
  lists: 'lists',
  profile: 'profile',
};

export default function AppTabs() {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();

  return (
    // The island floats 16 above the gesture bar, and the four screens keep
    // its clearance (§7.13) — both read from here.
    <TabIslandProvider gestureInset={insets.bottom}>
      <Tabs
        tabBar={(props) => <DesignSystemTabBar {...props} />}
        screenOptions={{
          // Every screen draws its own §7.1 header through `ScreenShell`.
          headerShown: false,
          sceneStyle: { backgroundColor: theme.color.background },
          // Behaviour 5: the screens crossfade on `duration.quick` ·
          // `ease-standard` — no slide, because the tabs are peers, not a
          // sequence. Reduced motion crossfades too.
          animation: 'fade',
          transitionSpec: navigatorSpec(tabScreens(reduced)),
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="shop" />
        <Tabs.Screen name="lists" />
        <Tabs.Screen name="profile" />
      </Tabs>
    </TabIslandProvider>
  );
}

function DesignSystemTabBar({ state, navigation }: BottomTabBarProps) {
  const island = useTabIsland();
  const routeName = state.routes[state.index]?.name ?? 'index';
  if (island === null) return null;

  return (
    // Over the screens, not below them: content scrolls under the island
    // (§7.13). While a screen's toast shows, the footprint is the toast's.
    <IslandFootprint bottom={island.bottom} hidden={island.replaced}>
      <TabBar
        active={SLOT_FOR_ROUTE[routeName] ?? 'home'}
        onChange={(slot) => {
          const target = ROUTE_FOR_SLOT[slot];
          // `navigate`, not `jumpTo`: tapping the slot you are on is a no-op
          // rather than a re-entry, which is what the platform bar did.
          if (target !== routeName) navigation.navigate(target);
        }}
        // `push`, not `navigate`: the modal goes on top of whichever tab is
        // showing, so dismissing it returns there. `navigate` would reuse an
        // existing entry and could dismiss to somewhere else.
        onLogSpend={() => router.push('/log-spend')}
      />
    </IslandFootprint>
  );
}
