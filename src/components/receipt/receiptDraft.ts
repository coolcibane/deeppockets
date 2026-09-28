/**
 * A read receipt on its way to the ledger: lines, the pocket each comes out
 * of, and whether it can be logged.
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
 * spend gate. So this does, per pocket, with that pocket's share of the whole
 * receipt. A share the gate refuses cannot be logged from here any more than
 * from Log spend: a non-essential pocket FR5 has locked (`locked`), or a share
 * more than its pocket holds (`short`, FR3). The screen says which, and the
 * fix is to move those lines or log them on their own through Log spend, which
 * can take them through the override. A receipt cannot: it is one write for
 * several pockets, and an override is a decision about one.
 */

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

export function draftTotal(draft: ReceiptDraft): Money {
  return Money.sum(draft.lines.map((line) => new Money(line.amountCents)));
}

/** Each pocket's share of the receipt. */
export function perPocket(draft: ReceiptDraft): Map<string, Money> {
  const out = new Map<string, Money>();
  for (const line of draft.lines) {
    if (line.templateId === null) continue;
    out.set(line.templateId, (out.get(line.templateId) ?? Money.zero).add(new Money(line.amountCents)));
  }
  return out;
}

/** A pocket's share the spend gate refused. */
export interface RefusedShare {
  readonly name: string;
  readonly amount: Money;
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
  const locked: RefusedShare[] = [];
  const short: RefusedShare[] = [];
  let atRisk: readonly string[] = [];
  for (const [templateId, amount] of perPocket(draft)) {
    const pocket = pockets.find((p) => p.templateId === templateId);
    if (pocket === undefined) continue;
    const answer = authoriseSpend({ pocket, amount, allPockets: pockets });
    if (!(answer instanceof RequiresOverride)) continue;
    if (answer.overrideKind === OverrideKind.consent) {
      locked.push({ name: pocket.name, amount });
      atRisk = answer.atRisk.map((entry) => entry.name);
    } else {
      short.push({ name: pocket.name, amount });
    }
  }
  return {
    unassigned: draft.lines.filter((line) => line.templateId === null).length,
    empty: draft.lines.filter((line) => line.amountCents <= 0 || line.description.trim() === '').length,
    locked,
    short,
    atRisk,
  };
}

export function canLogDraft(draft: ReceiptDraft, pockets: readonly Pocket[]): boolean {
  const problems = problemsWith(draft, pockets);
  return (
    draft.lines.length > 0 &&
    problems.unassigned === 0 &&
    problems.empty === 0 &&
    problems.locked.length === 0 &&
    problems.short.length === 0
  );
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

/** The ledger lines `recordReceipt` takes. Every line must have a pocket (see `canLogDraft`). */
export function receiptLinesFor(draft: ReceiptDraft, pockets: readonly Pocket[]): ReceiptLine[] {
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
    };
  });
}
