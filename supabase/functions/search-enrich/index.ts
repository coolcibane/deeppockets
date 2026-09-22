/**
 * search-enrich — the AI layer of the shopping half.
 *
 * Takes a student's half-remembered query and returns better search terms.
 * `mielie meal` comes back as maize meal, super maize, pap, Iwisa, Ace; a
 * budget cap comes back as terms that lean towards the pack sizes it buys.
 *
 * # The client is the spec
 *
 * `src/lib/searchEnrich.ts` validates every response with zod before a screen
 * sees it, and this function exists to satisfy that schema:
 *
 *     { terms: string[] (1..32), categories?: string[] (<=16), note?: string|null (<=280) }
 *
 * The schema is the contract and it is not negotiated from this side. Every
 * limit below is a copy of one in that file, marked as such, because the two
 * deploy separately and the app is the half that cannot be rolled back in a
 * minute.
 *
 * # Degrading is a feature, and it has exactly three exits
 *
 * The client never throws. Whatever happens here, a student still gets results
 * from the local synonym table, and the only question is which
 * `DegradedReason` it records. This function is written so that each one means
 * something specific:
 *
 * - `functionError` — anything the function knows is wrong: a malformed body,
 *   a missing key, Groq refusing, Groq answering in a shape we will not pass
 *   on. The function says so with a deliberate 4xx/5xx and a JSON `reason`,
 *   and never by dying. An uncaught throw would be a 500 whose body is a Deno
 *   stack trace, which tells the student nothing and tells the logs no more.
 * - `timeout` — the client gives up at 4s. So this gives up on Groq at 3s and
 *   answers 504 inside the client's budget, which leaves the client's own
 *   timeout to mean what it should: the request never got here, or never got
 *   back. Slowness upstream is reported, not waited out.
 * - `invalidResponse` — the client's last line of defence, and this function's
 *   job is to never be the cause of it. A 200 from here has already been
 *   checked against the same limits the zod schema applies. A model that
 *   answers `terms: "rice"` produces a 502, not a 200 the app has to catch.
 *
 * # The key
 *
 * `GROQ_API_KEY` is a Supabase secret, read here and nowhere else. It is not
 * an `EXPO_PUBLIC_` variable, is not in `app.config.ts`, and is not in the
 * bundle — a decompiled build yields nothing that can spend money. That is the
 * entire reason this call is a function and not a fetch from the handset.
 */

// ---------------------------------------------------------------- contract --

/**
 * Copied from the zod schema in `src/lib/searchEnrich.ts`. A response that
 * breaks one of these is a response the client throws away, so the function
 * clamps to them rather than hoping the model respected them.
 */
const MAX_TERMS = 32;
const MAX_CATEGORIES = 16;
const MAX_NOTE_CHARS = 280;

/** The client waits 4s (`DEFAULT_TIMEOUT_MS`). We answer inside that. */
const UPSTREAM_TIMEOUT_MS = 3000;

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

/**
 * Speed over depth, deliberately. This is query expansion, not reasoning, and
 * the fastest production model on Groq (~1000 tok/s) returns in a few hundred
 * milliseconds — which is what makes a search box that waits for it tolerable.
 * A slower, better model would spend the whole budget and lose more searches
 * to the timeout than it won in synonyms.
 *
 * Groq decommissions models on a published schedule and answers 404
 * `model_not_found` afterwards, which reaches the app as `functionError` and
 * costs every search its enrichment until someone notices. `llama-3.1-8b-instant`
 * went that way on 2026-08-16 and this is its named replacement. Check
 * https://console.groq.com/docs/deprecations before changing it.
 */
const GROQ_MODEL = 'openai/gpt-oss-20b';

/**
 * The aisles the catalogue actually has — `product.category` in schema_v4.
 *
 * The model is told to pick from these and anything else it invents is
 * dropped, so `categories` is always a value the search can filter on rather
 * than a word the model liked. A request may name its own set, which wins:
 * the app knows its vocabulary better than this constant does, and that is
 * what keeps a new aisle from needing a redeploy here.
 *
 * `src/db/catalogue.test.ts` asserts this exact list off the shipped
 * catalogue, so an aisle added there and not here fails a test rather than
 * quietly costing every search in that aisle its category pass.
 */
const CATALOGUE_CATEGORIES = [
  'Bakery',
  'Beverages',
  'Cooking',
  'Dairy',
  'Produce',
  'Protein',
  'Staples',
  'Stationery',
  'Toiletries',
];

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// ------------------------------------------------------------------ shapes --

