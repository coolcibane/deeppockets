/**
 * Step 3 — the suggested pockets, to review and adjust.
 *
 * A proposal, not a form. The questionnaire has already picked a set that is
 * valid under BR-09, so a student who agrees with all of it taps once.
 *
 * Every row is a `PocketTemplate` — name, glyph, hue — and not a `Pocket`.
 * There are no figures yet; the allowance is the next step. See `SuggestionRow`
 * for why that distinction is load-bearing rather than tidy.
 *
 * # Adding one
 *
 * The catalogue proposes; it does not limit. The adaptive pocket model exists
 * so a student can keep a pocket that appears nowhere in it — a stokvel, a
 * braai fund, money for a child — and until this step could add one, the only
 * pockets anybody could have were the twelve the app already knew about.
 *
 * §7.14's picker does the adding, inline rather than in a sheet. It is a tall
 * control — a field, ten 56pt swatches and twenty-eight 48pt cells — and §7.14
 * gives it "no search and no scroll", so it wants the page's full width and
 * the page's own scroller rather than a second one inside a sheet over a list
 * the student is halfway through. It opens where the button was, which is
 * where they just tapped.
 *
 * Borrowing the page's scroller is also what makes the picker usable with a
 * keyboard up. Its name field is the first of its three controls, so focusing
 * it puts a keyboard over the swatches and the grid — the two things the
 * field's own helper sends the student to next. On focus the picker asks the
 * page to scroll it to the top, which is the whole of the room there is. See
 * `usePageScroll`.
 *
 * A custom pocket is a `PocketTemplate` like any other from here on: same
 * write path, nothing special downstream. It is not marked essential, because
 * nothing on this screen asks — `is_essential` decides which pockets FR5
 * protects (and which it locks while one is under a tenth), and is the
 * student's to set on a pocket once they have one.
 *
 * # Where the two BR-09 ends are enforced
 *
 * The floor is on `Continue`, the ceiling is on `Add a pocket`, and both are
 * here rather than left to the write. `validateAllocation` would reject a bad
 * set at the very end, after the allowance and the PIN — three screens too
 * late to tell someone they need another pocket. The numbers still come from
 * `allocation.ts`.
 *
 * The ceiling disables the action and says why, which is §7.6's treatment for
 * a stepper that has run out of room: greyed in place, never removed, with a
 * `meta` line underneath. Ticking suggestions can still carry the count past
 * ten — there are more than ten rows — so the `tooMany` alert stays.
 */

