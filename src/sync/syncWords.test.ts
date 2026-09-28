import { describe, expect, it } from 'vitest';

import { clockTime, monthsIn, pillFor, syncSentence, type SyncSnapshot } from './syncWords';

const at = new Date(2026, 8, 28, 14, 2);
const clean = { pending: 0, conflicts: 0, deletions: 0 };
const snap = (over: Partial<SyncSnapshot>): SyncSnapshot => ({
  phase: 'idle',
  lastSyncedAt: at,
  counts: clean,
  serverOnly: [],
  ...over,
});

const september = { allowanceId: 'a-sep', periodStart: '2026-09-04' };
const october = { allowanceId: 'a-oct', periodStart: '2026-10-02' };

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

describe('a first sync held for the server copy', () => {
  it('names the months', () => {
    expect(monthsIn([september])).toBe('September');
    expect(monthsIn([september, october])).toBe('September and October');
    expect(monthsIn([{ allowanceId: 'a-aug', periodStart: '2026-08-07' }, september, october])).toBe(
      'August, September and October'
    );
    const year = ['2026-05-01', '2026-06-05', '2026-07-03', '2026-08-07', '2026-09-04'].map((periodStart) => ({
      allowanceId: periodStart,
      periodStart,
    }));
    expect(monthsIn(year)).toBe('5 months, May to September');
  });

  it('needs attention, over offline and over rows waiting — it will not clear by waiting', () => {
    const held = snap({ serverOnly: [september], counts: { ...clean, pending: 12 } });
    expect(pillFor(held)).toEqual({ state: 'attention', label: 'Server copy found' });
    expect(pillFor({ ...held, phase: 'offline' }).state).toBe('attention');
  });

  it('still turns while the check or the bring-back is running', () => {
    expect(pillFor(snap({ serverOnly: [september], phase: 'syncing' })).state).toBe('syncing');
  });

  it('says what the server has and that nothing is sent until the student chooses', () => {
    const sentence = syncSentence(snap({ serverOnly: [september], lastSyncedAt: null }));
    expect(sentence).toContain('September');
    expect(sentence).toContain('Nothing is sent from this phone until you choose');
  });
});

describe('waiting for Wi-Fi (BR-06)', () => {
  it('says so, with what is waiting', () => {
    const held = snap({ phase: 'waitingForWifi', counts: { ...clean, pending: 3 } });
    expect(pillFor(held)).toEqual({ state: 'offline', label: 'Waiting for Wi-Fi · 3 to send' });
    expect(syncSentence(held)).toMatch(/^On mobile data, so 3 changes wait for Wi-Fi\. Sync now sends them anyway/);
  });

  it('says nothing about Wi-Fi when there is nothing to send', () => {
    expect(pillFor(snap({ phase: 'waitingForWifi' })).label).toBe('Synced 14:02');
  });
});
