"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const THEME_COOKIE = "kolshop.theme";
const THEME_MAX_AGE = 31536000; // 1 year, in seconds

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
});

export function ThemeProvider({
  children,
  theme,
}: {
  children: ReactNode;
  theme: Theme;
}) {
  // `theme` is read server-side in the root layout (from the cookie) and
  // serialized here, so initial state matches the pre-rendered <html> class.
  const [currentTheme, setCurrentTheme] = useState<Theme>(theme);

  useEffect(() => {
    // Reconcile the DOM with the active theme. Runs on mount and after any
    // toggle, keeping <html>'s `dark` class in sync with the cookie.
    document.documentElement.classList.toggle("dark", currentTheme === "dark");
  }, [currentTheme]);

  const toggleTheme = useCallback(() => {
    setCurrentTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      // Persist the choice so the server pre-renders the same theme on reload.
      document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${THEME_MAX_AGE}`;
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme: currentTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
