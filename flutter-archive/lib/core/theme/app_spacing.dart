import 'package:flutter/widgets.dart';

/// The spacing scale.
///
/// No widget in this codebase may contain a raw pixel number. If a value is
/// missing from these scales it is either a mistake in the layout or a token
/// that belongs here.
class AppSpacing {
  const AppSpacing._();

  /// 4 — hairline gaps, icon-to-label.
  static const double xxs = 4;

  /// 8 — inside a chip, between sibling controls.
  static const double xs = 8;

  /// 12 — row padding, gaps in a stack of rows.
  static const double sm = 12;

  /// 16 — the screen gutter.
  static const double md = 16;

  /// 20 — the header gutter, hero card padding.
  static const double lg = 20;

  /// 24 — between sections.
  static const double xl = 24;

  /// 32 — around an empty state's icon.
  static const double xxl = 32;

  /// 48 — the top of an empty state.
  static const double xxxl = 48;

  // ── Gaps the mockup uses that are not on the scale ────────────────────────
  //
  // The design has already been through review and it wins. Naming them here
  // keeps the rule intact: a widget still never contains a number.

  /// 2 — a sub-line under a heading.
  static const double hair = 2;

  /// 3 — the gap in the hero card's split bar.
  static const double split = 3;

  /// 5 — inside the store row on a shop result.
  static const double tight = 5;

  /// 6 — between pocket rows on Home, and icon-to-label in a pill.
  static const double rowGap = 6;

  /// 7 — between allocation rows and between filter chips.
  static const double allocGap = 7;

  /// 9 — between shop result cards, and between the two mode buttons.
  static const double cardGap = 9;

  /// 10 — inside a search pill.
  static const double pillGap = 10;

  /// 11 — swatch to name on a pocket row.
  static const double rowInnerGap = 11;

  /// 14 — the bottom bar's side margin.
  static const double barGutter = 14;

  /// 28 — the top of a pushed screen, clear of the status bar.
  static const double pushedTop = 28;
}

/// The exact block paddings from the approved mockup.
///
/// One file holds every number so a widget reads as structure rather than as
/// arithmetic, and so a change to a screen's rhythm happens in one place.
class AppInsets {
  const AppInsets._();

  /// Home's greeting row.
  static const EdgeInsets homeHeader = EdgeInsets.fromLTRB(20, 26, 20, 14);

  /// A pushed screen's back-button row.
  static const EdgeInsets pushedHeader = EdgeInsets.fromLTRB(20, 28, 20, 16);

  /// The same, where the title sits closer to the card below it.
  static const EdgeInsets pushedHeaderTight = EdgeInsets.fromLTRB(20, 28, 20, 14);

  /// A modal sheet's title row.
  static const EdgeInsets modalHeader = EdgeInsets.fromLTRB(20, 28, 20, 12);

  /// Inside the dark hero card on Home.
  static const EdgeInsets heroCard = EdgeInsets.fromLTRB(20, 16, 20, 15);

  /// Inside the dark total card on Allocate.
  static const EdgeInsets totalCard = EdgeInsets.fromLTRB(20, 18, 20, 17);

  /// The section header above a list.
  static const EdgeInsets sectionHeader = EdgeInsets.fromLTRB(20, 15, 20, 9);

  /// A section header on a pushed screen.
  static const EdgeInsets sectionHeaderPushed = EdgeInsets.fromLTRB(20, 20, 20, 8);

  /// A pocket row on Home.
  static const EdgeInsets pocketRow = EdgeInsets.symmetric(horizontal: 14, vertical: 10);

  /// The same row when the student has asked for a denser list.
  static const EdgeInsets pocketRowDense =
      EdgeInsets.symmetric(horizontal: 13, vertical: 8);

  /// A transaction row.
  static const EdgeInsets txnRow = EdgeInsets.symmetric(horizontal: 15, vertical: 12);

  /// An allocation row — tighter on the right, where the stepper sits.
  static const EdgeInsets allocRow = EdgeInsets.fromLTRB(14, 10, 12, 10);

  /// A receipt line.
  static const EdgeInsets itemRow = EdgeInsets.symmetric(horizontal: 13, vertical: 11);

  /// A shop result card.
  static const EdgeInsets resultCard = EdgeInsets.fromLTRB(16, 15, 16, 14);

  /// The coloured block at the top of the pocket detail card.
  static const EdgeInsets detailHeader = EdgeInsets.fromLTRB(18, 16, 18, 14);

  /// One of the three stats under it.
  static const EdgeInsets statCell = EdgeInsets.fromLTRB(0, 12, 0, 13);

  /// The override banner, open or closed.
  static const EdgeInsets banner = EdgeInsets.symmetric(horizontal: 16, vertical: 15);

  /// The override banner in its closed, call-to-action state.
  static const EdgeInsets bannerClosed =
      EdgeInsets.symmetric(horizontal: 18, vertical: 15);

  /// A primary button.
  static const EdgeInsets primaryButton = EdgeInsets.all(16);

  /// A compact button inside a panel.
  static const EdgeInsets compactButton = EdgeInsets.all(12);

  /// A secondary pill.
  static const EdgeInsets pillButton = EdgeInsets.all(11);

  /// A filter or preset chip.
  static const EdgeInsets chip = EdgeInsets.symmetric(horizontal: 14, vertical: 9);

  /// A smaller chip, on the shop filter row.
  static const EdgeInsets chipSmall = EdgeInsets.symmetric(horizontal: 13, vertical: 8);

