/**
 * One list: what is on it, what is in the trolley, and whether its pocket can
 * cover it.
 *
 * # Against the pocket
 *
 * The pocket it runs against is drawn first, as its own §7.2 row with its
 * meter — the one place on this screen a health state is drawn, and it is the
 * pocket's, not the list's. The list's own figure is §7.19's docked total bar:
 * the total of every line, checked or not (a checked line is in the trolley
 * and still counts, §7.16), labelled with what the pocket has left, and over
 * budget it adds the `critical` "Over by" line and the hatched meter while the
 * figure stays ink. That is the whole over-budget state; nothing else changes
 * colour.
 *
 * # Closing the loop
 *
 * The bar's action logs what is in the trolley: it opens Log spend with the
 * amount, the pocket and the list's name already in it, and Log spend writes
 * the spend and marks this list logged in one transaction (`markListLoggedIn`).
 * Back from it, this screen reads the list again and shows it done. A done
 * list is a record — its lines cannot be ticked — and "Shop this list again"
 * puts every line back out of the trolley for next time.
 *
 * # Editing a line
 *
 * Tick the circle to put it in the trolley; tap the row to change it. The
 * form opens in place of the row, inline, for the reason Profile's name does:
 * a sheet here would be covered by the keyboard its fields bring up.
 */

import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ItemForm,
  ListItemRow,
  dockedLabel,
  logLabel,
  loggedLine,
  standingOf,
  type ItemDraft,
} from '@/components/lists';
import { monthOf } from '@/components/period-close';
import { useDatabase } from '@/db/DatabaseProvider';
import {
  ListRefused,
  addItem,
  deleteList,
  listDetailFor,
  removeItem,
  setItemChecked,
  shopListAgain,
  updateItem,
  type ListDetail,
} from '@/db/lists';
import { currentAllowanceFor } from '@/db/pockets';
import { Money } from '@/domain/money';
import { calculatePocket } from '@/domain/rules/pocketCalculations';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  Button,
  DockedBarSurface,
  DockedTotalBar,
  InlineAlert,
  NothingState,
  PocketRow,
  ScreenShell,
  Text,
  formatMoney,
  layout,
  useTheme,
} from '@/theme';

export default function ListDetailScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const goBack = useGoBack('/lists');
  const { listId, name } = useLocalSearchParams<{ listId: string; name?: string }>();

  const [version, setVersion] = useState(0);
  const reread = useCallback(() => setVersion((v) => v + 1), []);
  // Back from Log spend is exactly when this list has changed underneath.
  useFocusEffect(reread);

  const detail = useMemo(
    () => (userId === undefined || listId === undefined ? null : listDetailFor(database, userId, listId)),
    // `version` is the re-read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [database, userId, listId, version]
  );

  if (detail === null || userId === undefined) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title={name ?? 'List'} onBack={goBack}>
          <NothingState
            variant="empty"
            icon="inbox"
            title="This list is not here"
            message="It may have been deleted, or cleared with the data on this phone."
            action={{ label: 'Back to Lists', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <List detail={detail} userId={userId} onChanged={reread} onBack={goBack} />
    </SafeAreaView>
  );
}

