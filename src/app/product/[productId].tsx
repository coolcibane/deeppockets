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
 * # History
 *
 * The catalogue keeps one current price per shop and nothing superseded, so
 * there is no history, and the screen says that in a sentence rather than
 * drawing an empty chart. `productDetailFor` reads superseded prices anyway,
 * and they appear here as statement rows the day a catalogue ships some.
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { productDetailView } from '@/components/shop';
import { productDetailFor } from '@/db/catalogue';
import { useDatabase } from '@/db/DatabaseProvider';
import { useGoBack } from '@/lib/navigation';
import { Money, NothingState, ScreenShell, StatementList, Text, useTheme } from '@/theme';

export default function ProductDetailScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const goBack = useGoBack('/shop');
  const { productId, name } = useLocalSearchParams<{ productId: string; name?: string }>();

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

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={detail.name} onBack={goBack}>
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
            <StatementList entries={shown.shops} />
            <Text variant="meta" color={theme.color.subLine}>
              {shown.originNote}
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
