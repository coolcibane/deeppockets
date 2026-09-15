import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { useTheme } from '@/theme';

/**
 * The app's tabs, drawn by the platform rather than by `TabBar` from '@/theme'.
 *
 * Coloured from the design system: inactive `ink-dim`, active `violet`, on the
 * card material. Android's selection indicator is switched off because §7.13
 * allows no pill behind the selected tab.
 *
 * # The 964 KB font
 *
 * On Android every NativeTabs build bundles `MaterialSymbols_400Regular.ttf`.
 * expo-router's `NativeTabsView.android.js` statically requires its `md` icon
 * converter, which imports `expo-symbols`, which imports the font — so Metro
 * includes it whether or not an `md` icon is used, and the `md` icons below
 * load it at runtime. It leaves the bundle when these tabs move to the design
 * system's `TabBar`, not before.
 */
export default function AppTabs() {
  const { color } = useTheme();

  return (
    <NativeTabs
      backgroundColor={color.surface}
      disableIndicator
      iconColor={{ default: color.inkDim, selected: color.violet }}
      labelStyle={{ default: { color: color.inkDim }, selected: { color: color.violet } }}>
      {/* No bundled assets: an SF Symbol on iOS, a Material glyph on Android. */}
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
      </NativeTabs.Trigger>

      {/*
        The design-system kitchen sink. A tab only in local development:
        published bundles hide it, and a hidden native tab cannot be reached
        at all, so testers never see it.
      */}
      <NativeTabs.Trigger name="kitchen-sink" hidden={!__DEV__}>
        <NativeTabs.Trigger.Label>Kitchen sink</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2" md="widgets" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