function List({
  detail,
  userId,
  onChanged,
  onBack,
}: {
  detail: ListDetail;
  userId: string;
  onChanged: () => void;
  onBack: () => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const standing = standingOf(detail);
  const done = detail.loggedAt !== null;
  const { totals } = detail;

  const write = (action: () => void) => {
    try {
      action();
      setFailure(null);
      setEditing(null);
      onChanged();
    } catch (error) {
      setFailure(
        error instanceof ListRefused
          ? error.message
          : `Nothing was changed — ${error instanceof Error ? error.message : String(error)}`
      );
    }
  };

  const save = (itemId: string | 'new', draft: ItemDraft) =>
    write(() => {
      const price = draft.priceCents > 0 ? new Money(draft.priceCents) : null;
      if (itemId === 'new') {
        addItem(database, { userId, listId: detail.listId, name: draft.name, quantity: draft.quantity, price });
      } else {
        updateItem(database, { userId, itemId, name: draft.name, quantity: draft.quantity, price });
      }
    });

  const log = () => {
    if (standing.kind !== 'pocket') return;
    router.push({
      pathname: '/log-spend',
      params: {
        templateId: detail.pocket.templateId,
        ...(totals.checkedTotal.isPositive ? { amountCents: String(totals.checkedTotal.cents) } : {}),
        description: detail.name,
        listId: detail.listId,
      },
    });
  };

  const docked = done ? (
    <DockedBarSurface style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}>
      <Button
        label="Shop this list again"
        size="lg"
        onPress={() => write(() => shopListAgain(database, { userId, listId: detail.listId }))}
      />
    </DockedBarSurface>
  ) : (
    <DockedTotalBar
      label={dockedLabel(detail, standing)}
      totalCents={totals.total.cents}
      overByCents={standing.kind === 'pocket' ? standing.against.overBy.cents : 0}
      empty={totals.lineCount === 0}
      action={
        <Button
          label={logLabel(totals, detail.pocket.name)}
          disabled={totals.checkedCount === 0 || standing.kind !== 'pocket'}
          onPress={log}
        />
      }
    />
  );

  return (
    <ScreenShell title={detail.name} onBack={onBack} docked={docked}>
      {done ? (
        <InlineAlert
          flavour="informational"
          title="Logged"
          message={loggedLine(detail.pocket.name, detail.loggedAmount, detail.loggedAt!)}
        />
      ) : null}

      <PocketStanding detail={detail} onChooseAnother={() => router.push({ pathname: '/list-edit', params: { listId: detail.listId } })} />

      <Text variant="label">
        {totals.unpricedCount > 0
          ? `Items · ${totals.lineCount} · ${totals.unpricedCount} without a price, not in the total`
          : `Items · ${totals.lineCount}`}
      </Text>

      {totals.lineCount === 0 && editing !== 'new' ? (
        <NothingState
          variant="empty"
          icon="plus"
          title="Nothing on it yet"
          message="Add what you are going to buy, or find it in Shop and add it from there — Shop brings the price with it."
          action={{ label: 'Add an item', onPress: () => setEditing('new') }}
        />
      ) : null}

      {detail.items.map((item) =>
        editing === item.itemId ? (
          <ItemForm
            key={item.itemId}
            initial={{ name: item.name, quantity: item.quantity, priceCents: item.price?.cents ?? 0 }}
            onSave={(draft) => save(item.itemId, draft)}
            onCancel={() => setEditing(null)}
            onRemove={() => write(() => removeItem(database, { userId, itemId: item.itemId }))}
            failure={failure}
          />
        ) : (
          <ListItemRow
            key={item.itemId}
            item={item}
            onToggle={
              done
                ? undefined
                : (checked) => write(() => setItemChecked(database, { userId, itemId: item.itemId, checked }))
            }
            onPress={done ? undefined : () => setEditing(item.itemId)}
          />
        )
      )}

      {done ? null : editing === 'new' ? (
        <ItemForm onSave={(draft) => save('new', draft)} onCancel={() => setEditing(null)} failure={failure} />
      ) : totals.lineCount > 0 ? (
        <View style={{ rowGap: layout.stackGap }}>
          <Button tier="secondary" label="Add an item" onPress={() => setEditing('new')} />
          <Button tier="quiet" label="Find it in Shop" onPress={() => router.navigate('/shop')} />
        </View>
      ) : null}

      <View style={{ rowGap: theme.spacing.space1 }}>
        <Button
          tier="quiet"
          label="Rename, or run it against another pocket"
          onPress={() => router.push({ pathname: '/list-edit', params: { listId: detail.listId } })}
        />
        {confirmingDelete ? (
          <>
            <Text variant="meta" color={theme.color.subLine}>
              {`Delete ${detail.name} and everything on it? ${done ? 'The spend it became stays.' : ''}`}
            </Text>
            <Button
              tier="quiet"
              critical
              label={`Delete ${detail.name}`}
              onPress={() => {
                deleteList(database, { userId, listId: detail.listId });
                onBack();
              }}
            />
            <Button tier="quiet" label="Keep it" onPress={() => setConfirmingDelete(false)} />
          </>
        ) : (
          <Button tier="quiet" critical label="Delete this list" onPress={() => setConfirmingDelete(true)} />
        )}
      </View>
    </ScreenShell>
  );
}

/**
 * The pocket the list runs against, as its own §7.2 row — or, when there is no
 * pocket this month, why, and the fix.
 */
function PocketStanding({
  detail,
  onChooseAnother,
}: {
  detail: ListDetail;
  onChooseAnother: () => void;
}) {
  const database = useDatabase();
  const { session } = useAuth();
  const pocket = detail.currentPocket;

  if (pocket === null) {
    const allowance =
      session === null ? null : currentAllowanceFor(database, session.user.id, new Date());
    const month = allowance === null ? 'this month' : monthOf(allowance.period);
    return (
      <InlineAlert
        flavour="caution"
        title={
          detail.pocket.isActive
            ? `${detail.pocket.name} has nothing in ${month}`
            : `${detail.pocket.name} is retired`
        }
        message={`There is nothing to run this list's ${formatMoney(detail.totals.total.cents)} against, and nothing to log it from.`}
        action={{ label: 'Choose another pocket', onPress: onChooseAnother }}
      />
    );
  }

  const { remaining, over, unfunded } = calculatePocket(pocket);
  return (
    <PocketRow
      pocket={pocket}
      subLine={unfunded || over ? undefined : `${formatMoney(remaining.cents)} left this month`}
      onPress={() =>
        router.push({
          pathname: '/pocket/[templateId]',
          params: { templateId: pocket.templateId, name: pocket.name },
        })
      }
    />
  );
}
