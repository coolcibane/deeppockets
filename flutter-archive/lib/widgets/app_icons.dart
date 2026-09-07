import 'package:flutter/widgets.dart';

/// The icon set, traced from the approved mockup.
///
/// The design draws its own icons as stroked paths in a 24×24 box — no icon
/// font. Substituting Material icons would change the weight, the corner
/// treatment and the optical size of every screen at once, so the paths below
/// are the mockup's `d` attributes transcribed, and [AppIcon] strokes them at
/// the widths the design specifies.
enum AppIconData {
  home(_home, strokeWidth: 2.1, join: StrokeJoin.round),
  bag(_bag, strokeWidth: 2, join: StrokeJoin.round),
  plus(_plus, strokeWidth: 2.6, cap: StrokeCap.round),
  minus(_minus, strokeWidth: 2.6, cap: StrokeCap.round),
  list(_list, strokeWidth: 2, cap: StrokeCap.round),
  person(_person, strokeWidth: 2, join: StrokeJoin.round),
  chevronLeft(_chevronLeft, strokeWidth: 2.2, cap: StrokeCap.round, join: StrokeJoin.round),
  chevronDown(_chevronDown, strokeWidth: 2.6, cap: StrokeCap.round, join: StrokeJoin.round),
  close(_close, strokeWidth: 2.3, cap: StrokeCap.round),
  camera(_camera, strokeWidth: 2, join: StrokeJoin.round),
  pencil(_pencil, strokeWidth: 2, cap: StrokeCap.round, join: StrokeJoin.round),
  lock(_lock, strokeWidth: 2.2, join: StrokeJoin.round),
  check(_check, strokeWidth: 2.4, cap: StrokeCap.round, join: StrokeJoin.round),
  backspace(_backspace, strokeWidth: 2, cap: StrokeCap.round, join: StrokeJoin.round),
  trash(_trash, strokeWidth: 2, cap: StrokeCap.round, join: StrokeJoin.round),
  calendar(_calendar, strokeWidth: 2, join: StrokeJoin.round),
  search(_search, strokeWidth: 2.2, cap: StrokeCap.round),
  wallet(_wallet, strokeWidth: 2, join: StrokeJoin.round),
  target(_target, strokeWidth: 2, join: StrokeJoin.round);

  const AppIconData(
    this.build, {
    required this.strokeWidth,
    this.cap = StrokeCap.butt,
    this.join = StrokeJoin.miter,
  });

  /// Builds the path in a 24×24 coordinate space.
  final Path Function() build;
  final double strokeWidth;
  final StrokeCap cap;
  final StrokeJoin join;
}

/// Strokes an [AppIconData] at [size], scaling the 24×24 path to fit.
class AppIcon extends StatelessWidget {
  const AppIcon(
    this.icon, {
    super.key,
    required this.size,
    required this.colour,
    this.strokeWidth,
  });

  final AppIconData icon;
  final double size;
  final Color colour;

  /// Overrides the design's stroke width. Only used where the mockup draws the
  /// same glyph at two weights — the active navigation tab, for instance.
  final double? strokeWidth;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _IconPainter(
          path: icon.build(),
          colour: colour,
          strokeWidth: strokeWidth ?? icon.strokeWidth,
          cap: icon.cap,
          join: icon.join,
        ),
      ),
    );
  }
}

class _IconPainter extends CustomPainter {
  const _IconPainter({
    required this.path,
    required this.colour,
    required this.strokeWidth,
    required this.cap,
    required this.join,
  });

  final Path path;
  final Color colour;
  final double strokeWidth;
  final StrokeCap cap;
  final StrokeJoin join;

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / 24;
    canvas.save();
    canvas.scale(scale);
    canvas.drawPath(
      path,
      Paint()
        ..style = PaintingStyle.stroke
        ..color = colour
        // The stroke is specified in the 24×24 space, so it scales with the
        // glyph rather than staying a constant number of device pixels.
        ..strokeWidth = strokeWidth
        ..strokeCap = cap
        ..strokeJoin = join,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_IconPainter old) =>
      old.colour != colour ||
      old.strokeWidth != strokeWidth ||
      old.path != path ||
      old.cap != cap ||
      old.join != join;
}

// ── The paths ───────────────────────────────────────────────────────────────
//
// Each is the mockup's SVG `d` attribute, written out as Path calls.

/// `M4 10.5 12 4l8 6.5V20H4z`
Path _home() => Path()
  ..moveTo(4, 10.5)
  ..lineTo(12, 4)
  ..relativeLineTo(8, 6.5)
  ..lineTo(20, 20)
  ..lineTo(4, 20)
  ..close();

/// `M4 6h16l-1.5 12H5.5z` and `M9 6V4h6v2`
Path _bag() => Path()
  ..moveTo(4, 6)
  ..relativeLineTo(16, 0)
  ..relativeLineTo(-1.5, 12)
  ..lineTo(5.5, 18)
  ..close()
  ..moveTo(9, 6)
  ..lineTo(9, 4)
  ..relativeLineTo(6, 0)
  ..relativeLineTo(0, 2);

/// `M12 5v14M5 12h14`
Path _plus() => Path()
  ..moveTo(12, 5)
  ..relativeLineTo(0, 14)
  ..moveTo(5, 12)
  ..relativeLineTo(14, 0);

/// `M5 12h14`
Path _minus() => Path()
  ..moveTo(5, 12)
  ..relativeLineTo(14, 0);

/// `M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01`
Path _list() {
  final path = Path();
  for (final y in [7.0, 12.0, 17.0]) {
    path
      ..moveTo(9, y)
      ..relativeLineTo(11, 0)
      // The bullets are a hairline dash with a round cap, which is how the
      // mockup draws a dot without a second shape.
      ..moveTo(4.5, y)
      ..relativeLineTo(0.01, 0);
  }
  return path;
}

