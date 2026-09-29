import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { POCKET_CATALOGUE } from '../../domain/models/pocketCatalogue';
import { DEFAULT_POCKET_ICON_KEY } from '../../domain/models/pocketTemplate';
import { dark, light, pocketRamp } from './color';
import { component, duration, easingCurve, press, push, spring, stagger } from './motionValues';
import { POCKET_IDENTITY } from './pocketIdentity';
import { radius } from './radius';
import { size } from './size';
import { spacing } from './spacing';
import { tabIsland, tabIslandLayout } from './tabIsland';
import { formatMoney, formatMoneyParts, spokenMoney, stepBelow, type } from './typography';

const NNBSP = '\u202F';
const NBSP = '\u00A0';
const MINUS = '\u2212';

const doc = readFileSync(resolve(__dirname, '../../../docs/DESIGN_SYSTEM.md'), 'utf8');
const lightColourSection = doc.slice(doc.indexOf('### 2.1'), doc.indexOf('### 2.6'));
const darkColourSection = doc.slice(doc.indexOf('### 2.6'), doc.indexOf('## 3.'));
const motionSection = doc.slice(doc.indexOf('### 6.1'), doc.indexOf('### 6.2'));
const tabBarSection = doc.slice(doc.indexOf('### 7.13'), doc.indexOf('### 7.14'));

