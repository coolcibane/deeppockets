/**
 * Shop — what a thing actually costs, per kilogram, near campus.
 *
 * The screen FR-06 was written for, and the only one in the app that leaves
 * the handset. It finds, compares and explains; a row opens the product at
 * every shop that sells it.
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

import { Fragment, useCallback, useMemo, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CapField,
  NO_FILTERS,
  SearchField,
  ShopControls,
  defaultPayingPocket,
  runShopSearch,
  summarise,
  type ShopFilters,
  type ShopSearchResult,
} from '@/components/shop';
import { useDatabase } from '@/db/DatabaseProvider';
import { usePeriod } from '@/db/usePeriod';
import type { Pocket } from '@/domain/models/pocket';
import { readShopPocket, writeShopPocket } from '@/lib/devicePreferences';
import { catalogueCategories, catalogueRetailers, catalogueSize } from '@/db/catalogue';
import { purchaseAffinityFor } from '@/db/preferences';
import { SearchFilter } from '@/domain/rules/productSearch';
import { addOfferToList, openListsFor } from '@/db/lists';
import { useAuth } from '@/lib/auth';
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
  Toast,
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
  const { session } = useAuth();
  const userId = session?.user.id;

  // FR8: the pocket results are ranked against. Re-read on focus with the
  // month, so a spend logged on another tab is in the budget fit.
  const { state: period } = usePeriod(database, userId);
  const pockets = period.status === 'ready' ? period.pockets : [];
  const [chosenTemplateId, setChosenTemplateId] = useState<string | null>(() =>
    userId === undefined ? null : readShopPocket(userId)
  );
  const paying = defaultPayingPocket(pockets, chosenTemplateId);

  // FR16. Session-long: a filter is a question about this shop, not a setting.
  const [filters, setFilters] = useState<ShopFilters>(NO_FILTERS);
  const retailers = useMemo(() => catalogueRetailers(database), [database]);
  const categories = useMemo(() => catalogueCategories(database), [database]);
  const [added, setAdded] = useState<{
    listId: string;
    name: string;
    item: string;
    priceId: string;
    /** Bumped per add, so a second add restarts the toast's drain. */
    seq: number;
  } | null>(null);

  /**
   * §7.2's add button, now that there are lists to add to.
   *
   * One open list: straight in, and §7.8's toast says which list, with a way
   * to it. None: the Add makes a list with this on it. Several: the student
   * chooses. Never a guess between two lists — an item on the wrong list is an
   * item forgotten in the shop.
   */
  const add = (priceId: string, itemName: string) => {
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
    setAdded((current) => ({
      listId: open[0].listId,
      name: open[0].name,
      item: itemName,
      priceId,
      seq: (current?.seq ?? 0) + 1,
    }));
  };

  /**
   * The cap field closes, and the keyboard with it, when the tab does.
   *
   * A student who taps Home mid-edit comes back to Shop and its results, not
   * to a half-typed number over them.
   */
  useFocusEffect(
    useCallback(() => {
      return () => setCapOpen(false);
    }, [])
  );

  const search = useCallback(
    async (
      text: string,
      cap: number | undefined,
      pocket: Pocket | null,
      narrowed: ShopFilters
    ) => {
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
          pocket,
          filters: narrowed,
          // FR14, read per search so a favourite set on Profile counts at once.
          affinity: userId === undefined ? undefined : purchaseAffinityFor(database, userId),
          limit: layout.shopResultLimit,
        }),
      });
    },
    [database, userId]
  );

  /**
   * A change of pocket or filter re-ranks what the last search found, on the
   * words it found it with. No second model call: the question has not
   * changed, only how the answer is narrowed and ordered.
   */
  const rerun = (pocket: Pocket | null, narrowed: ShopFilters) => {
    if (phase.status !== 'done') return;
    const { query: text, enrichment } = phase.result;
    setPhase({
      status: 'done',
      result: runShopSearch(database, {
        query: text,
        enrichment,
        capCents: capCents ?? null,
        pocket,
        filters: narrowed,
        affinity: userId === undefined ? undefined : purchaseAffinityFor(database, userId),
        limit: layout.shopResultLimit,
      }),
    });
  };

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
      <ScreenShell
        title="Shop"
        docked={
          added === null ? undefined : (
            <Toast
              key={added.seq}
              visible
              kind="success"
              message={`${added.item} is on ${added.name}`}
              action={{
                label: 'Open',
                onPress: () =>
                  router.push({
                    pathname: '/list/[listId]',
                    params: { listId: added.listId, name: added.name },
                  }),
              }}
              onExpire={() => setAdded(null)}
            />
          )
        }
      >
        <SearchField
          query={query}
          onChangeQuery={setQuery}
          onSubmit={() => void search(query, capCents, paying, filters)}
          capCents={capCents}
          onPressCap={() => setCapOpen((open) => !open)}
          helper="Prices are per kilogram or litre, so packs of different sizes compare."
          disabled={phase.status === 'searching'}
        />

        {capOpen ? (
          <CapField
            capCents={capCents}
            onSet={(cents) => {
              setCapOpen(false);
              setCapCents(cents);
              void search(query, cents, paying, filters);
            }}
            onClear={() => {
              setCapOpen(false);
              setCapCents(undefined);
              void search(query, undefined, paying, filters);
            }}
            onCancel={() => setCapOpen(false)}
          />
        ) : null}

        <ShopControls
          pockets={pockets}
          paying={paying}
          onChoosePocket={(pocket) => {
            setChosenTemplateId(pocket.templateId);
            if (userId !== undefined) writeShopPocket(userId, pocket.templateId);
            rerun(pocket, filters);
          }}
          filters={filters}
          onChangeFilters={(next) => {
            setFilters(next);
            rerun(paying, next);
          }}
          retailers={retailers}
          categories={categories}
        />

        {phase.status === 'searching' ? <Searching /> : null}
        {phase.status === 'done' ? (
          <Results
            result={phase.result}
            onAdd={add}
            addedPriceId={added?.priceId ?? null}
            onRetry={() => void search(phase.result.query, capCents, paying, filters)}
            radiusKm={filters.radiusKm}
            onClearFilters={() => {
              setFilters(NO_FILTERS);
              rerun(paying, NO_FILTERS);
            }}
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
              void search(EXAMPLE_QUERY, capCents, paying, filters);
            }}
          />
        ) : null}
      </ScreenShell>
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

