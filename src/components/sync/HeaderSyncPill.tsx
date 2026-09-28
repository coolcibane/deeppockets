/**
 * The §7.19 sync pill, in a header, saying what the push is doing.
 *
 * §7.1 puts it in the header. Tapping it opens Settings, where the sync rows
 * say what the pill cannot fit: what is waiting, what was not accepted and
 * why, and the buttons that act on it. The pill is `control-sm` 36, so its hit
 * box is widened to the 44 floor (§8), as the back arrow's is.
 */

import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { useSync } from '@/sync/SyncProvider';
import { pillFor } from '@/sync/syncWords';
import { MIN_HIT_TARGET, SyncPill, useTheme } from '@/theme';

export function HeaderSyncPill() {
  const theme = useTheme();
  const sync = useSync();
  const { state, label } = pillFor(sync);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. Sync details`}
      hitSlop={(MIN_HIT_TARGET - theme.size.controlSm) / 2}
      onPress={() => router.push('/settings')}
    >
      <SyncPill state={state} label={label} />
    </Pressable>
  );
}
