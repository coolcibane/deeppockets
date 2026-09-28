import { describe, expect, it } from 'vitest';

import { holdForWifi } from './networkPolicy';

describe('Wi-Fi first (NFR6 / BR-06)', () => {
  it('holds the automatic push on mobile data', () => {
    expect(holdForWifi({ connectionType: 'CELLULAR', manual: false, mobileDataAllowed: false })).toBe(true);
  });

  it('goes on Wi-Fi and Ethernet', () => {
    expect(holdForWifi({ connectionType: 'WIFI', manual: false, mobileDataAllowed: false })).toBe(false);
    expect(holdForWifi({ connectionType: 'ETHERNET', manual: false, mobileDataAllowed: false })).toBe(false);
  });

  it('lets the student override: once with Sync now, or always with the setting', () => {
    expect(holdForWifi({ connectionType: 'CELLULAR', manual: true, mobileDataAllowed: false })).toBe(false);
    expect(holdForWifi({ connectionType: 'CELLULAR', manual: false, mobileDataAllowed: true })).toBe(false);
  });

  it('does not hold on a connection it cannot tell apart', () => {
    for (const connectionType of ['UNKNOWN', 'OTHER', 'VPN', null]) {
      expect(holdForWifi({ connectionType, manual: false, mobileDataAllowed: false })).toBe(false);
    }
  });
});
