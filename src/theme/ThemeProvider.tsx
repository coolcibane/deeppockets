import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';

import { darkTheme, lightTheme, type Theme } from './theme';
import type { ColorScheme } from './tokens/color';

interface ThemeContextValue {
  theme: Theme;
  reducedMotion: boolean;
}

// §6: reduce-motion is "held in one context" alongside the theme.
const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  children: ReactNode;
  /** Forces a scheme instead of following the device — the kitchen sink uses it to show both. */
  scheme?: ColorScheme;
  /** Forces reduce-motion on or off instead of following the device — the kitchen sink uses it to show the reduced variants. */
  reducedMotion?: boolean;
}

export function ThemeProvider({ children, scheme, reducedMotion: forcedReducedMotion }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const resolved: ColorScheme = scheme ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const reducedMotion = forcedReducedMotion ?? systemReducedMotion;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setSystemReducedMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReducedMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme: resolved === 'dark' ? darkTheme : lightTheme, reducedMotion }),
    [resolved, reducedMotion],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme/useReducedMotion must be used inside <ThemeProvider>');
  return context;
}

export function useTheme(): Theme {
  return useThemeContext().theme;
}

export function useReducedMotion(): boolean {
  return useThemeContext().reducedMotion;
}