function camel(token: string): string {
  return token.replace(/[-.]([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function rows(section: string, pattern: RegExp): RegExpMatchArray[] {
  return [...section.matchAll(pattern)];
}

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

describe('colour tokens trace to the doc', () => {
  it('invents no colour: every hex and rgba in the token files appears in the doc', () => {
    const colours = [light, dark, pocketRamp].flatMap(strings).filter((v) => v.startsWith('#') || v.startsWith('rgba'));
    expect(colours.length).toBeGreaterThan(60);
    for (const colour of colours) {
      // §5 writes the lifted edge-light as "`0.06` on surface → `0.11` on lifted", not as a full rgba.
      const alpha = colour.match(/,([\d.]+)\)$/)?.[1];
      expect(doc.includes(colour) || doc.includes(`\`${alpha}\` on \`lifted\``), colour).toBe(true);
    }
  });

  it('pairs every light name with its §2.1–2.4 value', () => {
    const table = rows(lightColourSection, /^\| `([a-z-]+)` \| `(#[0-9A-F]{6})`/gm);
    expect(table.length).toBe(22);
    for (const [, name, hex] of table) expect(light[camel(name) as keyof typeof light], name).toBe(hex);
  });

  it('pairs every dark name with its §2.6 value', () => {
    const table = rows(darkColourSection, /^\| `([a-z-]+)` \| `(#[0-9A-F]{6})`/gm);
    expect(table.length).toBe(15);
    for (const [, name, hex] of table) expect(dark[camel(name) as keyof typeof dark], name).toBe(hex);
  });

  it('keeps the pocket ramp in doc order, both themes', () => {
    const lightRamp = rows(lightColourSection, /^\| (\d) \| `([a-z]+)` \| `(#[0-9A-F]{6})` \|/gm);
    const darkRamp = rows(darkColourSection, /^\| (\d) \| `([a-z]+)` \| `(#[0-9A-F]{6})` \| `(#[0-9A-F]{6})` \|/gm);
    expect(lightRamp.length).toBe(10);
    expect(darkRamp.length).toBe(10);
    for (const [, index, token, hex] of lightRamp) expect(pocketRamp.light[Number(index)]).toEqual({ token, hex });
    for (const [, index, token, ground, glyph] of darkRamp) {
      expect(pocketRamp.dark[Number(index)]).toEqual({ token, ground, glyph });
    }
  });
});

describe('the pocket identity contract (§7.14)', () => {
  // The domain stores a glyph key and must not know the theme's token list;
  // this is what keeps the default it writes inside that list.
  it('contains the default the domain gives a pocket with no glyph', () => {
    expect(POCKET_IDENTITY).toContain(DEFAULT_POCKET_ICON_KEY);
  });

  // The catalogue holds plain strings, because the rules must not import the
  // theme. This is the other side of that contract: the strings it holds have
  // to be glyphs that exist, and the hue beside each one has to be the one the
  // contract gives that glyph -- "a new pocket type takes index 28 and the
  // next hue by modulo", so hue is not a free choice per entry.
  it('names a real glyph and its own hue for every onboarding suggestion', () => {
    for (const entry of POCKET_CATALOGUE) {
      const index = (POCKET_IDENTITY as readonly string[]).indexOf(entry.iconKey);
      expect(index, `${entry.name}: ${entry.iconKey} is not in the contract`)
        .toBeGreaterThanOrEqual(0);
      expect(entry.colourIndex, `${entry.name} takes the hue of its glyph`)
        .toBe(index % 10);
    }
  });
});

describe('app.config.ts', () => {
  // The Expo CLI cannot import the tokens there, so the splash and icon grounds are copies.
  it('copies the splash and adaptive-icon grounds from the tokens', () => {
    const config = readFileSync(resolve(__dirname, '../../../app.config.ts'), 'utf8');
    expect(config).toContain(`const PAPER = '${light.paper}';`);
    expect(config).toContain(`const GROUND = '${dark.ground}';`);
    expect(config).toContain(`const VIOLET = '${light.violet}';`);
  });

  // The icon is generated rather than drawn, so the two colours in it are
  // checkable the same way every other colour in the app is.
  it('draws the app icon in violet and paper, and nothing else', () => {
    const generator = readFileSync(
      resolve(__dirname, '../../../scripts/generate-app-icon.py'),
      'utf8'
    );
    const asBytes = (hex: string) =>
      hex
        .slice(1)
        .match(/../g)!
        .map((pair) => `0x${pair.toUpperCase()}`)
        .join(', ');

    expect(generator).toContain(`VIOLET = (${asBytes(light.violet)}, 255)`);
    expect(generator).toContain(`PAPER = (${asBytes(light.paper)}, 255)`);
  });
});

describe('scale tokens trace to the doc', () => {
  it('spacing (§4.1)', () => {
    const table = rows(doc, /^\| `space-(\d)` \| (\d+) \|/gm);
    expect(table.length).toBe(8);
    for (const [, step, value] of table) expect(spacing[`space${step}` as keyof typeof spacing]).toBe(Number(value));
  });

  it('radius (§4.2)', () => {
    const table = rows(doc, /^\| `radius-([a-z]+)` \| (\d+) \|/gm);
    expect(table.length).toBe(5);
    for (const [, name, value] of table) expect(radius[name as keyof typeof radius], name).toBe(Number(value));
  });

  it('size (§4.3)', () => {
    const section = doc.slice(doc.indexOf('### 4.3'), doc.indexOf('## 5.'));
    const table = rows(section, /^\| `([a-z-]+)` \| (\d+) \|/gm);
    expect(table.length).toBe(20);
    for (const [, name, value] of table) expect(size[camel(name) as keyof typeof size], name).toBe(Number(value));
    expect(size.switch).toEqual({ width: 52, height: 32 });
    expect(size.grabber).toEqual({ width: 36, height: 4 });
  });

  it('type scale (§3.1)', () => {
    const table = rows(doc, /^\| `([a-z-]+)` \| (\d+) \/ (\d+) \| (\d{3})/gm);
    expect(table.length).toBe(9);
    for (const [, name, fontSize, lineHeight, weight] of table) {
      expect(type[camel(name) as keyof typeof type], name).toMatchObject({
        fontSize: Number(fontSize),
        lineHeight: Number(lineHeight),
        weight: Number(weight),
      });
    }
  });
});

describe('motion tokens trace to the doc (§6.1)', () => {
  it('durations', () => {
    const table = rows(motionSection, /^\| `duration\.([a-z]+)` \| (\d+)ms \|/gm);
    expect(table.length).toBe(2);
    for (const [, name, ms] of table) expect(duration[name as keyof typeof duration], name).toBe(Number(ms));
  });

  it('ease-standard', () => {
    const [, points] = motionSection.match(/^\| `ease-standard` \| `cubic-bezier\(([^)]+)\)`/m)!;
    expect(points.split(',').map(Number)).toEqual([...easingCurve]);
  });

  it('the four springs, which are the whole set', () => {
    const table = rows(
      motionSection,
      /^\| `spring\.([a-z]+)` \| `withSpring\(\{ damping: ([\d.]+), stiffness: ([\d.]+), mass: ([\d.]+) \}\)`/gm,
    );
    expect(table.length).toBe(4);
    // "the four spring tokens above are the whole set … and nothing springs outside them"
    expect(Object.keys(spring).sort()).toEqual(table.map(([, name]) => name).sort());
    for (const [, name, damping, stiffness, mass] of table) {
      expect(spring[name as keyof typeof spring], name).toEqual({
        damping: Number(damping),
        stiffness: Number(stiffness),
        mass: Number(mass),
      });
    }
  });

  it('press.squash', () => {
    const [, amount, wideAmount, wideAbove, scaleX, scaleY] = motionSection.match(
      /^\| `press\.squash` \| ([\d.]+) · ([\d.]+) on surfaces wider than (\d+) \| how far a press squashes: `scaleX 1 \+ ([\d.]+)a`, `scaleY 1 − ([\d.]+)a` \|/m,
    )!;
    expect(press.squash).toEqual({
      amount: Number(amount),
      wideAmount: Number(wideAmount),
      wideAbove: Number(wideAbove),
      scaleX: Number(scaleX),
      scaleY: Number(scaleY),
    });
  });

  it('stagger.segment and the push', () => {
    expect(stagger.segment).toBe(Number(motionSection.match(/^\| `stagger\.segment` \| (\d+)ms \|/m)![1]));
    expect(push.parallax).toBe(Number(motionSection.match(/^\| `push\.parallax` \| ([\d.]+)× screen width \|/m)![1]));
    expect(push.dim).toBe(Number(motionSection.match(/^\| `push\.dim` \| opacity ([\d.]+) \|/m)![1]));
  });

  it('the four component constants', () => {
    const ms = (label: string) =>
      Number(motionSection.match(new RegExp(`${label} \`([\\d ]+)ms\``))![1].replace(/ /g, ''));
    expect(component).toEqual({
      skeletonPulseMs: ms('skeleton pulse'),
      undoDwellMs: ms('undo dwell'),
      stepperHoldDelayMs: ms('stepper hold-delay'),
      stepperRepeatMs: ms('stepper repeat'),
    });
  });
});

describe('the tab island (§7.13)', () => {
  const number = (pattern: RegExp) => Number(tabBarSection.match(pattern)![1]);

  it('takes its numbers from the section', () => {
    expect(tabIsland).toEqual({
      height: number(/inset \d+ from the sides and bottom, (\d+) tall/),
      inset: number(/inset (\d+) from the sides and bottom/),
      highlightHeight: number(/`violet-tint` highlight (\d+) tall/),
      pillHeight: number(/`violet` pill (\d+) tall/),
      pillSlots: number(/([\d.]+)× a slot's width/),
      clearance: number(/screens keep (\d+) of bottom padding/),
    });
  });

  it('shares an island of 328 (a 360dp screen) as the section says: 59.6 a slot, the pill 1.3 of them', () => {
    const layout = tabIslandLayout(360 - 2 * tabIsland.inset);
    expect(layout.padding).toBe(6);
    expect(layout.slot).toBeCloseTo(59.62, 2);
    expect(layout.pill).toBeCloseTo(layout.slot * 1.3, 10);
    expect(tabBarSection).toContain('59.6 at 360dp');
    expect(layout.corner).toBe(32);
    expect(layout.highlightCorner).toBe(26);
    // Four slots and the pill fill the island exactly, inside the padding.
    expect(layout.slotX[3] + layout.slot + layout.padding).toBeCloseTo(328, 10);
    expect(layout.slotX[2]).toBeCloseTo(layout.pillX + layout.pill, 10);
  });
});

describe('money format (§3.3)', () => {
  it('writes R, a non-breaking thin space, space-grouped rands and comma cents', () => {
    expect(formatMoney(218460)).toBe(`R${NNBSP}2${NBSP}184,60`);
    expect(formatMoney(2105)).toBe(`R${NNBSP}21,05`);
    expect(formatMoney(0)).toBe(`R${NNBSP}0,00`);
    expect(formatMoney(-5000)).toBe(`${MINUS}R${NNBSP}50,00`);
  });

  it('never uses a full stop as the decimal', () => {
    expect(formatMoney(12040)).not.toContain('.');
  });

  it('splits so cents can be demoted without being dropped', () => {
    expect(formatMoneyParts(200000)).toEqual({ sign: '', prefix: `R${NNBSP}`, rand: `2${NBSP}000`, cents: '00' });
  });

  it('reads as spoken rands and cents (§8)', () => {
    expect(spokenMoney(218460)).toBe('2 184 rand 60');
    expect(spokenMoney(-5000)).toBe('minus 50 rand 00');
  });
});

describe('stepBelow (§3.4)', () => {
  it('walks the scale one step down', () => {
    expect(stepBelow('figure')).toBe('figureSm');
    expect(stepBelow('figureSm')).toBe('title');
    expect(stepBelow('body')).toBe('meta');
    expect(stepBelow('caption')).toBe('caption');
  });
});
