import { useEffect, useState } from 'react';

type Theme = 'dark' | 'light';

const STORAGE_KEY = 'cricket-auction-theme';

/**
 * Enforces and guarantees Stadium Noir dark theme across the application.
 */
export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light');
    root.classList.add('dark');
    try {
      localStorage.setItem(STORAGE_KEY, 'dark');
      localStorage.setItem('cricket_heroes_theme', 'dark');
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.remove('light');
    root.classList.add('dark');
    setTheme('dark');
  };

  return { theme: 'dark' as Theme, setTheme, toggleTheme, isDark: true };
};
