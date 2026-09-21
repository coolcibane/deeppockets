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
 * BR-09 is enforced here rather than left to the write: `validateAllocation`
 * would reject a set of two at the very end, after the allowance and the PIN,
 * which is three screens too late to tell someone they need another pocket.
 * The rule and its numbers still come from `allocation.ts`.
 */

import { pocketIconName, InlineAlert, Text, useTheme } from '@/theme';
import {
  MAXIMUM_POCKETS,
  MINIMUM_POCKETS,
} from '@/domain/rules/allocation';
import type { PocketSuggestion } from '@/domain/models/pocketCatalogue';
import { OnboardingShell, SuggestionRow } from './OnboardingShell';

export interface SuggestedPocketsStepProps {
  completed: number;
  onBack?: () => void;
  suggestions: readonly PocketSuggestion[];
  chosen: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onContinue: () => void;
}

export function SuggestedPocketsStep({
  completed,
  onBack,
  suggestions,
  chosen,
  onToggle,
  onContinue,
}: SuggestedPocketsStepProps) {
  const theme = useTheme();
  const count = chosen.size;
  const tooFew = count < MINIMUM_POCKETS;
  const tooMany = count > MAXIMUM_POCKETS;

  return (
    <OnboardingShell
      title="Your pockets"
      completed={completed}
      onBack={onBack}
      intro="These are based on what you told us. Take off anything you do not need — you can add more later."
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
    </OnboardingShell>
  );
}
