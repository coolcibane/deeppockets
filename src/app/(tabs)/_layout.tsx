/**
 * The four tabs.
 *
 * A group rather than the root, and that is the whole point of the directory:
 * routes outside it — pocket, product and list detail, Settings, the kitchen
 * sink — are siblings of this group in the root stack, so they *push over* the
 * tab bar instead of replacing a tab's contents. Back then returns to the tab
 * the push started from, which is what it could not do when every screen in
 * the app was a tab.
 */

import AppTabs from '@/components/app-tabs';

export default function TabsLayout() {
  return <AppTabs />;
}
