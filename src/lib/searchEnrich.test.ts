import { describe, it, expect } from 'vitest';
import { expandQuery } from '../domain/rules/productSearch';
import {
  DegradedReason,
  type EdgeInvoker,
  enrichSearch,
  localEnrichment,
} from './searchEnrich';

/**
 * The degradation contract.
 *
 * The AI layer is never a single point of failure, and this is where that is
 * proved: every one of these cases returns usable search terms.
 */

const ricePlease = { query: 'mielie meal' };

describe('when the function answers', () => {
  it('returns its terms, marked as coming from the edge', async () => {
    const invoke: EdgeInvoker = async () => ({
      terms: ['maize meal', 'super maize', 'pap'],
      categories: ['Staples'],
      note: 'Maize meal is the same thing as mielie meal.',
    });

    const result = await enrichSearch(ricePlease, { invoke });

    expect(result.source).toBe('edge');
    expect(result.degradedReason).toBeNull();
    expect(result.terms).toEqual(['maize meal', 'super maize', 'pap']);
    expect(result.categories).toEqual(['Staples']);
    expect(result.note).toBe('Maize meal is the same thing as mielie meal.');
  });

  it('fills in the optional fields it left out', async () => {
    const invoke: EdgeInvoker = async () => ({ terms: ['maize'] });

    const result = await enrichSearch(ricePlease, { invoke });

    expect(result.source).toBe('edge');
    expect(result.categories).toEqual([]);
    expect(result.note).toBeNull();
  });

  it('passes the query and the budget through', async () => {
    let seen: unknown = null;
    const invoke: EdgeInvoker = async (request) => {
      seen = request;
      return { terms: ['maize'] };
    };

    await enrichSearch({ query: '  mielie meal  ', budgetCapCents: 12000 }, {
      invoke,
    });

    expect(seen).toEqual({ query: 'mielie meal', budgetCapCents: 12000 });
  });
});

describe('when the function does not answer', () => {
  /** Every failure below has to land on the same usable local answer. */
  const localTerms = [...expandQuery('mielie meal')];

  it('falls back when the function returns an error', async () => {
    const invoke: EdgeInvoker = async () => {
      throw new Error('boom');
    };

    const result = await enrichSearch(ricePlease, { invoke });

    expect(result.source).toBe('local');
    expect(result.degradedReason).toBe(DegradedReason.functionError);
    expect(result.terms).toEqual(localTerms);
    // The whole point: mielie still finds maize, with no model involved.
    expect(result.terms).toContain('maize');
  });

  it('falls back when the device is offline', async () => {
    const invoke: EdgeInvoker = async () => {
      const error = new Error('Failed to send a request to the Edge Function');
      error.name = 'FunctionsFetchError';
      throw error;
    };

    const result = await enrichSearch(ricePlease, { invoke });

    expect(result.source).toBe('local');
    expect(result.degradedReason).toBe(DegradedReason.offline);
    expect(result.terms).toContain('maize');
  });

  it('falls back when the function takes too long', async () => {
    // Never settles on its own; only the timeout can end this.
    const invoke: EdgeInvoker = (_request, signal) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        });
      });

    const result = await enrichSearch(ricePlease, { invoke, timeoutMs: 10 });

    expect(result.source).toBe('local');
    expect(result.degradedReason).toBe(DegradedReason.timeout);
    expect(result.terms).toContain('maize');
  });

  it('falls back when the function returns the wrong shape', async () => {
    // A language model that answers with a string instead of a list must not
    // reach a screen.
    const invoke: EdgeInvoker = async () => ({ terms: 'maize meal' });

    const result = await enrichSearch(ricePlease, { invoke });

    expect(result.source).toBe('local');
    expect(result.degradedReason).toBe(DegradedReason.invalidResponse);
    expect(result.terms).toContain('maize');
  });

  it('falls back when the function answers with no terms at all', async () => {
    const invoke: EdgeInvoker = async () => ({ terms: [] });

    const result = await enrichSearch(ricePlease, { invoke });

    expect(result.source).toBe('local');
    expect(result.degradedReason).toBe(DegradedReason.invalidResponse);
    expect(result.terms.length).toBeGreaterThan(0);
  });

  it('never throws, whatever comes back', async () => {
    const nasty: unknown[] = [null, undefined, 42, 'nope', { terms: [null] }];
    for (const value of nasty) {
      const result = await enrichSearch(ricePlease, {
        invoke: async () => value,
      });
      expect(result.source).toBe('local');
      expect(result.terms).toContain('maize');
    }
  });
});

describe('the empty query', () => {
  it('does not call the function at all', async () => {
    let called = false;
    const invoke: EdgeInvoker = async () => {
      called = true;
      return { terms: ['x'] };
    };

    const result = await enrichSearch({ query: '   ' }, { invoke });

    expect(called).toBe(false);
    expect(result.source).toBe('local');
    expect(result.degradedReason).toBe(DegradedReason.emptyQuery);
    expect(result.terms).toEqual([]);
  });
});

describe('localEnrichment', () => {
  it('is the same expansion the local search uses', () => {
    // Not a second copy of the synonym table — the same one.
    expect(localEnrichment('amasi').terms).toEqual([...expandQuery('amasi')]);
    expect(localEnrichment('amasi').terms).toContain('maas');
  });
});
