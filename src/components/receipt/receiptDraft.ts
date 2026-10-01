/**
 * A read receipt on its way to the ledger: lines, the pocket each comes out
 * of, and whether — and how — it can be logged.
 *
 * Pure — no React, no theme — so the rules that decide what the student is
 * asked to check are tested.
 *
 * # FR-04: when the manual form is shown
 *
 * `ocr_confidence` below 0.80 means the app must have shown the manual
 * fallback form (`schema.ts`, `transaction_record.ocr_confidence`). The form
 * is shown then — every line opened as editable fields, and the student told
 * to check each one — and also when the lines do not add up to the total
 * printed on the slip, whatever the model said about its confidence: arithmetic
 * that fails is proof that something was misread, and a confident misreading is
 * the dangerous kind.
 *
 * # The spend gate still applies
 *
 * A receipt is several spends at once, and `recordReceipt` does not ask the
 * spend gate, so this does: per pocket, with that pocket's share of the whole
 * receipt — its lines summed, so two small lines cannot pass a limit that one
 * line their size would not. Each share is checked as if the receipt's other
 * lines had already landed (decided 2026-09-30), because they land together: a
 * Groceries line that leaves an essential pocket under a tenth locks the
 * Takeaways line on the same slip, as it would if the two were logged one after
 * the other. For the same reason a transfer's sources are offered with their
 * own share of the receipt already taken out.
 *
 * A refused share is a non-essential pocket FR5 has locked (`locked`) or a
 * share more than its pocket holds (`short`, FR3). When exactly one pocket's
 * share is refused, the receipt goes through the override gate for that
 * pocket, and the gate writes the whole receipt with the transfer
 * (`logPathFor`). Two or more, and it waits: an override is one decision behind
 * one PIN, so the student moves lines until at most one pocket needs it, or
 * logs those lines on their own through Log spend.
 */

import { z } from 'zod';

import { Money } from '../../domain/money';
import type { Pocket } from '../../domain/models/pocket';
import {
  OverrideKind,
  RequiresOverride,
  authoriseSpend,
} from '../../domain/rules/spendAuthorisation';
import type { AllowancePeriod } from '../../domain/dates';
import type { ReceiptLine } from '../../db/ledger';
import type { ReceiptReading } from '../../lib/receiptSchema';

/** FR-04's threshold, restated from `schema.ts`. */
export const FR04_CONFIDENCE = 0.8;

export interface LineDraft {
  readonly key: string;
  readonly description: string;
  readonly amountCents: number;
  /** Null until the student says which pocket. */
  readonly templateId: string | null;
}

export type ReviewMode =
  | { readonly kind: 'confirm' }
  | { readonly kind: 'manual'; readonly why: 'unclear' | 'doesNotAddUp' };

export interface ReceiptDraft {
  readonly merchant: string | null;
  readonly occurredOn: string | null;
  readonly occurredTime: string | null;
  readonly printedTotalCents: number | null;
  /** What the reading was, kept for `ocr_confidence` however the lines are edited. */
  readonly confidence: number;
  readonly mode: ReviewMode;
  readonly lines: readonly LineDraft[];
}

/** Decided once, from the reading as it came back, before the student edits anything. */
export function reviewModeFor(reading: ReceiptReading): ReviewMode {
  if (reading.confidence < FR04_CONFIDENCE) return { kind: 'manual', why: 'unclear' };
  const sum = reading.lines.reduce((total, line) => total + line.amountCents, 0);
  if (reading.totalCents !== null && sum !== reading.totalCents) return { kind: 'manual', why: 'doesNotAddUp' };
  return { kind: 'confirm' };
}

export function draftFrom(reading: ReceiptReading, defaultTemplateId: string | null): ReceiptDraft {
  return {
    merchant: reading.merchant,
    occurredOn: reading.occurredOn,
    occurredTime: reading.occurredTime,
    printedTotalCents: reading.totalCents,
    confidence: reading.confidence,
    mode: reviewModeFor(reading),
    lines: reading.lines.map((line, index) => ({
      key: `line-${index}`,
      description: line.quantity > 1 ? `${line.quantity} × ${line.description}` : line.description,
      amountCents: line.amountCents,
      templateId: defaultTemplateId,
    })),
  };
}

/**
 * The pocket every line starts in: the one Log spend had chosen when the
 * student switched to scanning, if it is one of this month's. With none
 * chosen, the only pocket when there is exactly one; otherwise none, and the
 * student chooses — a guess between two pockets is a spend in the wrong one.
 */
export function defaultPocketFor(pockets: readonly Pocket[], chosenOnLogSpend: string | null): string | null {
  if (chosenOnLogSpend !== null && pockets.some((pocket) => pocket.templateId === chosenOnLogSpend)) {
    return chosenOnLogSpend;
  }
  return pockets.length === 1 ? pockets[0].templateId : null;
}

export function draftTotal(draft: Pick<ReceiptDraft, 'lines'>): Money {
  return Money.sum(draft.lines.map((line) => new Money(line.amountCents)));
}

