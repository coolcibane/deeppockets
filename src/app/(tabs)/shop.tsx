/**
 * Shop — what a thing actually costs, per kilogram, near campus.
 *
 * The screen FR-06 was written for, and the only one in the app that leaves
 * the handset. Read-only in this phase: it finds, compares and explains, and
 * there is nothing to tap through to and nothing to add to a list. That is
 * stated on the screen rather than implied by rows that do nothing.
 *
 * # Two paths, one of which must be visible
 *
 * `enrichSearch` asks the Edge Function to widen the query and falls back to
 * the local synonym table when it cannot. Both produce real rows from the real
 * catalogue, ranked by the same rules — so the difference is not "works" and
 * "broken", it is a wider search and a narrower one. §7.11's one alert says
 * which ran and on what words, every time, because a student comparing prices
 * is entitled to know whether the app was at full strength when it answered.
 *
 * # Everything under the search box is local
 *
 * The catalogue is in the bundle (see `db/schema.ts`) and the search, the
 * filters, the ranking and the reasons are all on the device. Res wifi that is
 * not there costs the student some search terms and nothing else.
 */

import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CapSheet,
  SearchField,
  runShopSearch,
  summarise,
  type ShopSearchResult,
} from '@/components/shop';
import { useDatabase } from '@/db/DatabaseProvider';
import { catalogueSize } from '@/db/catalogue';
import { packUnitLabel } from '@/domain/models/enums';
import { enrichSearch } from '@/lib/searchEnrich';
import {
  InlineAlert,
  MAX_SKELETON_ROWS,
  NothingState,
  ScreenShell,
  ShopResultRow,
  SkeletonRow,
  Text,
  layout,
  useTheme,
} from '@/theme';

type Phase =
  | { status: 'idle' }
  | { status: 'searching' }
  | { status: 'done'; result: ShopSearchResult };

