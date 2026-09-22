/**
 * Setting the cap.
 *
 * §7.19 says what the pill reads and what the cap does — "it sorts and
 * explains; it never blocks or hides a result" — but not how a student puts a
 * number into it. §7.7's sheet and §7.5's amount field are both already in the
 * system and are between them exactly one number and two buttons, so that is
 * what this is rather than a new control.
 *
 * Clearing is its own action rather than typing zero: a cap of R0,00 is a
 * legal number that would mark every row over, and "I changed my mind" is not
 * the same statement as "nothing may cost anything".
 */

import { useState } from 'react';
import type { ReactNode } from 'react';

import { AmountField, Button, BottomSheetHost, formatMoney } from '@/theme';

export function CapSheet({
  open,
  capCents,
  onDismiss,
  onSet,
  onClear,
  children,
}: {
  open: boolean;
  capCents?: number;
  onDismiss: () => void;
  onSet: (cents: number) => void;
  onClear: () => void;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState(capCents ?? 0);

  /**
   * Re-seeded each time it opens, so a sheet dismissed mid-edit does not hand
   * the next student a half-typed figure.
   *
   * Adjusted during render rather than in an effect. An effect would set state
   * after the sheet had already painted the stale figure, so the old number
   * would be visible for a frame on the way up — and React's own guidance is
   * that a value derived from a prop change belongs here, not in an effect.
   */
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(capCents ?? 0);
  }

  return (
    <BottomSheetHost
      open={open}
      onDismiss={onDismiss}
      title="What can you spend?"
      subLine="Results above it still show — the cap explains them, it never hides them."
      content={
        <AmountField
          label="Most per item"
          valueCents={draft}
          onChangeCents={setDraft}
          helper="Leave it off to compare everything."
        />
      }
      actions={
        <>
          <Button
            label={draft > 0 ? `Cap at ${formatMoney(draft)}` : 'Set a cap'}
            size="lg"
            disabled={draft <= 0}
            onPress={() => onSet(draft)}
          />
          {capCents === undefined ? (
            <Button label="Cancel" tier="quiet" onPress={onDismiss} />
          ) : (
            <Button label="Remove cap" tier="quiet" onPress={onClear} />
          )}
        </>
      }
    >
      {children}
    </BottomSheetHost>
  );
}
