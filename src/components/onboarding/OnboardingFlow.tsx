/**
 * Onboarding: five steps, then a month on the phone.
 *
 * Runs once, before the tabs, for a student with no allowance covering today —
 * see `RootNavigator`. Until this existed the only thing that could write an
 * allowance was `devSeed`, which is `__DEV__`-only, so a published build
 * opened permanently empty and stayed that way.
 *
 * # One screen, five steps
 *
 * Not five routes. §7.19 gives onboarding a progress bar that is "forward
 * only", and the draft is one thing being filled in — routing it would put a
 * back stack through a form and let a deep link land on step 4 of a flow whose
 * first three steps never ran. Back here moves a step, and on step 1 there is
 * nothing behind it, so the arrow is not drawn.
 *
 * # What the steps collect, and what is kept
 *
 * The questionnaire's answers choose which pockets get proposed, and what is
 * written is the set the student confirmed — as templates they have seen and
 * can change. The answers are kept too, as `QUESTIONNAIRE` preferences (FR14,
 * `db/preferences.ts`), but nothing re-derives suggestions from them.
 *
 * Suggestions are `PocketTemplate`-shaped, never `Pocket`: there are no
 * figures until step 4, and a zeroed `Pocket` reads as unfunded, health
 * critical, so a suggestion would arrive looking like a pocket in trouble.
 *
 * # The write
 *
 * One transaction at the end, in `db/onboarding.ts`. Nothing is written as the
 * student moves between steps: a half-written budget would pass the gate that
 * decides whether onboarding runs and strand them on an empty Home.
 */

import { useEffect, useMemo, useState } from 'react';

import { useDatabase } from '@/db/DatabaseProvider';
import { writeOnboarding, type ChosenPocket } from '@/db/onboarding';
import { Money } from '@/domain/money';
import {
  AnswerKey,
  QUESTIONNAIRE,
  suggestionsFor,
} from '@/domain/models/pocketCatalogue';
import { MAXIMUM_POCKETS, MINIMUM_POCKETS } from '@/domain/rules/allocation';
import { markUnlocked } from '@/lib/appLock';
import { hashPin } from '@/lib/pin';
import { markFirstScreen } from '@/lib/startupTiming';
import { AllowanceStep } from './AllowanceStep';
import { PinStep } from './PinStep';
import {
  NO_DECISIONS,
  chosenPocketIds,
  togglePocket,
  type AddedPocket,
  type PocketDecisions,
} from './pocketSelection';
import { QuestionnaireStep } from './QuestionnaireStep';
import { SuggestedPocketsStep } from './SuggestedPocketsStep';
import { WelcomeStep } from './WelcomeStep';

/** The five, in order. The index is also §7.19's progress. */
export const STEPS = ['welcome', 'questionnaire', 'pockets', 'allowance', 'pin'] as const;
export type Step = (typeof STEPS)[number];

export interface OnboardingFlowProps {
  userId: string;
  /** What the account is called, as a starting point for the name field. */
  suggestedName: string;
  /** Re-reads the period, which is what takes the student to Home. */
  onComplete: () => void;
}

