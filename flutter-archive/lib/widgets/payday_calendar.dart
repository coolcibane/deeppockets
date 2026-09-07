import 'package:flutter/widgets.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../core/dates.dart';
import '../core/theme/app_colours.dart';
import '../core/theme/app_spacing.dart';
import '../core/theme/app_typography.dart';
import '../domain/rules/calendar.dart';
import 'app_icons.dart';
import 'primitives.dart';

/// A month grid showing when the money lands and how long it has to last.
///
/// The allowance arrives on the first Friday, so a period is 28 to 35 days and
/// never lines up with a calendar month. A student cannot hold that in their
/// head, and a line of text saying "5 September to 2 October" does not help
/// them picture it. Shading the period on a real grid does.
class PaydayCalendar extends StatefulWidget {
  const PaydayCalendar({
    super.key,
    required this.today,
    required this.period,
  });

  final DateTime today;

  /// The period being spent, shaded across the grid.
  final AllowancePeriod period;

  @override
  State<PaydayCalendar> createState() => _PaydayCalendarState();
}

class _PaydayCalendarState extends State<PaydayCalendar> {
  late int _year = widget.today.year;
  late int _month = widget.today.month;

  /// Which way the last page turn went, so the grid slides in from the side the
  /// student came from rather than always the same way.
  int _direction = 1;

  void _step(int months) {
    setState(() {
      _direction = months;
      var month = _month + months;
      var year = _year;
      while (month > 12) {
        month -= 12;
        year++;
      }
      while (month < 1) {
        month += 12;
        year--;
      }
      _month = month;
      _year = year;
    });
  }

