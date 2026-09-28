/**
 * Pockets — every pocket the student has, as configuration.
 *
 * Active first, then retired. A row carries the §7.14 disc and what the pocket
 * does at close, not its figures: its month is on Home and on its own detail,
 * and a second meter here would be a second place its health is drawn.
 *
 * Retired pockets are listed rather than hidden, because bringing one back
 * starts from seeing it.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Section, TemplateRow, templateSubLine } from '@/components/profile';
import { useDatabase } from '@/db/DatabaseProvider';
import { allTemplatesFor, type TemplateEntry } from '@/db/pockets';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import { ScreenShell, Text, useTheme } from '@/theme';

export default function PocketsScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const goBack = useGoBack('/profile');
  const userId = session?.user.id;

  const [version, setVersion] = useState(0);
  useFocusEffect(useCallback(() => setVersion((v) => v + 1), []));

  const templates = useMemo(
    () => (userId === undefined ? [] : allTemplatesFor(database, userId)),
    // `version` is the re-read on focus, after an edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [database, userId, version]
  );
  const active = templates.filter((entry) => entry.isActive);
  const retired = templates.filter((entry) => !entry.isActive);

  const row = (entry: TemplateEntry) => (
    <TemplateRow
      key={entry.pocket.templateId}
      pocket={entry.pocket}
      retired={!entry.isActive}
      value={templateSubLine({
        policy: entry.pocket.rolloverPolicy,
        isEssential: entry.pocket.isEssential,
        retired: !entry.isActive,
      })}
      onPress={() =>
        router.push({
          pathname: '/pocket-edit/[templateId]',
          params: { templateId: entry.pocket.templateId, name: entry.pocket.name },
        })
      }
    />
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Pockets" onBack={goBack}>
        <Text variant="meta" color={theme.color.inkMute}>
          A change to a pocket’s name or look shows everywhere at once, this month included. How
          much each one gets is set on Allocate.
        </Text>
        <Section title={`In use · ${active.length}`}>{active.map(row)}</Section>
        {retired.length > 0 ? (
          <Section title={`Retired · ${retired.length}`}>{retired.map(row)}</Section>
        ) : null}
      </ScreenShell>
    </SafeAreaView>
  );
}
