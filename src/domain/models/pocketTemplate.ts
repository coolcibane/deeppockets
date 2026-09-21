/**
 * A pocket before it has any money: the student's configuration for it, with
 * none of a period's figures attached.
 *
 * `Pocket` is the configuration *joined to* this period's allocated, carried-in
 * and spent amounts, and every rule that takes one reads those figures. That
 * makes it the wrong type for the two places a pocket is shown before a period
 * exists — onboarding's suggested-pockets step, which offers a list to pick
 * from before the first allowance has been entered, and the picker, which is
 * naming and colouring a pocket rather than funding one. Handing those screens
 * a `Pocket` would mean inventing zeroes for three figures that do not exist
 * yet, and a zeroed `Pocket` is not neutral: `calculatePocket` reads it as
 * `unfunded`, health `critical`. A suggestion would arrive looking like a
 * pocket in trouble.
 *
 * So this carries the three things such a screen actually draws — the name, the
 * glyph and the hue — and nothing it would have to make up.
 *
 * `user_pocket_template` is the row behind it, and holds more than this
 * (`isEssential`, `displayOrder`, `rolloverPolicy`). Those are absent on
 * purpose: they are decisions the student makes when the pocket is funded, not
 * things a suggestion carries.
 */

/**
 * The glyph a pocket gets when nobody has chosen one: the identity contract's
 * first entry (docs/DESIGN_SYSTEM.md §7.14), matching `colourIndex` defaulting
 * to 0 and the column default in `user_pocket_template.icon_key`.
 */
export const DEFAULT_POCKET_ICON_KEY = 'shopping-basket';

export interface PocketTemplateProps {
  /**
   * `user_pocket_template.template_id`, or null for a suggestion that has not
   * been written yet. Null rather than absent for the same reason
   * `Pocket.pocketId` is: "not saved" is a state worth being able to name.
   */
  readonly templateId?: string | null;

  readonly name: string;

  /**
   * A key from the frozen identity contract (§7.14) — `shopping-basket`,
   * `bus`, `piggy-bank`. A key rather than the contract's index, so a
   * renumbering cannot repoint a student's pockets at different glyphs.
   *
   * Typed as a string because the contract is a design-system token and the
   * rules must not depend on the theme; the theme narrows it when it draws one.
   */
  readonly iconKey?: string;

  /**
   * Index into the ten-hue category ramp (§2.5). Identity, never meaning.
   *
   * Required, like `Pocket.colourIndex`, and with no default here. The doc
   * gives `stone` as "the default for an unnamed pocket" and the column
   * defaults to 0; those are two different statements and neither is a default
   * for this type, so it asks for the hue rather than picking one.
   */
  readonly colourIndex: number;
}

export class PocketTemplate {
  readonly templateId: string | null;
  readonly name: string;
  readonly iconKey: string;
  readonly colourIndex: number;

  constructor(props: PocketTemplateProps) {
    this.templateId = props.templateId ?? null;
    this.name = props.name;
    this.iconKey = props.iconKey ?? DEFAULT_POCKET_ICON_KEY;
    this.colourIndex = props.colourIndex;
  }

  copyWith(changes: Partial<PocketTemplateProps>): PocketTemplate {
    return new PocketTemplate({
      templateId: changes.templateId ?? this.templateId,
      name: changes.name ?? this.name,
      iconKey: changes.iconKey ?? this.iconKey,
      colourIndex: changes.colourIndex ?? this.colourIndex,
    });
  }

  toString(): string {
    return `PocketTemplate(${this.name}, ${this.iconKey}, hue ${this.colourIndex})`;
  }
}

/**
 * `template_name_length`, restated so a screen can refuse before the write.
 *
 * The column is `CHECK (length(name) BETWEEN 1 AND 40)`.
 */
export const MAX_POCKET_NAME = 40;

/** Why a name cannot be used, or null when it can. */
export type PocketNameRefusal =
  | { reason: 'empty' }
  | { reason: 'tooLong'; max: number }
  | { reason: 'duplicate'; existing: string };

/**
 * Checks a name a student typed against the ones they already have.
 *
 * Both rules are the database's, checked early on purpose. `idx_template_user_name`
 * is `UNIQUE (user_id, name)` and `template_name_length` bounds the length, so a
 * name that breaks either is not rejected until the write — and onboarding's
 * write is one transaction at the very end, after the allowance and the PIN.
 * A student would type a duplicate on step 3 and hear about it three screens
 * later as a rolled-back "UNIQUE constraint failed", with the whole budget
 * gone. The same reasoning puts BR-09 on the suggested-pockets step.
 *
 * Duplicates are matched case-insensitively, which is stricter than the index:
 * SQLite's default collation is binary, so `savings` and `Savings` would both
 * be accepted. Two pockets whose names differ only in case cannot be told
 * apart in a list, and the student gains nothing by being allowed both.
 */
export function refusePocketName(
  name: string,
  existingNames: readonly string[]
): PocketNameRefusal | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return { reason: 'empty' };
  if (trimmed.length > MAX_POCKET_NAME) {
    return { reason: 'tooLong', max: MAX_POCKET_NAME };
  }

  const folded = trimmed.toLocaleLowerCase();
  const clash = existingNames.find(
    (existing) => existing.trim().toLocaleLowerCase() === folded
  );
  return clash === undefined ? null : { reason: 'duplicate', existing: clash };
}

/** The refusal in the student's words. Kept beside the reason so the two cannot drift. */
export function pocketNameRefusalMessage(refusal: PocketNameRefusal): string {
  switch (refusal.reason) {
    case 'empty':
      return 'Give the pocket a name.';
    case 'tooLong':
      return `Keep it to ${refusal.max} characters.`;
    case 'duplicate':
      return `You already have a pocket called ${refusal.existing}.`;
  }
}
