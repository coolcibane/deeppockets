import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import AppTabs from '@/components/app-tabs';
import { LoginScreen } from '@/components/login-screen';
import { AuthProvider, useAuth } from '@/lib/auth';
import { initSentry, Sentry } from '@/lib/sentry';
import { ThemeProvider, useArchivoFonts, useTheme } from '@/theme';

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

  return session === null ? <LoginScreen /> : <AppTabs />;
}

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
      <ThemeProvider>
        <NavigationTheme>
          <AuthProvider>
            {isReady ? <RootNavigator /> : <Ground />}
          </AuthProvider>
        </NavigationTheme>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

/**
 * `Sentry.wrap` adds the touch-event breadcrumbs and the React profiler, which
 * is what turns "it crashed" into "it crashed after these four taps".
 */
export default Sentry.wrap(RootLayout);
