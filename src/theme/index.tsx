import { setBackgroundColorAsync } from 'expo-system-ui';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useStore } from '@/store';
import type { Appearance } from '@/store/types';
import {
  darkColors,
  lightColors,
  type AppColors,
  type AppScheme,
} from './tokens';

type ThemeValue = {
  scheme: AppScheme;
  preference: Appearance;
  colors: AppColors;
};

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const { state } = useStore();
  const preference = state.settings.appearance;

  const scheme: AppScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const colors = scheme === 'dark' ? darkColors : lightColors;

  useEffect(() => {
    setBackgroundColorAsync(colors.bg).catch(() => {
      // The native root background is a nicety; the app is still readable without it.
    });
  }, [colors.bg]);

  const value = useMemo(
    () => ({ scheme, preference, colors }),
    [colors, preference, scheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return value;
}
