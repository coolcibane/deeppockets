/**
 * What the Lists screens say, as data.
 *
 * Free of React and the theme, so the sentences — which carry the figures a
 * student acts on in the shop — are tested, and the index row and the detail
 * screen say the same thing about the same list.
 */

import type { Money } from '../../domain/money';
import { CalendarMonth } from '../../domain/rules/calendar';
import { listAgainstPocket, type ListAgainstPocket, type ListTotals } from '../../domain/rules/shoppingList';
import type { ListItem, ListSummary } from '../../db/lists';

/** A list's standing against its pocket, or why there is none to stand against. */
export type ListStanding =
  | { readonly kind: 'pocket'; readonly against: ListAgainstPocket }
  /** The template is retired and has no row this month. */
  | { readonly kind: 'retired' }
  /** Active, but not part of this month (no allowance, or not yet allocated to). */
  | { readonly kind: 'absent' };

export function standingOf(list: Pick<ListSummary, 'totals' | 'currentPocket' | 'pocket'>): ListStanding {
  if (list.currentPocket !== null) {
    return { kind: 'pocket', against: listAgainstPocket(list.totals.total, list.currentPocket) };
  }
  return list.pocket.isActive ? { kind: 'absent' } : { kind: 'retired' };
}

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The index row's sub-line: the pocket, how many lines, how many are in the trolley. */
export function listSubLine(list: Pick<ListSummary, 'totals' | 'pocket' | 'loggedAt'>): string {
  const parts = [list.pocket.name, count(list.totals.lineCount, 'item', 'items')];
  if (list.loggedAt === null && list.totals.checkedCount > 0) {
    parts.push(`${list.totals.checkedCount} in the trolley`);
  }
  if (list.totals.unpricedCount > 0) {
    parts.push(`${count(list.totals.unpricedCount, 'has', 'have')} no price`);
  }
  return parts.join(' · ');
}

/**
 * The docked total bar's label: what the pocket has, so the figure beside it
 * reads as "this, against that".
 */
export function dockedLabel(list: Pick<ListSummary, 'pocket'>, standing: ListStanding): string {
  switch (standing.kind) {
    case 'pocket':
      return `List total · ${list.pocket.name} has ${standing.against.remaining.format()} left`;
    case 'retired':
      return `List total · ${list.pocket.name} is retired`;
    case 'absent':
      return `List total · ${list.pocket.name} has nothing this month`;
  }
}

/** The log button: states the exact amount, as §7.3 asks of a primary. */
export function logLabel(totals: ListTotals, pocketName: string): string {
  if (totals.checkedCount === 0) return 'Tick what you bought';
  if (totals.checkedTotal.isZero) return `Log a spend from ${pocketName}`;
  return `Log ${totals.checkedTotal.format()} from ${pocketName}`;
}

/** An item's detail line: quantity and price each, and where the price is from. */
export function itemDetail(item: Pick<ListItem, 'quantity' | 'price' | 'retailerName'>): string {
  const price =
    item.price === null
      ? item.quantity > 1
        ? `${item.quantity} · no price`
        : 'No price'
      : item.quantity > 1
        ? `${item.quantity} × ${item.price.format()}`
        : `${item.price.format()} each`;
  return item.retailerName === null ? price : `${price} · ${item.retailerName}`;
}

/** A done list's row, on the index: when, and from which pocket. */
export function doneSubLine(pocketName: string, on: Date): string {
  return `Logged from ${pocketName} on ${on.getDate()} ${CalendarMonth.monthNames[on.getMonth()]}`;
}

/** What a logged list says about the spend it became. */
export function loggedLine(pocketName: string, amount: Money | null, on: Date): string {
  const day = `${on.getDate()} ${CalendarMonth.monthNames[on.getMonth()]}`;
  return amount === null
    ? `Logged from ${pocketName} on ${day}. That spend has since been voided.`
    : `Logged ${amount.format()} from ${pocketName} on ${day}.`;
}
