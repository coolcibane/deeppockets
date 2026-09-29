// docs/DESIGN_SYSTEM.md §3. One family, Archivo, loaded by `useArchivoFonts` under these family names.

export type FontWeight = 400 | 500 | 600;

const FONT_FAMILY: Record<FontWeight, string> = {
  400: 'Archivo_400Regular',
  500: 'Archivo_500Medium',
  600: 'Archivo_600SemiBold',
};

export function fontFamilyForWeight(weight: FontWeight): string {
  return FONT_FAMILY[weight];
}

export interface TypeStep {
  fontSize: number;
  lineHeight: number;
  weight: FontWeight;
  letterSpacing?: number;
}

// Largest first: `stepBelow` walks this order.
export const type = {
  display: { fontSize: 38, lineHeight: 42, weight: 600 },
  figure: { fontSize: 32, lineHeight: 36, weight: 600 },
  figureSm: { fontSize: 26, lineHeight: 30, weight: 600 },
  title: { fontSize: 24, lineHeight: 30, weight: 600 },
  heading: { fontSize: 20, lineHeight: 26, weight: 600 },
  body: { fontSize: 16, lineHeight: 22, weight: 400 },
  meta: { fontSize: 13, lineHeight: 19, weight: 400 },
  // tracking .14em, resolved to dp
  micro: { fontSize: 11, lineHeight: 14, weight: 500, letterSpacing: 11 * 0.14 },
  caption: { fontSize: 10, lineHeight: 13, weight: 500 },
} as const satisfies Record<string, TypeStep>;

export type TypeToken = keyof typeof type;

const SCALE_ORDER = Object.keys(type) as TypeToken[];

/** "One step below" (§3.4 hero cents). The smallest step returns itself. */
export function stepBelow(step: TypeToken): TypeToken {
  return SCALE_ORDER[Math.min(SCALE_ORDER.indexOf(step) + 1, SCALE_ORDER.length - 1)];
}

/** `label` = meta 600 ink-dim; screen headers = body 600 — "there is no 17px step" (§3.1). */
export const label: TypeStep = { fontSize: type.meta.fontSize, lineHeight: type.meta.lineHeight, weight: 600 };
export const screenHeader: TypeStep = { fontSize: type.body.fontSize, lineHeight: type.body.lineHeight, weight: 600 };

/** §3.2: every money figure and every countable number; prose never. */
export const numeric = { fontVariant: ['tabular-nums', 'lining-nums'] as const };

const NON_BREAKING_THIN_SPACE = '\u202F';
// §3.3 asks for a space; a no-break one keeps a figure from wrapping mid-number.
const THOUSANDS_SEPARATOR = '\u00A0';
const MINUS_SIGN = '\u2212';

export interface MoneyParts {
  sign: string;
  prefix: string;
  rand: string;
  cents: string;
}

/**
 * §3.3 South African format from integer cents, split so callers can demote
 * cents per §3.4. A worklet, because the hero's count (behaviour 7) formats
 * every frame on the UI thread; on the JavaScript thread it is an ordinary
 * function.
 */
export function formatMoneyParts(amountCents: number): MoneyParts {
  'worklet';
  const abs = Math.abs(Math.round(amountCents));
  return {
    sign: amountCents < 0 ? MINUS_SIGN : '',
    prefix: `R${NON_BREAKING_THIN_SPACE}`,
    rand: Math.floor(abs / 100)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR),
    cents: (abs % 100).toString().padStart(2, '0'),
  };
}

/** The whole figure as one string, for copy such as "Move R120,40" (§7.3). */
export function formatMoney(amountCents: number): string {
  const { sign, prefix, rand, cents } = formatMoneyParts(amountCents);
  return `${sign}${prefix}${rand},${cents}`;
}

/** §8: "2 184 rand 60", not the glyph string. */
export function spokenMoney(amountCents: number): string {
  const { sign, rand, cents } = formatMoneyParts(amountCents);
  return `${sign ? 'minus ' : ''}${rand.split(THOUSANDS_SEPARATOR).join(' ')} rand ${cents}`;
}
