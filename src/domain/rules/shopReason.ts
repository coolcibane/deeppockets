/**
 * The one line under a Shop result that says why it is there.
 *
 * §7.2 gives the line its form — `meta` `ink-mute` with a `glyph-sm`, no
 * ground, never coloured text — and one example: "Cheapest per litre within
 * 2 km". This decides what it says.
 *
 * Every sentence is built from `RankedOffer`'s breakdown, which is what
 * `recommendation.ts` means by "the breakdown is not decoration: the reason
 * string is built from it, so the sentence a student reads is derived from the
 * same numbers that did the ranking and cannot drift from them". Nothing here
 * recomputes a score and nothing here is a model's opinion.
 *
 * # The line is a comparison, not a description
 *
 * The row above it already carries the unit price, the shelf price, the pack
 * size and the shop. Repeating any of those would spend the only line the row
 * has on something the student can already see. So the line says the thing
 * that is true of this offer *relative to the others* — that it is the
 * cheapest per kilogram, or how much dearer than the cheapest it is, or that
 * it cannot be compared at all.
 */

import { Money } from '../money';
import { PackUnit, packUnitLabel } from '../models/enums';
import type { RankedOffer } from './recommendation';

/**
 * South African decimals use a comma, exactly as §3.3 has it for money, and a
 * distance is read at the same glance as the price beside it. One decimal
 * place: a student choosing between shops does not act on 100 metres, and
 * "2,14 km" reads as a measurement rather than a walk.
 */
export function formatKm(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

/** What the field as a whole makes true of one offer. */
export interface ReasonContext {
  /** The student's cap, when they set one. §7.19: it explains, never blocks. */
  readonly capCents: number | null;
  /**
   * The pocket Shop is ranking against (FR8), when there is one. Budget fit
   * moves a row, so the line has to say when it did (NFR9).
   */
  readonly pocketName?: string | null;
  /**
   * The offers, by `priceId`, that take part in "cheapest": the rows the
   * student's words matched (*decided 2026-09-30*). The others get no
   * comparison — a row an aisle brought in is not what was asked for, and
   * being cheaper per kilogram than it says nothing. Absent, every row takes
   * part.
   */
  readonly compared?: ReadonlySet<string>;
}

/**
 * A reason for every offer in the field, keyed by `priceId`.
 *
 * Takes the whole field at once because every sentence it can produce is a
 * comparison — "cheapest" is not a property of an offer, it is a property of
 * an offer among these offers.
 */
export function reasonsFor(
  ranked: readonly RankedOffer[],
  { capCents, pocketName = null, compared }: ReasonContext = { capCents: null }
): Map<string, string> {
  const takesPart = (entry: RankedOffer) => compared === undefined || compared.has(entry.offer.priceId);

  // The cheapest comparable unit price per unit. Per unit, because rand per
  // kilogram and rand per litre are not the same scale and calling one of them
  // "the cheapest" across both would be meaningless.
  const cheapest = new Map<PackUnit, number>();
  const comparableCount = new Map<PackUnit, number>();
  for (const entry of ranked.filter(takesPart)) {
    const unitPrice = entry.offer.unitPrice;
    if (unitPrice === null || !entry.offer.hasComparableUnitPrice) continue;
    const unit = unitPrice.unit;
    comparableCount.set(unit, (comparableCount.get(unit) ?? 0) + 1);
    const best = cheapest.get(unit);
    if (best === undefined || unitPrice.amount.cents < best) {
      cheapest.set(unit, unitPrice.amount.cents);
    }
  }

  const reasons = new Map<string, string>();
  const nothingToCompare = new Map<PackUnit, number>();
  for (const entry of ranked) {
    // A row outside the comparison is read as if it stood alone: its own unit
    // price and distance, and the cap and pocket lines, which compare it with
    // the student's money rather than with other rows.
    const reason = takesPart(entry)
      ? reasonFor(entry, { capCents, pocketName }, cheapest, comparableCount)
      : reasonFor(entry, { capCents, pocketName }, nothingToCompare, nothingToCompare);
    // FR9: a paid placement says so first, whatever else is true of it. An
    // advertisement that reads like advice is the thing the demotion exists
    // to stop, and the label is the half of that the student can see.
    reasons.set(entry.offer.priceId, entry.offer.isSponsored ? `Sponsored · ${reason}` : reason);
  }
  return reasons;
}

function reasonFor(
  entry: RankedOffer,
  { capCents, pocketName = null }: ReasonContext,
  cheapest: ReadonlyMap<PackUnit, number>,
  comparableCount: ReadonlyMap<PackUnit, number>
): string {
  const offer = entry.offer;
  const distance = formatKm(entry.distanceKm);

  // Over the cap comes first, because it is the only thing on the row that
  // changes what the student can do today. §7.19: the cap explains and never
  // blocks, so the row is here and the line says by how much.
  if (capCents !== null && offer.price.cents > capCents) {
    const over = new Money(offer.price.cents - capCents);
    return `${over.format()} over your cap · ${distance}`;
  }

  // Then the pocket it would be paid from (FR8): the two budget facts that
  // pushed the row down, said in the words of the pocket rather than a score.
  if (pocketName !== null && entry.exceedsPocket) {
    return `More than ${pocketName} has left · ${distance}`;
  }
  if (pocketName !== null && entry.pushesPocketIntoWarning) {
    return `Leaves ${pocketName} under a tenth · ${distance}`;
  }

  const unitPrice = offer.unitPrice;
  if (unitPrice === null || !offer.hasComparableUnitPrice) {
    // Not a failure and not hidden — §7.2 shows it at full ink. It simply
    // cannot join the comparison the rest of the list is having.
    return `No pack size to compare · ${distance}`;
  }

  const unit = packUnitLabel[unitPrice.unit];
  const best = cheapest.get(unitPrice.unit);
  const others = comparableCount.get(unitPrice.unit) ?? 0;

  if (best !== undefined && unitPrice.amount.cents === best) {
    // "Cheapest" said of a field of one is true and useless, so it is only
    // said where there was something to be cheapest than.
    if (others > 1) return `Cheapest per ${unit} within ${distance}`;
    return `${unitPrice.amount.format()} per ${unit} · ${distance}`;
  }

  if (best !== undefined) {
    const extra = new Money(unitPrice.amount.cents - best);
    return `${extra.format()} per ${unit} more than the cheapest · ${distance}`;
  }

  return `${unitPrice.amount.format()} per ${unit} · ${distance}`;
}