import { useRef, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import type { PocketSuggestion } from '@/domain/models/pocketCatalogue';
import {
  MAX_POCKET_NAME,
  pocketNameRefusalMessage,
  refusePocketName,
} from '@/domain/models/pocketTemplate';
import { MAXIMUM_POCKETS, MINIMUM_POCKETS } from '@/domain/rules/allocation';
import {
  Button,
  InlineAlert,
  PocketPicker,
  Text,
  pocketIconName,
  useTheme,
  type PocketIconName,
} from '@/theme';
import { OnboardingShell, SuggestionRow, usePageScroll } from './OnboardingShell';
import type { AddedPocket } from './pocketSelection';

export interface SuggestedPocketsStepProps {
  completed: number;
  onBack?: () => void;
  suggestions: readonly PocketSuggestion[];
  added: readonly AddedPocket[];
  chosen: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onAdd: (pocket: { name: string; iconKey: string; colourIndex: number }) => void;
  onContinue: () => void;
}

export function SuggestedPocketsStep({
  completed,
  onBack,
  suggestions,
  added,
  chosen,
  onToggle,
  onAdd,
  onContinue,
}: SuggestedPocketsStepProps) {
  const theme = useTheme();
  const scrollPageTo = usePageScroll();

  const [picking, setPicking] = useState(false);
  const [name, setName] = useState('');
  const [hue, setHue] = useState<number | undefined>(undefined);
  const [icon, setIcon] = useState<PocketIconName | undefined>(undefined);

  const count = chosen.size;
  const tooFew = count < MINIMUM_POCKETS;
  const tooMany = count > MAXIMUM_POCKETS;
  const atCeiling = count >= MAXIMUM_POCKETS;

  // Every name on the screen, chosen or not: an unticked row is still a row,
  // and two rows reading `Savings` cannot be told apart.
  const takenNames = [
    ...suggestions.map((entry) => entry.name),
    ...added.map((entry) => entry.name),
  ];
  const refusal =
    name.trim().length === 0 ? null : refusePocketName(name, takenNames);

  /**
   * Where the picker sits in the page, so focusing its name field can put it
   * at the top rather than under the keyboard. Measured on every layout and
   * not just the first: the rows above it move when one is ticked past the
   * floor or the ceiling and an alert appears.
   */
  const pickerTop = useRef(0);
  const measurePicker = (event: LayoutChangeEvent) => {
    pickerTop.current = event.nativeEvent.layout.y;
  };

  const reset = () => {
    setPicking(false);
    setName('');
    setHue(undefined);
    setIcon(undefined);
  };

  const submit = () => {
    if (refusal !== null || hue === undefined || icon === undefined) return;
    onAdd({ name: name.trim(), iconKey: icon, colourIndex: hue });
    reset();
  };

  return (
    <OnboardingShell
      title="Your pockets"
      completed={completed}
      onBack={onBack}
      intro="These are based on what you told us. Take off anything you do not need, and add anything we missed."
      action={{
        label: 'Looks right',
        onPress: onContinue,
        disabled: tooFew || tooMany,
      }}
      actionNote={
        <Text variant="meta" color={theme.color.subLine}>
          {count} {count === 1 ? 'pocket' : 'pockets'} chosen
        </Text>
      }
    >
      {tooFew ? (
        <InlineAlert
          flavour="caution"
          title={`Keep at least ${MINIMUM_POCKETS} pockets`}
          message="Splitting an allowance across fewer than three does not tell you much about where it goes."
        />
      ) : null}
      {tooMany ? (
        <InlineAlert
          flavour="caution"
          title={`A maximum of ${MAXIMUM_POCKETS} pockets`}
          message="Take one off. More than ten is more than anyone checks."
        />
      ) : null}

      {suggestions.map((entry) => (
        <SuggestionRow
          key={entry.id}
          name={entry.name}
          description={entry.description}
          icon={pocketIconName(entry.iconKey)}
          hue={entry.colourIndex}
          essential={entry.essential}
          chosen={chosen.has(entry.id)}
          onToggle={() => onToggle(entry.id)}
        />
      ))}

      {added.map((entry) => (
        <SuggestionRow
          key={entry.id}
          name={entry.name}
          // No description: the app has nothing to say about a pocket it did
          // not propose, and "Added by you" is visible from the row itself.
          icon={pocketIconName(entry.iconKey)}
          hue={entry.colourIndex}
          essential={false}
          chosen={chosen.has(entry.id)}
          onToggle={() => onToggle(entry.id)}
        />
      ))}

      {picking ? (
        <View onLayout={measurePicker} style={{ rowGap: theme.spacing.space4 }}>
          <Text variant="heading">Add a pocket</Text>
          <PocketPicker
            name={name}
            onNameChange={setName}
            hue={hue}
            onHueChange={setHue}
            icon={icon}
            onIconChange={setIcon}
            nameError={
              refusal === null ? undefined : pocketNameRefusalMessage(refusal)
            }
            submitLabel="Add pocket"
            onSubmit={submit}
            onNameFocus={() => scrollPageTo(pickerTop.current)}
          />
          <Button label="Cancel" tier="quiet" onPress={reset} />
        </View>
      ) : (
        <View style={{ rowGap: theme.spacing.space2 }}>
          <Button
            label="Add a pocket"
            tier="secondary"
            onPress={() => setPicking(true)}
            disabled={atCeiling}
          />
          {atCeiling ? (
            <Text variant="meta" color={theme.color.subLine}>
              That is all {MAXIMUM_POCKETS}. Take one off to add another.
            </Text>
          ) : (
            <Text variant="meta" color={theme.color.subLine}>
              Anything we missed — a stokvel, a braai fund, money you send home.
              Up to {MAX_POCKET_NAME} characters.
            </Text>
          )}
        </View>
      )}
    </OnboardingShell>
  );
}
