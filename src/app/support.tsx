/**
 * Student support (FR10) — confidential help from DUT Student Services: the
 * campus food garden, an emergency meal voucher, and peer tutoring.
 *
 * Reached from Profile, never from the tab bar, and worded neutrally there
 * ("Student support"), so nothing on a screen a friend glances at says food
 * insecurity (BR-03). Nothing here notifies anyone, reaches Home, the sync
 * pill or Settings, or is stored in the database: each request is known by a
 * code the phone keeps in its keychain, and the server's table has no user
 * column at all (supabase/migrations/20260928140000_welfare_unlinked.sql).
 *
 * Honest about what exists. Requests go onto a list and staff update them by
 * hand; the offices' contact details are still placeholders, shown verbatim.
 * The screen says so rather than implying a live integration.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InfoRow, Section } from '@/components/profile';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  STATUS_WORD,
  welfareServices,
  welfareStatus,
  type Failure,
  type RequestStatus,
  type WelfareService,
} from '@/lib/welfare';
import { heldRequests, type HeldRequest } from '@/lib/welfareCodes';
import { Button, InlineAlert, NothingState, ScreenShell, SkeletonRow, Text, useTheme } from '@/theme';

type Services = { status: 'loading' } | { status: 'failed'; failure: Failure } | { status: 'ready'; services: WelfareService[] };

export default function SupportScreen() {
  const theme = useTheme();
  const goBack = useGoBack('/profile');
  const { session } = useAuth();
  const userId = session?.user.id;

  const [services, setServices] = useState<Services>({ status: 'loading' });
  const [held, setHeld] = useState<HeldRequest[]>([]);
  const [statuses, setStatuses] = useState<Record<string, RequestStatus | null | 'checking' | 'unknown'>>({});

  // On every visit: the list of services, and where each of the student's
  // requests has got to. Both need signal; neither is kept.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void welfareServices().then((answer) => {
        if (!active) return;
        setServices(answer.ok ? { status: 'ready', services: answer.services } : { status: 'failed', failure: answer });
      });
      if (userId !== undefined) {
        void heldRequests(userId).then((requests) => {
          if (!active) return;
          setHeld(requests);
          setStatuses(Object.fromEntries(requests.map((r) => [r.code, 'checking' as const])));
          for (const request of requests) {
            void welfareStatus(request.code).then((answer) => {
              if (active) setStatuses((current) => ({ ...current, [request.code]: answer.ok ? answer.status : 'unknown' }));
            });
          }
        });
      }
      return () => {
        active = false;
      };
    }, [userId])
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Student support" onBack={goBack}>
        <Text variant="meta" color={theme.color.inkMute}>
          Confidential help from DUT Student Services. Asking gives you a code. Nothing links the
          request to your name or your account, and nothing about it shows anywhere else in the app.
        </Text>

        <InlineAlert
          flavour="informational"
          title="Handled by hand for now"
          message="Requests go onto a list Student Services checks, and staff update them by hand. The offices' contact details are still being confirmed, so nothing is sent to them automatically: take your code to them."
        />

        {services.status === 'loading' ? <SkeletonRow loaded={false}><View /></SkeletonRow> : null}

        {services.status === 'failed' ? (
          <NothingState
            variant="error"
            icon="wifi-off"
            title={services.failure.offline ? 'Student support needs signal' : 'Student support could not be reached'}
            message={
              services.failure.offline
                ? 'The list of services and every request are on the server. Nothing is kept on this phone but your codes.'
                : services.failure.message
            }
            action={{ label: 'Go back', onPress: goBack }}
          />
        ) : null}

        {services.status === 'ready'
          ? services.services.map((service) => (
              <View key={service.serviceId} style={{ rowGap: theme.spacing.space2 }}>
                <Text variant="body" weight={600}>
                  {service.name}
                </Text>
                {service.description !== null ? (
                  <Text variant="meta" color={theme.color.subLine}>
                    {service.description}
                  </Text>
                ) : null}
                {service.contactInfo !== null ? (
                  <Text variant="meta" color={theme.color.inkMute}>
                    {`Contact: ${service.contactInfo}`}
                  </Text>
                ) : null}
                <Button
                  tier="secondary"
                  label="Ask for this"
                  onPress={() =>
                    router.push({
                      pathname: '/support-request',
                      params: {
                        serviceId: service.serviceId,
                        name: service.name,
                        contact: service.contactInfo ?? '',
                      },
                    })
                  }
                />
              </View>
            ))
          : null}

        {held.length > 0 ? (
          <Section title="Your requests">
            {held.map((request) => {
              const status = statuses[request.code];
              return (
                <InfoRow
                  key={request.code}
                  label={`${request.serviceName} · ${request.code}`}
                  value={
                    status === undefined || status === 'checking'
                      ? 'Checking…'
                      : status === 'unknown'
                        ? 'No signal'
                        : status === null
                          ? 'Not found'
                          : STATUS_WORD[status.status]
                  }
                />
              );
            })}
          </Section>
        ) : null}
      </ScreenShell>
    </SafeAreaView>
  );
}
