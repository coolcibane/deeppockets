/**
 * Step 2 — the questionnaire.
 *
 * Four questions, one answer each. They exist only to decide what the next
 * step proposes, so nothing here is stored: see `pocketCatalogue.ts`, which
 * holds the questions, the answer keys and the entries that listen for them.
 *
 * Every question must be answered before the student can go on. A skipped
 * question is indistinguishable from "none of these", and the two mean
 * different things — "I cook where I stay" suppresses a pocket, while leaving
 * the food question blank should not.
 */

import { View } from 'react-native';

import { QUESTIONNAIRE } from '@/domain/models/pocketCatalogue';
import { Text, useTheme } from '@/theme';
import { ChoiceRow, OnboardingShell } from './OnboardingShell';

export interface QuestionnaireStepProps {
  completed: number;
  onBack?: () => void;
  /** Question id → chosen option id. */
  answers: Record<string, string>;
  onAnswer: (questionId: string, optionId: string) => void;
  onContinue: () => void;
}

export function QuestionnaireStep({
  completed,
  onBack,
  answers,
  onAnswer,
  onContinue,
}: QuestionnaireStepProps) {
  const theme = useTheme();
  const answered = QUESTIONNAIRE.filter(
    (question) => answers[question.id] !== undefined
  ).length;
  const complete = answered === QUESTIONNAIRE.length;

  return (
    <OnboardingShell
      title="About you"
      completed={completed}
      onBack={onBack}
      intro="A few questions, so the pockets we suggest are the ones you actually need. Nothing here is sent anywhere."
      action={{ label: 'See my pockets', onPress: onContinue, disabled: !complete }}
      actionNote={
        complete ? null : (
          <Text variant="meta" color={theme.color.subLine}>
            {answered} of {QUESTIONNAIRE.length} answered
          </Text>
        )
      }
    >
      {QUESTIONNAIRE.map((question) => (
        <View key={question.id} style={{ rowGap: theme.spacing.space2 }}>
          <Text variant="heading">{question.prompt}</Text>
          <View style={{ rowGap: theme.spacing.space2 }}>
            {question.options.map((option) => (
              <ChoiceRow
                key={option.id}
                label={option.label}
                selected={answers[question.id] === option.id}
                onPress={() => onAnswer(question.id, option.id)}
              />
            ))}
          </View>
        </View>
      ))}
    </OnboardingShell>
  );
}