/** What the empty state says when FR16's filters removed every match. */
function filteredOutTitle(blocker: SearchFilter, radiusKm: number): string {
  switch (blocker) {
    case SearchFilter.distance:
      return `Nothing within ${radiusKm} km`;
    case SearchFilter.retailer:
      return 'Nothing at the shops chosen';
    case SearchFilter.category:
      return 'Nothing in the aisles chosen';
    case SearchFilter.packSize:
      return 'Nothing in that pack size';
    default:
      return 'Nothing under these filters';
  }
}

function Results({
  result,
  onAdd,
  addedPriceId,
  onRetry,
  onClear,
  radiusKm,
  onClearFilters,
}: {
  result: ShopSearchResult;
  onAdd: (priceId: string, itemName: string) => void;
  /** §7.8: the row the toast is about holds the selected treatment while it shows. */
  addedPriceId: string | null;
  onRetry: () => void;
  onClear: () => void;
  radiusKm: number;
  onClearFilters: () => void;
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

      {result.filteredOutBy !== null ? (
        <NothingState
          variant="empty"
          icon="search"
          title={filteredOutTitle(result.filteredOutBy, radiusKm)}
          message={`The catalogue has "${result.query}", just not under the filters chosen.`}
          action={{ label: 'Clear filters', onPress: onClearFilters }}
        />
      ) : result.results.length === 0 ? (
        <NothingState
          variant="empty"
          icon="search"
          title={`Nothing matching "${result.query}"`}
          message="The catalogue covers the staples students buy near the Durban campuses. Try the everyday word for it, or a plainer one."
          action={{ label: 'Search something else', onPress: onClear }}
        />
      ) : null}

      {result.results.map(({ ranked, reason, overCap, related }, index) => {
        const offer = ranked.offer;
        // The second tier — what an aisle brought in rather than the words —
        // starts under its own label (`shopSearch.ts`).
        const firstRelated = related && (index === 0 || !result.results[index - 1].related);
        return (
          <Fragment key={offer.priceId}>
            {firstRelated ? <Text variant="label">Related</Text> : null}
            <ShopResultRow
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
              onAdd={() => onAdd(offer.priceId, offer.name)}
              selected={offer.priceId === addedPriceId}
              // Pushed, so back returns here with the search intact.
              onPress={() =>
                router.push({
                  pathname: '/product/[productId]',
                  params: { productId: offer.productId, name: offer.name },
                })
              }
            />
          </Fragment>
        );
      })}

      {result.results.length > 0 ? (
        <Text variant="meta" color={theme.color.subLine}>
          Tap a price to see it at every shop. Add puts it on a list, at that shop’s price.
        </Text>
      ) : null}
    </>
  );
}
