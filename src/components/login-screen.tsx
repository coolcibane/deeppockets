/**
 * Sign in.
 *
 * Real authentication against Supabase. What is worth getting right is the
 * behaviour: the error message, not losing what someone typed, and not
 * costing anyone a tap.
 *
 * # Why the button is never gated on the fields being full
 *
 * It used to be `disabled={!filledIn}`, and a disabled button in this system
 * shakes rather than fires (§6.2 behaviour 1) — so a tap that arrives while
 * the fields are not yet full is a tap spent on an animation.
 *
 * That race is real on Android. The platform's password manager fills the
 * native inputs itself, and a controlled `TextInput` only learns about it when
 * the change event lands; a student who taps Sign in on the same beat as the
 * autofill has typed nothing wrong and still gets nothing. So the button
 * always fires, and the screen refuses the submit itself — same shake, same
 * §7.3 rule that the button never changes colour, but now the refusal is the
 * screen's decision rather than an accident of timing, and it says which field
 * is missing instead of nothing at all.
 *
 * There is no biometric anywhere in this file, and none anywhere in the
 * sign-in path: `LocalAuthentication.authenticateAsync` is never called, and
 * `secureSessionStorage` writes without `requireAuthentication`. A biometric
 * prompt seen around sign-in belongs to the platform's password manager, which
 * is unlocking a saved credential — it completes a *fill*, not an
 * authentication, and there is no result for this screen to hook.
 */

import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { markFirstScreen } from '@/lib/startupTiming';
import { Button, Text, TextField, useTheme } from '@/theme';

export function LoginScreen() {
  const theme = useTheme();
  const { signIn } = useAuth();

  // A launch that lands here signed out: its first usable screen.
  useEffect(() => markFirstScreen('login'), []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const filledIn = email.trim() !== '' && password !== '';

  async function onSubmit() {
    if (isSubmitting) return;
    if (!filledIn) {
      // The screen's own refusal, rather than a button that was not listening.
      setError(
        email.trim() === '' ? 'Enter your email address.' : 'Enter your password.'
      );
      setShakeKey((key) => key + 1);
      return;
    }
    setIsSubmitting(true);
    setError(null);

    const { error: message } = await signIn(email, password);

    // On success this component unmounts, because the root layout swaps it for
    // the app. Setting state afterwards would warn, so only the failure path
    // touches it.
    if (message !== null) {
      setError(message);
      setIsSubmitting(false);
      // A rejected submit shakes the button; it never changes colour (§7.3).
      setShakeKey((key) => key + 1);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.color.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SafeAreaView
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingHorizontal: theme.spacing.space4,
            rowGap: theme.spacing.space6,
          }}
        >
          <View>
            <Text variant="title">Deep Pockets</Text>
            <Text variant="meta" color={theme.color.inkMute}>
              Sign in to continue.
            </Text>
          </View>

          <View style={{ rowGap: theme.spacing.space4 }}>
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              disabled={isSubmitting}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              inputMode="email"
              textContentType="username"
              returnKeyType="next"
            />
            {/* The message sits in the field's always-reserved helper line, so a failed sign-in moves nothing. */}
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              error={error ?? undefined}
              disabled={isSubmitting}
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              secureTextEntry
              returnKeyType="go"
              onSubmitEditing={onSubmit}
            />
          </View>

          <Button
            size="lg"
            label="Sign in"
            loadingLabel={isSubmitting ? 'Signing in…' : undefined}
            shakeKey={shakeKey}
            onPress={onSubmit}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}
