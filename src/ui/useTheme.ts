import { useCallback, useState } from 'react';

export type Theme = 'light' | 'dark' | 'system';

const KEY = 'clarinote-theme';

function apply(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

function read(): Theme {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}

// shortcut: stored in localStorage, not applied before first paint; run 2 adds theme-init.js and run 15 moves it to settings.
export function useTheme() {
  const [theme, set] = useState<Theme>(read);
  const setTheme = useCallback((t: Theme) => {
    localStorage.setItem(KEY, t);
    apply(t);
    set(t);
  }, []);
  return { theme, setTheme };
}