export function OnboardingFlow({
  userId,
  suggestedName,
  onComplete,
}: OnboardingFlowProps) {
  const database = useDatabase();
  useEffect(() => markFirstScreen('onboarding'), []);

  const [step, setStep] = useState(0);
  const [name, setName] = useState(suggestedName);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [decisions, setDecisions] = useState<PocketDecisions>(NO_DECISIONS);
  const [added, setAdded] = useState<readonly AddedPocket[]>([]);
  const [amountCents, setAmountCents] = useState(0);
  const [biometric, setBiometric] = useState(false);
  const [writing, setWriting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  /** The answer keys the student's choices add up to. */
  const answerKeys = useMemo(() => {
    const keys = new Set<AnswerKey>();
    for (const question of QUESTIONNAIRE) {
      const chosen = question.options.find(
        (option) => option.id === answers[question.id]
      );
      if (chosen?.key != null) keys.add(chosen.key);
    }
    return keys;
  }, [answers]);

  const suggestions = useMemo(() => suggestionsFor(answerKeys), [answerKeys]);

  /**
   * Which rows on step 3 are ticked.
   *
   * Derived from the proposal and the student's decisions rather than stored,
   * so that going back to the questionnaire and changing an answer re-proposes
   * correctly. `pocketSelection.ts` has the why, and is where the rule is
   * tested.
   */
  const chosen = useMemo(
    () =>
      chosenPocketIds(suggestions, added, decisions, {
        minimum: MINIMUM_POCKETS,
        maximum: MAXIMUM_POCKETS,
      }),
    [suggestions, added, decisions]
  );

  /**
   * Everything the write will create, in the order the rows are drawn.
   *
   * Suggestions first, then what the student added, which is the order step 3
   * lists them in — and `writeOnboarding` turns the index into `display_order`,
   * so it is also the order they appear on Home.
   */
  const chosenPockets: ChosenPocket[] = [
    ...suggestions
      .filter((entry) => chosen.has(entry.id))
      .map((entry) => ({
        name: entry.name,
        iconKey: entry.iconKey,
        colourIndex: entry.colourIndex,
        essential: entry.essential,
      })),
    ...added
      .filter((entry) => chosen.has(entry.id))
      .map((entry) => ({
        name: entry.name,
        iconKey: entry.iconKey,
        colourIndex: entry.colourIndex,
        // Nothing on step 3 asks, and `is_essential` drives §7.2's warning
        // lock — it is the student's to set once the pocket exists.
        essential: false,
      })),
  ];

  /**
   * Ids are generated here rather than in the step, so that re-entering step 3
   * cannot renumber a pocket the student already added and lose its tick.
   */
  const addPocket = (pocket: { name: string; iconKey: string; colourIndex: number }) => {
    setAdded((current) => [
      ...current,
      { id: `added-${current.length + 1}-${pocket.name}`, ...pocket },
    ]);
  };

  /**
   * A tap on a row, in either direction. `chosen` is read here rather than
   * inside the updater because it is what the row was drawn from: the tick the
   * student saw is the tick they meant to change.
   */
  const toggle = (id: string) => {
    setDecisions((current) => togglePocket(current, chosen, id));
  };

  const back = () => {
    setFailure(null);
    setStep((current) => Math.max(0, current - 1));
  };
  const forward = () => {
    setFailure(null);
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  };

  const finish = async (pin: string) => {
    setWriting(true);
    setFailure(null);
    try {
      // Hashed here rather than in the data layer: `expo-crypto` has no
      // synchronous digest, and nothing in the data layer is async (NFR4 —
      // `createStudent` takes a hash and must never be handed a PIN).
      const pinHash = await hashPin(pin);

      writeOnboarding(database, {
        userId,
        displayName: name.trim(),
        pinHash,
        biometricEnabled: biometric,
        pockets: chosenPockets,
        amount: new Money(amountCents),
        answers,
      });

      // They set the PIN a moment ago; the lock asking for it now would be a
      // test, not a lock.
      markUnlocked('onboarding');
      onComplete();
    } catch (error) {
      // Nothing was written — `writeOnboarding` is one transaction — so the
      // student is exactly where they were and can try again.
      setWriting(false);
      setFailure(
        error instanceof Error
          ? error.message
          : 'Your pockets could not be saved. Try again.'
      );
    }
  };

  const common = { completed: step, onBack: step === 0 ? undefined : back };

  switch (STEPS[step]) {
    case 'welcome':
      return (
        <WelcomeStep
          {...common}
          name={name}
          onNameChange={setName}
          onContinue={forward}
        />
      );
    case 'questionnaire':
      return (
        <QuestionnaireStep
          {...common}
          answers={answers}
          onAnswer={(questionId, optionId) =>
            setAnswers((current) => ({ ...current, [questionId]: optionId }))
          }
          onContinue={forward}
        />
      );
    case 'pockets':
      return (
        <SuggestedPocketsStep
          {...common}
          suggestions={suggestions}
          added={added}
          chosen={chosen}
          onToggle={toggle}
          onAdd={addPocket}
          onContinue={forward}
        />
      );
    case 'allowance':
      return (
        <AllowanceStep
          {...common}
          amountCents={amountCents}
          onAmountChange={setAmountCents}
          pocketCount={chosenPockets.length}
          onContinue={forward}
        />
      );
    case 'pin':
      return (
        <PinStep
          {...common}
          biometric={biometric}
          onBiometricChange={setBiometric}
          writing={writing}
          failure={failure}
          onFinish={finish}
        />
      );
  }
}