interface EnrichRequest {
  query: string;
  budgetCapCents?: number | null;
  categories?: string[];
}

interface EnrichResponse {
  terms: string[];
  categories: string[];
  note: string | null;
}

/** A deliberate refusal. The client reads the status; the body is for us. */
function fail(status: number, reason: string): Response {
  return Response.json({ reason }, { status, headers: CORS_HEADERS });
}

// ------------------------------------------------------------------ prompt --

function systemPrompt(): string {
  return [
    'You expand grocery search queries for South African students shopping on a tight budget.',
    'The catalogue holds supermarket staples sold at Shoprite, Boxer, Checkers and campus spazas.',
    'Reply as JSON matching the given schema.',
    '',
    '"terms": up to 12 lowercase terms that would appear in the NAME or BRAND of a real product',
    'matching this query. Rules, in order:',
    '- Always keep the words the student typed.',
    '- Add the word printed on the packet where the everyday word differs: mielie meal is maize meal,',
    '  amasi is maas, polony sits near viennas and russians.',
    '- Add a brand ONLY if that brand actually sells the thing asked for. Omo and Sunlight sell washing',
    '  powder; Iwisa and Ace sell maize meal. A brand that does not sell it is a wrong result, so leave',
    '  it out. Never copy the brands named in these instructions unless they genuinely fit the query.',
    '- Add pack sizes only when a budget cap is given and size is what the budget decides.',
    '- Never invent a word. If you do not know a South African term for something, leave it out.',
    '  A short, correct list beats a long one.',
    '- No duplicates, nothing unrelated to the query.',
    '',
    '"categories": the aisles the query belongs to, or an empty array if none clearly fit.',
    '',
    '"note": one short plain-English sentence for the student, or null. No more than 200 characters.',
    'Say something you are certain of — a synonym they may not know, or what their budget buys.',
    'If you are not certain what the word means, use null. A wrong definition is worse than no note.',
    'Never mention money. No prices, no "cheaper", no saying whether something fits a budget.',
    'The app holds the real prices from the catalogue and compares them itself, on the same screen',
    'this note appears on. A budget cap is given to you to choose pack-size terms with, nothing else.',
    'Never advertise, never moralise.',
  ].join('\n');
}

/**
 * The response shape, handed to Groq as a strict JSON schema.
 *
 * Groq enforces this before the tokens ever leave it, which is a better place
 * to enforce the contract than here: a model that would have answered
 * `terms: "rice"` cannot, and `categories` is an enum of real aisles rather
 * than a word the model liked. `readModelOutput` still checks everything
 * afterwards — strict mode is upstream's promise, not ours, and the client's
 * zod schema is the one that decides whether a student sees the result.
 *
 * Strict mode's rules (Groq's structured-output docs): every property
 * required, `additionalProperties: false`, and optionality expressed as a
 * union with null rather than by omission. Deliberately no `maxItems`: the
 * strict subset does not reliably support array bounds, and the clamping in
 * `cleanStrings` is what actually holds the client's limits.
 */
function responseSchema(allowedCategories: string[]) {
  return {
    name: 'search_enrichment',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['terms', 'categories', 'note'],
      properties: {
        terms: { type: 'array', items: { type: 'string' } },
        categories: {
          type: 'array',
          items: { type: 'string', enum: allowedCategories },
        },
        note: { type: ['string', 'null'] },
      },
    },
  };
}

function userPrompt(request: EnrichRequest): string {
  const lines = [`Query: ${request.query}`];
  if (typeof request.budgetCapCents === 'number' && request.budgetCapCents > 0) {
    // Rands read better to a model than a cent count, and the cents are the
    // app's unit, not the model's.
    lines.push(`Budget cap: R${(request.budgetCapCents / 100).toFixed(2)} per item.`);
    lines.push('Prefer terms for pack sizes and formats that fit under that cap.');
  }
  if (request.categories !== undefined && request.categories.length > 0) {
    lines.push(`The student is filtering these aisles: ${request.categories.join(', ')}.`);
  }
  return lines.join('\n');
}

// ------------------------------------------------------------- validation --

/** Strings only, trimmed, no blanks, no duplicates, capped. */
function cleanStrings(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (trimmed === '') continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length === limit) break;
  }
  return out;
}

