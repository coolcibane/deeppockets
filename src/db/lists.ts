/**
 * Shopping lists: reading them, writing them, and closing one into a spend.
 *
 * The tables are new (`schema.ts`, and the server's
 * `20260928100000_shopping_lists.sql`); this is everything that touches them.
 * Reads and writes share a file, as `goals.ts` does, because a list has one
 * writer — nothing else in the app changes a list — and the two halves are
 * easier to keep honest side by side.
 *
 * # Against the pocket, this month
 *
 * A list names a template, and its total is run against that template's
 * pocket in the period covering today — `listDetailFor` finds it the way Home
 * finds every pocket. A list started in September is run against October's
 * Groceries once October opens, which is the point of linking the template.
 *
 * # Closing the loop
 *
 * A list is done when what was bought has been logged as a spend.
 * `markListLoggedIn` takes a transactor, so Log spend (and the override gate
 * behind it) write the spend and mark the list in one transaction: a spend
 * that lands without its list being marked would offer to be logged twice,
 * and a list marked without its spend would claim money left that did not.
 *
 * Every write marks its row pending for sync and stamps `updated_at`, the same
 * discipline as every other table. Touching an item also touches its list, so
 * the index orders by the list the student last worked on.
 *
 * Synchronous, matching the driver. See `types.ts`.
 */

import { and, asc, eq, inArray, max } from 'drizzle-orm';

import { Money } from '../domain/money';
import { SyncStatus } from '../domain/models/enums';
import type { Pocket } from '../domain/models/pocket';
import { listTotals, type ListTotals } from '../domain/rules/shoppingList';
import { offerForList } from './catalogue';
import { newId } from './client';
import { recordDeletionIn } from './syncOutbox';
import { fromEpochMsOrNull } from './conversions';
import { currentAllowanceFor, pocketsIn } from './pockets';
import {
  retailer,
  shoppingList,
  shoppingListItem,
  transactionRecord,
  userPocketTemplate,
} from './schema';
import type { Database, Readable, Transactor } from './types';

/** The columns' own limits. */
export const MAX_LIST_NAME = 60;
export const MAX_ITEM_NAME = 120;

/** A list write the student can correct, with the reason in their words. */
export class ListRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ListRefused';
  }
}

/** What a list is linked to, drawn as its §7.14 disc and name. */
export interface ListPocketIdentity {
  readonly templateId: string;
  readonly name: string;
  readonly colourIndex: number;
  readonly iconKey: string;
  /** False once the template is retired; the list then has no pocket to run against after close. */
  readonly isActive: boolean;
}

export interface ListSummary {
  readonly listId: string;
  readonly name: string;
  readonly pocket: ListPocketIdentity;
  readonly totals: ListTotals;
  /** The template's pocket in the period covering today, or null if it has none. */
  readonly currentPocket: Pocket | null;
  readonly loggedAt: Date | null;
  readonly updatedAt: Date;
}

export interface ListItem {
  readonly itemId: string;
  readonly name: string;
  readonly quantity: number;
  readonly price: Money | null;
  readonly checked: boolean;
  readonly productId: string | null;
  readonly retailerId: string | null;
  /** From the local catalogue, when the line came from Shop. */
  readonly retailerName: string | null;
}

export interface ListDetail extends ListSummary {
  readonly items: readonly ListItem[];
  /** What the spend it became was, while that line stands. */
  readonly loggedAmount: Money | null;
}

// ─── Reads ──────────────────────────────────────────────────────────────────

/**
 * Every list the student has: open ones first, most recently touched first,
 * then the done ones, most recently logged first.
 */
