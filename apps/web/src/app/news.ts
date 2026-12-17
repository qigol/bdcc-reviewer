import { HIGHLIGHTS } from './highlights';

export interface NewsItem {
  id: string;
  date: string;
  title: string;
  blurb: string;
  to?: string;
  archiveOnly?: boolean;
}

// Prepend announcements with a unique, permanent id. Keep older entries for the archive.
// Edits keep their id so typo fixes never trigger another pop-up.
export const NEWS: NewsItem[] = [
  {
    id: 'y3-spring',
    date: '2026-12-17',
    title: 'Welcome to Y3 - Spring',
    blurb: 'MIS 2, COMMS, ML 3, and BUSI LAW are now on your home screen. Their modules will appear as they’re added.',
  },
  {
    id: 'term-navigation',
    date: '2026-12-17',
    title: 'Find your courses by term',
    blurb: 'Choose a term in the top bar, then select a course to see its modules. All five Fall courses are still available, including MIS.',
  },
  {
    id: 'study-plan',
    date: '2026-11-03',
    title: 'Plan your study sessions',
    blurb: 'Add your exam dates and daily study time to get a plan for each day.',
    to: '/plan',
    archiveOnly: true,
  },
  ...HIGHLIGHTS.map(h => ({ ...h, date: '2026-11-03', archiveOnly: true })),
];

export const NEWS_SEEN = 'kodigo-seen-news';

function seenIds(): Set<string> {
  try {
    const value = JSON.parse(localStorage.getItem(NEWS_SEEN) ?? '[]');
    return new Set(Array.isArray(value) ? value : []);
  } catch { return new Set(); }
}

export function unreadNews() {
  const seen = seenIds();
  return NEWS.filter(item => !item.archiveOnly && !seen.has(item.id));
}

export function markSeen(items: NewsItem[]) {
  const seen = seenIds();
  for (const item of items) seen.add(item.id);
  try { localStorage.setItem(NEWS_SEEN, JSON.stringify([...seen])); } catch { /* Storage disabled. */ }
}
