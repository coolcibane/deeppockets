/// How close a pocket is to running out.
///
/// FR-05. This is derived from the numbers at read time and is never stored —
/// revision 1 of the schema had an `alert_state` column and it was dropped
/// precisely because a second copy of a derived value can drift from the first.
///
/// The thresholds live in `domain/rules/pocket_calculations.dart` and nowhere
/// else. No widget re-derives them with an `if`.
enum PocketHealth {
  /// A quarter or more of the pocket is left.
  normal,

  /// Under a quarter left.
  moderate,

  /// Under a tenth left. An essential pocket in this state is locked.
  acute,

  /// Nothing left, or the pocket was never funded.
  settled;

  /// True for the two states that warrant telling the student something.
  bool get isWarning => this == moderate || this == acute;
}