/** *Apply to all*: every line out of one pocket. */
export function applyToAll(draft: ReceiptDraft, templateId: string): ReceiptDraft {
  return { ...draft, lines: draft.lines.map((line) => ({ ...line, templateId })) };
}

/** Whether every line is already in `templateId` — the *Apply to all* chip that shows selected. */
export function allLinesIn(draft: Pick<ReceiptDraft, 'lines'>, templateId: string): boolean {
  return draft.lines.length > 0 && draft.lines.every((line) => line.templateId === templateId);
}

/** Each pocket's share of the receipt, by template. */
export function perPocket(draft: Pick<ReceiptDraft, 'lines'>): Map<string, Money> {
  const out = new Map<string, Money>();
  for (const line of draft.lines) {
    if (line.templateId === null) continue;
    out.set(line.templateId, (out.get(line.templateId) ?? Money.zero).add(new Money(line.amountCents)));
  }
  return out;
}

/**
 * The split before it is logged, for the top of the review: each pocket's
 * share in the order the pockets are listed, then whatever has no pocket yet —
 * "Groceries R24,00 · Toiletries R32,00 · No pocket R5,00". Null with no
 * lines to split.
 */
export function pocketBreakdown(draft: Pick<ReceiptDraft, 'lines'>, pockets: readonly Pocket[]): string | null {
  const shares = perPocket(draft);
  const parts = pockets
    .filter((pocket) => shares.has(pocket.templateId))
    .map((pocket) => `${pocket.name} ${shares.get(pocket.templateId)!.format()}`);
  const loose = draftTotal({ lines: draft.lines.filter((line) => line.templateId === null) });
  if (loose.isPositive) parts.push(`No pocket ${loose.format()}`);
  return parts.length === 0 ? null : parts.join(' · ');
}

/**
 * The pockets as they will be once every share except `exceptTemplateId`'s
 * has landed: what that share is checked against.
 */
export function pocketsAfterShares(
  pockets: readonly Pocket[],
  shares: ReadonlyMap<string, Money>,
  exceptTemplateId: string | null
): Pocket[] {
  return pockets.map((pocket) => {
    if (pocket.templateId === exceptTemplateId) return pocket;
    const share = shares.get(pocket.templateId);
    return share === undefined ? pocket : pocket.copyWith({ spent: pocket.spent.add(share) });
  });
}

/** A pocket's share the spend gate refused, with the gate's answer. */
export interface RefusedShare {
  readonly templateId: string;
  readonly name: string;
  readonly amount: Money;
  readonly authorisation: RequiresOverride;
}

/** Every share the spend gate refuses, each checked after the receipt's other lines. */
export function refusedShares(shares: ReadonlyMap<string, Money>, pockets: readonly Pocket[]): RefusedShare[] {
  const refused: RefusedShare[] = [];
  for (const [templateId, amount] of shares) {
    const pocket = pockets.find((p) => p.templateId === templateId);
    if (pocket === undefined) continue;
    const answer = authoriseSpend({
      pocket,
      amount,
      allPockets: pocketsAfterShares(pockets, shares, templateId),
    });
    if (answer instanceof RequiresOverride) {
      refused.push({ templateId, name: pocket.name, amount, authorisation: answer });
    }
  }
  return refused;
}

export interface DraftProblems {
  readonly unassigned: number;
  readonly empty: number;
  /** Non-essential pockets FR5 has locked: an essential one is under a tenth. */
  readonly locked: readonly RefusedShare[];
  /** Shares more than their pocket holds (FR3). */
  readonly short: readonly RefusedShare[];
  /** The essential pockets under a tenth, for the sentence about `locked`. */
  readonly atRisk: readonly string[];
}

export function problemsWith(draft: ReceiptDraft, pockets: readonly Pocket[]): DraftProblems {
  const refused = refusedShares(perPocket(draft), pockets);
  const locked = refused.filter((share) => share.authorisation.overrideKind === OverrideKind.consent);
  return {
    unassigned: draft.lines.filter((line) => line.templateId === null).length,
    empty: draft.lines.filter((line) => line.amountCents <= 0 || line.description.trim() === '').length,
    locked,
    short: refused.filter((share) => share.authorisation.overrideKind === OverrideKind.transfer),
    atRisk: [...new Set(locked.flatMap((share) => share.authorisation.atRisk.map((entry) => entry.name)))],
  };
}

/**
 * How the receipt can be logged: straight into the ledger; through the
 * override gate, when exactly one pocket's share needs it; or not yet —
 * a line without a pocket or an amount, or more than one pocket refused.
 */
export type LogPath =
  | { readonly kind: 'direct' }
  | { readonly kind: 'gate'; readonly templateId: string }
  | { readonly kind: 'blocked'; readonly why: 'incomplete' | 'severalOverrides' };

