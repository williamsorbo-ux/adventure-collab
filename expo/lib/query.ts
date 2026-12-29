import { useCallback, useEffect, useRef, useState } from "react";

type Entry = { data?: unknown; error?: unknown; promise?: Promise<void>; listeners: Set<() => void> };
const cache = new Map<string, Entry>();

function entry(key: string): Entry {
  let e = cache.get(key);
  if (!e) cache.set(key, (e = { listeners: new Set() }));
  return e;
}

function run(key: string, load: () => Promise<unknown>): Promise<void> {
  const e = entry(key);
  if (e.promise) return e.promise;
  e.promise = load()
    .then((data) => {
      e.data = data;
      e.error = undefined;
    })
    .catch((error: unknown) => {
      e.error = error;
    })
    .finally(() => {
      e.promise = undefined;
      for (const l of e.listeners) l();
    });
  return e.promise;
}

const loaders = new Map<string, () => Promise<unknown>>();

/** Refetches a key that some screen is showing. */
export function refresh(key: string): Promise<void> {
  const load = loaders.get(key);
  return load ? run(key, load) : Promise.resolve();
}

export function setCached<T>(key: string, update: (current: T | undefined) => T): void {
  const e = entry(key);
  e.data = update(e.data as T | undefined);
  for (const l of e.listeners) l();
}

export function clearCache(): void {
  cache.clear();
}

/** Loads once per key, shares the result between screens and keeps the last value while refetching. */
export function useQuery<T>(key: string | null, load: () => Promise<T>, pollMs?: number) {
  const [, bump] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (!key) return;
    const e = entry(key);
    const listener = () => bump((n) => n + 1);
    e.listeners.add(listener);
    loaders.set(key, () => loadRef.current());
    void run(key, () => loadRef.current());
    const timer = pollMs ? setInterval(() => void run(key, () => loadRef.current()), pollMs) : undefined;
    return () => {
      e.listeners.delete(listener);
      if (timer) clearInterval(timer);
    };
  }, [key, pollMs]);

  const e = key ? entry(key) : undefined;
  const reload = useCallback(() => (key ? refresh(key) : Promise.resolve()), [key]);
  return {
    data: e?.data as T | undefined,
    error: e?.data === undefined ? e?.error : undefined,
    loading: !!key && e?.data === undefined && e?.error === undefined,
    reload,
  };
}