export function listsFor(tx: Readable, userId: string, asOf: Date = new Date()): ListSummary[] {
  const lists = tx
    .select()
    .from(shoppingList)
    .innerJoin(userPocketTemplate, eq(userPocketTemplate.templateId, shoppingList.templateId))
    .where(eq(shoppingList.userId, userId))
    .all();
  if (lists.length === 0) return [];

  const items = tx
    .select({
      listId: shoppingListItem.listId,
      quantity: shoppingListItem.quantity,
      priceCents: shoppingListItem.priceCents,
      checkedAt: shoppingListItem.checkedAt,
    })
    .from(shoppingListItem)
    .where(inArray(shoppingListItem.listId, lists.map((row) => row.shopping_list.listId)))
    .all();

  const pockets = pocketsByTemplate(tx, userId, asOf);

  return lists
    .map((row) => ({
      listId: row.shopping_list.listId,
      name: row.shopping_list.name,
      pocket: identityOf(row.user_pocket_template),
      totals: listTotals(
        items
          .filter((item) => item.listId === row.shopping_list.listId)
          .map((item) => ({
            quantity: item.quantity,
            price: item.priceCents === null ? null : new Money(item.priceCents),
            checked: item.checkedAt !== null,
          }))
      ),
      currentPocket: pockets.get(row.shopping_list.templateId) ?? null,
      loggedAt: fromEpochMsOrNull(row.shopping_list.loggedAt),
      updatedAt: new Date(row.shopping_list.updatedAt),
    }))
    .sort((a, b) => {
      if ((a.loggedAt === null) !== (b.loggedAt === null)) return a.loggedAt === null ? -1 : 1;
      const at = (s: ListSummary) => (s.loggedAt ?? s.updatedAt).getTime();
      return at(b) - at(a) || a.listId.localeCompare(b.listId);
    });
}

/** One list with its lines, or null when it is not this student's. */
export function listDetailFor(
  tx: Readable,
  userId: string,
  listId: string,
  asOf: Date = new Date()
): ListDetail | null {
  const summary = listsFor(tx, userId, asOf).find((list) => list.listId === listId);
  if (summary === undefined) return null;

  const items = tx
    .select({
      itemId: shoppingListItem.itemId,
      name: shoppingListItem.name,
      quantity: shoppingListItem.quantity,
      priceCents: shoppingListItem.priceCents,
      checkedAt: shoppingListItem.checkedAt,
      productId: shoppingListItem.productId,
      retailerId: shoppingListItem.retailerId,
      retailerName: retailer.name,
      position: shoppingListItem.position,
    })
    .from(shoppingListItem)
    .leftJoin(retailer, eq(retailer.retailerId, shoppingListItem.retailerId))
    .where(eq(shoppingListItem.listId, listId))
    .orderBy(asc(shoppingListItem.position), asc(shoppingListItem.createdAt), asc(shoppingListItem.itemId))
    .all()
    .map((row) => ({
      itemId: row.itemId,
      name: row.name,
      quantity: row.quantity,
      price: row.priceCents === null ? null : new Money(row.priceCents),
      checked: row.checkedAt !== null,
      productId: row.productId,
      retailerId: row.retailerId,
      retailerName: row.retailerName ?? null,
    }));

  const listRow = tx
    .select({ loggedTransactionId: shoppingList.loggedTransactionId })
    .from(shoppingList)
    .where(eq(shoppingList.listId, listId))
    .get();
  const logged =
    listRow?.loggedTransactionId == null
      ? undefined
      : tx
          .select({ amountCents: transactionRecord.amountCents, voidedAt: transactionRecord.voidedAt })
          .from(transactionRecord)
          .where(eq(transactionRecord.transactionId, listRow.loggedTransactionId))
          .get();

  return {
    ...summary,
    items,
    loggedAmount:
      logged === undefined || logged.voidedAt !== null ? null : new Money(logged.amountCents),
  };
}

/**
 * The lists still being shopped, most recently touched first. Where Shop's Add
 * goes: straight in when there is one, a choice when there are several.
 */
export function openListsFor(tx: Readable, userId: string): ListSummary[] {
  return listsFor(tx, userId).filter((list) => list.loggedAt === null);
}

