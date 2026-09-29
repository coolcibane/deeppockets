import { derived } from './derived';
import { dark, light, pocketRamp, type ColorScheme } from './tokens/color';
import { elevation } from './tokens/elevation';
import { component, duration, easing, press, push, reduceMotion, spring, stagger } from './tokens/motion';
import { radius } from './tokens/radius';
import { size, strokeWidthForGlyphSize } from './tokens/size';
import { spacing } from './tokens/spacing';
import { fontFamilyForWeight, label, numeric, screenHeader, type, type TypeStep } from './tokens/typography';

export interface ThemeColor {
  ink: string;
  inkMute: string;
  inkDim: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  recessed: string;
  recessedPressed: string;
  track: string;
  trackPressed: string;
  trackSelected: string;
  violet: string;
  violetPressed: string;
  onViolet: string;
  onVioletPressed: string;
  violetTint: string;
  violetTintPressed: string;
  onVioletTint: string;
  /** undefined in dark: selected rows carry the tint alone */
  selectedBorder: string | undefined;
  ringTrack: string;
  healthy: string;
  caution: string;
  warning: string;
  critical: string;
  onCritical: string;
  /** the 1px hairline in light; undefined in dark, which outlines nothing */
  border: string | undefined;
  scrim: string;
  subLine: string;
  mutedDiscGlyph: string;
  switchOffTrack: string;
  switchKnob: string;
  quietLabel: string;
  settingChevron: string;
  pillInk: string;
  idleGlyph: string;
  /** Day-picker cell separation (§7.18): hairline in light, rule in dark. */
  gridRule: string;
}

/** Light's hero is an inverted card; dark's sits naked on the ground over a violet meter (§2.6). */
export type HeroColors = {
  /** The hero's own critical ink, for the "Over by" line. Not `color.critical`, which fails on `surface-hero`. */
  critical: string;
} & (
  | { kind: 'card'; surface: string; ink: string; dim: string; track: string; fill: 'health' }
  | { kind: 'naked'; ink: string; dim: string; track: string; fill: 'violet' }
);

const motion = { duration, easing, spring, press, stagger, push, component, reduceMotion };

export interface Theme {
  scheme: ColorScheme;
  color: ThemeColor;
  hero: HeroColors;
  /** light's one cast — bottom sheets and modals only */
  shadowSheet: (typeof light)['shadowSheet'] | null;
  edgeLight: { onSurface: string; onLifted: string; onSheet: string } | undefined;
  /** boxShadow for the dark primary button, "the only element allowed to glow" */
  glow: string | undefined;
  rule: string | undefined;
  type: typeof type;
  label: TypeStep;
  screenHeader: TypeStep;
  numeric: typeof numeric;
  fontFamilyForWeight: typeof fontFamilyForWeight;
  spacing: typeof spacing;
  radius: typeof radius;
  size: typeof size;
  strokeWidthForGlyphSize: typeof strokeWidthForGlyphSize;
  elevation: typeof elevation;
  motion: typeof motion;
  pocketColors: (hue: number) => { fill: string; glyph: string };
}

type DerivedColor = keyof typeof derived.color;

function build(scheme: ColorScheme): Theme {
  const isLight = scheme === 'light';
  const base = isLight ? light : dark;
  const need = (key: DerivedColor): string => {
    const value = derived.color[key].value[scheme];
    if (value === undefined) throw new Error(`derived.color.${key} has no ${scheme} value`);
    return value;
  };

  const color: ThemeColor = {
    ink: base.ink,
    inkMute: base.inkMute,
    inkDim: base.inkDim,
    background: isLight ? light.paper : dark.ground,
    surface: isLight ? light.raised : dark.surface,
    surfaceElevated: need('surfaceElevated'),
    recessed: need('recessed'),
    recessedPressed: need('recessedPressed'),
    track: need('track'),
    trackPressed: need('trackPressed'),
    trackSelected: need('trackSelected'),
    violet: base.violet,
    violetPressed: need('violetPressed'),
    onViolet: need('onViolet'),
    onVioletPressed: need('onVioletPressed'),
    violetTint: base.violetTint,
    violetTintPressed: need('violetTintPressed'),
    onVioletTint: need('onVioletTint'),
    selectedBorder: derived.color.selectedBorder.value[scheme],
    ringTrack: need('ringTrack'),
    healthy: base.healthy,
    caution: base.caution,
    warning: base.warning,
    critical: base.critical,
    onCritical: need('onCritical'),
    border: isLight ? light.hairline : undefined,
    scrim: base.scrim,
    subLine: need('subLine'),
    mutedDiscGlyph: need('mutedDiscGlyph'),
    switchOffTrack: need('switchOffTrack'),
    switchKnob: need('switchKnob'),
    quietLabel: need('quietLabel'),
    settingChevron: need('settingChevron'),
    pillInk: need('pillInk'),
    idleGlyph: need('idleGlyph'),
    gridRule: need('gridRule'),
  };

  return {
    scheme,
    color,
    hero: isLight
      ? { kind: 'card', surface: light.surfaceHero, ink: light.inkOnHero, dim: need('heroDim'), track: light.trackOnHero, fill: 'health', critical: need('heroCritical') }
      : { kind: 'naked', ink: dark.ink, dim: need('heroDim'), track: color.track, fill: 'violet', critical: need('heroCritical') },
    shadowSheet: isLight ? light.shadowSheet : null,
    edgeLight: isLight
      ? undefined
      : { onSurface: dark.edgeLightOnSurface, onLifted: dark.edgeLightOnLifted, onSheet: dark.edgeLightSheet },
    glow: isLight ? undefined : `0px 0px ${dark.glow.radius}px ${dark.glow.color}`,
    rule: isLight ? undefined : dark.rule,
    type,
    label,
    screenHeader,
    numeric,
    fontFamilyForWeight,
    spacing,
    radius,
    size,
    strokeWidthForGlyphSize,
    elevation,
    motion,
    pocketColors: (hue) => {
      const i = ((hue % 10) + 10) % 10;
      return isLight
        ? { fill: pocketRamp.light[i].hex, glyph: light.paper }
        : { fill: pocketRamp.dark[i].ground, glyph: pocketRamp.dark[i].glyph };
    },
  };
}

export const lightTheme = build('light');
export const darkTheme = build('dark');
