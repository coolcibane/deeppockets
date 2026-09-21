/**
 * Which pockets step 3 has ticked, and what a tap on a row does to that.
 *
 * Separate from the step and the flow because it is the one piece of step 3
 * with a rule in it, and a rule that is only reachable through a rendered
 * `ScrollView` is a rule nothing tests. Nothing here imports React or React
 * Native for that reason.
 *
 * # Decisions, not a selection
 *
 * The ticked set is derived, never stored. What is stored is the student's
 * *decisions* — the ids they have tapped, and which way they left them.
 * Everything untouched follows `defaultSelection` for the answers currently
 * given.
 *
 * That indirection is what lets the questionnaire be re-answered. Going back
 * and saying "I do pay my own rent" has to re-propose Rent ticked, while a
 * pocket the student had explicitly taken off has to stay off. Storing the
 * selection directly would either discard their edits on every back-and-forth
 * or keep a pocket whose reason for being suggested has gone.
 *
 * It was previously stored as the removals alone, which got the re-proposal
 * right and the tapping wrong: a row that starts unticked — Savings, Social,
 * anything past the floor that is not essential — could only ever be recorded
 * as "removed", and removing an id from a set that never held it is nothing.
 * Those rows ignored every tap. A decision carries both directions, so every
 * row on the screen toggles both ways.
 */

import { defaultSelection, type PocketSuggestion } from '../../domain/models/pocketCatalogue';

/** A pocket the student invented, in the shape the rows and the write want. */
export interface AddedPocket {
  readonly id: string;
  readonly name: string;
  readonly iconKey: string;
  readonly colourIndex: number;
}

/**
 * Every row the student has tapped, and the state they left it in.
 *
 * An id that is absent has not been touched and follows the default. Nothing
 * prunes an id whose row has since stopped being suggested: if those answers
 * come back, so should the student's decision about that pocket.
 */
export type PocketDecisions = ReadonlyMap<string, boolean>;

/** No row tapped yet — everything follows the proposal. */
export const NO_DECISIONS: PocketDecisions = new Map();

/**
 * The ids with a tick, in the order they were proposed.
 *
 * `bounds` is BR-09, passed in for the same reason `defaultSelection` takes it
 * — `allocation.ts` owns those numbers. It bounds the *proposal* only. Ticking
 * rows can carry the count past the ceiling, which step 3 catches with its
 * `tooMany` alert rather than by refusing the tap: a row that silently
 * declines to tick is the bug this module exists to be rid of.
 */
export function chosenPocketIds(
  suggestions: readonly PocketSuggestion[],
  added: readonly AddedPocket[],
  decisions: PocketDecisions,
  bounds: { minimum: number; maximum: number }
): Set<string> {
  const chosen = defaultSelection(suggestions, bounds);

  // A pocket the student typed out starts ticked. `defaultSelection` only ever
  // ticks essentials and tops up to the floor, and a custom pocket is neither
  // — but nobody invents one they did not want.
  for (const entry of added) chosen.add(entry.id);

  // Only for rows that are actually on the screen. A decision about a pocket
  // the current answers no longer propose has no row, so counting it would put
  // the step's count — and BR-09's floor and ceiling with it — above what the
  // student can see and change.
  const drawn = new Set([
    ...suggestions.map((entry) => entry.id),
    ...added.map((entry) => entry.id),
  ]);
  for (const [id, wanted] of decisions) {
    if (!drawn.has(id)) continue;
    if (wanted) chosen.add(id);
    else chosen.delete(id);
  }

  return chosen;
}

/**
 * What a tap on a row leaves behind: that row, flipped, and remembered.
 *
 * Takes the ticked set rather than working it out, because the caller has
 * already derived it to draw the ticks and the two must agree. It records a
 * state rather than flipping a stored one, so a tap that somehow arrives twice
 * settles on the same answer instead of undoing itself.
 */
export function togglePocket(
  decisions: PocketDecisions,
  chosen: ReadonlySet<string>,
  id: string
): PocketDecisions {
  const next = new Map(decisions);
  next.set(id, !chosen.has(id));
  return next;
}