function identityOf(row: typeof userPocketTemplate.$inferSelect): ListPocketIdentity {
  return {
    templateId: row.templateId,
    name: row.name,
    colourIndex: row.colourIndex,
    iconKey: row.iconKey,
    isActive: row.isActive,
  };
}

function pocketsByTemplate(tx: Readable, userId: string, asOf: Date): Map<string, Pocket> {
  const allowance = currentAllowanceFor(tx, userId, asOf);
  if (allowance === null) return new Map();
  return new Map(pocketsIn(tx, allowance.allowanceId).map((p) => [p.templateId, p]));
}

// ─── Writes ─────────────────────────────────────────────────────────────────

function checkedListName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) throw new ListRefused('Give the list a name.');
  if (trimmed.length > MAX_LIST_NAME) throw new ListRefused(`Keep it to ${MAX_LIST_NAME} characters.`);
  return trimmed;
}

function checkedItemName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) throw new ListRefused('Say what the item is.');
  if (trimmed.length > MAX_ITEM_NAME) throw new ListRefused(`Keep it to ${MAX_ITEM_NAME} characters.`);
  return trimmed;
}

function checkedQuantity(quantity: number): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ListRefused('Buy at least one.');
  }
  return quantity;
}

function checkedPrice(price: Money | null): Money | null {
  if (price !== null && !price.isPositive) {
    throw new ListRefused('A price has to be more than R0,00. Leave it empty if you do not know it.');
  }
  return price;
}

/** The student's own active template, or a refusal. */
function requireTemplate(tx: Transactor, userId: string, templateId: string): void {
  const row = tx
    .select({ isActive: userPocketTemplate.isActive })
    .from(userPocketTemplate)
    .where(and(eq(userPocketTemplate.templateId, templateId), eq(userPocketTemplate.userId, userId)))
    .get();
  if (row === undefined) throw new RangeError(`no pocket ${templateId} for this student`);
  if (!row.isActive) throw new ListRefused('That pocket is retired. Choose one still in use.');
}

/** The list row, the student's own, or a refusal. */
function requireList(tx: Transactor, userId: string, listId: string) {
  const row = tx
    .select()
    .from(shoppingList)
    .where(and(eq(shoppingList.listId, listId), eq(shoppingList.userId, userId)))
    .get();
  if (row === undefined) throw new RangeError(`no list ${listId} for this student`);
  return row;
}

/** A list open for changes. A logged list is a record of a shop, not a plan. */
function requireOpenList(tx: Transactor, userId: string, listId: string) {
  const row = requireList(tx, userId, listId);
  if (row.loggedAt !== null) {
    throw new ListRefused('This list has been logged. Shop it again to change it.');
  }
  return row;
}

function touchList(tx: Transactor, listId: string, at: number): void {
  tx.update(shoppingList)
    .set({ syncStatus: SyncStatus.pending, updatedAt: at })
    .where(eq(shoppingList.listId, listId))
    .run();
}

export function createList(
  db: Database,
  {
    userId,
    name,
    templateId,
    now = new Date(),
  }: { userId: string; name: string; templateId: string; now?: Date }
): string {
  const listName = checkedListName(name);
  return db.transaction((tx) => {
    requireTemplate(tx, userId, templateId);
    const listId = newId();
    const at = now.getTime();
    tx.insert(shoppingList)
      .values({
        listId,
        userId,
        templateId,
        name: listName,
        loggedTransactionId: null,
        loggedAt: null,
        createdAt: at,
        syncStatus: SyncStatus.pending,
        updatedAt: at,
      })
      .run();
    return listId;
  });
}

