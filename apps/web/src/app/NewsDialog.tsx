import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, Newspaper, X } from 'lucide-react';
import { useNews } from './NewsProvider';
import type { NewsItem } from '@kodigo/schema';
import { markSeen, unreadNews } from './news';

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function News() {
  const { items, error, refresh } = useNews();
  if (!items) return <button className="btn-ghost btn-sm" title={error ? 'Retry loading news' : 'Loading news'} disabled={!error} onClick={refresh}><Newspaper size={17} /></button>;
  return <LoadedNews feed={items} />;
}

function LoadedNews({ feed }: { feed: NewsItem[] }) {
  const { refresh, error } = useNews();
  const [unread] = useState(() => unreadNews(feed));
  const [view, setView] = useState<'new' | 'archive' | null>(unread.length ? 'new' : null);
  const dialog = useRef<HTMLDialogElement>(null);
  const isNew = view === 'new';
  const items = isNew ? unread : feed;

  useEffect(() => {
    const el = dialog.current;
    if (!el || !view) return;
    el.showModal();
    return () => el.close();
  }, [view]);

  const close = () => {
    if (isNew) markSeen(unread);
    setView(null);
  };

  return (
    <>
      <button type="button" className="btn-ghost btn-sm" title="News & updates" aria-label="News & updates"
        aria-haspopup="dialog" onClick={() => { setView('archive'); refresh(); }}>
        <Newspaper size={17} />
      </button>
      {view && createPortal(
        <dialog ref={dialog} aria-labelledby="news-heading" onCancel={close}
          onClick={e => { if (e.target === e.currentTarget) close(); }}
          className="m-auto max-h-none w-[min(92vw,540px)] overflow-hidden rounded-2xl bg-panel text-ink shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm">
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-center gap-3 border-b border-line p-5">
              <span className="rounded-xl bg-accent/10 p-2.5 text-accent"><Newspaper size={22} /></span>
              <div className="flex-1">
                <h2 id="news-heading" className="text-xl font-bold">{isNew ? 'What’s new' : 'News & updates'}</h2>
                <p className="text-sm text-muted">{items.length} {isNew ? 'new ' : ''}update{items.length === 1 ? '' : 's'}</p>
              </div>
              <button className="btn-ghost p-2" aria-label="Close news" onClick={close}><X size={18} /></button>
            </div>
            <div className="min-h-0 divide-y divide-line overflow-y-auto overscroll-contain px-6" tabIndex={0} role="region" aria-label="Updates">
              {error && <p className="py-4 text-sm text-bad">Couldn’t refresh updates. <button onClick={refresh} className="underline">Retry</button></p>}
              {!items.length && <p className="py-8 text-center text-sm text-muted">No updates yet.</p>}
              {items.map(item => (
                <article key={item.id} className="break-words py-5">
                  <time className="text-xs font-medium text-accent" dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time>
                  <h3 className="mt-1 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">{item.blurb}</p>
                  {item.to && <Link to={item.to} onClick={close} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
                    Open <ArrowRight size={14} />
                  </Link>}
                </article>
              ))}
            </div>
            <div className="flex items-center justify-end gap-4 border-t border-line px-6 py-4">
              {isNew && <p className="mr-auto text-xs text-muted">Revisit these in News &amp; updates on the toolbar.</p>}
              <button className="btn-primary shrink-0 whitespace-nowrap px-5" onClick={close}>{isNew ? 'Got it' : 'Close'}</button>
            </div>
          </div>
        </dialog>, document.body)}
    </>
  );
}
