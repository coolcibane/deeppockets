/**
 * What the sync pill (§7.19) and Settings say about the push.
 *
 * Pure, so every state is tested — the pill is the only thing that tells a
 * student whether their money has reached the server, and a pill that says
 * "Synced" over a stuck row is the one lie this feature must not tell.
 */

import type { OutboxCounts } from '../db/syncOutbox';

export type SyncPhase = 'idle' | 'syncing' | 'offline' | 'signedOut';

/**
 * §7.19's three states, and a fourth the doc does not have: `attention`, for
 * rows the server refused or holds a newer copy of. Drawn from existing parts
 * only — the same pill, the interface set's `triangle-alert` at `glyph-sm` in
 * the pill's own ink, no colour — and flagged in `derived.ts` for a decision.
 */
export type PillState = 'synced' | 'offline' | 'syncing' | 'attention';

export interface SyncSnapshot {
  readonly phase: SyncPhase;
  readonly lastSyncedAt: Date | null;
  readonly counts: OutboxCounts;
}

/** "14:02", the way the pill has always been specified. */
export function clockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function pillFor({ phase, lastSyncedAt, counts }: SyncSnapshot): { state: PillState; label: string } {
  if (phase === 'syncing') return { state: 'syncing', label: 'Syncing' };
  // Stuck rows outrank everything else: they will not clear by waiting.
  if (counts.conflicts > 0) return { state: 'attention', label: `${counts.conflicts} not synced` };
  const waiting = counts.pending + counts.deletions;
  if (phase === 'offline') {
    return { state: 'offline', label: waiting > 0 ? `Offline · ${waiting} to send` : 'Offline' };
  }
  if (phase === 'signedOut') return { state: 'offline', label: 'Signed out' };
  if (waiting > 0) return { state: 'synced', label: `${waiting} to send` };
  return { state: 'synced', label: lastSyncedAt === null ? 'Synced' : `Synced ${clockTime(lastSyncedAt)}` };
}

/** Settings' sentence under the sync rows: what is true, and what to do about it. */
export function syncSentence({ phase, lastSyncedAt, counts }: SyncSnapshot): string {
  const waiting = counts.pending + counts.deletions;
  const last =
    lastSyncedAt === null ? 'Nothing has reached the server from this phone yet.' : `Last synced at ${clockTime(lastSyncedAt)}.`;
  if (counts.conflicts > 0) {
    return `${counts.conflicts} ${counts.conflicts === 1 ? 'change was' : 'changes were'} not accepted — either the server has a newer version from another phone, or it refused the change. Everything still works on this phone. ${last}`;
  }
  if (phase === 'offline') {
    return `No connection. ${waiting > 0 ? `${waiting} ${waiting === 1 ? 'change is' : 'changes are'} saved on this phone and will be sent when there is signal.` : 'Nothing is waiting to be sent.'} ${last}`;
  }
  if (waiting > 0) return `${waiting} ${waiting === 1 ? 'change is' : 'changes are'} waiting to be sent. ${last}`;
  return `Everything on this phone is on the server. ${last}`;
}
