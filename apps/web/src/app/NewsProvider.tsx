import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { NewsItem } from '@kodigo/schema';
import { api } from '../lib/api';
import { isEmbedded } from '../lib/popup';

interface Feed {
  items: NewsItem[] | null;
  error: boolean;
  refresh: () => void;
  replace: (items: NewsItem[]) => void;
}
const Context = createContext<Feed | null>(null);
export function useNews() { return useContext(Context)!; }

export function NewsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<NewsItem[] | null>(null);
  const [error, setError] = useState(false);
  const version = useRef(0);
  const replace = useCallback((next: NewsItem[]) => {
    version.current++;
    setError(false);
    setItems(next);
  }, []);
  const refresh = useCallback(() => {
    const request = ++version.current;
    api.news().then(next => {
      if (request === version.current) replace(next);
    }, () => { if (request === version.current) setError(true); });
  }, [replace]);
  useEffect(() => { if (!isEmbedded) refresh(); }, [refresh]);
  return <Context.Provider value={{ items, error, refresh, replace }}>{children}</Context.Provider>;
}
