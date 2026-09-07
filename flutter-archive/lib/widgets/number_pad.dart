import 'package:flutter/services.dart' show HapticFeedback;
import 'package:flutter/widgets.dart';

import '../core/money.dart';
import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import 'app_icons.dart';

/// An on-screen number pad.
///
/// The app asks for money and PINs far more often than it asks for prose, and a
/// bordered text field is the wrong control for either. A text field summons the
/// operating system keyboard over half the screen, accepts characters that are
/// not numbers, and looks like a form. A pad is bigger under the thumb, cannot
/// produce an invalid character in the first place, and keeps the amount the
/// student is building visible the whole time.
///
/// Text fields are still used where the input really is text — naming a pocket,
/// describing a spend. Everywhere else, this.
class NumberPad extends StatelessWidget {
  const NumberPad({
    super.key,
    required this.onDigit,
    required this.onBackspace,
    this.onDoubleZero,
    this.enabled = true,
  });

  final ValueChanged<int> onDigit;
  final VoidCallback onBackspace;

  /// The `00` key. Present for money, where amounts run to hundreds of rand and
  /// entry is in cents; absent for a PIN, where every digit matters.
  final VoidCallback? onDoubleZero;

  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (final row in const [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ])
          Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.cardGap),
            child: Row(
              children: [
                for (final digit in row) ...[
                  Expanded(
                    child: _PadKey(
                      label: '$digit',
                      onPressed: enabled ? () => onDigit(digit) : null,
                    ),
                  ),
                  if (digit != row.last) const SizedBox(width: AppSpacing.cardGap),
                ],
              ],
            ),
          ),
        Row(
          children: [
            Expanded(
              child: onDoubleZero == null
                  ? const SizedBox.shrink()
                  : _PadKey(
                      label: '00',
                      onPressed: enabled ? onDoubleZero : null,
                    ),
            ),
            const SizedBox(width: AppSpacing.cardGap),
            Expanded(
              child: _PadKey(
                label: '0',
                onPressed: enabled ? () => onDigit(0) : null,
              ),
            ),
            const SizedBox(width: AppSpacing.cardGap),
            Expanded(
              child: _PadKey(
                icon: AppIconData.backspace,
                semanticLabel: 'Delete',
                onPressed: enabled ? onBackspace : null,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _PadKey extends StatefulWidget {
  const _PadKey({
    this.label,
    this.icon,
    this.semanticLabel,
    required this.onPressed,
  });

  final String? label;
  final AppIconData? icon;
  final String? semanticLabel;
  final VoidCallback? onPressed;

  @override
  State<_PadKey> createState() => _PadKeyState();
}

class _PadKeyState extends State<_PadKey> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onPressed != null;

    return Semantics(
      button: true,
      enabled: enabled,
      label: widget.semanticLabel ?? widget.label,
      child: ExcludeSemantics(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: enabled ? (_) => setState(() => _down = true) : null,
          onTapCancel: enabled ? () => setState(() => _down = false) : null,
          onTap: enabled
              ? () {
                  setState(() => _down = false);
                  // A key that does not answer feels broken, and on a pad the
                  // student is not looking at their thumb.
                  HapticFeedback.selectionClick();
                  widget.onPressed!();
                }
              : null,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 90),
            curve: Curves.easeOut,
            height: AppSizes.padKey,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: _down ? AppColours.canvas : AppColours.card,
              border: Border.all(
                color: _down ? AppColours.ink : AppColours.border,
              ),
              borderRadius: BorderRadius.circular(AppRadii.row),
            ),
            child: widget.icon != null
                ? AppIcon(
                    widget.icon!,
                    size: AppSizes.icon,
                    colour: enabled ? AppColours.inkBody : AppColours.inkFaint,
                  )
                : Text(
                    widget.label!,
                    style: AppTypography.padKey.copyWith(
                      color: enabled ? AppColours.ink : AppColours.inkFaint,
                    ),
                  ),
          ),
        ),
      ),
    );
  }
}

/// Applies a pad keystroke to a rand amount.
///
/// Entry is cents-first, the way every banking app works: tapping 3, 6, 9, 9
/// builds R36,99 rather than R3 699,00. It means the decimal point never has to
/// be typed, and a half-finished amount is always a valid amount.
class AmountEntry {
  const AmountEntry._();

  /// The largest amount the pad will build. An NSFAS allowance is a few
  /// thousand rand; this is far above any real figure and stops a stuck key
  /// producing a number that overflows the layout.
  static const int maxCents = 99999999; // R999 999,99

  static Money digit(Money current, int digit) {
    final next = current.cents * 10 + digit;
    return next > maxCents ? current : Money(next);
  }

  static Money doubleZero(Money current) {
    final next = current.cents * 100;
    return next > maxCents ? current : Money(next);
  }

  static Money backspace(Money current) => Money(current.cents ~/ 10);
}

/// A PIN being entered, shown as dots.
///
/// Never shows the digits. The PIN is hashed the moment onboarding finishes and
/// is never stored as typed (NFR-04); displaying it on the way in would undo
/// that for anyone standing behind the student in a res corridor.
class PinDots extends StatelessWidget {
  const PinDots({super.key, required this.length, this.required = 4});

  final int length;

  // ignore: avoid_positional_boolean_parameters
  final int required;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (var i = 0; i < required; i++)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xs),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              curve: Curves.easeOut,
              width: AppSizes.pinDot,
              height: AppSizes.pinDot,
              decoration: BoxDecoration(
                color: i < length ? AppColours.ink : AppColours.card,
                border: Border.all(
                  color: i < length ? AppColours.ink : AppColours.border,
                  width: 2,
                ),
                shape: BoxShape.circle,
              ),
            ),
          ),
      ],
    );
  }
}
