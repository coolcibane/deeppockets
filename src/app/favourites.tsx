/**
 * Favourite shops and aisles (FR14), pushed from Profile → Privacy and data.
 *
 * Two groups of §7.12 chips — every shop in the catalogue, every aisle — and a
 * tap favourites or un-favourites at once; there is nothing to save. What a
 * favourite does is said on the screen, because it is small on purpose: it
 * feeds the history term of Shop's ranking, a tenth of the score, so it can
 * break a tie between two equally good buys and never outranks a cheaper
 * price per kilogram (BR-04). What the student has bought before counts the
 * same way without being set here.
 */

import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/db/DatabaseProvider';
import { catalogueCategories, catalogueRetailers } from '@/db/catalogue';
import { favouritesFor, setFavourite, type FavouriteType } from '@/db/preferences';
import { PreferenceType } from '@/domain/models/enums';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import { FilterChip, ScreenShell, Text, useTheme } from '@/theme';

export default function FavouritesScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const goBack = useGoBack('/privacy-and-data');

  const retailers = useMemo(() => catalogueRetailers(database), [database]);
  const categories = useMemo(() => catalogueCategories(database), [database]);
  const [version, setVersion] = useState(0);
  const favourites = useMemo(
    () => (userId === undefined ? null : favouritesFor(database, userId)),
    // `version` is the re-read after a tap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [database, userId, version]
  );

  const toggle = (type: FavouriteType, key: string, on: boolean) => {
    if (userId === undefined) return;
    setFavourite(database, { userId, type, key, on });
    setVersion((v) => v + 1);
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Favourites" onBack={goBack}>
        <Text variant="meta" color={theme.color.inkMute}>
          Shop leans a little towards your favourites when two buys are otherwise as good as each
          other. A cheaper price per kilogram still comes first. What you have bought before counts
          the same way.
        </Text>

        <Group title="Shops">
          {retailers.map((shop) => {
            const on = favourites?.retailerIds.has(shop.retailerId) ?? false;
            return (
              <FilterChip
                key={shop.retailerId}
                label={shop.name}
                selected={on}
                onPress={() => toggle(PreferenceType.store, shop.retailerId, !on)}
              />
            );
          })}
        </Group>

        <Group title="Aisles">
          {categories.map((category) => {
            const on = favourites?.categories.has(category) ?? false;
            return (
              <FilterChip
                key={category}
                label={category}
                selected={on}
                onPress={() => toggle(PreferenceType.category, category, !on)}
              />
            );
          })}
        </Group>
      </ScreenShell>
    </SafeAreaView>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <Text variant="label">{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space2 }}>{children}</View>
    </View>
  );
}
