/**
 * receipt-read — a photo of a till slip in, its lines out.
 *
 * Expo Go has no text recognition: ML Kit and Apple Vision are native modules
 * it does not carry, and Tesseract.js is WebAssembly for the browser. So the
 * phone takes the photo and this reads it, with Groq's vision model, using the
 * same `GROQ_API_KEY` secret `search-enrich` uses — never in the bundle.
 *
 * # The client is the spec
 *
 * `src/lib/receiptSchema.ts` validates every response before a screen sees it:
 *
 *     { merchant: string|null (<=60), occurredOn: 'YYYY-MM-DD'|null, occurredTime: 'HH:MM'|null,
 *       lines: { description (1..120), quantity (int >= 1), amountCents (int > 0) }[] (1..60),
 *       totalCents: int > 0 | null, confidence: 0..1 }
 *
 * Every limit here is a copy of one there, clamped rather than hoped for.
 *
 * # Who may call it
 *
 * Signed-in students only. A vision call costs far more than a synonym
 * lookup, and an open endpoint would let anyone spend it. The caller's own
 * session is checked against the auth server before a byte goes to Groq.
 *
 * # What is kept
 *
 * Nothing. The photo is passed to Groq and dropped; no storage bucket, no
 * log of the image. Only the error bodies Groq returns are logged.
 *
 * # Exits
 *
 * 401 not signed in · 400 malformed · 413 image too large · 503 no key ·
 * 504 Groq too slow · 502 Groq failed or answered unusably · 422 read, but
 * nothing on it looked like a line. Never an uncaught throw.
 */

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

/**
 * Groq's vision model (console.groq.com/docs/vision, read 2026-09-28). Groq
 * decommissions models on a schedule and answers 404 `model_not_found`
 * afterwards, which reaches the app as a failed read with that code in it.
 */
const GROQ_MODEL = 'qwen/qwen3.8-27b';

/**
 * The client gives up at 30s (`RECEIPT_TIMEOUT_MS`); this gives up on Groq
 * inside that, so a slow model is reported as slow rather than as silence.
 */
const UPSTREAM_TIMEOUT_MS = 25_000;

/** Base64 characters. The client sends a photo shrunk to well under this. */
const MAX_IMAGE_CHARS = 4_000_000;

// Copied from `src/lib/receiptSchema.ts`.
const MAX_LINES = 60;
const MAX_DESCRIPTION = 120;
const MAX_MERCHANT = 60;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function fail(status: number, reason: string): Response {
  return Response.json({ reason }, { status, headers: CORS_HEADERS });
}

const SYSTEM_PROMPT = `You read photos of South African till slips for a student budgeting app.

Answer with one JSON object and nothing else:
{
  "merchant": string or null,       // the shop's name as printed, e.g. "Checkers Berea"
  "date": string or null,           // the purchase date as YYYY-MM-DD, or null if not printed
  "time": string or null,           // the purchase time as HH:MM (24-hour), or null if not printed
  "lines": [                        // one per item bought, in printed order
    { "description": string,        // the item as printed, tidied: "WHITE BREAD 700G" -> "White bread 700g"
      "quantity": integer,          // 1 unless a quantity is printed
      "amount": number }            // what that line cost in rand, as printed for the line (the line total, not each)
  ],
  "total": number or null,          // the amount paid, in rand, as printed beside TOTAL / AMOUNT DUE
  "confidence": number              // 0 to 1: how sure you are every line and amount above is exactly right
}

Rules:
- Rand amounts may be printed with a comma or a point as the decimal: "19,99" and "19.99" are both 19.99.
- Leave out subtotal, total, VAT, tax, change, cash, card, tender, rounding, loyalty and balance lines — they are not items.
- Leave out discounts and savings lines. Do not subtract them from items.
- Never invent a line or an amount. If a line cannot be read, leave it out and lower "confidence".
- If the photo is not a receipt, answer {"merchant": null, "date": null, "lines": [], "total": null, "confidence": 0}.`;

interface ReadLine {
  description: string;
  quantity: number;
  amountCents: number;
}

