/**
 * Sign in.
 *
 * Real authentication against Supabase. What is worth getting right is the
 * behaviour: the disabled states, the error message, and not losing what
 * someone typed.
 */

import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { Button, Text, TextField, useTheme } from '@/theme';

export function LoginScreen() {
  const theme = useTheme();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const filledIn = email.trim() !== '' && password !== '';

  async function onSubmit() {
    if (!filledIn || isSubmitting) return;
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
              secureTextEntry
              returnKeyType="go"
              onSubmitEditing={onSubmit}
            />
          </View>

          <Button
            size="lg"
            label="Sign in"
            loadingLabel={isSubmitting ? 'Signing in…' : undefined}
            disabled={!filledIn}
            shakeKey={shakeKey}
            onPress={onSubmit}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}