/** Renames a list, or points it at a different pocket. */
export function updateList(
  db: Database,
  {
    userId,
    listId,
    name,
    templateId,
    now = new Date(),
  }: { userId: string; listId: string; name?: string; templateId?: string; now?: Date }
): void {
  const listName = name === undefined ? undefined : checkedListName(name);
  db.transaction((tx) => {
    requireList(tx, userId, listId);
    if (templateId !== undefined) requireTemplate(tx, userId, templateId);
    tx.update(shoppingList)
      .set({
        ...(listName === undefined ? {} : { name: listName }),
        ...(templateId === undefined ? {} : { templateId }),
        syncStatus: SyncStatus.pending,
        updatedAt: now.getTime(),
      })
      .where(eq(shoppingList.listId, listId))
      .run();
  });
}

/**
 * Deletes a list and its lines. The spend it became, if any, is untouched.
 * One tombstone for the list: the server's own cascade takes its lines.
 */
export function deleteList(db: Database, { userId, listId }: { userId: string; listId: string }): void {
  db.transaction((tx) => {
    requireList(tx, userId, listId);
    tx.delete(shoppingList).where(eq(shoppingList.listId, listId)).run();
    recordDeletionIn(tx, { table: 'shopping_list', rowId: listId, userId });
  });
}

/**
 * Adds a line.
 *
 * The same catalogue product at the same shop, not yet in the trolley, is the
 * same line: adding it again adds to its quantity rather than listing bread
 * twice. A typed line is always new — two lines both called "bread" may well
 * be two different breads.
 */
export function addItem(
  db: Database,
  {
    userId,
    listId,
    name,
    quantity = 1,
    price = null,
    productId = null,
    retailerId = null,
    now = new Date(),
  }: {
    userId: string;
    listId: string;
    name: string;
    quantity?: number;
    price?: Money | null;
    productId?: string | null;
    retailerId?: string | null;
    now?: Date;
  }
): string {
  const itemName = checkedItemName(name);
  checkedQuantity(quantity);
  checkedPrice(price);

  return db.transaction((tx) => {
    requireOpenList(tx, userId, listId);
    const at = now.getTime();

    if (productId !== null) {
      const same = tx
        .select({ itemId: shoppingListItem.itemId, quantity: shoppingListItem.quantity, checkedAt: shoppingListItem.checkedAt, retailerId: shoppingListItem.retailerId })
        .from(shoppingListItem)
        .where(and(eq(shoppingListItem.listId, listId), eq(shoppingListItem.productId, productId)))
        .all()
        .find((row) => row.checkedAt === null && row.retailerId === retailerId);
      if (same !== undefined) {
        tx.update(shoppingListItem)
          .set({ quantity: same.quantity + quantity, syncStatus: SyncStatus.pending, updatedAt: at })
          .where(eq(shoppingListItem.itemId, same.itemId))
          .run();
        touchList(tx, listId, at);
        return same.itemId;
      }
    }

    const last = tx
      .select({ position: max(shoppingListItem.position) })
      .from(shoppingListItem)
      .where(eq(shoppingListItem.listId, listId))
      .get();
    const itemId = newId();
    tx.insert(shoppingListItem)
      .values({
        itemId,
        listId,
        productId,
        retailerId,
        name: itemName,
        quantity,
        priceCents: price?.cents ?? null,
        checkedAt: null,
        position: (last?.position ?? -1) + 1,
        createdAt: at,
        syncStatus: SyncStatus.pending,
        updatedAt: at,
      })
      .run();
    touchList(tx, listId, at);
    return itemId;
  });
}

/** The line, the student's own, on a list still open. */
function requireItem(tx: Transactor, userId: string, itemId: string) {
  const row = tx
    .select({ listId: shoppingListItem.listId })
    .from(shoppingListItem)
    .where(eq(shoppingListItem.itemId, itemId))
    .get();
  if (row === undefined) throw new RangeError(`no list item ${itemId}`);
  requireOpenList(tx, userId, row.listId);
  return row;
}

