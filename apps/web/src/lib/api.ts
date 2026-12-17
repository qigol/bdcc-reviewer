import type { NewsItem } from '@kodigo/schema';
import type { ModuleIndex, ValidationReport } from '@kodigo/schema';

export interface ModuleListEntry {
  id: string; version: string; title: string; shortTitle: string; summary: string; order: number;
  /** course code (manifest `course`, or the admin override, or the server's default course) */
  course: string;
  courseSource: 'admin' | 'manifest' | 'default';
  /** manifest `assessment`: the course test this module belongs to, e.g. 'Long Quiz 4' */
  assessment?: string;
  /** manifest `assessmentDate` (YYYY-MM-DD): the syllabus date of that test */
  assessmentDate?: string;
  color?: string; icon?: string; enabled: boolean; origin: 'builtin' | 'imported'; versions: string[]; hasBuiltin: boolean;
  prerequisites: string[];
  health: { status: 'pending' | 'valid' | 'warnings' | 'errors'; errors: number; warnings: number };
}

export interface ChristmasQuestion { id: string; prompt: string; options: string[]; answer: number; explain: string }
/** a locked day carries only n, date and unlocked */
export interface ChristmasDay { n: number; date: string; unlocked: boolean; title?: string; emoji?: string; lesson?: string; questions?: ChristmasQuestion[] }
export type ChristmasStatus =
  | { active: false }
  | { active: true; year: number; today: string; mode: 'auto' | 'on' | 'off'; current: number | null; days: ChristmasDay[] };

async function j<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error((body as any)?.error ?? (body as any)?.message ?? res.statusText), { status: res.status, body });
  return body as T;
}

/** GET /api/season: the cosmetic theme for today (server calendar, Asia/Manila by default) */
export type Season = 'hellweek' | 'immaculate' | 'christmas';
export interface SeasonStatus { season: Season | null; today: string; range?: { start: string; end: string } }

/** GET /api/epub: e-reader books built with the image (one per module, one per course) */
export interface EpubBook { file: string; kind: 'module' | 'course'; title: string; course?: string; id?: string; modules?: number; chapters: number; bytes: number }

export const api = {
  news: () => fetch('/api/news').then(r => j<NewsItem[]>(r)),
  saveNews: (token: string, item: Omit<NewsItem, 'id'>, id?: string) =>
    fetch(id ? `/api/news/${encodeURIComponent(id)}` : '/api/news', {
      method: id ? 'PUT' : 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(item),
    }).then(r => j<NewsItem[]>(r)),
  deleteNews: (token: string, id: string) =>
    fetch(`/api/news/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } }).then(r => j<NewsItem[]>(r)),
  epubs: () => fetch('/api/epub').then((r) => j<{ books: EpubBook[] }>(r)),
  epubUrl: (file: string) => `/api/epub/${encodeURIComponent(file)}`,
  list: () => fetch('/api/modules').then((r) => j<ModuleListEntry[]>(r)),
  index: () => fetch('/api/index').then((r) => j<{ modules: (ModuleIndex | { id: string; error: string })[] }>(r)),
  christmas: () => fetch('/api/christmas').then((r) => j<ChristmasStatus>(r)),
  season: () => fetch('/api/season').then((r) => j<SeasonStatus>(r)),
  files: (id: string) => fetch(`/api/modules/${id}/files`).then((r) => j<{ files: Record<string, string>; binary: string[] }>(r)),
  report: (id: string) => fetch(`/api/modules/${id}/report`).then((r) => j<ValidationReport>(r)),
  fileUrl: (id: string, path: string) => `/api/modules/${id}/files/${path}`,
  exportUrl: (id: string) => `/api/modules/${id}/export`,
  checkAdmin: (token: string) => fetch('/api/admin/check', { headers: { authorization: `Bearer ${token}` } }).then((r) => j<{ ok: true }>(r)),
  install: (token: string, body: FormData | { files: Record<string, string | { base64: string }> }, opts: { allowDowngrade?: boolean; dryRun?: boolean; keepAssets?: boolean } = {}) => {
    const q = new URLSearchParams();
    if (opts.allowDowngrade) q.set('allowDowngrade', '1');
    if (opts.keepAssets) q.set('keepAssets', '1');
    if (opts.dryRun) q.set('dryRun', '1');
    const isForm = body instanceof FormData;
    return fetch(`/api/modules${q.toString() ? `?${q}` : ''}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, ...(isForm ? {} : { 'content-type': 'application/json' }) },
      body: isForm ? body : JSON.stringify(body),
    }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
  },
  patch: (token: string, id: string, p: { enabled?: boolean; order?: number; current?: string; course?: string | null }) =>
    fetch(`/api/modules/${id}`, { method: 'PATCH', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(p) }).then((r) => j(r)),
  remove: (token: string, id: string) => fetch(`/api/modules/${id}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } }).then((r) => j(r)),
};
