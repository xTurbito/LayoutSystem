import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import {
  getSystemPrefersDark,
  getThemeColor,
  readThemePreference,
  resolveTheme,
  resolveThemeStorageChange,
  writeThemePreference,
  type ThemePreference,
} from './theme';
import { ThemeContext } from './useTheme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readThemePreference);
  const [systemDark, setSystemDark] = useState(() =>
    getSystemPrefersDark(typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : undefined),
  );
  const resolvedTheme = resolveTheme(preference, systemDark);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', updateSystemTheme);
    return () => media.removeEventListener('change', updateSystemTheme);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    document.documentElement.style.colorScheme = resolvedTheme;
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', getThemeColor(resolvedTheme));
  }, [resolvedTheme]);

  useEffect(() => {
    const syncPreference = (event: StorageEvent) => {
      const nextPreference = resolveThemeStorageChange(event.key);
      if (nextPreference) setPreference(nextPreference);
    };

    window.addEventListener('storage', syncPreference);
    return () => window.removeEventListener('storage', syncPreference);
  }, []);

  const updatePreference = (nextPreference: ThemePreference) => {
    writeThemePreference(nextPreference);
    setPreference(nextPreference);
  };

  return (
    <ThemeContext value={{ preference, resolvedTheme, setPreference: updatePreference }}>
      {children}
    </ThemeContext>
  );
}
