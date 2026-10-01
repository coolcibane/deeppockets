/**
 * Profile — the student and their month's settings, and the way to the rest.
 *
 * Three groups, in the order a student reaches for them: the money (allowance,
 * payday, last month), the pockets and goals that divide and receive it, and
 * *More* — Student support, then a row for each of three pages the quieter
 * rows are collapsed into: This phone, Privacy and data, About (§7.21,
 * `components/profile/profileMenu.ts`). Every destination is pushed, so back
 * returns here.
 *
 * # Nothing opens a sheet
 *
 * Editing the name is inline, under its card, like Shop's cap: §7.7's scrim is
 * drawn inside the screen, and on a tab the bar is its sibling — a sheet here
 * would dim the content and leave the tab bar lit and tappable behind it.
 *
 * # Re-read on focus
 *
 * Every figure here is changed by a screen pushed from here, so coming back is
 * exactly when they are stale. Reads are synchronous (the driver is), so the
 * re-read is a render, not a loading state.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ControlRow, InfoRow, PROFILE_MORE, Section, paydayLine } from '@/components/profile';
import { useDatabase } from '@/db/DatabaseProvider';
import { goalViewsFor } from '@/db/goals';
import { latestClosedAllowanceId } from '@/db/periodClose';
import { allTemplatesFor, currentAllowanceFor } from '@/db/pockets';
import { studentFor, updateDisplayName } from '@/db/student';
import { useAuth } from '@/lib/auth';
import { avatarUri, chooseAvatar, removeAvatar } from '@/lib/avatar';
import {
  Avatar,
  Button,
  Press,
  ScreenShell,
  SettingRow,
  Text,
  TextField,
  formatMoney,
  useTheme,
} from '@/theme';

export default function ProfileScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [version, setVersion] = useState(0);
  useFocusEffect(useCallback(() => setVersion((v) => v + 1), []));

  const data = useMemo(() => {
    if (userId === undefined) return null;
    const templates = allTemplatesFor(database, userId);
    return {
      student: studentFor(database, userId),
      allowance: currentAllowanceFor(database, userId, new Date()),
      activeCount: templates.filter((t) => t.isActive).length,
      retiredCount: templates.filter((t) => !t.isActive).length,
      goalCount: goalViewsFor(database, userId).length,
      lastClosed: latestClosedAllowanceId(database, userId),
      avatar: avatarUri(userId),
    };
    // `version` is the re-read on focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [database, userId, version]);

  if (data === null || userId === undefined) return null;
  const reread = () => setVersion((v) => v + 1);
  const lastClosed = data.lastClosed;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Profile">
        <Identity
          userId={userId}
          email={session?.user.email ?? null}
          displayName={data.student?.displayName ?? ''}
          avatar={data.avatar}
          onChanged={reread}
        />

        <Section title="Your money">
          <SettingRow
            label="Allowance"
            value={data.allowance === null ? 'Not set' : formatMoney(data.allowance.amount.cents)}
            onPress={() => router.push('/allowance')}
          />
          <InfoRow label="Payday" value={paydayLine(new Date())} />
          {lastClosed !== null ? (
            <SettingRow
              label="Last month"
              value="What carried over"
              onPress={() =>
                router.push({
                  pathname: '/period-close/[allowanceId]',
                  params: { allowanceId: lastClosed },
                })
              }
            />
          ) : null}
        </Section>

        <Section title="Pockets and goals">
          <SettingRow
            label="Pockets"
            value={
              data.retiredCount === 0
                ? `${data.activeCount} in use`
                : `${data.activeCount} in use · ${data.retiredCount} retired`
            }
            onPress={() => router.push('/pockets')}
          />
          <SettingRow
            label="Savings goals"
            value={
              data.goalCount === 0
                ? 'None yet'
                : `${data.goalCount} ${data.goalCount === 1 ? 'goal' : 'goals'}`
            }
            onPress={() => router.push('/goals')}
          />
        </Section>

        {/* Student support first (FR10, NFR1), then the three pages. */}
        <Section title="More">
          {PROFILE_MORE.map((link) => (
            <SettingRow
              key={link.href}
              label={link.label}
              value={link.value}
              onPress={() => router.push(link.href)}
            />
          ))}
        </Section>
      </ScreenShell>
    </SafeAreaView>
  );
}

/**
 * The student: their photo, their name, the account they signed in with.
 *
 * The photo is §7.19's avatar, tapped to choose one; it never leaves the phone
 * (`lib/avatar.ts`). The name edits inline, under the card.
 */
function Identity({
  userId,
  email,
  displayName,
  avatar,
  onChanged,
}: {
  userId: string;
  email: string | null;
  displayName: string;
  avatar: string | null;
  onChanged: () => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const [note, setNote] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const pick = async () => {
    setNote(null);
    try {
      const result = await chooseAvatar(userId);
      if (result === 'denied') {
        setNote(
          'Deep Pockets was not allowed to see your photos. You can allow it in your phone’s settings.'
        );
      }
      onChanged();
    } catch (error) {
      setNote(`Your photo was not changed — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const save = () => {
    try {
      updateDisplayName(database, { userId, displayName: draft });
      setEditing(false);
      setNameError(undefined);
      onChanged();
    } catch (error) {
      setNameError(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <ControlRow>
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space3 }}>
          <Press
            accessibilityRole="button"
            accessibilityLabel={avatar === null ? 'Add a photo' : 'Change your photo'}
            onPress={() => void pick()}
          >
            <Avatar source={avatar === null ? undefined : { uri: avatar }} accessibilityLabel={displayName} />
          </Press>
          <View style={{ flex: 1 }}>
            <Text weight={600} numberOfLines={1}>
              {displayName}
            </Text>
            {email !== null ? (
              <Text variant="meta" color={theme.color.subLine} numberOfLines={1}>
                {email}
              </Text>
            ) : null}
          </View>
        </View>
      </ControlRow>

      {editing ? (
        <View style={{ rowGap: theme.spacing.space2 }}>
          <TextField
            label="Your name"
            value={draft}
            onChangeText={(text) => {
              setDraft(text);
              setNameError(undefined);
            }}
            helper="Shown on your own screens only."
            error={nameError}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space2 }}>
            <View style={{ flex: 1 }}>
              <Button label="Save name" disabled={draft.trim().length === 0} onPress={save} />
            </View>
            <Button
              label="Cancel"
              tier="quiet"
              onPress={() => {
                setEditing(false);
                setDraft(displayName);
                setNameError(undefined);
              }}
            />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', columnGap: theme.spacing.space2 }}>
          <Button
            label="Change name"
            tier="quiet"
            onPress={() => {
              setDraft(displayName);
              setEditing(true);
            }}
          />
          {avatar !== null ? (
            <Button
              label="Remove photo"
              tier="quiet"
              onPress={() => {
                removeAvatar(userId);
                onChanged();
              }}
            />
          ) : null}
        </View>
      )}

      {note !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}