  /// A status badge.
  static const EdgeInsets badge = EdgeInsets.symmetric(horizontal: 6, vertical: 3);

  /// The pill on the dark hero card.
  static const EdgeInsets heroChip = EdgeInsets.symmetric(horizontal: 11, vertical: 5);

  /// The sync pill in Home's header.
  static const EdgeInsets syncPill = EdgeInsets.symmetric(horizontal: 11, vertical: 6);

  /// A text input.
  static const EdgeInsets input = EdgeInsets.symmetric(horizontal: 10, vertical: 9);

  /// The search pill on Shop.
  static const EdgeInsets searchPill = EdgeInsets.symmetric(horizontal: 16, vertical: 13);

  /// The footer that holds a screen's primary action.
  static const EdgeInsets actionFooter = EdgeInsets.fromLTRB(16, 12, 16, 22);

  /// The same footer inside a modal, where the sheet's own inset is smaller.
  static const EdgeInsets modalFooter = EdgeInsets.fromLTRB(16, 12, 16, 20);

  /// The screen gutter, applied to a scrolling list.
  static const EdgeInsets gutter = EdgeInsets.symmetric(horizontal: 16);
}

/// Corner radii. The mockup is built almost entirely from rounded rectangles,
/// so these carry as much of the identity as the colours do.
class AppRadii {
  const AppRadii._();

  /// 3 — the inner end of a split bar segment.
  static const double barInner = 3;

  /// 4 — the scan-frame corner brackets.
  static const double bracket = 4;

  /// 6 — the small swatch on a detail header and a store row.
  static const double swatchSmall = 6;

  /// 7 — the swatch on an allocation row.
  static const double swatchMedium = 7;

  /// 8 — the swatch beside a pocket name.
  static const double swatch = 8;

  /// 10 — the stepper's plus and minus buttons.
  static const double stepper = 10;

  /// 11 — inline inputs inside a receipt row.
  static const double input = 11;

  /// 12 — dropdowns and the compact buttons in the override panel.
  static const double control = 12;

  /// 18 — list rows, primary buttons, section cards.
  static const double row = 18;

  /// 20 — the raised action button.
  static const double action = 20;

  /// 24 — the bottom navigation bar.
  static const double bar = 24;

  /// 26 — the dark hero card.
  static const double hero = 26;

  /// 34 — the device frame.
  static const double screen = 34;

  /// Fully round: pills, badges, progress bars, avatars.
  static const double pill = 999;
}

/// Fixed sizes that recur across screens.
class AppSizes {
  const AppSizes._();

  /// The colour swatch on a pocket row.
  static const double swatch = 26;

  /// The swatch on an allocation row.
  static const double swatchSmall = 22;

  /// The swatch on a pocket detail header.
  static const double swatchTiny = 20;

  /// The store swatch on a shop result.
  static const double swatchMicro = 18;

  /// The status dot inside a pill.
  static const double dot = 6;

  /// Height of the progress bar under a pocket row.
  static const double barThin = 4;

  /// Height of the progress bar on a pocket detail card.
  static const double barMedium = 6;

  /// Height of the allocation progress bar.
  static const double barAllocation = 8;

  /// Height of the hero card's split bar.
  static const double barHero = 10;

  /// The circular back button.
  static const double iconButton = 38;

  /// The circular close button on a modal.
  static const double iconButtonSmall = 36;

  /// The raised centre action button.
  static const double actionButton = 56;

  /// How far the action button lifts above the bar.
  static const double actionLift = 16;

  /// The bottom navigation bar.
  static const double navBar = 64;

  /// A navigation slot's icon wrapper.
  static const Size navIcon = Size(38, 30);

  /// Stepper plus and minus buttons.
  static const double stepper = 32;

  /// The width reserved for a stepper's amount, so digits do not shift the row.
  static const double stepperValue = 74;

  /// The amount field on a receipt line.
  static const double amountField = 88;

  /// The receipt capture frame.
  static const double captureCard = 124;

  /// A corner bracket on that frame.
  static const double bracket = 22;

  /// A number pad key. Big enough to hit with a thumb without looking.
  static const double padKey = 58;

  /// A PIN dot.
  static const double pinDot = 16;

  /// One day in the payday calendar.
  static const double calendarCell = 34;

  /// The circle marking payday or today.
  static const double calendarMarker = 26;

  /// A colour swatch in the picker grid.
  static const double swatchPicker = 40;

  /// The initials block on Profile.
  static const double avatar = 46;

  /// The default icon.
  static const double icon = 20;

  /// A small icon, inside a button or a row.
  static const double iconSmall = 18;

  /// The icon inside a back button.
  static const double iconTiny = 17;
}

/// The two shadows in the design.
class AppShadows {
  const AppShadows._();

  /// Under the bottom navigation bar.
  static const List<BoxShadow> bar = [
    BoxShadow(
      color: Color(0x1F14120E),
      blurRadius: 26,
      offset: Offset(0, 10),
    ),
  ];

  /// Under the raised action button and the primary button.
  static const List<BoxShadow> action = [
    BoxShadow(
      color: Color(0x3DB8420F),
      blurRadius: 22,
      offset: Offset(0, 10),
    ),
  ];

  /// The softer version under a full-width primary button.
  static const List<BoxShadow> button = [
    BoxShadow(
      color: Color(0x3DB8420F),
      blurRadius: 20,
      offset: Offset(0, 8),
    ),
  ];
}
