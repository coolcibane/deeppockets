/**
 * The typed wrapper around the `search-enrich` Edge Function.
 *
 * The function takes a student's half-remembered query and returns a better
 * set of search terms — the AI layer of the shopping half. The Groq key that
 * powers it lives in Supabase secrets and is read only by the function, so
 * nothing here can leak it.
 *
 * # It degrades, it does not fail
 *
 * `enrichSearch` never throws and never rejects. If the function errors, times
 * out, or the handset has no signal, it answers from `domain/rules/
 * productSearch.ts` instead — the same synonym expansion the local search
 * already uses — and says so in `source`.
 *
 * This is deliberate and it is the thing to demonstrate: res wifi drops, and a
 * budgeting app that stops finding rice because a language model was
 * unreachable is worse than one that never called a model at all. The AI is an
 * improvement on the local result, never a dependency of it.
 */

import { z } from 'zod';
import { expandQuery } from '../domain/rules/productSearch';

/** What the function is asked. */
export interface SearchEnrichRequest {
  query: string;
  /** Cents. Lets the function prefer terms a student can actually afford. */
  budgetCapCents?: number | null;
  /** Narrows the expansion to the aisles the student is filtering on. */
  categories?: readonly string[];
}

/** Why the local answer was used. Null when the function answered. */
export const DegradedReason = {
  /** No query worth sending. */
  emptyQuery: 'emptyQuery',
  /** The call did not come back inside the budget. */
  timeout: 'timeout',
  /** The request never reached the function. */
  offline: 'offline',
  /** The function returned an error. */
  functionError: 'functionError',
  /** The function returned something that is not the agreed shape. */
  invalidResponse: 'invalidResponse',
} as const;
export type DegradedReason =
  (typeof DegradedReason)[keyof typeof DegradedReason];

/** What a caller gets, whichever path answered. */
export interface SearchEnrichment {
  /** The terms to search on. Never empty unless the query was. */
  terms: string[];
  /** Categories the function thinks the query belongs to. */
  categories: string[];
  /** A short line to show with the results, when the function offered one. */
  note: string | null;
  /** Which path produced this. */
  source: 'edge' | 'local';
  /** Set only when `source` is `local` after an edge call was attempted. */
  degradedReason: DegradedReason | null;
}

/**
 * The response contract, validated rather than trusted.
 *
 * The function is a separate deployment that can be updated without the app,
 * and its output originates from a language model. A model that returns
 * `terms: "rice"` instead of `["rice"]` must degrade to the local answer, not
 * crash a screen — so the shape is checked at the boundary.
 */
const responseSchema = z.object({
  terms: z.array(z.string()).max(32),
  categories: z.array(z.string()).max(16).optional(),
  note: z.string().max(280).nullish(),
});

/** How long to wait before giving up and answering locally. */
export const DEFAULT_TIMEOUT_MS = 4000;

/**
 * How the function is called. Injectable so the degradation paths can be
 * tested without a network, which is the only way to prove they work.
 */
export type EdgeInvoker = (
  request: SearchEnrichRequest,
  signal: AbortSignal
) => Promise<unknown>;

/**
 * The real invoker. Imports the client lazily so that merely importing this
 * module does not require the Supabase environment variables to be set —
 * a test, or a screen that only ever searches locally, should not need them.
 */
const invokeEdgeFunction: EdgeInvoker = async (request, signal) => {
  const { supabase } = await import('./supabase');
  const { data, error } = await supabase.functions.invoke('search-enrich', {
    body: request,
    signal,
  });
  if (error !== null) throw error;
  return data;
};

/**
 * The answer the app falls back to: the local synonym expansion.
 *
 * `mielie meal` still finds the packet that says maize, because that mapping
 * is a table in this repo and not something the model was asked for.
 */
export function localEnrichment(
  query: string,
  reason: DegradedReason | null = null
): SearchEnrichment {
  return {
    terms: [...expandQuery(query)],
    categories: [],
    note: null,
    source: 'local',
    degradedReason: reason,
  };
}

/** An abort that came from our own timeout rather than the caller's signal. */
function isAbort(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' || error.name === 'TimeoutError')
  );
}

/**
 * supabase-js raises `FunctionsFetchError` when the request never reached the
 * function at all — no DNS, no route, captive portal. Matched by name because
 * the class is not exported from the client package's public surface.
 */
function isNetworkFailure(error: unknown): boolean {
  return error instanceof Error && error.name === 'FunctionsFetchError';
}

/**
 * Enriches a query, falling back to local search on any failure.
 *
 * Never throws. A caller can use the result unconditionally and read `source`
 * if it wants to tell the student the smart version was unavailable.
 */
export async function enrichSearch(
  request: SearchEnrichRequest,
  {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    invoke = invokeEdgeFunction,
  }: { timeoutMs?: number; invoke?: EdgeInvoker } = {}
): Promise<SearchEnrichment> {
  const query = request.query.trim();
  if (query === '') {
    return localEnrichment('', DegradedReason.emptyQuery);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const data = await invoke({ ...request, query }, controller.signal);

    const parsed = responseSchema.safeParse(data);
    if (!parsed.success) {
      return localEnrichment(query, DegradedReason.invalidResponse);
    }

    // A function that answers with nothing has not enriched anything, and the
    // local expansion is strictly better than an empty result list.
    if (parsed.data.terms.length === 0) {
      return localEnrichment(query, DegradedReason.invalidResponse);
    }

    return {
      terms: parsed.data.terms,
      categories: parsed.data.categories ?? [],
      note: parsed.data.note ?? null,
      source: 'edge',
      degradedReason: null,
    };
  } catch (error) {
    if (isAbort(error)) return localEnrichment(query, DegradedReason.timeout);
    if (isNetworkFailure(error)) {
      return localEnrichment(query, DegradedReason.offline);
    }
    return localEnrichment(query, DegradedReason.functionError);
  } finally {
    clearTimeout(timer);
  }
}
