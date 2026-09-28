/**
 * The student's theme and motion choices, applied to the whole app.
 *
 * Sits where `ThemeProvider` used to sit in the root layout and wraps it,
 * passing the choice down as the provider's forced `scheme` and
 * `reducedMotion` — the same two props the kitchen sink already uses to show
 * both themes and both motion variants. "Phone" passes nothing, so the
 * provider keeps following the handset exactly as it did before.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { ThemeProvider } from '@/theme';
import {
  readMotionPreference,
  readThemePreference,
  writeMotionPreference,
  writeThemePreference,
  type MotionPreference,
  type ThemePreference,
} from './devicePreferences';

interface Appearance {
  theme: ThemePreference;
  motion: MotionPreference;
  setTheme: (value: ThemePreference) => void;
  setMotion: (value: MotionPreference) => void;
}

const AppearanceContext = createContext<Appearance | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  // Read once, synchronously, so the first frame is drawn in the right theme.
  const [theme, setThemeState] = useState(readThemePreference);
  const [motion, setMotionState] = useState(readMotionPreference);

  const value = useMemo<Appearance>(
    () => ({
      theme,
      motion,
      setTheme: (next) => {
        writeThemePreference(next);
        setThemeState(next);
      },
      setMotion: (next) => {
        writeMotionPreference(next);
        setMotionState(next);
      },
    }),
    [theme, motion]
  );

  return (
    <AppearanceContext.Provider value={value}>
      <ThemeProvider
        scheme={theme === 'system' ? undefined : theme}
        reducedMotion={motion === 'reduce' ? true : undefined}
      >
        {children}
      </ThemeProvider>
    </AppearanceContext.Provider>
  );
}

export function useAppearance(): Appearance {
  const appearance = useContext(AppearanceContext);
  if (appearance === null) {
    throw new Error('useAppearance must be used inside an AppearanceProvider');
  }
  return appearance;
}
