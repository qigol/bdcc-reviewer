import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, Check, Eye, House, Newspaper, Pencil, Plus, Trash2 } from 'lucide-react';
import type { NewsItem } from '@kodigo/schema';
import { useNews } from '../app/NewsProvider';
import { api } from '../lib/api';

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const formatDate = (date: string) => date ? dateFormat.format(new Date(date)) : '';

function blank(): NewsItem {
  return { id: '', title: '', blurb: '', date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' }) };
}

export function NewsPanel({ token }: { token: string }) {
  const { items, refresh, replace, error } = useNews();
  const [draft, setDraft] = useState<NewsItem | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(refresh, [refresh]);

  function edit(next: NewsItem | null) {
    setFailure('');
    setNotice('');
    setDeleting(null);
    setDraft(next);
  }

  async function save(action: () => Promise<NewsItem[]>, message: string) {
    setBusy(true);
    setFailure('');
    try {
      replace(await action());
      edit(null);
      setNotice(message);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Could not save this change.');
    } finally { setBusy(false); }
  }

  const warning = failure || (error ? 'Could not load the latest updates.' : '');
  const alert = warning && <div className="mb-4 text-sm text-bad" role="alert">{warning} {error && <button onClick={refresh} className="underline">Retry</button>}</div>;

  if (draft) {
    const change = (fields: Partial<NewsItem>) => setDraft({ ...draft, ...fields });
    return (
      <section aria-label="Update editor">
        <button className="mb-4 flex items-center gap-1.5 text-sm text-muted hover:text-ink" disabled={busy} onClick={() => edit(null)}>
          <ArrowLeft size={15} /> All updates
        </button>
        <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
          <form className="card min-w-0 p-5 sm:p-6" onSubmit={e => {
            e.preventDefault();
            const { id, ...fields } = draft;
            save(() => api.saveNews(token, { ...fields, to: fields.to?.trim() || undefined }, id || undefined),
              id ? 'Changes saved.' : 'Update published.');
          }}>
            <h2 className="mb-5 text-xl font-bold">{draft.id ? 'Edit update' : 'New update'}</h2>
            <fieldset disabled={busy} className="grid min-w-0 gap-4 text-sm">
              <label className="grid gap-1.5 font-medium">Title
                <input required maxLength={140} className="input min-w-0 font-normal" placeholder="Give your update a title" value={draft.title} onChange={e => change({ title: e.target.value })} />
              </label>
              <label className="grid gap-1.5 font-medium">Message
                <textarea required maxLength={5000} rows={5} className="input min-w-0 resize-y font-normal leading-relaxed" placeholder="What should readers know?" value={draft.blurb} onChange={e => change({ blurb: e.target.value })} />
              </label>
              <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                <label className="grid gap-1.5 font-medium">Display date
                  <input required type="date" className="input min-w-0 font-normal" value={draft.date} onChange={e => change({ date: e.target.value })} />
                </label>
                <label className="grid min-w-0 gap-1.5 font-medium">Site link (optional)
                  <input className="input min-w-0 font-normal" maxLength={500} placeholder="/plan" value={draft.to ?? ''} onChange={e => change({ to: e.target.value })} />
                </label>
              </div>
              <div className="space-y-3 border-y border-line py-4">
                <label className="flex items-start gap-2.5">
                  <input className="mt-1 accent-[rgb(var(--accent))]" type="checkbox" checked={!draft.archiveOnly} onChange={e => change({ archiveOnly: !e.target.checked })} />
                  <span><b className="font-medium">Show in the one-time pop-up</b>
                    <span className="block text-xs text-muted">Readers who already dismissed this update won’t see it again.</span>
                  </span>
                </label>
                <label className="flex items-center gap-2.5">
                  <input className="accent-[rgb(var(--accent))]" type="checkbox" checked={!!draft.featured} onChange={e => change({ featured: e.target.checked })} />
                  Show a banner on the home screen{draft.course ? ` for ${draft.course}` : ''}
                </label>
              </div>
              {alert}
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button type="button" className="btn" onClick={() => edit(null)}>Cancel</button>
                <button className="btn-primary" disabled={!draft.title.trim() || !draft.blurb.trim()}>
                  <Check size={15} /> {busy ? 'Saving…' : draft.id ? 'Save changes' : 'Publish update'}
                </button>
              </div>
            </fieldset>
          </form>
          <aside className="min-w-0">
            <div className="label mb-3 flex items-center gap-2"><Eye size={16} /> Live preview</div>
            <div className="card break-words p-6">
              <time className="text-xs font-medium text-accent">{formatDate(draft.date)}</time>
              <h3 className="mt-1 text-lg font-semibold">{draft.title || 'Update title'}</h3>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">{draft.blurb || 'Your message will appear here.'}</p>
              {draft.to?.trim() && <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-accent">Open <ArrowRight size={14} /></span>}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">Changes go live as soon as you save. Every update appears in the news archive, regardless of its display date.</p>
          </aside>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Manage news" className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line p-5 sm:p-6">
        <div>
          <h2 className="text-xl font-bold">News &amp; updates</h2>
          <p className="mt-1 text-sm text-muted">Manage announcements in the toolbar archive and the one-time pop-up.</p>
        </div>
        <button className="btn-primary" disabled={busy || !items} onClick={() => edit(blank())}><Plus size={16} /> New update</button>
      </div>
      {notice && <p role="status" className="bg-good/10 px-6 py-3 text-sm font-medium text-good">{notice}</p>}
      {warning && <div className="px-6 pt-4">{alert}</div>}
      {!items?.length && !error && <p className="p-10 text-center text-sm text-muted">{items ? 'No updates yet.' : 'Loading updates…'}</p>}
      <ul className="divide-y divide-line">
        {items?.map(item => (
          <li key={item.id} className="flex flex-wrap items-center gap-4 p-5 sm:flex-nowrap sm:px-6">
            <div className="min-w-0 flex-auto sm:flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <time className="mr-1">{formatDate(item.date)}</time>
                {item.archiveOnly ? <span className="chip gap-1"><Newspaper size={12} /> Archive</span> :
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 font-medium text-accent"><Bell size={12} /> Pop-up</span>}
                {item.featured && <span className="chip gap-1"><House size={12} /> Home</span>}
              </div>
              <h3 className="break-words font-semibold">{item.title}</h3>
              <p className="mt-0.5 line-clamp-2 break-words text-sm text-muted">{item.blurb}</p>
            </div>
            {deleting === item.id ? (
              <div className="text-sm">
                <p className="mb-2 font-medium">Delete this update permanently?</p>
                <div className="flex justify-end gap-2">
                  <button className="btn btn-sm" disabled={busy} onClick={() => edit(null)}>Cancel</button>
                  <button className="btn btn-sm text-bad" disabled={busy} onClick={() => save(() => api.deleteNews(token, item.id), 'Update deleted.')}>Confirm delete</button>
                </div>
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-1">
                <button className="btn btn-sm" disabled={busy} onClick={() => edit(item)}><Pencil size={14} /> Edit</button>
                <button className="btn-ghost text-bad" aria-label={`Delete ${item.title}`} disabled={busy} onClick={() => { edit(null); setDeleting(item.id); }}><Trash2 size={16} /></button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
