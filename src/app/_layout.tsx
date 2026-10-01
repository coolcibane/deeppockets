/**
 * The root stack.
 *
 * # Why there is a stack at all
 *
 * Every screen used to be a tab. A tab navigator has no back stack, so Android
 * hardware back fell out to the first tab and every "back" in the app arrived
 * at Home — including from Settings, which was opened from Profile. The stack
 * is what makes back mean "where I came from".
 *
 * Three kinds of destination sit in it:
 *
 * - `(tabs)` — the four §7.13 slots, and the only thing in the stack at rest.
 * - A pushed detail — pocket, product, list, a closed month's summary,
 *   Profile's pages, Settings, the kitchen sink. It
 *   covers the tab bar, animates in with §6.2's Behaviour 6, and pops back to
 *   the tab it came from.
 * - A modal — Log spend and the override gate. Presented rather than pushed,
 *   because they are interruptions: they are reached from the centre action on
 *   any tab and from any screen, so "back to where it was opened from" is the
 *   only correct answer and a modal is how that is spelled.
 *
 * # Why the JS stack
 *
 * `expo-router/js-stack` is React Navigation's JavaScript stack, and it takes a
 * `cardStyleInterpolator`. The native stack does not — it offers a fixed set of
 * platform presets, none of which is §6.2's push (a third-width parallax on the
 * outgoing screen, dimmed to 72%, over `duration.standard`). Drawing the
 * transition in JavaScript is the cost of the app's own motion, and this is a
 * transition of two screens, not a list.
 */

import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/js-stack';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppLock } from '@/components/lock/AppLock';
import { LoginScreen } from '@/components/login-screen';
import { BudgetGate } from '@/components/onboarding/BudgetGate';
import { DatabaseProvider } from '@/db/DatabaseProvider';
import { AppearanceProvider } from '@/lib/appearance';
import { SyncProvider } from '@/sync/SyncProvider';
import { AuthProvider, useAuth } from '@/lib/auth';
import { initSentry, Sentry } from '@/lib/sentry';
import {
  pagePushInterpolator,
  pagePushSpec,
  pocketPushSpec,
  useArchivoFonts,
  useReducedMotion,
  useTheme,
} from '@/theme';

SplashScreen.preventAutoHideAsync();

/**
 * Before the first component renders, so that an error thrown during the very
 * first render is still reported. Sentry's own guidance is to initialise at
 * module scope in the root layout for exactly this reason.
 */
initSentry();

function Ground() {
  const theme = useTheme();
  return <View style={{ flex: 1, backgroundColor: theme.color.background }} />;
}

/**
 * The gate.
 *
 * Signed out shows the login screen; signed in shows the app. Keeping this as
 * a conditional render rather than a redirect means there is no frame in which
 * a signed-out tester sees app chrome, and no navigation to unwind on sign-out.
 */
function RootNavigator() {
  const { session, isLoading } = useAuth();

  // The session is read from the keychain asynchronously. Rendering the login
  // screen during that read would flash it at someone who is already signed in.
  if (isLoading) return <Ground />;

  if (session === null) return <LoginScreen />;

  // The database is migrated only once someone is signed in, and only around
  // the app: signing in and out stays possible even if a migration fails, which
  // is the one thing a student could still usefully do. The connection itself
  // belongs to `client.ts` and outlives this component — see the note there.
  //
  // `BudgetGate` is inside it because the question it asks is a query, and
  // outside the stack because onboarding is not a destination: a student with
  // no allowance has nothing for the tabs to draw, so they get the five steps
  // instead of a Home that would be empty.
  //
  // `AppLock` inside it, because the PIN it asks for is chosen in onboarding:
  // there is nothing to lock until there is a student. `SyncProvider` inside
  // that: nothing is pushed for a phone nobody has unlocked.
  return (
    <DatabaseProvider fallback={<Ground />}>
      <BudgetGate fallback={<Ground />}>
        <AppLock>
          <SyncProvider>
            <AppStack />
          </SyncProvider>
        </AppLock>
      </BudgetGate>
    </DatabaseProvider>
  );
}