/** What the model said, reduced to what the client will accept — or null. */
function readModelOutput(content: string) {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(content);
  } catch {
    return null;
  }
  if (raw === null || typeof raw !== 'object') return null;

  const cents = (value: unknown): number | null => {
    const n = typeof value === 'string' ? Number(value.replace(',', '.')) : Number(value);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.round(n * 100);
  };

  const lines: ReadLine[] = [];
  for (const entry of Array.isArray(raw.lines) ? raw.lines : []) {
    if (lines.length >= MAX_LINES) break;
    if (entry === null || typeof entry !== 'object') continue;
    const line = entry as Record<string, unknown>;
    const description = typeof line.description === 'string' ? line.description.trim().slice(0, MAX_DESCRIPTION) : '';
    const amountCents = cents(line.amount);
    const quantity = Number.isInteger(line.quantity) && (line.quantity as number) >= 1 ? (line.quantity as number) : 1;
    if (description === '' || amountCents === null) continue;
    lines.push({ description, quantity, amountCents });
  }

  const merchant =
    typeof raw.merchant === 'string' && raw.merchant.trim() !== '' ? raw.merchant.trim().slice(0, MAX_MERCHANT) : null;
  const occurredOn =
    typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) && !Number.isNaN(Date.parse(raw.date))
      ? raw.date
      : null;
  const occurredTime =
    typeof raw.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time) ? raw.time : null;
  const reported = Number(raw.confidence);
  const confidence = Number.isFinite(reported) ? Math.min(1, Math.max(0, reported)) : 0;

  return { merchant, occurredOn, occurredTime, lines, totalCents: cents(raw.total), confidence };
}

/** The caller's session, checked with the auth server. */
async function signedIn(req: Request): Promise<boolean> {
  const authorization = req.headers.get('Authorization') ?? '';
  const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const url = Deno.env.get('SUPABASE_URL');
  if (!authorization.startsWith('Bearer ') || url === undefined) return false;
  try {
    const response = await fetch(`${url}/auth/v1/user`, {
      headers: { Authorization: authorization, apikey },
      signal: AbortSignal.timeout(5_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return fail(405, 'Use POST.');

  if (!(await signedIn(req))) return fail(401, 'Sign in to read a receipt.');

  let body: { image?: unknown; mimeType?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, 'Body must be JSON.');
  }
  const image = typeof body?.image === 'string' ? body.image : '';
  const mimeType = body?.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
  if (image === '') return fail(400, 'image is required.');
  if (image.length > MAX_IMAGE_CHARS) return fail(413, 'That photo is too large to send.');

  const apiKey = Deno.env.get('GROQ_API_KEY');
  if (apiKey === undefined || apiKey === '') return fail(503, 'GROQ_API_KEY is not set on this project.');

  let upstream: Response;
  try {
    upstream = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GROQ_MODEL,
        response_format: { type: 'json_object' },
        // Reading, not writing: the same slip should read the same twice.
        temperature: 0,
        max_completion_tokens: 2048,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Read this receipt.' },
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${image}` } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return fail(timedOut ? 504 : 502, timedOut ? 'Groq did not answer in time.' : 'Groq was unreachable.');
  }

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => '');
    console.error(`groq ${upstream.status}: ${detail.slice(0, 2000)}`);
    let code = '';
    try {
      code = JSON.parse(detail)?.error?.code ?? '';
    } catch {
      // Not JSON; the status will have to do.
    }
    return fail(502, `Groq returned ${upstream.status}${code === '' ? '' : ` (${code})`}.`);
  }

  let content: string;
  try {
    const completion = await upstream.json();
    content = completion?.choices?.[0]?.message?.content ?? '';
  } catch {
    return fail(502, 'Groq returned a body that is not JSON.');
  }

  const read = readModelOutput(content);
  if (read === null) return fail(502, 'Groq answered in a shape that could not be read.');
  if (read.lines.length === 0) return fail(422, 'Nothing on it looked like a line on a receipt.');

  return Response.json(read, { headers: CORS_HEADERS });
});
