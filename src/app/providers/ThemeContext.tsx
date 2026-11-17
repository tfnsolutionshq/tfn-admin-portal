import React, { createContext, useContext, useEffect, useState } from 'react';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  brand: string | null;
  accent: string | null;
  setBrandColor: (color: string | null) => void;
  setAccentColor: (color: string | null) => void;
  resetColors: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('tfn-portal-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [brand, setBrand] = useState<string | null>(null);
  const [accent, setAccent] = useState<string | null>(null);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('tfn-portal-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (brand) document.documentElement.style.setProperty('--brand', brand);
    else document.documentElement.style.removeProperty('--brand');
  }, [brand]);

  useEffect(() => {
    if (accent) document.documentElement.style.setProperty('--accent', accent);
    else document.documentElement.style.removeProperty('--accent');
  }, [accent]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const resetColors = () => {
    setBrand(null);
    setAccent(null);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        brand,
        accent,
        setBrandColor: setBrand,
        setAccentColor: setAccent,
        resetColors,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