/**
 * What the model said, reduced to what the client will accept — or null if
 * there is nothing usable in it.
 *
 * Null is the important return. A response with no terms is worse than no
 * response at all: the client's local expansion still finds the maize, and a
 * 200 carrying an empty list would only spend the student's signal to replace
 * a good answer with a worse one.
 */
function readModelOutput(raw: string, allowedCategories: string[]): EnrichResponse | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;

  const body = parsed as Record<string, unknown>;

  const terms = cleanStrings(body.terms, MAX_TERMS);
  if (terms.length === 0) return null;

  // Case-insensitively, because a model that answers "staples" means Staples,
  // and the catalogue's own casing is the one the search will match on.
  const allowed = new Map(allowedCategories.map((name) => [name.toLowerCase(), name]));
  const categories = cleanStrings(body.categories, MAX_CATEGORIES)
    .map((name) => allowed.get(name.toLowerCase()))
    .filter((name): name is string => name !== undefined);

  const note =
    typeof body.note === 'string' && body.note.trim() !== ''
      ? body.note.trim().slice(0, MAX_NOTE_CHARS)
      : null;

  return { terms, categories, note };
}

// ----------------------------------------------------------------- handler --

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    // Expo Go does not enforce CORS, but `expo start --web` does, and a demo
    // that works on the handset and not in a browser is a demo with a hole.
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return fail(405, 'Use POST.');
  }

  let request: EnrichRequest;
  try {
    request = (await req.json()) as EnrichRequest;
  } catch {
    return fail(400, 'Body must be JSON.');
  }

  const query = typeof request?.query === 'string' ? request.query.trim() : '';
  if (query === '') {
    // The client short-circuits an empty query before it ever calls, so this
    // is someone else's request. Refusing is cheaper than asking a model.
    return fail(400, 'query is required.');
  }

  const apiKey = Deno.env.get('GROQ_API_KEY');
  if (apiKey === undefined || apiKey === '') {
    // Configuration, not weather. Says so plainly in the logs rather than
    // looking like a model that happened to fail.
    return fail(503, 'GROQ_API_KEY is not set on this project.');
  }

  const allowedCategories =
    Array.isArray(request.categories) && request.categories.length > 0
      ? cleanStrings(request.categories, MAX_CATEGORIES)
      : CATALOGUE_CATEGORIES;

  let upstream: Response;
  try {
    upstream = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        response_format: { type: 'json_schema', json_schema: responseSchema(allowedCategories) },
        // Low, not zero: the same query should give the same terms twice in a
        // demo, and synonym expansion has nothing to gain from invention.
        temperature: 0.2,
        // This model thinks before it answers, on a channel of its own, and
        // those tokens come out of the same budget as the JSON. Reasoning kept
        // low because expanding "mielie meal" needs none, and the ceiling kept
        // well clear of what the answer costs — a budget that runs out mid-JSON
        // is a 400 from Groq, not a short answer.
        reasoning_effort: 'low',
        max_completion_tokens: 1024,
        messages: [
          { role: 'system', content: systemPrompt() },
          { role: 'user', content: userPrompt({ ...request, query }) },
        ],
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    // Includes the abort: answering 504 inside the client's 4s is what keeps
    // its `timeout` meaning "never came back" rather than "Groq was slow".
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return fail(timedOut ? 504 : 502, timedOut ? 'Groq did not answer in time.' : 'Groq was unreachable.');
  }

  if (!upstream.ok) {
    // 429 and 5xx from Groq both land here. There is nothing to pass on and
    // nothing to retry inside a budget this small — but there is something to
    // record. The whole body goes to the function logs, where an operator can
    // read it; the caller gets the status and Groq's own error code, which is
    // enough to tell a decommissioned model from a rate limit without
    // handing an anonymous caller our upstream's prose.
    const detail = await upstream.text().catch(() => '');
    console.error(`groq ${upstream.status}: ${detail.slice(0, 2000)}`);
    let code = '';
    try {
      code = JSON.parse(detail)?.error?.code ?? '';
    } catch {
      // Not JSON; the status alone will have to do.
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

  const enriched = readModelOutput(content, allowedCategories);
  if (enriched === null) {
    // The model answered, but not with something the client's schema would
    // accept. Better a clean 502 the client reads as `functionError` than a
    // 200 it has to reject as `invalidResponse` — same fallback either way,
    // but only one of them says where it went wrong.
    return fail(502, 'Groq returned no usable terms.');
  }

  return Response.json(enriched, { headers: CORS_HEADERS });
});
