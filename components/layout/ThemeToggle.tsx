'use client';

import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'pc-theme';
const CHANGE_EVENT = 'pc-theme-change';

function getTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
}

export default function ThemeToggle() {
  // Reads the current theme straight from the <html data-theme> attribute that
  // the inline script in the root layout sets before hydration. This keeps the
  // button in sync without an effect and without a hydration mismatch.
  const theme = useSyncExternalStore(subscribe, getTheme, () => 'light' as ThemeMode);

  function toggleTheme() {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable (private mode); theme still applies */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const label = theme === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
    >
      <span className="material-icons">{theme === 'light' ? 'dark_mode' : 'light_mode'}</span>
    </button>
  );
}
