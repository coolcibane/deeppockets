/**
 * Every closed set of values the schema pins down with a `CHECK (x IN (...))`.
 *
 * Each enum carries the exact wire value the database stores, so a converter
 * never has to guess and a typo cannot silently write an unknown state.
 *
 * These are `as const` objects rather than TypeScript `enum`s. A TS enum
 * compiles to a runtime object with reverse mappings and does not narrow well
 * across module boundaries; a const object plus a derived union type gives
 * exhaustiveness checking in `switch` with no runtime weight.
 */

/** Throws on an unrecognised wire value rather than returning undefined, so a
 * bad row fails loudly at the boundary instead of somewhere downstream. */
function wireParser<T extends Record<string, string>>(name: string, table: T) {
  const values = Object.values(table) as Array<T[keyof T]>;
  return (value: string): T[keyof T] => {
    const match = values.find((v) => v === value);
    if (match === undefined) {
      throw new RangeError(`${name}: unknown wire value "${value}"`);
    }
    return match;
  };
}

/** `allowance.payout_status`. */
export const PayoutStatus = {
  active: 'ACTIVE',
  pending: 'PENDING',
  delayed: 'DELAYED',
} as const;
export type PayoutStatus = (typeof PayoutStatus)[keyof typeof PayoutStatus];
export const payoutStatusFromWire = wireParser('PayoutStatus', PayoutStatus);

/** `allowance.source`. */
export const AllowanceSource = {
  manual: 'MANUAL',
  imported: 'IMPORTED',
} as const;
export type AllowanceSource =
  (typeof AllowanceSource)[keyof typeof AllowanceSource];
export const allowanceSourceFromWire = wireParser(
  'AllowanceSource',
  AllowanceSource
);

/**
 * `user_pocket_template.rollover_policy` — what happens to money left in a
 * pocket when the period closes.
 */
export const RolloverPolicy = {
  /** The surplus becomes next period's `carriedIn` on the same pocket. */
  carryOver: 'CARRY_OVER',
  /** The surplus goes to a savings goal. */
  sweepToSavings: 'SWEEP_TO_SAVINGS',
  /** The surplus is discarded. */
  reset: 'RESET',
} as const;
export type RolloverPolicy =
  (typeof RolloverPolicy)[keyof typeof RolloverPolicy];
export const rolloverPolicyFromWire = wireParser(
  'RolloverPolicy',
  RolloverPolicy
);

/**
 * `pocket_rollover.action_taken`. The same three options as RolloverPolicy,
 * but recorded after the fact — a sweep with no goal configured is written
 * down as the carry-over it actually became.
 */
export const RolloverAction = {
  carryOver: 'CARRY_OVER',
  sweepToSavings: 'SWEEP_TO_SAVINGS',
  reset: 'RESET',
} as const;
export type RolloverAction =
  (typeof RolloverAction)[keyof typeof RolloverAction];
export const rolloverActionFromWire = wireParser(
  'RolloverAction',
  RolloverAction
);

/** `transaction_record.entry_method`. */
export const EntryMethod = {
  manual: 'MANUAL',
  ocr: 'OCR',
} as const;
export type EntryMethod = (typeof EntryMethod)[keyof typeof EntryMethod];
export const entryMethodFromWire = wireParser('EntryMethod', EntryMethod);

/** `transaction_record.sync_status`. */
export const SyncStatus = {
  pending: 'PENDING',
  synced: 'SYNCED',
  conflict: 'CONFLICT',
} as const;
export type SyncStatus = (typeof SyncStatus)[keyof typeof SyncStatus];
export const syncStatusFromWire = wireParser('SyncStatus', SyncStatus);

/** `retailer.retailer_type`. */
export const RetailerType = {
  chain: 'CHAIN',
  tuckshop: 'TUCKSHOP',
} as const;
export type RetailerType = (typeof RetailerType)[keyof typeof RetailerType];
export const retailerTypeFromWire = wireParser('RetailerType', RetailerType);

/**
 * `product.pack_unit`. Null when the pack size could not be parsed, in which
 * case the item is excluded from unit-price ranking rather than guessed at.
 */
export const PackUnit = {
  kg: 'KG',
  litre: 'L',
  unit: 'UNIT',
} as const;
export type PackUnit = (typeof PackUnit)[keyof typeof PackUnit];
export const packUnitFromWire = wireParser('PackUnit', PackUnit);

/** How the unit reads in a price: "R18,40 per kg". */
export const packUnitLabel: Record<PackUnit, string> = {
  [PackUnit.kg]: 'kg',
  [PackUnit.litre]: 'L',
  [PackUnit.unit]: 'unit',
};

/** `user_preference.pref_type`. */
export const PreferenceType = {
  style: 'STYLE',
  colour: 'COLOUR',
  store: 'STORE',
  hobby: 'HOBBY',
  questionnaire: 'QUESTIONNAIRE',
  /** A favourite aisle (FR14). Added 2026-09-28 with a server migration. */
  category: 'CATEGORY',
} as const;
export type PreferenceType =
  (typeof PreferenceType)[keyof typeof PreferenceType];
export const preferenceTypeFromWire = wireParser(
  'PreferenceType',
  PreferenceType
);

/** `welfare_request.service_type`. Backend only — see the note on the table. */
export const WelfareServiceType = {
  foodGarden: 'FOOD_GARDEN',
  mealVoucher: 'MEAL_VOUCHER',
  peerTutoring: 'PEER_TUTORING',
} as const;
export type WelfareServiceType =
  (typeof WelfareServiceType)[keyof typeof WelfareServiceType];
export const welfareServiceTypeFromWire = wireParser(
  'WelfareServiceType',
  WelfareServiceType
);

/** `welfare_request.status`. */
export const WelfareStatus = {
  submitted: 'SUBMITTED',
  received: 'RECEIVED',
  actioned: 'ACTIONED',
  closed: 'CLOSED',
} as const;
export type WelfareStatus = (typeof WelfareStatus)[keyof typeof WelfareStatus];
export const welfareStatusFromWire = wireParser('WelfareStatus', WelfareStatus);