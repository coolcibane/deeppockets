/**
 * Editing a pocket — its name and look, what it does at close, whether it is
 * essential, and retiring it.
 *
 * The name and look are §7.14's picker, the same one onboarding's step 3 uses,
 * with the same "name refused" state: checked here, against every pocket the
 * student has, retired ones included, because the column is unique across all
 * of them and a clash would otherwise fail the write rather than the field.
 * The picker's own button saves those three together, since a name typed
 * halfway is not a name.
 *
 * The rollover policy and the essential flag save as they are set, like any
 * other switch: each is one decision with nothing to type.
 *
 * # Retiring
 *
 * Quiet, in critical ink, last and lowest (§7.3) — the treatment for the
 * action that takes something away, even one that can be undone. The pocket
 * keeps this month's row and money; at close what is left is swept to savings
 * rather than carried, and next month has no pocket for it. BR-09's floor of
 * three is the data layer's to enforce and this screen's to explain.
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { monthOf } from '@/components/period-close';
import { ControlRow, POLICY_SEGMENTS, Section, policySentence } from '@/components/profile';
import {
  PocketCountRefused,
  archiveTemplate,
  restoreTemplate,
  updateTemplate,
  type TemplateChanges,
} from '@/db/budget';
import { useDatabase } from '@/db/DatabaseProvider';
import { goalsFor } from '@/db/goals';
import { allTemplatesFor, currentAllowanceFor } from '@/db/pockets';
import type { RolloverPolicy } from '@/domain/models/enums';
import { pocketNameRefusalMessage, refusePocketName } from '@/domain/models/pocketTemplate';
import { MINIMUM_POCKETS } from '@/domain/rules/allocation';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  Button,
  NothingState,
  PocketPicker,
  ScreenShell,
  SegmentedControl,
  Switch,
  Text,
  pocketIconName,
  useTheme,
  type PocketIconName,
} from '@/theme';

export default function PocketEditScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const goBack = useGoBack('/pockets');
  const userId = session?.user.id;
  const { templateId, name: passedName } = useLocalSearchParams<{
    templateId: string;
    name?: string;
  }>();

  const [version, setVersion] = useState(0);
  const read = useMemo(() => {
    if (userId === undefined) return null;
    const all = allTemplatesFor(database, userId);
    const entry = all.find((t) => t.pocket.templateId === templateId) ?? null;
    if (entry === null) return null;
    return {
      entry,
      otherNames: all.filter((t) => t !== entry).map((t) => t.pocket.name),
      activeCount: all.filter((t) => t.isActive).length,
      sweepGoal: goalsFor(database, userId).find((g) => g.isDefaultSweep) ?? null,
      month: currentAllowanceFor(database, userId, new Date()),
    };
    // `version` re-reads after each save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [database, userId, templateId, version]);

  const [name, setName] = useState(read?.entry.pocket.name ?? '');
  const [hue, setHue] = useState<number | undefined>(read?.entry.pocket.colourIndex);
  const [icon, setIcon] = useState<PocketIconName | undefined>(
    read === null ? undefined : pocketIconName(read.entry.pocket.iconKey)
  );
  const [note, setNote] = useState<string | null>(null);

  if (read === null || userId === undefined) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title={passedName ?? 'Pocket'} onBack={goBack}>
          <NothingState
            variant="empty"
            icon="piggy-bank"
            title="This pocket is not here"
            message="It may have been removed when the data on this phone was cleared."
            action={{ label: 'Go back', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  const { pocket, isActive } = read.entry;
  const refusal = refusePocketName(name, read.otherNames);

  const change = (changes: TemplateChanges, saved: string) => {
    try {
      updateTemplate(database, { userId, templateId: pocket.templateId, changes });
      setNote(saved);
      setVersion((v) => v + 1);
    } catch (error) {
      setNote(`Nothing was changed — ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const toggleRetired = () => {
    try {
      if (isActive) archiveTemplate(database, { userId, templateId: pocket.templateId });
      else restoreTemplate(database, { userId, templateId: pocket.templateId });
      setNote(null);
      setVersion((v) => v + 1);
    } catch (error) {
      setNote(
        error instanceof PocketCountRefused
          ? error.message
          : `Nothing was changed — ${error instanceof Error ? error.message : String(error)}`
      );
    }
  };

  const month = read.month === null ? 'this month' : monthOf(read.month.period);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={pocket.name} onBack={goBack}>
        <PocketPicker
          name={name}
          onNameChange={(next) => {
            setName(next);
            setNote(null);
          }}
          hue={hue}
          onHueChange={setHue}
          icon={icon}
          onIconChange={setIcon}
          nameError={refusal === null ? undefined : pocketNameRefusalMessage(refusal)}
          submitLabel="Save name and look"
          onSubmit={() => {
            if (refusal !== null || hue === undefined || icon === undefined) return;
            change({ name, colourIndex: hue, iconKey: icon }, 'Saved.');
          }}
        />

        <Section title="At the end of the month">
          <ControlRow>
            <SegmentedControl<RolloverPolicy>
              segments={POLICY_SEGMENTS}
              value={pocket.rolloverPolicy}
              onChange={(policy) => change({ rolloverPolicy: policy }, 'Saved.')}
            />
            <Text variant="meta" color={theme.color.subLine}>
              {policySentence(pocket.rolloverPolicy, read.sweepGoal)}
            </Text>
          </ControlRow>
        </Section>

        <Section title="Protection">
          <ControlRow>
            <Switch
              value={pocket.isEssential}
              onValueChange={(on) => change({ isEssential: on }, 'Saved.')}
              label="Essential"
              // §7.15: the off state carries its consequence.
              subLine={
                pocket.isEssential
                  ? 'On — once under a tenth is left, spending from it takes two steps.'
                  : 'Off — it can be spent to nothing without a second step.'
              }
            />
          </ControlRow>
        </Section>

        {note !== null ? (
          <Text variant="meta" color={theme.color.subLine}>
            {note}
          </Text>
        ) : null}

        <View style={{ rowGap: theme.spacing.space1 }}>
          <Text variant="meta" color={theme.color.subLine}>
            {isActive
              ? `Retiring keeps it on Home until ${month} closes. Whatever is left then goes to savings, and next month has no pocket for it.`
              : 'Retired. It gets a pocket again from the next month that opens.'}
          </Text>
          <Button
            label={isActive ? `Retire ${pocket.name}` : `Bring ${pocket.name} back`}
            tier="quiet"
            critical={isActive}
            disabled={isActive && read.activeCount <= MINIMUM_POCKETS}
            onPress={toggleRetired}
          />
          {isActive && read.activeCount <= MINIMUM_POCKETS ? (
            <Text variant="meta" color={theme.color.subLine}>
              {`You need at least ${MINIMUM_POCKETS} pockets, so this one cannot be retired yet.`}
            </Text>
          ) : null}
        </View>
      </ScreenShell>
    </SafeAreaView>
  );
}
