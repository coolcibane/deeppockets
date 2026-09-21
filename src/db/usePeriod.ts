/**
 * The current period, read for a screen.
 *
 * One hook, so that every screen showing this month's money gets the same three
 * states and the same re-read — rather than each one deciding for itself what
 * "no allowance yet" looks like.
 *
 * The read itself is synchronous (the driver is; see `types.ts`), so `loading`
 * lasts a single frame in practice. It is still a real state and still worth
 * modelling: `SkeletonRow` holds its own §6.2 handoff for two pulses, so the
 * student sees the promised row shape rather than a flash of nothing, and the
 * state is what an error has to be caught into.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { Pocket } from '../domain/models/pocket';
import { currentAllowanceFor, pocketsIn, type CurrentAllowance } from './pockets';
import type { Database } from './types';

export type PeriodState =
  | { status: 'loading' }
  /** The read threw. The screen keeps its chrome and shows §7.10's error card. */
  | { status: 'error'; error: Error }
  | {
      status: 'ready';
      /**
       * Null when the student has no allowance covering today — before
       * onboarding has run, or between periods. Not an error: §7.10's empty
       * state is the right answer, and the screen says so in words.
       */
      allowance: CurrentAllowance | null;
      pockets: Pocket[];
    };

/**
 * Reads the period on mount and again whenever the screen regains focus.
 *
 * Focus rather than an interval or a subscription: the only things that change
 * these figures are writes this app made, and every one of them happens on
 * another screen. Coming back from logging a spend is exactly the moment the
 * numbers are stale.
 */
export function usePeriod(
  database: Database,
  userId: string | undefined,
  asOf: Date = new Date()
): { state: PeriodState; reload: () => void } {
  const [state, setState] = useState<PeriodState>({ status: 'loading' });

  const read = useCallback(() => {
    // Signed out mid-read: there is nobody to read for, and an empty period is
    // the honest answer rather than another student's.
    if (userId === undefined) {
      setState({ status: 'ready', allowance: null, pockets: [] });
      return;
    }

    try {
      const allowance = currentAllowanceFor(database, userId, asOf);
      setState({
        status: 'ready',
        allowance,
        pockets: allowance === null ? [] : pocketsIn(database, allowance.allowanceId),
      });
    } catch (error) {
      setState({
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
    // `asOf` defaults to a fresh Date on every render, so it is deliberately
    // not a dependency: including it would re-read on every render forever.
    // The period a date falls in does not change while a screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [database, userId]);

  useFocusEffect(read);

  return { state, reload: read };
}
