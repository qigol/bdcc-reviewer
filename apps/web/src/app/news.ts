import type { NewsItem } from '@kodigo/schema';

export const NEWS_SEEN = 'kodigo-seen-news';

function seenIds(): Set<string> {
  try {
    const value = JSON.parse(localStorage.getItem(NEWS_SEEN) ?? '[]');
    return new Set(Array.isArray(value) ? value : []);
  } catch { return new Set(); }
}

export function unreadNews(items: NewsItem[]) {
  const seen = seenIds();
  return items.filter(item => !item.archiveOnly && !seen.has(item.id));
}

export function markSeen(items: NewsItem[]) {
  const seen = seenIds();
  for (const item of items) seen.add(item.id);
  try { localStorage.setItem(NEWS_SEEN, JSON.stringify([...seen])); } catch { /* Storage disabled. */ }
}
