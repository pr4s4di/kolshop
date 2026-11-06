/**
 * A tiny external store backed by localStorage, for use with useSyncExternalStore.
 * getSnapshot returns a stable reference while the raw stored value is unchanged,
 * so subscribers don't re-render in a loop.
 */
export type LocalStore<T> = {
  subscribe: (onStoreChange: () => void) => () => void;
  getSnapshot: () => T;
  write: (value: T) => void;
};

export function createLocalStore<T>(
  key: string,
  parse: (raw: string | null) => T,
  serverValue: T,
): LocalStore<T> {
  let rawCache: string | null = null;
  let valueCache: T = serverValue;
  const listeners = new Set<() => void>();

  const readRaw = (): string | null => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const notify = () => {
    for (const listener of listeners) listener();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key === key) notify();
    });
  }

  return {
    subscribe(onStoreChange) {
      listeners.add(onStoreChange);
      return () => listeners.delete(onStoreChange);
    },
    getSnapshot() {
      const raw = readRaw();
      if (raw !== rawCache) {
        rawCache = raw;
        valueCache = raw === null ? serverValue : parse(raw);
      }
      return valueCache;
    },
    write(value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // storage unavailable (e.g. private mode) — keep in-memory state only
      }
      rawCache = null;
      notify();
    },
  };
}