export function logPathFor(draft: ReceiptDraft, pockets: readonly Pocket[]): LogPath {
  const problems = problemsWith(draft, pockets);
  if (draft.lines.length === 0 || problems.unassigned > 0 || problems.empty > 0) {
    return { kind: 'blocked', why: 'incomplete' };
  }
  const refused = [...problems.locked, ...problems.short];
  if (refused.length === 0) return { kind: 'direct' };
  if (refused.length === 1) return { kind: 'gate', templateId: refused[0].templateId };
  return { kind: 'blocked', why: 'severalOverrides' };
}

export function canLogDraft(draft: ReceiptDraft, pockets: readonly Pocket[]): boolean {
  return logPathFor(draft, pockets).kind !== 'blocked';
}

/**
 * When it happened: the slip's own date and time when both are printed, fall
 * in this period and are not in the future — otherwise now. Never a date with
 * an invented time: a spend at "12:00" that happened at 18:40 is a small lie
 * on a screen that shows the time.
 */
export function occurredAtFor(draft: ReceiptDraft, period: AllowancePeriod, now: Date): Date {
  if (draft.occurredOn === null || draft.occurredTime === null) return now;
  const [y, m, d] = draft.occurredOn.split('-').map(Number);
  const [hh, mm] = draft.occurredTime.split(':').map(Number);
  const printed = new Date(y, m - 1, d, hh, mm);
  if (Number.isNaN(printed.getTime()) || printed > now || !period.contains(printed)) return now;
  return printed;
}

/**
 * The ledger lines `recordReceipt` takes. Every line must have a pocket (see
 * `logPathFor`). `override` is the one pocket the gate took through: only its
 * lines carry the reason, and with it `was_override`.
 */
export function receiptLinesFor(
  draft: Pick<ReceiptDraft, 'merchant' | 'lines'>,
  pockets: readonly Pocket[],
  override: { readonly templateId: string; readonly reason: string } | null = null
): ReceiptLine[] {
  return draft.lines.map((line) => {
    const pocket = pockets.find((p) => p.templateId === line.templateId);
    if (pocket === undefined || pocket.pocketId === null) {
      throw new Error(`${line.description} has no pocket to come out of`);
    }
    const description = draft.merchant === null ? line.description : `${draft.merchant} · ${line.description}`;
    return {
      pocketId: pocket.pocketId,
      amount: new Money(line.amountCents),
      description: description.slice(0, 120),
      overrideReason: override !== null && override.templateId === line.templateId ? override.reason : null,
    };
  });
}

/**
 * A receipt on its way through the override gate, carried as a route param.
 *
 * The gate checks it again against the pockets as they are when it opens, so
 * nothing in it is trusted beyond what was on the slip and where the student
 * put each line.
 */
export interface ReceiptForGate {
  readonly merchant: string | null;
  readonly confidence: number;
  readonly occurredAtMs: number;
  readonly lines: readonly LineDraft[];
}

export function receiptParamFor(draft: ReceiptDraft, occurredAt: Date): string {
  const receipt: ReceiptForGate = {
    merchant: draft.merchant,
    confidence: draft.confidence,
    occurredAtMs: occurredAt.getTime(),
    lines: draft.lines,
  };
  return JSON.stringify(receipt);
}

const receiptForGateSchema = z.object({
  merchant: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  occurredAtMs: z.number().int().nonnegative(),
  lines: z
    .array(
      z.object({
        key: z.string(),
        description: z.string().refine((text) => text.trim() !== ''),
        amountCents: z.number().int().positive(),
        templateId: z.string(),
      })
    )
    .min(1),
});

/** A param that is anything other than a whole, loggable receipt is none at all. */
export function parseReceiptParam(param: string | undefined): ReceiptForGate | null {
  if (param === undefined) return null;
  try {
    const parsed = receiptForGateSchema.safeParse(JSON.parse(param));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** What the gate finds when it opens on a receipt: nothing to override, one pocket, or too many. */
export type ReceiptGate =
  | { readonly kind: 'none' }
  | { readonly kind: 'one'; readonly share: RefusedShare }
  | { readonly kind: 'several' };

export function receiptGateFor(receipt: Pick<ReceiptDraft, 'lines'>, pockets: readonly Pocket[]): ReceiptGate {
  const refused = refusedShares(perPocket(receipt), pockets);
  if (refused.length === 0) return { kind: 'none' };
  if (refused.length === 1) return { kind: 'one', share: refused[0] };
  return { kind: 'several' };
}

/**
 * The shares other than the overridden pocket's that would be refused once
 * the transfer had moved. The gate writes only when there are none: a transfer
 * out of an essential pocket can leave it under a tenth, which locks every
 * non-essential pocket on the same receipt too.
 */
export function othersRefusedAfterTransfer(
  receipt: Pick<ReceiptDraft, 'lines'>,
  pocketsAfterTransfer: readonly Pocket[],
  overriddenTemplateId: string
): RefusedShare[] {
  return refusedShares(perPocket(receipt), pocketsAfterTransfer).filter(
    (share) => share.templateId !== overriddenTemplateId
  );
}
