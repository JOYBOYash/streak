import { setBackgroundColorAsync } from 'expo-system-ui';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';

import { colors, type AppColors } from './tokens';

type ThemeValue = {
  scheme: 'dark';
  colors: AppColors;
};

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    setBackgroundColorAsync(colors.bg).catch(() => {
      // The native root background is a nicety; the app is still readable without it.
    });
  }, []);

  const value = useMemo(() => ({ scheme: 'dark' as const, colors }), []);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return value;
}
