/**
 * The sync tests' server: in memory, and held to what the real one enforces.
 * Shared by `push.test.ts` and `pull.test.ts`.
 */

import type { ServerRow, SyncedTable } from '../../db/syncOutbox';
import { OfflineError, RejectedError, type ServerVersion, type SyncBackend } from '../push';

/**
 * A server in memory, holding itself to what the real one enforces: foreign
 * keys (a row naming a parent it does not have is refused), BR-01 on every
 * `budget_pocket` row as it lands (the `check_allocation_ceiling` trigger),
 * and a statement that fails whole when any row in it fails.
 */
export class FakeServer implements SyncBackend {
  readonly tables = new Map<string, Map<string, ServerRow>>();
  readonly upserts: { table: string; ids: string[] }[] = [];
  offline = false;
  refuse: (table: string, row: ServerRow) => string | null = () => null;
  /** Runs inside the first upsert, to change the phone mid-push. */
  duringUpsert: (() => void) | null = null;

  table(name: string) {
    let found = this.tables.get(name);
    if (found === undefined) this.tables.set(name, (found = new Map()));
    return found;
  }

  async versions(table: SyncedTable, pk: string, ids: readonly string[]) {
    if (this.offline) throw new OfflineError();
    const out = new Map<string, ServerVersion>();
    for (const id of ids) {
      const row = this.table(table).get(id);
      if (row === undefined) continue;
      out.set(id, {
        updatedAt: Date.parse(String(row.updated_at)),
        allocatedCents: table === 'budget_pocket' ? Number(row.allocated_amount) : undefined,
      });
    }
    return out;
  }

  async upsert(table: SyncedTable, pk: string, rows: readonly ServerRow[]) {
    if (this.offline) throw new OfflineError();
    if (this.duringUpsert !== null) {
      const hook = this.duringUpsert;
      this.duringUpsert = null;
      hook();
    }
    // One statement: check every row before any lands.
    const staged = new Map(this.table(table));
    for (const row of rows) {
      const reason = this.refuse(table, row) ?? this.foreignKeys(table, row) ?? null;
      if (reason !== null) throw new RejectedError(reason, '23503');
      const clash = table === 'allowance' ? this.onePerPeriod(staged, row) : null;
      if (clash !== null) throw new RejectedError(clash, '23505');
      staged.set(String(row[pk]), { ...(staged.get(String(row[pk])) ?? {}), ...row });
      if (table === 'budget_pocket') {
        const reason2 = this.allocationCeiling(staged, String(row.allowance_id));
        if (reason2 !== null) throw new RejectedError(reason2, 'P0001');
      }
    }
    this.tables.set(table, staged);
    this.upserts.push({ table, ids: rows.map((row) => String(row[pk])) });
  }

  async rowsWhere(table: SyncedTable, column: string, values: readonly string[]) {
    if (this.offline) throw new OfflineError();
    return [...this.table(table).values()].filter((row) => values.includes(String(row[column])));
  }

  async remove(table: string, pk: string, ids: readonly string[]) {
    if (this.offline) throw new OfflineError();
    for (const id of ids) this.table(table).delete(id);
    if (table === 'shopping_list') {
      for (const [id, item] of this.table('shopping_list_item')) {
        if (ids.includes(String(item.list_id))) this.table('shopping_list_item').delete(id);
      }
    }
  }

  private has(table: string, id: unknown) {
    return id === null || id === undefined || this.table(table).has(String(id));
  }

  private foreignKeys(table: string, row: ServerRow): string | null {
    const needs: [string, unknown][] = {
      app_user: [],
      user_preference: [['app_user', row.user_id]],
      user_pocket_template: [['app_user', row.user_id]],
      allowance: [['app_user', row.user_id]],
      savings_goal: [['app_user', row.user_id]],
      budget_pocket: [['allowance', row.allowance_id], ['user_pocket_template', row.template_id]],
      transaction_record: [['budget_pocket', row.pocket_id]],
      pocket_rollover: [['budget_pocket', row.from_pocket_id], ['budget_pocket', row.to_pocket_id], ['savings_goal', row.to_goal_id]],
      shopping_list: [['user_pocket_template', row.template_id], ['transaction_record', row.logged_transaction_id]],
      shopping_list_item: [['shopping_list', row.list_id]],
    }[table] as [string, unknown][];
    const missing = needs.find(([parent, id]) => !this.has(parent, id));
    return missing === undefined ? null : `insert on ${table} violates foreign key to ${missing[0]}`;
  }

  /** `allowance_one_per_period`: one allowance per student per period start. */
  private onePerPeriod(allowances: Map<string, ServerRow>, row: ServerRow): string | null {
    for (const other of allowances.values()) {
      if (other.allowance_id === row.allowance_id) continue;
      if (other.user_id === row.user_id && other.period_start === row.period_start) {
        return 'duplicate key value violates unique constraint "allowance_one_per_period"';
      }
    }
    return null;
  }

  private allocationCeiling(pockets: Map<string, ServerRow>, allowanceId: string): string | null {
    const period = this.table('allowance').get(allowanceId);
    if (period === undefined) return null;
    let allocated = 0;
    let carried = 0;
    for (const p of pockets.values()) {
      if (p.allowance_id !== allowanceId) continue;
      allocated += Number(p.allocated_amount);
      carried += Number(p.carried_in_amount);
    }
    return allocated > Number(period.amount_cents) + carried ? 'BR-01 violated' : null;
  }
}
