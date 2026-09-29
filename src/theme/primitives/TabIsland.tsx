import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { tabIsland } from '../tokens/tabIsland';

interface TabIslandContextValue {
  /** Where the island's bottom edge sits: 16 above the gesture bar (§7.13, decided 2026-09-30). */
  readonly bottom: number;
  /** A tab screen's bottom padding: 96, plus the gesture bar, so the last row clears the island. */
  readonly clearance: number;
  /** A toast is showing, so the island's footprint is the toast's (§7.13's "replaced" state). */
  readonly replaced: boolean;
  /** A toast says it is showing. Returns the call that says it has gone. */
  readonly replace: () => () => void;
}

const TabIslandContext = createContext<TabIslandContextValue | null>(null);

/**
 * Where the tab island is, for the screens under it.
 *
 * The four tab screens are inside one (the tab layout provides it), so a
 * screen knows to keep 96 of bottom padding and a toast knows to take the
 * island's footprint rather than a pushed screen's docked slot. The count of
 * showing toasts is here too, because the island and the toast that replaces
 * it are drawn by different owners: the navigator draws the island, the screen
 * draws its toast.
 */
export function TabIslandProvider({ gestureInset = 0, children }: { gestureInset?: number; children: ReactNode }) {
  const [toasts, setToasts] = useState(0);
  // Stable, so a toast's effect that depends on it runs once per showing.
  const replace = useCallback(() => {
    setToasts((count) => count + 1);
    return () => setToasts((count) => count - 1);
  }, []);

  const value = useMemo(
    () => ({
      bottom: tabIsland.inset + gestureInset,
      clearance: tabIsland.clearance + gestureInset,
      replaced: toasts > 0,
      replace,
    }),
    [gestureInset, toasts, replace],
  );

  return <TabIslandContext.Provider value={value}>{children}</TabIslandContext.Provider>;
}

/** The island around this screen, or null on a pushed screen, which has none. */
export function useTabIsland(): TabIslandContextValue | null {
  return useContext(TabIslandContext);
}

/**
 * The island's footprint: inset 16 from the sides, 64 tall, its bottom edge
 * `bottom` above the screen's. What stands in it — the island, or the toast
 * that replaces it — floats over the content, which scrolls underneath.
 */
export function IslandFootprint({
  bottom,
  hidden = false,
  children,
}: {
  bottom: number;
  hidden?: boolean;
  children: ReactNode;
}) {
  return (
    <View
      style={{
        position: 'absolute',
        left: tabIsland.inset,
        right: tabIsland.inset,
        bottom,
        height: tabIsland.height,
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? 'none' : 'box-none',
      }}
    >
      {children}
    </View>
  );
}
