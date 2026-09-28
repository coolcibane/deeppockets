/**
 * Step 1 — Welcome.
 *
 * Says what the next four minutes are for, and takes the one thing every other
 * screen needs: a name. `app_user.display_name` is `NOT NULL` with a 1–60
 * check, and deriving it from the sign-in email would put `s221045678` at the
 * top of a screen a student looks at every day.
 *
 * Pre-filled from the account so that most students only have to read it.
 */

import { TextField, Text, useTheme } from '@/theme';
import { OnboardingShell } from './OnboardingShell';

/** `app_user_display_name_length`, restated so the field can refuse early. */
const MAX_NAME = 60;

export interface WelcomeStepProps {
  completed: number;
  onBack?: () => void;
  name: string;
  onNameChange: (name: string) => void;
  onContinue: () => void;
}

export function WelcomeStep({
  completed,
  onBack,
  name,
  onNameChange,
  onContinue,
}: WelcomeStepProps) {
  const theme = useTheme();
  const trimmed = name.trim();
  const tooLong = trimmed.length > MAX_NAME;

  return (
    <OnboardingShell
      title="Welcome"
      completed={completed}
      onBack={onBack}
      intro="Deep Pockets splits your allowance into pockets, so you can see what is left for food before you spend it on something else. Four short steps."
      action={{
        label: 'Get started',
        onPress: onContinue,
        disabled: trimmed.length === 0 || tooLong,
      }}
    >
      <TextField
        label="What should we call you?"
        value={name}
        onChangeText={onNameChange}
        placeholder="Your name"
        helper="This is what you will see at the top of your screens."
        error={tooLong ? `That is longer than ${MAX_NAME} characters.` : undefined}
      />

      <Text variant="meta" color={theme.color.subLine}>
        Your pockets and spending are kept on this phone and backed up to your
        account, so they can come back on another phone. Your PIN stays on this
        phone and is never sent anywhere.
      </Text>
    </OnboardingShell>
  );
}
