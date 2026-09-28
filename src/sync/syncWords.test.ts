import { describe, expect, it } from 'vitest';

import { clockTime, pillFor, syncSentence, type SyncSnapshot } from './syncWords';

const at = new Date(2026, 8, 28, 14, 2);
const clean = { pending: 0, conflicts: 0, deletions: 0 };
const snap = (over: Partial<SyncSnapshot>): SyncSnapshot => ({
  phase: 'idle',
  lastSyncedAt: at,
  counts: clean,
  ...over,
});

describe('clockTime', () => {
  it('is two-digit hours and minutes', () => {
    expect(clockTime(new Date(2026, 0, 1, 9, 5))).toBe('09:05');
  });
});

describe('pillFor', () => {
  it('says when it last synced, as §7.19 specifies', () => {
    expect(pillFor(snap({}))).toEqual({ state: 'synced', label: 'Synced 14:02' });
  });

  it('turns while a push is running', () => {
    expect(pillFor(snap({ phase: 'syncing' })).state).toBe('syncing');
  });

  it('says offline, and how much is waiting', () => {
    expect(pillFor(snap({ phase: 'offline', counts: { ...clean, pending: 2, deletions: 1 } }))).toEqual({
      state: 'offline',
      label: 'Offline · 3 to send',
    });
    expect(pillFor(snap({ phase: 'offline' })).label).toBe('Offline');
  });

  it('never says synced over a stuck row, online or off', () => {
    const stuck = { ...clean, conflicts: 2 };
    expect(pillFor(snap({ counts: stuck }))).toEqual({ state: 'attention', label: '2 not synced' });
    expect(pillFor(snap({ phase: 'offline', counts: stuck })).state).toBe('attention');
  });

  it('never says synced while rows are waiting', () => {
    expect(pillFor(snap({ counts: { ...clean, pending: 4 } })).label).toBe('4 to send');
  });
});

describe('syncSentence', () => {
  it('says the phone still works when something did not go through', () => {
    const sentence = syncSentence(snap({ counts: { ...clean, conflicts: 1 } }));
    expect(sentence).toContain('1 change was not accepted');
    expect(sentence).toContain('Everything still works on this phone');
  });

  it('says what is saved when offline', () => {
    expect(syncSentence(snap({ phase: 'offline', counts: { ...clean, pending: 1 } }))).toContain(
      '1 change is saved on this phone'
    );
  });

  it('says so when nothing has ever been sent', () => {
    expect(syncSentence(snap({ lastSyncedAt: null }))).toContain('Nothing has reached the server');
  });
});
