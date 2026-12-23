import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export const THEME_STORAGE_KEY = 'rename_school_saas_theme_mode';
const DAY_START_HOUR = 6; // 6:00 AM -> Light Mode
const NIGHT_START_HOUR = 19; // 7:00 PM -> Dark Mode

export function getThemeFromLocalTime(date = new Date()) {
  const hour = date.getHours();
  return hour >= DAY_START_HOUR && hour < NIGHT_START_HOUR ? 'light' : 'dark';
}

function readStoredMode() {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

function resolveTheme(mode) {
  if (mode === 'light' || mode === 'dark') return mode;
  return getThemeFromLocalTime();
}

export function ThemeProvider({ children }) {
  const [themeMode, setThemeModeState] = useState(() => readStoredMode());
  const [resolvedTheme, setResolvedTheme] = useState(() => resolveTheme(readStoredMode()));

  const applyTheme = useCallback((mode) => {
    const nextResolved = resolveTheme(mode);
    setResolvedTheme(nextResolved);

    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.toggle('dark', nextResolved === 'dark');
      root.style.colorScheme = nextResolved;
    }
  }, []);

  const setThemeMode = useCallback(
    (nextMode) => {
      const valid = nextMode === 'light' || nextMode === 'dark' ? nextMode : 'auto';
      setThemeModeState(valid);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(THEME_STORAGE_KEY, valid);
        } catch {
          // Ignore storage errors
        }
      }
      applyTheme(valid);
    },
    [applyTheme],
  );

  const cycleThemeMode = useCallback(() => {
    const order = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    setThemeMode(next);
  }, [themeMode, setThemeMode]);

  // Apply theme on mount and whenever themeMode changes; auto-check device clock every 60s
  useEffect(() => {
    applyTheme(themeMode);

    if (typeof window === 'undefined') return undefined;

    const handleStorage = (e) => {
      if (e.key === THEME_STORAGE_KEY) {
        const synced = readStoredMode();
        setThemeModeState(synced);
        applyTheme(synced);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        applyTheme(themeMode);
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    let timerId = null;
    if (themeMode === 'auto') {
      timerId = window.setInterval(() => {
        applyTheme('auto');
      }, 60 * 1000);
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (timerId) window.clearInterval(timerId);
    };
  }, [themeMode, applyTheme]);

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        resolvedTheme,
        isDark: resolvedTheme === 'dark',
        setThemeMode,
        cycleThemeMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
