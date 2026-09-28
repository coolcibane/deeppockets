/**
 * The pockets onboarding suggests, and the questions that decide which.
 *
 * Reference data, not a fixed list. The adaptive model replaced a fixed
 * seven-pocket one precisely so a student can keep a pocket that appears
 * nowhere here — a res student paying into a stokvel, someone with a child —
 * and the suggested-pockets step lets any of these be dropped.
 *
 * # Why this is a constant and not a table
 *
 * The Flutter build held it in `pocket_catalogue`, and the local schema here
 * deliberately does not have that table. Nothing writes to it, nothing queries
 * across it, and a row of it changing means shipping a new build anyway — so a
 * table would buy a migration for every added suggestion and give nothing
 * back. `user_preference`, where that build stored the answers, is server-side
 * for the same kind of reason.
 *
 * The answers are therefore not stored at all. They exist to choose a starting
 * set, and what gets persisted is the set itself, as templates the student
 * has seen and can change. Re-deriving suggestions from answers months later
 * is not something any screen does.
 *
 * # Identity
 *
 * Each entry carries its own glyph and hue rather than being numbered by the
 * order a student happened to pick it in. §7.14 makes that the contract: a
 * pocket type's identity is its index into the frozen list, "so a returning
 * student's pockets never change colour or glyph". Numbering by selection
 * order would renumber every pocket the moment one was added.
 *
 * Hues repeat, because the contract has 28 glyphs and ten hues and takes "the
 * next hue by modulo". Two pockets sharing a hue is the contract working, not
 * a collision to design around — the glyph is what tells them apart, and
 * §7.14 puts the glyph inside the hue disc for exactly that reason.
 *
 * `iconKey` and `colourIndex` are plain values here, not imports from the
 * theme: the rules must not depend on the design system. `tokens.test.ts`
 * holds them to the contract from the other side.
 */

/**
 * An answer to a questionnaire question, matched against `suggestWhen`.
 *
 * A closed set rather than free strings, so a question cannot name a key no
 * catalogue entry listens for — which would be a question whose answer does
 * nothing, and invisible in review.
 */
export const AnswerKey = {
  inResidence: 'in_residence',
  offCampus: 'off_campus',
  paysOwnRent: 'pays_own_rent',
  noKitchen: 'no_kitchen',
  eatsOnCampus: 'eats_on_campus',
  supportsFamily: 'supports_family',
} as const;

export type AnswerKey = (typeof AnswerKey)[keyof typeof AnswerKey];

export interface PocketSuggestion {
  readonly id: string;
  readonly name: string;
  /** One line, shown under the name on the review step. */
  readonly description: string;
  /**
   * Whether a DUT residence student genuinely cannot skip this one: food, the
   * transport that gets them to campus, the data that gets them into a
   * lecture, the materials the course requires.
   *
   * Only a suggestion. `is_essential` decides which pockets FR5 protects, and
   * it is the student's to set on their own pocket.
   */
  readonly essential: boolean;
  /** A key from the §7.14 identity contract. */
  readonly iconKey: string;
  /** That glyph's index in the contract, modulo ten. */
  readonly colourIndex: number;
  /**
   * The answers that cause this to be proposed. Empty means it is proposed to
   * everyone, which is the case for the ones no circumstance changes.
   */
  readonly suggestWhen: readonly AnswerKey[];
}

/**
 * Ported from the Flutter build's `PocketCatalogueSeed`, names and essential
 * flags unchanged. The glyphs and hues are new only in that they had nowhere
 * to live before `user_pocket_template.icon_key` existed.
 *
 * One description is not the Flutter build's. Savings read "What survives the
 * month. Set it as your sweep target", which described something the app
 * cannot do: `SWEEP_TO_SAVINGS` sweeps to a `savings_goal`, and a pocket
 * cannot be a sweep target. A pocket is allocated on purpose; a goal receives
 * what survives (§7.14).
 */
