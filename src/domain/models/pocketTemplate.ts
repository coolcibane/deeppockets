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
