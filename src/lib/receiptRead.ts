/**
 * Reading a receipt: a photo to `receipt-read`, its lines back.
 *
 * Never throws and never rejects, like `enrichSearch`: every outcome is a
 * value the screen can say something true about. Reading needs the network —
 * there is no text recognition in Expo Go — so "offline" is an ordinary answer
 * here, and the screen's response to every failure is the same: log it by
 * hand, which works with no signal at all.
 */

import { supabase } from './supabase';
import { parseReceiptReply, type ReceiptReading } from './receiptSchema';

/** How long a read may take. The function gives up on Groq at 25s, inside this. */
export const RECEIPT_TIMEOUT_MS = 30_000;

export type ReceiptFailure = 'offline' | 'timeout' | 'signedOut' | 'unreadable' | 'tooLarge' | 'functionError' | 'invalidResponse';

export type ReceiptResult =
  | { readonly status: 'read'; readonly reading: ReceiptReading }
  | { readonly status: 'failed'; readonly reason: ReceiptFailure; readonly detail: string };

export async function readReceipt({
  base64,
  mimeType = 'image/jpeg',
}: {
  base64: string;
  mimeType?: 'image/jpeg' | 'image/png';
}): Promise<ReceiptResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RECEIPT_TIMEOUT_MS);
  try {
    const { data, error, response } = await supabase.functions.invoke('receipt-read', {
      body: { image: base64, mimeType },
      signal: controller.signal,
    });

    if (error !== null) {
      const status = response?.status ?? 0;
      let detail = error.message;
      try {
        detail = ((await response?.clone().json()) as { reason?: string })?.reason ?? detail;
      } catch {
        // Not a JSON body; the message will do.
      }
      if (controller.signal.aborted) return { status: 'failed', reason: 'timeout', detail };
      if (status === 0 || response === undefined) return { status: 'failed', reason: 'offline', detail };
      if (status === 401) return { status: 'failed', reason: 'signedOut', detail };
      if (status === 413) return { status: 'failed', reason: 'tooLarge', detail };
      if (status === 422) return { status: 'failed', reason: 'unreadable', detail };
      if (status === 504) return { status: 'failed', reason: 'timeout', detail };
      return { status: 'failed', reason: 'functionError', detail };
    }

    const reading = parseReceiptReply(data);
    if (reading === null) {
      return { status: 'failed', reason: 'invalidResponse', detail: 'The reply was not a receipt the app could trust.' };
    }
    return { status: 'read', reading };
  } catch (error) {
    return {
      status: 'failed',
      reason: controller.signal.aborted ? 'timeout' : 'offline',
      detail: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timer);
  }
}
