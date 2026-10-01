import { describe, expect, it } from 'vitest';

import {
  ABOUT,
  PRIVACY_AND_DATA,
  PROFILE_MORE,
  PROFILE_PAGES,
  STUDENT_SUPPORT,
  THIS_PHONE,
  tapsFromAnyTab,
  type ProfileRow,
} from './profileMenu';

/** Every row Profile's *This phone* and *More* groups held before they were collapsed. */
const COLLAPSED: readonly ProfileRow[] = [
  'theme',
  'reduceMotion',
  'mobileData',
  'biometric',
  'changePin',
  'favourites',
  'settings',
  'clearPhone',
  'purchaseHistory',
  'deleteAccount',
  'kitchenSink',
];

describe('Profile’s pages', () => {
  it('drop nothing: every collapsed row is on exactly one page', () => {
    const listed = PROFILE_PAGES.flatMap((page) => page.rows);
    for (const row of COLLAPSED) {
      expect(listed.filter((r) => r === row)).toHaveLength(1);
    }
  });

  it('add only Measure performance, which was in Settings', () => {
    const listed = PROFILE_PAGES.flatMap((page) => page.rows);
    expect(listed.filter((row) => !COLLAPSED.includes(row))).toEqual(['measurePerformance']);
  });

  it('keep the rows that delete last and lowest, in Profile’s order', () => {
    expect(PRIVACY_AND_DATA.rows.slice(-3)).toEqual(['clearPhone', 'purchaseHistory', 'deleteAccount']);
  });

  it('keep This phone in the order Profile had it', () => {
    expect(THIS_PHONE.rows).toEqual(['theme', 'reduceMotion', 'mobileData', 'biometric', 'changePin']);
  });

  it('have one row on Profile each, after Student support', () => {
    expect(PROFILE_MORE).toEqual([STUDENT_SUPPORT, THIS_PHONE, PRIVACY_AND_DATA, ABOUT]);
    expect(new Set(PROFILE_MORE.map((link) => link.href)).size).toBe(PROFILE_MORE.length);
  });
});

describe('tapsFromAnyTab', () => {
  it('keeps Student support within two taps (NFR1): the Profile tab, then its row', () => {
    expect(tapsFromAnyTab(STUDENT_SUPPORT.href)).toBe(2);
  });

  it('counts a page’s row as one tap further', () => {
    expect(tapsFromAnyTab(PRIVACY_AND_DATA.href)).toBe(2);
    expect(tapsFromAnyTab('deleteAccount')).toBe(3);
  });
});
