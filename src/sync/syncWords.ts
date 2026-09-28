/**
 * What the sync pill (§7.19) and Settings say about the push.
 *
 * Pure, so every state is tested — the pill is the only thing that tells a
 * student whether their money has reached the server, and a pill that says
 * "Synced" over a stuck row is the one lie this feature must not tell.
 */

import type { OutboxCounts } from '../db/syncOutbox';
import { CalendarMonth } from '../domain/rules/calendar';
import type { ServerOnlyPeriod } from './pull';

export type SyncPhase = 'idle' | 'syncing' | 'offline' | 'signedOut' | 'waitingForWifi';

/**
 * §7.19's four states. `attention` is anything that will not clear by
 * waiting: rows the server refused or holds a newer copy of, and a first sync
 * held because the server has months this phone does not (`pull.ts`).
 */
export type PillState = 'synced' | 'offline' | 'syncing' | 'attention';

export interface SyncSnapshot {
  readonly phase: SyncPhase;
  readonly lastSyncedAt: Date | null;
  readonly counts: OutboxCounts;
  readonly serverOnly: readonly ServerOnlyPeriod[];
}

/** "14:02", the way the pill has always been specified. */
export function clockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * "September", "September and October", "July, August and September" — and
 * past three, "5 months, May to September", because a year of names is not a
 * sentence anyone reads to the end. Periods arrive oldest first.
 */
export function monthsIn(periods: readonly ServerOnlyPeriod[]): string {
  const names = periods.map(({ periodStart }) => CalendarMonth.monthNames[Number(periodStart.slice(5, 7)) - 1]);
  if (names.length > 3) return `${names.length} months, ${names[0]} to ${names[names.length - 1]}`;
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function pillFor({ phase, lastSyncedAt, counts, serverOnly }: SyncSnapshot): { state: PillState; label: string } {
  if (phase === 'syncing') return { state: 'syncing', label: 'Syncing' };
  // Held: nothing is being sent, and waiting will not change that.
  if (serverOnly.length > 0) return { state: 'attention', label: 'Server copy found' };
  // Stuck rows outrank everything else: they will not clear by waiting.
  if (counts.conflicts > 0) return { state: 'attention', label: `${counts.conflicts} not synced` };
  const waiting = counts.pending + counts.deletions;
  if (phase === 'offline') {
    return { state: 'offline', label: waiting > 0 ? `Offline · ${waiting} to send` : 'Offline' };
  }
  if (phase === 'signedOut') return { state: 'offline', label: 'Signed out' };
  // BR-06: on mobile data, set to wait for Wi-Fi. The offline glyph, because
  // nothing is being sent; the words say why.
  if (phase === 'waitingForWifi' && waiting > 0) {
    return { state: 'offline', label: `Waiting for Wi-Fi · ${waiting} to send` };
  }
  if (waiting > 0) return { state: 'synced', label: `${waiting} to send` };
  return { state: 'synced', label: lastSyncedAt === null ? 'Synced' : `Synced ${clockTime(lastSyncedAt)}` };
}

/** Settings' sentence under the sync rows: what is true, and what to do about it. */
export function syncSentence({ phase, lastSyncedAt, counts, serverOnly }: SyncSnapshot): string {
  const waiting = counts.pending + counts.deletions;
  const last =
    lastSyncedAt === null ? 'Nothing has reached the server from this phone yet.' : `Last synced at ${clockTime(lastSyncedAt)}.`;
  if (serverOnly.length > 0) {
    return `The server already has ${monthsIn(serverOnly)} for this account, and this phone does not — from before it was cleared, or from another phone. Nothing is sent from this phone until you choose, so the two copies cannot mix. Everything still works here.`;
  }
  if (counts.conflicts > 0) {
    return `${counts.conflicts} ${counts.conflicts === 1 ? 'change was' : 'changes were'} not accepted — either the server has a newer version from another phone, or it refused the change. Everything still works on this phone. ${last}`;
  }
  if (phase === 'waitingForWifi' && waiting > 0) {
    return `On mobile data, so ${waiting} ${waiting === 1 ? 'change waits' : 'changes wait'} for Wi-Fi. Sync now sends ${waiting === 1 ? 'it' : 'them'} anyway, and Profile can let the app sync on mobile data every time. ${last}`;
  }
  if (phase === 'offline') {
    return `No connection. ${waiting > 0 ? `${waiting} ${waiting === 1 ? 'change is' : 'changes are'} saved on this phone and will be sent when there is signal.` : 'Nothing is waiting to be sent.'} ${last}`;
  }
  if (waiting > 0) return `${waiting} ${waiting === 1 ? 'change is' : 'changes are'} waiting to be sent. ${last}`;
  return `Everything on this phone is on the server. ${last}`;
}
