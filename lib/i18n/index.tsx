"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  getDictionary,
  type Dictionary,
  type Locale,
} from "./dictionaries";

const LOCALE_COOKIE = "kolshop.locale";
const LOCALE_MAX_AGE = 31536000; // 1 year, in seconds

interface LocaleContextValue {
  locale: Locale;
  dict: Dictionary;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  dict: getDictionary(DEFAULT_LOCALE),
  setLocale: () => {},
});

/**
 * Client-side locale provider. The initial `locale` is read server-side in the
 * root layout (from the `kolshop.locale` cookie) and serialized here, so the
 * first client render matches the pre-rendered <html lang> — no hydration
 * mismatch. Switching writes the cookie for the server to re-read on reload.
 */
export function LocaleProvider({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}) {
  const [currentLocale, setCurrentLocale] = useState<Locale>(locale);

  const setLocale = useCallback((next: Locale) => {
    setCurrentLocale(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_MAX_AGE}`;
    window.location.reload();
  }, []);

  const dict = getDictionary(currentLocale);

  return (
    <LocaleContext.Provider value={{ locale: currentLocale, dict, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

/**
 * Replace `{key}` placeholders in a dictionary template (e.g. menu count,
 * inline names, coordinates) with supplied values.
 */
export function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`,
  );
}