  @override
  Widget build(BuildContext context) {
    final calendar = buildCalendarMonth(
      year: _year,
      month: _month,
      today: widget.today,
      period: widget.period,
    );

    return AppCard(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.md,
        AppSpacing.md,
        AppSpacing.sm,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              CircleIconButton(
                icon: AppIconData.chevronLeft,
                semanticLabel: 'Previous month',
                size: AppSizes.iconButtonSmall,
                iconSize: AppSizes.iconTiny - 3,
                onPressed: () => _step(-1),
              ),
              Expanded(
                child: Text(
                  calendar.label,
                  textAlign: TextAlign.center,
                  style: AppTypography.sectionHeader,
                ),
              ),
              // The same glyph, turned round, rather than a second icon that
              // could drift out of step with it.
              Transform.flip(
                flipX: true,
                child: CircleIconButton(
                  icon: AppIconData.chevronLeft,
                  semanticLabel: 'Next month',
                  size: AppSizes.iconButtonSmall,
                  iconSize: AppSizes.iconTiny - 3,
                  onPressed: () => _step(1),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Row(
            children: [
              for (final initial in CalendarMonth.weekdayInitials)
                Expanded(
                  child: Text(
                    initial,
                    textAlign: TextAlign.center,
                    style: AppTypography.micro.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.rowGap),
          // Keyed on the month so the slide replays on every page turn.
          Column(
            key: ValueKey('$_year-$_month'),
            children: [
              for (final week in calendar.weeks)
                Row(
                  children: [
                    for (final day in week)
                      Expanded(child: _DayCell(day: day)),
                  ],
                ),
            ],
          )
              .animate()
              .fadeIn(duration: 180.ms)
              .slideX(begin: 0.06 * _direction, end: 0, curve: Curves.easeOut),
          const SizedBox(height: AppSpacing.sm),
          const _Legend(),
        ],
      ),
    );
  }
}

class _DayCell extends StatelessWidget {
  const _DayCell({required this.day});

  final CalendarDay day;

  @override
  Widget build(BuildContext context) {
    final faded = !day.inMonth;

    return Semantics(
      label: day.isPayday ? '${day.date.day}, payday' : '${day.date.day}',
      child: ExcludeSemantics(
        child: SizedBox(
          height: AppSizes.calendarCell,
          child: Stack(
            alignment: Alignment.center,
            children: [
              // The period runs as a continuous band across the weeks, with
              // rounded ends, so it reads as one stretch of time rather than
              // thirty unrelated squares.
              //
              // The band deliberately continues onto the days belonging to the
              // neighbouring month. A period runs from the first Friday to the
              // day before the next one, so it almost always ends in the month
              // after it started — and where it ends is the thing the student
              // came to this screen to see. Cutting the band at the month
              // boundary would hide exactly that.
              if (day.inPeriod)
                Positioned.fill(
                  child: Container(
                    margin: const EdgeInsets.symmetric(vertical: AppSpacing.xxs),
                    decoration: BoxDecoration(
                      color: faded
                          ? AppColours.canvas.withValues(alpha: 0.55)
                          : AppColours.canvas,
                      borderRadius: BorderRadius.horizontal(
                        left: Radius.circular(
                          day.isPeriodStart ? AppRadii.pill : 0,
                        ),
                        right: Radius.circular(
                          day.isPeriodEnd ? AppRadii.pill : 0,
                        ),
                      ),
                    ),
                  ),
                ),
              if (day.isPayday && !faded)
                Container(
                  width: AppSizes.calendarMarker,
                  height: AppSizes.calendarMarker,
                  decoration: const BoxDecoration(
                    color: AppColours.action,
                    shape: BoxShape.circle,
                  ),
                ),
              if (day.isToday && !day.isPayday)
                Container(
                  width: AppSizes.calendarMarker,
                  height: AppSizes.calendarMarker,
                  decoration: BoxDecoration(
                    border: Border.all(color: AppColours.ink, width: 1.5),
                    shape: BoxShape.circle,
                  ),
                ),
              Text(
                '${day.date.day}',
                style: AppTypography.captionStrong.copyWith(
                  fontWeight: day.isPayday || day.isToday
                      ? FontWeight.w800
                      : FontWeight.w500,
                  color: faded
                      ? AppColours.border
                      : day.isPayday
                          ? AppColours.onAction
                          : AppColours.ink,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  const _Legend();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        const _LegendDot(colour: AppColours.action),
        const SizedBox(width: AppSpacing.rowGap),
        Text('Payday', style: AppTypography.micro),
        const SizedBox(width: AppSpacing.md),
        Container(
          width: AppSpacing.md,
          height: AppSpacing.pillGap,
          decoration: BoxDecoration(
            color: AppColours.canvas,
            borderRadius: BorderRadius.circular(AppRadii.pill),
          ),
        ),
        const SizedBox(width: AppSpacing.rowGap),
        Text('This period', style: AppTypography.micro),
      ],
    );
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.colour});

  final Color colour;

  @override
  Widget build(BuildContext context) => Container(
        width: AppSpacing.pillGap,
        height: AppSpacing.pillGap,
        decoration: BoxDecoration(color: colour, shape: BoxShape.circle),
      );
}

/// The next few paydays, with a countdown to the first.
class UpcomingPaydays extends StatelessWidget {
  const UpcomingPaydays({super.key, required this.today, this.count = 3});

  final DateTime today;
  final int count;

  @override
  Widget build(BuildContext context) {
    final paydays = upcomingPaydays(today, count: count);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < paydays.length; i++)
          Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.rowGap),
            child: AppCard(
              padding: AppInsets.txnRow,
              child: Row(
                children: [
                  AppIcon(
                    AppIconData.calendar,
                    size: AppSizes.iconSmall,
                    colour: i == 0 ? AppColours.actionDeep : AppColours.inkFaint,
                  ),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(
                    child: Text(
                      _longDate(paydays[i]),
                      style: AppTypography.rowTitle,
                    ),
                  ),
                  Text(
                    _countdown(daysUntil(paydays[i], today)),
                    style: AppTypography.captionStrong.copyWith(
                      color: i == 0 ? AppColours.actionDeep : AppColours.inkFaint,
                    ),
                  ),
                ],
              ),
            ),
          )
              .animate(delay: (60 * i).ms)
              .fadeIn(duration: 220.ms)
              .slideY(begin: 0.15, end: 0, curve: Curves.easeOut),
      ],
    );
  }

  static String _countdown(int days) => switch (days) {
        0 => 'today',
        1 => 'tomorrow',
        _ => 'in $days days',
      };

  static String _longDate(DateTime date) =>
      '${_weekdays[date.weekday - 1]} ${date.day} '
      '${CalendarMonth.monthNames[date.month - 1]}';

  static const List<String> _weekdays = [
    'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun',
  ];
}