/** Changes a line's name, quantity or price. A price of null clears it. */
export function updateItem(
  db: Database,
  {
    userId,
    itemId,
    name,
    quantity,
    price,
    now = new Date(),
  }: {
    userId: string;
    itemId: string;
    name?: string;
    quantity?: number;
    price?: Money | null;
    now?: Date;
  }
): void {
  const itemName = name === undefined ? undefined : checkedItemName(name);
  if (quantity !== undefined) checkedQuantity(quantity);
  if (price !== undefined) checkedPrice(price);

  db.transaction((tx) => {
    const { listId } = requireItem(tx, userId, itemId);
    const at = now.getTime();
    tx.update(shoppingListItem)
      .set({
        ...(itemName === undefined ? {} : { name: itemName }),
        ...(quantity === undefined ? {} : { quantity }),
        ...(price === undefined ? {} : { priceCents: price?.cents ?? null }),
        syncStatus: SyncStatus.pending,
        updatedAt: at,
      })
      .where(eq(shoppingListItem.itemId, itemId))
      .run();
    touchList(tx, listId, at);
  });
}

/** In the trolley, or taken back out. */
export function setItemChecked(
  db: Database,
  { userId, itemId, checked, now = new Date() }: { userId: string; itemId: string; checked: boolean; now?: Date }
): void {
  db.transaction((tx) => {
    const { listId } = requireItem(tx, userId, itemId);
    const at = now.getTime();
    tx.update(shoppingListItem)
      .set({ checkedAt: checked ? at : null, syncStatus: SyncStatus.pending, updatedAt: at })
      .where(eq(shoppingListItem.itemId, itemId))
      .run();
    touchList(tx, listId, at);
  });
}

export function removeItem(
  db: Database,
  { userId, itemId, now = new Date() }: { userId: string; itemId: string; now?: Date }
): void {
  db.transaction((tx) => {
    const { listId } = requireItem(tx, userId, itemId);
    tx.delete(shoppingListItem).where(eq(shoppingListItem.itemId, itemId)).run();
    recordDeletionIn(tx, { table: 'shopping_list_item', rowId: itemId, userId, now });
    touchList(tx, listId, now.getTime());
  });
}

/**
 * Marks a list done by the spend it became. Takes a transactor: the caller
 * writes the spend and this in one transaction (see the header).
 */
export function markListLoggedIn(
  tx: Transactor,
  { userId, listId, transactionId, now = new Date() }: { userId: string; listId: string; transactionId: string; now?: Date }
): void {
  requireOpenList(tx, userId, listId);
  const at = now.getTime();
  tx.update(shoppingList)
    .set({ loggedTransactionId: transactionId, loggedAt: at, syncStatus: SyncStatus.pending, updatedAt: at })
    .where(eq(shoppingList.listId, listId))
    .run();
}

/**
 * Opens a logged list again for next time: every line back out of the
 * trolley, and no longer tied to last time's spend. The spend itself stands —
 * it happened.
 */
export function shopListAgain(
  db: Database,
  { userId, listId, now = new Date() }: { userId: string; listId: string; now?: Date }
): void {
  db.transaction((tx) => {
    requireList(tx, userId, listId);
    const at = now.getTime();
    tx.update(shoppingListItem)
      .set({ checkedAt: null, syncStatus: SyncStatus.pending, updatedAt: at })
      .where(eq(shoppingListItem.listId, listId))
      .run();
    tx.update(shoppingList)
      .set({ loggedAt: null, loggedTransactionId: null, syncStatus: SyncStatus.pending, updatedAt: at })
      .where(eq(shoppingList.listId, listId))
      .run();
  });
}

/**
 * Adds one shop's price for one product to a list — what Shop's Add and the
 * product screen both do. Null when the price is no longer in the catalogue.
 */
export function addOfferToList(
  db: Database,
  { userId, listId, priceId, now = new Date() }: { userId: string; listId: string; priceId: string; now?: Date }
): string | null {
  const offer = offerForList(db, priceId);
  if (offer === null) return null;
  return addItem(db, {
    userId,
    listId,
    name: offer.name,
    price: offer.price,
    productId: offer.productId,
    retailerId: offer.retailerId,
    now,
  });
}