export default function ShopScreen() {
  const theme = useTheme();
  const database = useDatabase();

  const [query, setQuery] = useState('');
  const [capCents, setCapCents] = useState<number | undefined>(undefined);
  const [capOpen, setCapOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>({ status: 'idle' });

  /**
   * The sheet closes when the tab does.
   *
   * §7.7's scrim is drawn inside this screen, and on a tab screen the tab bar
   * is a sibling of it — so the bar stays lit and stays tappable while a sheet
   * is open, which no other sheet in the app has had to deal with because
   * every other one is on a pushed route. Dismissing on blur is not the full
   * fix for that, but it is the part that matters: a student who taps Home
   * with the cap sheet open comes back to Shop, not to a sheet they left.
   */
  useFocusEffect(
    useCallback(() => {
      return () => setCapOpen(false);
    }, [])
  );

  const search = useCallback(
    async (text: string, cap: number | undefined) => {
      const trimmed = text.trim();
      if (trimmed === '') return;
      setPhase({ status: 'searching' });

      // The one network call. It cannot throw and it cannot reject — that is
      // `searchEnrich.ts`'s whole contract — so there is no catch here and no
      // failure branch below.
      const enrichment = await enrichSearch({
        query: trimmed,
        budgetCapCents: cap ?? null,
      });

      setPhase({
        status: 'done',
        result: runShopSearch(database, {
          query: trimmed,
          enrichment,
          capCents: cap ?? null,
          limit: layout.shopResultLimit,
        }),
      });
    },
    [database]
  );

  // §7.10's one full-screen state, earned exactly here: with no catalogue
  // there is nothing to lay a card over. It should never fire — the rows
  // arrive in a migration — but a handset whose migrations half-ran is a
  // handset that must say so rather than show an empty search.
  const hasCatalogue = useMemo(() => catalogueSize(database) > 0, [database]);
  if (!hasCatalogue) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
        <NothingState
          variant="fullScreen"
          icon="shopping-basket"
          title="No catalogue on this phone"
          message="Shop compares prices against a catalogue that ships inside the app, and this copy has not finished installing. Reopening the app will finish it."
          action={{ label: 'Try again', onPress: () => setPhase({ status: 'idle' }) }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <CapSheet
        open={capOpen}
        capCents={capCents}
        onDismiss={() => setCapOpen(false)}
        onSet={(cents) => {
          setCapOpen(false);
          setCapCents(cents);
          void search(query, cents);
        }}
        onClear={() => {
          setCapOpen(false);
          setCapCents(undefined);
          void search(query, undefined);
        }}
      >
        <ScreenShell title="Shop">
          <SearchField
            query={query}
            onChangeQuery={setQuery}
            onSubmit={() => void search(query, capCents)}
            capCents={capCents}
            onPressCap={() => setCapOpen(true)}
            helper="Prices are per kilogram or litre, so packs of different sizes compare."
            disabled={phase.status === 'searching'}
          />

          {phase.status === 'searching' ? <Searching /> : null}
          {phase.status === 'done' ? (
            <Results
              result={phase.result}
              onRetry={() => void search(phase.result.query, capCents)}
              onClear={() => {
                setQuery('');
                setPhase({ status: 'idle' });
              }}
            />
          ) : null}
          {phase.status === 'idle' ? (
            <Idle
              onTry={() => {
                setQuery(EXAMPLE_QUERY);
                void search(EXAMPLE_QUERY, capCents);
              }}
            />
          ) : null}
        </ScreenShell>
      </CapSheet>
    </SafeAreaView>
  );
}

/** §7.9 — three rows, never more. "Past that it is a wall, not a promise." */
function Searching() {
  return (
    <>
      {Array.from({ length: MAX_SKELETON_ROWS }, (_, index) => (
        <SkeletonRow key={index} loaded={false}>
          <View style={{ height: 0 }} />
        </SkeletonRow>
      ))}
    </>
  );
}

/**
 * Before the first search.
 *
 * §7.10 wants an empty state to own the area, carry no border and name its
 * next action in the student's own words. The action is the thing the screen
 * is for, phrased as the query it will run.
 */
function Idle({ onTry }: { onTry: () => void }) {
  return (
    <NothingState
      variant="empty"
      icon="search"
      title="What are you buying?"
      message="Type what you call it — mielie meal, amasi, polony. Shop works out what it costs per kilogram at each shop near campus."
      action={{ label: `Search ${EXAMPLE_QUERY}`, onPress: onTry }}
    />
  );
}

/**
 * The query the empty state offers to run.
 *
 * Not decoration: it is the case the whole feature is built on. Nothing in the
 * catalogue says "mielie", so a result at all proves the synonym table ran,
 * and the 10kg bag winning proves the unit-price ranking did.
 */
const EXAMPLE_QUERY = 'mielie meal';

function Results({
  result,
  onRetry,
  onClear,
}: {
  result: ShopSearchResult;
  onRetry: () => void;
  onClear: () => void;
}) {
  const theme = useTheme();
  const summary = summarise(result);

  return (
    <>
      <InlineAlert
        flavour="informational"
        title={summary.title}
        message={summary.message}
        action={summary.canRetry ? { label: 'Search again', onPress: onRetry } : undefined}
      />

      {result.results.length === 0 ? (
        <NothingState
          variant="empty"
          icon="search"
          title={`Nothing matching "${result.query}"`}
          message="The catalogue covers the staples students buy near the Durban campuses. Try the everyday word for it, or a plainer one."
          action={{ label: 'Search something else', onPress: onClear }}
        />
      ) : null}

      {result.results.map(({ ranked, reason, overCap }) => {
        const offer = ranked.offer;
        return (
          <ShopResultRow
            key={offer.priceId}
            // §7.2 leads with the unit price, because it is the figure the
            // student cannot work out on the shelf. An offer with no readable
            // pack size has none, and shows its shelf price in both columns
            // rather than a figure it cannot stand behind.
            unitPriceCents={(offer.unitPrice ?? { amount: offer.price }).amount.cents}
            unit={offer.unitPrice === null ? '' : `/${packUnitLabel[offer.unitPrice.unit]}`}
            shelfPriceCents={offer.price.cents}
            detail={`${offer.name} · ${offer.retailerName}`}
            reason={reason}
            overCap={overCap}
          />
        );
      })}

      {result.results.length > 0 ? (
        // Said plainly rather than implied by rows that do nothing when
        // pressed. §7.10's rule about dead ends applies to the absence of an
        // action as much as to a broken one.
        <Text variant="meta" color={theme.color.subLine}>
          Prices only for now — there is nothing to open and nothing to add to a
          list yet.
        </Text>
      ) : null}
    </>
  );
}
