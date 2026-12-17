import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, Flower2, Leaf } from 'lucide-react';
import type { Term } from '../modules/courseGroups';
import { CourseIcon } from './CourseIcon';
import { cn } from '../lib/util';

export function TermMenu({ term, open, onOpenChange, onChoose }: {
  term: Term; open: boolean; onOpenChange: (open: boolean) => void; onChoose: (course: string) => void;
}) {
  const loc = useLocation();
  const Season = term.name.endsWith('Fall') ? Leaf : Flower2;
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [focus, setFocus] = useState(0);
  const current = term.courses.find(g => g.modules.some(m => loc.pathname.split('/')[1] === 'm' && loc.pathname.split('/')[2] === m.id));
  const itemCount = term.courses.length;

  // place under the trigger, clamped to the viewport (16px gutter)
  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const place = () => {
      const r = btn.current!.getBoundingClientRect();
      const width = Math.min(276, window.innerWidth - 32);
      const left = Math.max(16, Math.min(r.left, window.innerWidth - width - 16));
      setPos({ top: r.bottom + 6, left, width });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  // close on outside click, scroll of the page, or route change
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !btn.current?.contains(t)) onOpenChange(false);
    };
    const scroll = (e: Event) => { if (!menu.current?.contains(e.target as Node)) onOpenChange(false); };
    document.addEventListener('pointerdown', down);
    window.addEventListener('scroll', scroll, true);
    return () => { document.removeEventListener('pointerdown', down); window.removeEventListener('scroll', scroll, true); };
  }, [open]);
  useEffect(() => { if (open) onOpenChange(false); }, [loc.pathname, loc.search]);

  // keyboard: focus the current course (or the first) when opening
  useEffect(() => {
    if (!open) return;
    const i = current ? term.courses.indexOf(current) : 0;
    setFocus(i);
    requestAnimationFrame(() => menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]')[i]?.focus());
  }, [open]);
  const move = (i: number) => {
    if (!itemCount) return;
    const n = ((i % itemCount) + itemCount) % itemCount;
    setFocus(n);
    menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]')[n]?.focus();
  };
  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(focus + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(focus - 1); }
    else if (e.key === 'Home') { e.preventDefault(); move(0); }
    else if (e.key === 'End') { e.preventDefault(); move(itemCount - 1); }
    else if (e.key === 'Escape') { e.preventDefault(); onOpenChange(false); btn.current?.focus(); }
    else if (e.key === 'Tab') onOpenChange(false);
  };

  const menuId = `term-menu-${term.name.replace(/[^A-Za-z0-9_-]/g, '_')}`;
  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        data-testid="term-menu"
        data-term={term.name}
        onClick={() => onOpenChange(!open)}
        onKeyDown={(e) => {
          if (!open) { if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenChange(true); } }
          // focus may still be on the trigger right after opening: menu keys (Escape, arrows) work from here too
          else if (e.key !== 'Enter' && e.key !== ' ') onMenuKey(e);
        }}
        className={cn('flex items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-lg px-1.5 sm:px-2.5 py-1.5 text-sm font-medium transition', current || open ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink')}
      >
        <Season size={16} className={Season === Leaf ? 'text-orange-500' : 'text-teal-500'} />
        <span>{term.name}</span>
        <ChevronDown size={14} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && pos && createPortal(
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={`${term.name} courses`}
          onKeyDown={onMenuKey}
          className="card fixed z-50 overflow-hidden p-1 shadow-2xl"
          style={{ top: pos.top, left: pos.left, width: pos.width }}
        >
          <div className="max-h-[65vh] overflow-y-auto">
            {term.courses.map(({ course, modules }, i) => (
              <button key={course} type="button" role="menuitem" aria-haspopup="dialog"
                tabIndex={focus === i ? 0 : -1} onFocus={() => setFocus(i)}
                onClick={() => { onOpenChange(false); btn.current?.focus(); onChoose(course); }}
                className={cn('flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm outline-none hover:bg-panel2 focus-visible:bg-panel2', current?.course === course && 'text-accent')}>
                <CourseIcon course={course} small />
                <span className="flex-1 font-semibold">{course}</span>
                <span className="text-xs text-muted">{modules.length} module{modules.length === 1 ? '' : 's'}</span>
                <ChevronRight size={14} className="text-muted" />
              </button>
            ))}
            {!itemCount && <p className="p-3 text-sm text-muted">No courses available</p>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
