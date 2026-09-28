/**
 * Product detail — one thing, at every shop that sells it.
 *
 * Pushed from a Shop result, so back returns to Shop with its search intact.
 * Everything here is the local catalogue: no network, and the same offers,
 * the same distances and the same formatter as the row that was tapped, so
 * the two screens cannot disagree about a price.
 *
 * # What is drawn
 *
 * The best unit price at `figure-sm` — §3.1 names this screen as that step's
 * third use — with its `/kg` qualifier in `meta` `ink-dim`, as the Shop row
 * draws it, and a sentence saying where it is. Then every shop as a §7.2
 * statement row: this is a table of prices read down a column (§1 rule 4).
 * No hero: a hero is a balance over a meter, and a price has no health.
 *
 * No image. Whether product photos ship at all is §9's open question 3, and
 * the catalogue carries none, so the specified placeholder would be a grey
 * square on every product.
 *
 * # Adding it to a list
 *
 * The docked button adds the cheapest shop's price — the one the headline
 * names — by the same rule Shop's Add follows: straight onto the one open
 * list, a new list when there is none, a choice when there are several. A
 * student who wants another shop's price taps that shop's row instead.
 *
 * # History
 *
 * The catalogue keeps one current price per shop and nothing superseded, so
 * there is no history, and the screen says that in a sentence rather than
 * drawing an empty chart. `productDetailFor` reads superseded prices anyway,
 * and they appear here as statement rows the day a catalogue ships some.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { productDetailView } from '@/components/shop';
import { productDetailFor } from '@/db/catalogue';
import { useDatabase } from '@/db/DatabaseProvider';
import { addOfferToList, openListsFor } from '@/db/lists';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import {
  Button,
  DockedBarSurface,
  Money,
  NothingState,
  ScreenShell,
  StatementList,
  Text,
  Toast,
  layout,
  useTheme,
} from '@/theme';

export default function ProductDetailScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const goBack = useGoBack('/shop');
  const { productId, name } = useLocalSearchParams<{ productId: string; name?: string }>();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [added, setAdded] = useState<{ listId: string; name: string; seq: number } | null>(null);

  const add = (priceId: string) => {
    if (userId === undefined) return;
    const open = openListsFor(database, userId);
    if (open.length === 0) {
      router.push({ pathname: '/list-edit', params: { priceId } });
      return;
    }
    if (open.length > 1) {
      router.push({ pathname: '/add-to-list', params: { priceId } });
      return;
    }
    addOfferToList(database, { userId, listId: open[0].listId, priceId });
    setAdded((current) => ({ listId: open[0].listId, name: open[0].name, seq: (current?.seq ?? 0) + 1 }));
  };

  const view = useMemo(() => {
    const detail = productId === undefined ? null : productDetailFor(database, productId);
    return detail === null ? null : { detail, view: productDetailView(detail) };
  }, [database, productId]);

  if (view === null) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <ScreenShell title={name ?? 'Product'} onBack={goBack}>
          <NothingState
            variant="empty"
            icon="search"
            title="This product is not in the catalogue"
            message="The catalogue on this phone may have been updated since the link was made. Searching for it again finds what is there now."
            action={{ label: 'Back to Shop', onPress: goBack }}
          />
        </ScreenShell>
      </SafeAreaView>
    );
  }

  const { detail, view: shown } = view;
  const cheapest = shown.shops[0]?.key ?? null;

  const docked =
    added !== null ? (
      <Toast
        key={added.seq}
        visible
        kind="success"
        message={`On ${added.name}`}
        action={{
          label: 'Open',
          onPress: () =>
            router.push({ pathname: '/list/[listId]', params: { listId: added.listId, name: added.name } }),
        }}
        onExpire={() => setAdded(null)}
      />
    ) : cheapest !== null ? (
      <DockedBarSurface style={{ rowGap: layout.stackGap, paddingVertical: theme.spacing.space3 }}>
        <Button label={`Add to a list at ${shown.shops[0].title}`} size="lg" onPress={() => add(cheapest)} />
      </DockedBarSurface>
    ) : undefined;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={detail.name} onBack={goBack} docked={docked}>
        {shown.headline !== null ? (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Money amountCents={shown.headline.amountCents} step="figureSm" centsTreatment="hero" />
              <Text variant="meta" color={theme.color.inkDim}>
                {shown.headline.unit}
              </Text>
            </View>
            <Text variant="meta" color={theme.color.inkMute}>
              {shown.headline.sentence}
            </Text>
          </View>
        ) : null}

        {shown.subLine !== '' ? (
          <Text variant="meta" color={theme.color.subLine}>
            {shown.subLine}
          </Text>
        ) : null}

        {shown.shops.length === 0 ? (
          <NothingState
            variant="empty"
            icon="search"
            title="No shop has a price for it"
            message="It is in the catalogue, but no shop near campus has been seen selling it."
            action={{ label: 'Back to Shop', onPress: goBack }}
          />
        ) : (
          <View style={{ rowGap: theme.spacing.space2 }}>
            <Text variant="label">{`At each shop · ${shown.shops.length}`}</Text>
            <StatementList entries={shown.shops} onPressEntry={add} />
            <Text variant="meta" color={theme.color.subLine}>
              {`${shown.originNote} Tap a shop to add it to a list at that shop’s price.`}
            </Text>
          </View>
        )}

        <View style={{ rowGap: theme.spacing.space2 }}>
          <Text variant="label">Price history</Text>
          {shown.history.length > 0 ? <StatementList entries={shown.history} /> : null}
          {shown.historyNote !== null ? (
            <Text variant="meta" color={theme.color.subLine}>
              {shown.historyNote}
            </Text>
          ) : null}
        </View>
      </ScreenShell>
    </SafeAreaView>
  );
}
