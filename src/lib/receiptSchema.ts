/**
 * What `receipt-read` may answer, and the only shape a screen ever sees.
 *
 * The function clamps to these limits; this checks them again, because the
 * two deploy separately and the app is the half that cannot be rolled back in
 * a minute (the same reasoning `searchEnrich.ts` gives). Pure: no network, no
 * React — tested on its own.
 */

import { z } from 'zod';

export const MAX_RECEIPT_LINES = 60;
export const MAX_LINE_DESCRIPTION = 120;
export const MAX_MERCHANT = 60;

export const receiptSchema = z.object({
  merchant: z.string().min(1).max(MAX_MERCHANT).nullable(),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  occurredTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  lines: z
    .array(
      z.object({
        description: z.string().min(1).max(MAX_LINE_DESCRIPTION),
        quantity: z.number().int().min(1),
        amountCents: z.number().int().positive(),
      })
    )
    .min(1)
    .max(MAX_RECEIPT_LINES),
  totalCents: z.number().int().positive().nullable(),
  confidence: z.number().min(0).max(1),
});

export type ReceiptReading = z.infer<typeof receiptSchema>;

/** A reply, checked, or null when it is not one the screens may trust. */
export function parseReceiptReply(body: unknown): ReceiptReading | null {
  const parsed = receiptSchema.safeParse(body);
  return parsed.success ? parsed.data : null;
}
