/// Every closed set of values the schema pins down with a `CHECK (x IN (...))`.
///
/// Each enum carries the exact wire value the database stores, so a converter
/// never has to guess and a typo cannot silently write an unknown state.
library;

/// `allowance.payout_status`.
enum PayoutStatus {
  active('ACTIVE'),
  pending('PENDING'),
  delayed('DELAYED');

  const PayoutStatus(this.wire);
  final String wire;

  static PayoutStatus fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `allowance.source`.
enum AllowanceSource {
  manual('MANUAL'),
  imported('IMPORTED');

  const AllowanceSource(this.wire);
  final String wire;

  static AllowanceSource fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `user_pocket_template.rollover_policy` — what happens to money left in a
/// pocket when the period closes.
enum RolloverPolicy {
  /// The surplus becomes next period's `carried_in_amount` on the same pocket.
  carryOver('CARRY_OVER'),

  /// The surplus goes to a savings goal.
  sweepToSavings('SWEEP_TO_SAVINGS'),

  /// The surplus is discarded.
  reset('RESET');

  const RolloverPolicy(this.wire);
  final String wire;

  static RolloverPolicy fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `pocket_rollover.action_taken`. The same three options as [RolloverPolicy],
/// but recorded after the fact — a sweep with no goal configured is written
/// down as the carry-over it actually became.
enum RolloverAction {
  carryOver('CARRY_OVER'),
  sweepToSavings('SWEEP_TO_SAVINGS'),
  reset('RESET');

  const RolloverAction(this.wire);
  final String wire;

  static RolloverAction fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `transaction_record.entry_method`.
enum EntryMethod {
  manual('MANUAL'),
  ocr('OCR');

  const EntryMethod(this.wire);
  final String wire;

  static EntryMethod fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `transaction_record.sync_status`.
enum SyncStatus {
  pending('PENDING'),
  synced('SYNCED'),
  conflict('CONFLICT');

  const SyncStatus(this.wire);
  final String wire;

  static SyncStatus fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `retailer.retailer_type`.
enum RetailerType {
  chain('CHAIN'),
  tuckshop('TUCKSHOP');

  const RetailerType(this.wire);
  final String wire;

  static RetailerType fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `product.pack_unit`. Null when the pack size could not be parsed, in which
/// case the item is excluded from unit-price ranking rather than guessed at.
enum PackUnit {
  kg('KG', 'kg'),
  litre('L', 'L'),
  unit('UNIT', 'unit');

  const PackUnit(this.wire, this.label);
  final String wire;

  /// How the unit reads in a price: "R18,40 per kg".
  final String label;

  static PackUnit fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `user_preference.pref_type`.
enum PreferenceType {
  style('STYLE'),
  colour('COLOUR'),
  store('STORE'),
  hobby('HOBBY'),
  questionnaire('QUESTIONNAIRE');

  const PreferenceType(this.wire);
  final String wire;

  static PreferenceType fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `welfare_request.service_type`. Backend only — see the note on the table.
enum WelfareServiceType {
  foodGarden('FOOD_GARDEN'),
  mealVoucher('MEAL_VOUCHER'),
  peerTutoring('PEER_TUTORING');

  const WelfareServiceType(this.wire);
  final String wire;

  static WelfareServiceType fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}

/// `welfare_request.status`.
enum WelfareStatus {
  submitted('SUBMITTED'),
  received('RECEIVED'),
  actioned('ACTIONED'),
  closed('CLOSED');

  const WelfareStatus(this.wire);
  final String wire;

  static WelfareStatus fromWire(String value) =>
      values.firstWhere((e) => e.wire == value);
}
