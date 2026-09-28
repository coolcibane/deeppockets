/**
 * Asking for one welfare service (FR10), from Student support.
 *
 * One step, then the code. The code is made on the phone, hashed, and sent as
 * a hash; the phone keeps the code in its keychain; the student takes it to
 * the office. It is the one figure on the screen once it exists, so it is
 * drawn at `display`. A request that did not reach the server keeps nothing,
 * and says so.
 */

import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import { newWelfareCode, submitWelfareRequest } from '@/lib/welfare';
import { holdRequest } from '@/lib/welfareCodes';
import { Button, DockedBarSurface, InlineAlert, ScreenShell, Text, useTheme } from '@/theme';

type Phase =
  | { status: 'asking' }
  | { status: 'sending' }
  | { status: 'failed'; message: string }
  | { status: 'done'; code: string };

export default function SupportRequestScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/support');
  const { session } = useAuth();
  const userId = session?.user.id;
  const { serviceId, name, contact } = useLocalSearchParams<{ serviceId?: string; name?: string; contact?: string }>();
  const [phase, setPhase] = useState<Phase>({ status: 'asking' });
  const [copied, setCopied] = useState(false);

  const ask = async () => {
    if (phase.status === 'sending' || serviceId === undefined || userId === undefined) return;
    setPhase({ status: 'sending' });
    const code = newWelfareCode();
    const answer = await submitWelfareRequest(serviceId, code);
    if (!answer.ok) {
      setPhase({
        status: 'failed',
        message: answer.offline
          ? 'There was no signal, so nothing was sent and no code was made. Try again with signal.'
          : `Nothing was sent — ${answer.message}`,
      });
      return;
    }
    await holdRequest(userId, {
      code,
      serviceId,
      serviceName: name ?? 'Support',
      createdAt: answer.createdAt,
    });
    setPhase({ status: 'done', code });
  };

  const title = name ?? 'Student support';

  if (phase.status === 'done') {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell
          title={title}
          onBack={() => router.back()}
          docked={
            <DockedBarSurface style={{ rowGap: theme.spacing.space2, paddingVertical: theme.spacing.space3 }}>
              <Button
                tier="secondary"
                label={copied ? 'Copied' : 'Copy code'}
                onPress={async () => {
                  await Clipboard.setStringAsync(phase.code);
                  setCopied(true);
                }}
              />
              <Button label="Done" onPress={() => router.back()} />
            </DockedBarSurface>
          }
        >
          <Text variant="label">Your code</Text>
          <Text variant="display">{phase.code}</Text>
          <Text variant="meta" color={theme.color.subLine}>
            {`Take this code to Student Services${contact !== undefined && contact !== '' ? ` — ${contact}` : ''}. Staff find your request with it and update it by hand; you can check where it has got to under Student support.`}
          </Text>
          <Text variant="meta" color={theme.color.inkMute}>
            The code is kept on this phone only. Nothing on the server says whose it is, so if this
            phone is cleared or lost, so is the code.
          </Text>
        </ScreenShell>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell
        title={title}
        onBack={goBack}
        docked={
          <DockedBarSurface style={{ paddingVertical: theme.spacing.space3 }}>
            <Button
              label="Ask for this"
              loadingLabel={phase.status === 'sending' ? 'Asking…' : undefined}
              onPress={() => void ask()}
            />
          </DockedBarSurface>
        }
      >
        <View style={{ rowGap: theme.spacing.space3 }}>
          <Text variant="body">
            {`You will get a code to take to Student Services${contact !== undefined && contact !== '' ? ` (${contact})` : ''}. Staff update the request by hand, and you can check it under Student support.`}
          </Text>
          <Text variant="meta" color={theme.color.inkMute}>
            Nothing about this request is linked to your name or your account, and nobody else using
            the app can see it.
          </Text>
          {phase.status === 'failed' ? (
            <InlineAlert flavour="critical" title="Not sent" message={phase.message} />
          ) : null}
        </View>
      </ScreenShell>
    </SafeAreaView>
  );
}