export const POCKET_CATALOGUE: readonly PocketSuggestion[] = [
  {
    id: 'cat-groceries',
    name: 'Groceries',
    description: 'Food you cook in res — the biggest lever you have.',
    essential: true,
    iconKey: 'shopping-basket', // contract 0
    colourIndex: 0,
    suggestWhen: [],
  },
  {
    id: 'cat-prepared-food',
    name: 'Prepared food',
    description: 'Campus cafeteria, takeaways, the pie between lectures.',
    essential: false,
    iconKey: 'utensils', // contract 1
    colourIndex: 1,
    suggestWhen: [AnswerKey.noKitchen, AnswerKey.eatsOnCampus],
  },
  {
    id: 'cat-transport',
    name: 'Transport',
    description: 'Taxi fare to campus and home at the end of term.',
    essential: true,
    iconKey: 'bus', // contract 3
    colourIndex: 3,
    suggestWhen: [],
  },
  {
    id: 'cat-data',
    name: 'Data & airtime',
    description: 'Bundles for lectures and submissions when res wifi drops.',
    essential: true,
    iconKey: 'signal', // contract 5
    colourIndex: 5,
    suggestWhen: [],
  },
  {
    id: 'cat-laundry',
    name: 'Laundry',
    description: 'Res machines, or the laundromat down the road.',
    essential: false,
    iconKey: 'washing-machine', // contract 8
    colourIndex: 8,
    suggestWhen: [AnswerKey.inResidence],
  },
  {
    id: 'cat-learning-materials',
    name: 'Learning materials',
    description: 'Printing, prescribed books, stationery, lab coats.',
    essential: true,
    iconKey: 'book-open', // contract 9
    colourIndex: 9,
    suggestWhen: [],
  },
  {
    id: 'cat-toiletries',
    name: 'Toiletries',
    description: 'Soap, washing powder, the things that run out quietly.',
    essential: true,
    iconKey: 'spray-can', // contract 7
    colourIndex: 7,
    suggestWhen: [],
  },
  {
    id: 'cat-savings',
    name: 'Savings',
    description: 'Money you put away on purpose.',
    essential: false,
    iconKey: 'piggy-bank', // contract 16
    colourIndex: 6,
    suggestWhen: [],
  },
  {
    id: 'cat-social',
    name: 'Social',
    description: 'Going out, birthdays, the society subs.',
    essential: false,
    iconKey: 'beer', // contract 18
    colourIndex: 8,
    suggestWhen: [],
  },
  {
    id: 'cat-health',
    name: 'Health',
    description: 'Clinic trips, medication, the pharmacy.',
    essential: true,
    iconKey: 'stethoscope', // contract 22
    colourIndex: 2,
    suggestWhen: [],
  },
  {
    id: 'cat-rent',
    name: 'Rent & res',
    description: 'Accommodation not covered directly by the allowance.',
    essential: true,
    iconKey: 'house', // contract 13
    colourIndex: 3,
    suggestWhen: [AnswerKey.paysOwnRent, AnswerKey.offCampus],
  },
  {
    id: 'cat-family',
    name: 'Family support',
    description: 'Money sent home. Set it aside before anything else.',
    essential: false,
    iconKey: 'heart-handshake', // contract 26
    colourIndex: 6,
    suggestWhen: [AnswerKey.supportsFamily],
  },
];

/** One choice in the questionnaire. At most one key, and "none" is allowed. */
export interface QuestionOption {
  readonly id: string;
  readonly label: string;
  /** Null for an answer that proposes nothing extra — cooking for yourself. */
  readonly key: AnswerKey | null;
}

export interface Question {
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly QuestionOption[];
}

/**
 * The questionnaire, step 2.
 *
 * Four questions, one choice each, no free text and nothing optional — a
 * student answering these is three taps from a starting set, and every answer
 * changes what the next screen offers. The wording is new; the answer keys are
 * the Flutter build's, unchanged, because they are what `suggestWhen` matches.
 *
 * Deliberately not about money. Nothing here asks what a student spends or
 * earns: the allowance is step 4, and a questionnaire that opened with a
 * figure would be asking the same thing twice.
 */
export const QUESTIONNAIRE: readonly Question[] = [
  {
    id: 'where',
    prompt: 'Where do you stay?',
    options: [
      { id: 'res', label: 'In residence', key: AnswerKey.inResidence },
      { id: 'off', label: 'Off campus', key: AnswerKey.offCampus },
    ],
  },
  {
    id: 'rent',
    prompt: 'Do you pay for your place yourself?',
    options: [
      { id: 'yes', label: 'Yes, out of my allowance', key: AnswerKey.paysOwnRent },
      { id: 'no', label: 'No, it is covered', key: null },
    ],
  },
  {
    id: 'food',
    prompt: 'Where do you eat most days?',
    options: [
      { id: 'cook', label: 'I cook where I stay', key: null },
      { id: 'campus', label: 'Campus or takeaways', key: AnswerKey.eatsOnCampus },
      { id: 'nokitchen', label: 'There is no kitchen', key: AnswerKey.noKitchen },
    ],
  },
  {
    id: 'family',
    prompt: 'Do you send money home?',
    options: [
      { id: 'yes', label: 'Yes', key: AnswerKey.supportsFamily },
      { id: 'no', label: 'No', key: null },
    ],
  },
];

/**
 * The catalogue entries a set of answers proposes.
 *
 * An entry with no `suggestWhen` is proposed to everyone; one with keys is
 * proposed when *any* of them matches. Any rather than all: the two keys on
 * prepared food are two different reasons for the same pocket, not a pair of
 * conditions.
 *
 * Order is the catalogue's own, which is the order the review step draws.
 */
export function suggestionsFor(
  answers: ReadonlySet<AnswerKey>
): PocketSuggestion[] {
  return POCKET_CATALOGUE.filter(
    (entry) =>
      entry.suggestWhen.length === 0 ||
      entry.suggestWhen.some((key) => answers.has(key))
  );
}

/**
 * Which of those start out ticked.
 *
 * The essentials, and then enough of the rest to clear BR-09's floor of three,
 * capped at its ceiling of ten. A student who answers nothing still arrives at
 * a valid starting set rather than at a validation message — the review step
 * is for adjusting a proposal, not for assembling one from nothing.
 *
 * `minimum` and `maximum` are passed in rather than imported so that this file
 * stays a description of the catalogue; `allocation.ts` owns BR-09.
 */
export function defaultSelection(
  suggestions: readonly PocketSuggestion[],
  { minimum, maximum }: { minimum: number; maximum: number }
): Set<string> {
  const chosen = new Set(
    suggestions
      .filter((entry) => entry.essential)
      .slice(0, maximum)
      .map((entry) => entry.id)
  );

  for (const entry of suggestions) {
    if (chosen.size >= minimum) break;
    chosen.add(entry.id);
  }

  return chosen;
}
