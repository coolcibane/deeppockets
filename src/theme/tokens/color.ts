// docs/DESIGN_SYSTEM.md §2, transcribed 1:1. Roles are assigned in theme.ts; gap-filling picks live in derived.ts.

export const light = {
  ink: '#171512',
  inkMute: '#57524A',
  inkDim: '#6E6759',
  inkOnDarkDim: '#B3AA98',
  inkOnHero: '#FAF6EC',

  paper: '#FBF8F2',
  raised: '#FFFDF7',
  sunken: '#F0E9DB',
  track: '#E9E1D1',
  trackPressed: '#E0D7C4',
  trackSelected: '#DCC9EE',
  hairline: '#E7E0D2',
  surfaceHero: '#171512',
  trackOnHero: '#3A342B',

  violet: '#6B2CA8',
  violetInk: '#521F84',
  violetTint: '#EDE3F6',
  violetLine: '#DCC9EE',

  healthy: '#1D7150',
  caution: '#7E6400',
  warning: '#B02E3A',
  critical: '#A8140E',

  scrim: 'rgba(23,21,18,0.44)',
  shadowSheet: {
    shadowColor: '#171512',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 32,
    elevation: 12,
  },
} as const;

export const dark = {
  void: '#050409',
  ground: '#0B0810',
  surface: '#14101B',
  lifted: '#1D1826',

  ink: '#F6F2FA',
  inkMute: '#BEB6C8',
  inkDim: '#8B8398',

  violet: '#C6A0FF',
  violetInk: '#14061F',
  violetTint: '#221733',
  rule: '#2A2335',

  healthy: '#3FD9A0',
  caution: '#FFC94A',
  warning: '#FF8A5C',
  critical: '#FF4F5A',

  scrim: 'rgba(0,0,0,0.60)',
  glow: { radius: 24, color: 'rgba(198,160,255,0.28)' },
  edgeLightOnSurface: 'rgba(246,242,250,0.06)',
  edgeLightOnLifted: 'rgba(246,242,250,0.11)',
  edgeLightSheet: 'rgba(246,242,250,0.14)',
} as const;

export const pocketRamp = {
  light: [
    { token: 'kelp', hex: '#0D7264' },
    { token: 'lagoon', hex: '#0A6A78' },
    { token: 'harbour', hex: '#0A5E97' },
    { token: 'cobalt', hex: '#1264C9' },
    { token: 'ultramarine', hex: '#1A3AC8' },
    { token: 'denim', hex: '#4A6A94' },
    { token: 'bark', hex: '#574B33' },
    { token: 'cocoa', hex: '#7A5638' },
    { token: 'clay', hex: '#96604F' },
    { token: 'stone', hex: '#6A6154' },
  ],
  dark: [
    { token: 'kelp', ground: '#0C2B2A', glyph: '#2FD8C0' },
    { token: 'lagoon', ground: '#0B2A31', glyph: '#2FCBE0' },
    { token: 'harbour', ground: '#0C2438', glyph: '#45B0EE' },
    { token: 'cobalt', ground: '#10203E', glyph: '#5AA0FF' },
    { token: 'ultramarine', ground: '#171B44', glyph: '#7E92FF' },
    { token: 'denim', ground: '#17222F', glyph: '#8FB0DE' },
    { token: 'bark', ground: '#231C13', glyph: '#C4A77C' },
    { token: 'cocoa', ground: '#2A1F16', glyph: '#DFAF85' },
    { token: 'clay', ground: '#2E211A', glyph: '#F0A98E' },
    { token: 'stone', ground: '#221F1B', glyph: '#BDB2A0' },
  ],
} as const;

// `stone`: "the default for an unnamed pocket" (§2.5)
export const DEFAULT_POCKET_HUE = 9;

export type ColorScheme = 'light' | 'dark';
