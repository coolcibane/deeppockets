/**
 * Shop.
 *
 * A placeholder until the Shop screen itself is built. It is a route now
 * because §7.13's four slots are fixed, and a slot that leads nowhere is worse
 * than a slot that says what it will hold.
 *
 * Its one action pushes a product, which is the relationship the real screen
 * will have: a result opens over the search, and back returns to the search
 * rather than to Home.
 */

import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NothingState, ScreenShell, useTheme } from '@/theme';

export default function ShopScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Shop">
        <NothingState
          variant="empty"
          icon="search"
          title="Shop is not built yet"
          message="Searching for what a pocket can afford — unit prices first, with the reason each result is here — arrives in this phase."
          action={{
            label: 'See a product',
            onPress: () =>
              router.push({
                pathname: '/product/[productId]',
                params: { productId: 'sample', name: 'Product' },
              }),
          }}
        />
      </ScreenShell>
    </SafeAreaView>
  );
}
