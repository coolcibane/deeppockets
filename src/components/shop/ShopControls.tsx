/**
 * The chips under Shop's search field: "Paying from" (FR8) and "Filters"
 * (FR16), and the one panel either opens.
 *
 * **Paying from Groceries** — the pocket results are ranked against.
 * `rankOffers` has always had a budget-fit term, a quarter of the score, and
 * Shop never gave it a pocket; this is where the pocket comes from.
 *
 * **Filters** — narrowing (distance from campus, shops, aisles, pack size)
 * and the sort. It reads "Filters · 2" when two groups narrow the results,
 * and is selected while any does.
 *
 * Both open in place, one at a time, the way the cap reveals its field. Not a
 * sheet, for the cap's reason: Shop is a tab, and a sheet there dims the
 * screen and leaves the tab bar lit. Every chip is §7.12's.
 */

import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import type { Pocket } from '@/domain/models/pocket';
import { Button, FilterChip, Text, useTheme } from '@/theme';
import {
  NO_FILTERS,
  PACK_BAND_LOWER,
  PACK_BAND_UPPER,
  PackBand,
  RADIUS_STEPS_KM,
  ShopSort,
  activeFilterCount,
  type ShopFilters,
} from './shopSearch';

const SORT_LABEL: Record<ShopSort, string> = {
  [ShopSort.value]: 'Best value',
  [ShopSort.nearest]: 'Nearest',
  [ShopSort.price]: 'Lowest price',
};

const BAND_LABEL: Record<PackBand, string> = {
  [PackBand.small]: `Under ${PACK_BAND_LOWER} kg or L`,
  [PackBand.medium]: `${PACK_BAND_LOWER}–${PACK_BAND_UPPER} kg or L`,
  [PackBand.large]: `Over ${PACK_BAND_UPPER} kg or L`,
};

type Panel = 'pocket' | 'filters' | null;

export function ShopControls({
  pockets,
  paying,
  onChoosePocket,
  filters,
  onChangeFilters,
  retailers,
  categories,
}: {
  pockets: readonly Pocket[];
  paying: Pocket | null;
  onChoosePocket: (pocket: Pocket) => void;
  filters: ShopFilters;
  onChangeFilters: (filters: ShopFilters) => void;
  retailers: readonly { retailerId: string; name: string }[];
  categories: readonly string[];
}) {
  const theme = useTheme();
  const [open, setOpen] = useState<Panel>(null);
  const toggle = (panel: Panel) => setOpen((current) => (current === panel ? null : panel));
  const active = activeFilterCount(filters);

  const toggled = (set: ReadonlySet<string>, value: string) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  return (
    <View style={{ rowGap: theme.spacing.space3 }}>
      <Row>
        {paying !== null ? (
          <FilterChip label={`Paying from ${paying.name}`} selected onPress={() => toggle('pocket')} />
        ) : null}
        <FilterChip
          label={active === 0 ? 'Filters' : `Filters · ${active}`}
          selected={active > 0 || filters.sort !== ShopSort.value}
          onPress={() => toggle('filters')}
        />
      </Row>

      {open === 'pocket' && paying !== null ? (
        <Group
          label="Paying from"
          note="Results are ranked by what each costs against what this pocket has left."
        >
          {pockets.map((pocket) => (
            <FilterChip
              key={pocket.templateId}
              label={pocket.name}
              selected={pocket.templateId === paying.templateId}
              onPress={() => {
                setOpen(null);
                onChoosePocket(pocket);
              }}
            />
          ))}
        </Group>
      ) : null}

      {open === 'filters' ? (
        <>
          <Group label="Sort by">
            {Object.values(ShopSort).map((sort) => (
              <FilterChip
                key={sort}
                label={SORT_LABEL[sort]}
                selected={filters.sort === sort}
                onPress={() => onChangeFilters({ ...filters, sort })}
              />
            ))}
          </Group>
          <Group label="Within" note="Distance from campus.">
            {RADIUS_STEPS_KM.map((km) => (
              <FilterChip
                key={km}
                label={`${km} km`}
                selected={filters.radiusKm === km}
                onPress={() => onChangeFilters({ ...filters, radiusKm: km })}
              />
            ))}
          </Group>
          <Group label="Shops">
            {retailers.map((shop) => (
              <FilterChip
                key={shop.retailerId}
                label={shop.name}
                selected={filters.retailerIds.has(shop.retailerId)}
                onPress={() =>
                  onChangeFilters({ ...filters, retailerIds: toggled(filters.retailerIds, shop.retailerId) })
                }
              />
            ))}
          </Group>
          <Group label="Aisles">
            {categories.map((category) => (
              <FilterChip
                key={category}
                label={category}
                selected={filters.categories.has(category)}
                onPress={() => onChangeFilters({ ...filters, categories: toggled(filters.categories, category) })}
              />
            ))}
          </Group>
          <Group label="Pack size" note="Packs counted in units, like eggs, are left out while a size is chosen.">
            {Object.values(PackBand).map((band) => (
              <FilterChip
                key={band}
                label={BAND_LABEL[band]}
                selected={filters.packBand === band}
                onPress={() =>
                  onChangeFilters({ ...filters, packBand: filters.packBand === band ? null : band })
                }
              />
            ))}
          </Group>
          {active > 0 || filters.sort !== ShopSort.value ? (
            <Button tier="quiet" label="Clear filters" onPress={() => onChangeFilters(NO_FILTERS)} />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function Row({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space2 }}>{children}</View>
  );
}

function Group({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <Text variant="label">{label}</Text>
      {note !== undefined ? (
        <Text variant="meta" color={theme.color.inkMute}>
          {note}
        </Text>
      ) : null}
      <Row>{children}</Row>
    </View>
  );
}