/// `circle(12, 8.5, 3.5)` and `M5 20c1.4-3.6 4-5 7-5s5.6 1.4 7 5`
Path _person() => Path()
  ..addOval(Rect.fromCircle(center: const Offset(12, 8.5), radius: 3.5))
  ..moveTo(5, 20)
  ..relativeCubicTo(1.4, -3.6, 4, -5, 7, -5)
  ..relativeCubicTo(3, 0, 5.6, 1.4, 7, 5);

/// `M14 6l-6 6 6 6`
Path _chevronLeft() => Path()
  ..moveTo(14, 6)
  ..relativeLineTo(-6, 6)
  ..relativeLineTo(6, 6);

/// `M6 10l6 6 6-6` — the caret on a dropdown. Drawn rather than typed: Inter
/// has no glyph at U+25BE and the character renders as a tofu box.
Path _chevronDown() => Path()
  ..moveTo(6, 10)
  ..relativeLineTo(6, 6)
  ..relativeLineTo(6, -6);

/// `M6 6l12 12M18 6L6 18`
Path _close() => Path()
  ..moveTo(6, 6)
  ..relativeLineTo(12, 12)
  ..moveTo(18, 6)
  ..lineTo(6, 18);

/// `rect(3, 7, 18, 13, r3)`, `circle(12, 13.5, 3.2)`, `M9 7l1.4-2.5h3.2L15 7`
Path _camera() => Path()
  ..addRRect(RRect.fromRectAndRadius(
    const Rect.fromLTWH(3, 7, 18, 13),
    const Radius.circular(3),
  ))
  ..addOval(Rect.fromCircle(center: const Offset(12, 13.5), radius: 3.2))
  ..moveTo(9, 7)
  ..relativeLineTo(1.4, -2.5)
  ..relativeLineTo(3.2, 0)
  ..lineTo(15, 7);

/// `M4 20h16` and `M6 16l10-10 3 3-10 10H6z`
Path _pencil() => Path()
  ..moveTo(4, 20)
  ..relativeLineTo(16, 0)
  ..moveTo(6, 16)
  ..relativeLineTo(10, -10)
  ..relativeLineTo(3, 3)
  ..relativeLineTo(-10, 10)
  ..lineTo(6, 19)
  ..close();

/// `rect(5, 11, 14, 9, r2)` and `M8.5 11V8a3.5 3.5 0 017 0`
Path _lock() => Path()
  ..addRRect(RRect.fromRectAndRadius(
    const Rect.fromLTWH(5, 11, 14, 9),
    const Radius.circular(2),
  ))
  ..moveTo(8.5, 11)
  ..lineTo(8.5, 8)
  ..arcToPoint(
    const Offset(15.5, 8),
    radius: const Radius.circular(3.5),
    clockwise: true,
  );

/// `M5 13l4 4 10-10`
Path _check() => Path()
  ..moveTo(5, 13)
  ..relativeLineTo(4, 4)
  ..relativeLineTo(10, -10);

/// A backspace key: an arrow-tailed box with a cross in it.
Path _backspace() => Path()
  ..moveTo(9, 5)
  ..lineTo(20, 5)
  ..lineTo(20, 19)
  ..lineTo(9, 19)
  ..lineTo(3, 12)
  ..close()
  ..moveTo(12.5, 9.5)
  ..relativeLineTo(5, 5)
  ..moveTo(17.5, 9.5)
  ..relativeLineTo(-5, 5);

/// A waste bin, for removing a pocket.
Path _trash() => Path()
  ..moveTo(4, 7)
  ..relativeLineTo(16, 0)
  ..moveTo(9.5, 7)
  ..lineTo(9.5, 4.5)
  ..relativeLineTo(5, 0)
  ..lineTo(14.5, 7)
  ..moveTo(6, 7)
  ..lineTo(7, 20)
  ..lineTo(17, 20)
  ..lineTo(18, 7)
  ..moveTo(10, 10.5)
  ..lineTo(10.4, 16.5)
  ..moveTo(14, 10.5)
  ..lineTo(13.6, 16.5);

/// A month grid, for the payday calendar.
Path _calendar() => Path()
  ..addRRect(RRect.fromRectAndRadius(
    const Rect.fromLTWH(3.5, 5.5, 17, 15),
    const Radius.circular(3),
  ))
  ..moveTo(3.5, 10)
  ..relativeLineTo(17, 0)
  ..moveTo(8, 3.5)
  ..relativeLineTo(0, 4)
  ..moveTo(16, 3.5)
  ..relativeLineTo(0, 4);

/// `circle(11, 11, 6.5)` and `M16 16l4 4`
Path _search() => Path()
  ..addOval(Rect.fromCircle(center: const Offset(11, 11), radius: 6.5))
  ..moveTo(16, 16)
  ..relativeLineTo(4, 4);

/// A pocket, drawn in the same idiom as the navigation set. Used for the empty
/// states on screens the mockup does not cover.
Path _wallet() => Path()
  ..addRRect(RRect.fromRectAndRadius(
    const Rect.fromLTWH(3.5, 6, 17, 13),
    const Radius.circular(3),
  ))
  ..moveTo(3.5, 10.5)
  ..relativeLineTo(17, 0)
  ..moveTo(15, 14.5)
  ..relativeLineTo(3, 0);

/// A savings target, same idiom.
Path _target() => Path()
  ..addOval(Rect.fromCircle(center: const Offset(12, 12), radius: 8))
  ..addOval(Rect.fromCircle(center: const Offset(12, 12), radius: 3.2));