function AppStack() {
  const theme = useTheme();
  const reduced = useReducedMotion();

  // Rebuilt only when reduce-motion changes: the interpolator closes over it,
  // and React Navigation reads the option per transition.
  const cardStyleInterpolator = useMemo(() => pagePushInterpolator(reduced), [reduced]);
  const pocketSpec = useMemo(() => pocketPushSpec(reduced), [reduced]);

  return (
    <Stack
      screenOptions={{
        // Every screen draws its own §7.1 header through `ScreenShell`.
        headerShown: false,
        cardStyle: { backgroundColor: theme.color.background },
        cardStyleInterpolator,
        transitionSpec: pagePushSpec,

        // The edge swipe is the same gesture as hardware back and runs the same
        // animation; turning it off would make the two disagree.
        gestureEnabled: true,
        // Explicit, because it would not be. A modal's preset makes the gesture
        // vertical, and Behaviour 6 moves screens horizontally — a downward
        // drag driving a sideways animation is the gesture and the picture
        // disagreeing about what is happening.
        gestureDirection: 'horizontal',

        // Off. The stack draws a scrim under the top card on Android by
        // default, and §6.2 gives Behaviour 6 one depth cue: the 0.72 dim on
        // the outgoing screen. A scrim on top of that is a second one, and rule
        // 5 does not have it to spend.
        cardOverlayEnabled: false,
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="allocate" />
      {/*
        Home → pocket is the one push that springs (behaviour 6): Home says so
        with `via: 'home'`. The same pocket pushed from a list is an ordinary
        timed push, and back from it is timed either way.
      */}
      <Stack.Screen
        name="pocket/[templateId]"
        options={({ route }: { route: { params?: { via?: string } } }) =>
          route.params?.via === 'home' ? { transitionSpec: pocketSpec } : {}
        }
      />
      <Stack.Screen name="product/[productId]" />
      <Stack.Screen name="list/[listId]" />
      <Stack.Screen name="list-edit" />
      <Stack.Screen name="add-to-list" />
      <Stack.Screen name="period-close/[allowanceId]" />
      <Stack.Screen name="this-phone" />
      <Stack.Screen name="privacy-and-data" />
      <Stack.Screen name="about" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="benchmarks" />
      <Stack.Screen name="allowance" />
      <Stack.Screen name="pockets" />
      <Stack.Screen name="pocket-edit/[templateId]" />
      <Stack.Screen name="goals" />
      <Stack.Screen name="favourites" />
      <Stack.Screen name="support" />
      <Stack.Screen name="support-request" />
      <Stack.Screen name="delete-account" />
      <Stack.Screen name="goal/[goalId]" />
      <Stack.Screen name="change-pin" />
      {/*
        The kitchen sink is a route in every build but only ever navigated to
        from Profile's About, which hides its row outside development. Registering it
        unconditionally keeps the route table the same in both, so a deep link
        cannot behave differently in a publish than on a desk.
      */}
      <Stack.Screen name="kitchen-sink" />

      {/*
        Modals. `presentation: 'modal'` makes the card cover the screen and
        dismiss back to whatever was underneath — which for Log spend is any of
        the four tabs, since §7.13's centre action is on all of them.
      */}
      <Stack.Screen name="log-spend" options={MODAL} />
      <Stack.Screen name="override" options={MODAL} />
      <Stack.Screen name="receipt" options={MODAL} />
    </Stack>
  );
}

/**
 * A modal keeps the stack's own push rather than taking the platform's
 * bottom-sheet slide: §6.2 gives this app one page transition, and a second
 * one arriving with `presentation` would be motion nobody chose.
 */
const MODAL = { presentation: 'modal' } as const;

/** React Navigation paints its own screen backgrounds; hand it the design system's so screens and transitions match. */
function NavigationTheme({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const value = useMemo(() => {
    const base = theme.scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.color.violet,
        background: theme.color.background,
        card: theme.color.surface,
        text: theme.color.ink,
        border: theme.color.border ?? theme.rule ?? base.colors.border,
      },
    };
  }, [theme]);

  return <NavigationThemeProvider value={value}>{children}</NavigationThemeProvider>;
}

function RootLayout() {
  const [fontsLoaded, fontError] = useArchivoFonts();
  // A failed font load falls back to the system face rather than blocking the app.
  const isReady = fontsLoaded || fontError !== null;

  // Held until the fonts are in, so no frame is drawn in a fallback face. What
  // shows next is the design system's own ground, not a second splash.
  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* The theme the student chose in Profile, or the phone's. */}
      <AppearanceProvider>
        <NavigationTheme>
          <AuthProvider>
            {isReady ? <RootNavigator /> : <Ground />}
          </AuthProvider>
        </NavigationTheme>
      </AppearanceProvider>
    </GestureHandlerRootView>
  );
}

/**
 * `Sentry.wrap` adds the touch-event breadcrumbs and the React profiler, which
 * is what turns "it crashed" into "it crashed after these four taps".
 */
export default Sentry.wrap(RootLayout);
