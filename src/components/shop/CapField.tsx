/**
 * Setting the cap, in the search box rather than over it.
 *
 * §7.19 says what the pill reads and what the cap does — "it sorts and
 * explains; it never blocks or hides a result" — but not how a student puts a
 * number into it. This was a §7.7 bottom sheet first, and it should not have
 * been, for three reasons:
 *
 * 1. **It is one number.** A sheet is the heaviest container the system has:
 *    a scrim, a grabber, a title, a sub-line and stacked actions, all to
 *    collect one amount that already has a control sitting in the search
 *    field pointing at it.
 * 2. **A sheet lives where the keyboard lives.** Anchored to the bottom of
 *    the screen, it is under the number pad the moment the field is focused —
 *    which is exactly what happened. `BottomSheetHost` now lifts itself clear,
 *    but a field that sits directly under the search box is never near the
 *    keyboard in the first place. The best fix for a collision is not to be
 *    in the road.
 * 3. **Shop is a tab screen.** §7.7's scrim is drawn inside the screen, and
 *    the tab bar is a sibling of it — so a sheet here dims the content and
 *    leaves the bar lit and tappable behind it. Every other sheet in the app
 *    is on a pushed route and never meets that.
 *
 * So the cap is §7.4's own box, revealed under the field that owns it. It
 * mounts when the pill is tapped and unmounts when it is done, which is also
 * why there is no state to reset: a fresh mount is a fresh draft.
 *
 * Clearing is its own action rather than typing zero. A cap of R0,00 is a
 * legal number that would mark every row over, and "I changed my mind" is not
 * the same statement as "nothing may cost anything".
 */

import { useState } from 'react';
import { View } from 'react-native';

import { AmountField, Button, formatMoney, useTheme } from '@/theme';

export function CapField({
  capCents,
  onSet,
  onClear,
  onCancel,
}: {
  /** Undefined when unset, which is also what makes the pill read "Set cap". */
  capCents?: number;
  onSet: (cents: number) => void;
  onClear: () => void;
  onCancel: () => void;
}) {
  const theme = useTheme();
  const [draft, setDraft] = useState(capCents ?? 0);

  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <AmountField
        label="Most per item"
        valueCents={draft}
        onChangeCents={setDraft}
        helper="Results above it still show — the cap explains them, it never hides them."
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space2 }}>
        <View style={{ flex: 1 }}>
          <Button
            label={draft > 0 ? `Cap at ${formatMoney(draft)}` : 'Set a cap'}
            disabled={draft <= 0}
            onPress={() => onSet(draft)}
          />
        </View>
        <Button
          label={capCents === undefined ? 'Cancel' : 'Remove cap'}
          tier="quiet"
          onPress={capCents === undefined ? onCancel : onClear}
        />
      </View>
    </View>
  );
}
