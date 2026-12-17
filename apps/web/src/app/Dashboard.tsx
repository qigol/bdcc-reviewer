import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CourseIcon } from './CourseIcon';
import { TermBanner } from './TermBanner';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarClock, CalendarDays, Dumbbell, ChevronRight, BookOpen, PlayCircle, Repeat, Sparkles, Target, X } from 'lucide-react';
import { useNews } from './NewsProvider';
import type { Highlight } from './highlights';
import { useBackupDue } from '../storage/persist';
import type { ModuleIndex } from '@kodigo/schema';
import { useModuleStore } from '../modules/store';
import { useCourses } from '../modules/courses';
import { useModuleIndex } from '../modules/useIndex';
import { levelOf, LEVEL_COLOR, useAllProgress, useDueReviews, useMastery, useSetting } from '../storage/progress';
import { workbenchShortLabel } from '@kodigo/schema';
import { Ring } from './Ring';
import { ExamCountdowns, PlanItems, fmtMinutes } from './PlanPage';
import { usePlan } from '../plan/usePlan';
import { ModuleIcon } from './icons';
import { Markdown } from '../lib/md';
import { cn, timeAgo } from '../lib/util';
import { useChristmas } from '../christmas/useChristmas';
import { christmasHighlight } from '../christmas/banner';
import { SeasonGreeting } from '../season/SeasonGreeting';
import { HellWeekCalendar } from '../season/HellWeekCalendar';
import { groupByAssessment } from '../modules/courseGroups';

export function Dashboard() {
  const store = useModuleStore();
  const { mods } = useModuleIndex();
  const { terms, courses, courseOf } = useCourses();

  const mastery = useMastery();
  const due = useDueReviews();
  const [last] = useSetting('lastLocation');
  const { plan, loading: planLoading } = usePlan();
  const nav = useNavigate();
  const xmas = christmasHighlight(useChristmas());
  const backup = useBackupDue();
  const { items } = useNews();
  const featured = (items ?? []).filter(h => h.featured && (!h.course || courses.some(g => g.course === h.course)))
    .map((item): Highlight => ({ ...item, badge: 'New' }));
  const weak = mastery
    .filter((m) => m.n >= 1)
    .map((m) => {
      const [mid, sid] = m.skillKey.split(':');
      const mod = mods.find((x) => x.id === mid);
      return { ...m, mid, sid, label: mod?.manifest.skills.find((s) => s.id === sid)?.label ?? sid, mod };
    })
    .filter((m) => m.mod)
    .sort((a, b) => a.effective - b.effective)
    .slice(0, 6)
    .map((m) => ({ ...m, course: courseOf(m.mid) ?? '' }));
  const weakCourses = [...new Set(weak.map((w) => w.course))];
  const multiCourse = courses.length > 1;
  const q = (course: string) => encodeURIComponent(course);

  const [params, setParams] = useSearchParams();
  const focused = params.get('course');
  const courseMastery = (g: (typeof courses)[number]) => {
    const skills = g.modules.flatMap((e) => (mods.find((m) => m.id === e.id)?.manifest.skills ?? []).map((s) => mastery.find((x) => x.skillKey === `${e.id}:${s.id}`)));
    return skills.reduce((a, s) => a + (s?.effective ?? 0), 0) / (skills.length || 1);
  };

  if (store.listError) return (
    <div className="mx-auto max-w-xl p-10"><div className="card p-5"><div className="mb-1 flex items-center gap-2 font-semibold text-bad"><AlertTriangle size={18} /> Can't reach the Qdigo server</div><p className="text-sm text-muted">{store.listError}</p></div></div>
  );

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6">
      <SeasonGreeting />
      <HellWeekCalendar />
      <Highlights items={[...(xmas ? [xmas] : []), ...(backup ? [BACKUP_HIGHLIGHT] : []), ...featured]} />
      <div className="card mb-7 flex flex-wrap items-center gap-4 px-5 py-4">
        <div className="flex min-w-0 flex-auto items-center gap-3">
          <PlayCircle className="shrink-0 text-accent" size={28} />
          <div className="min-w-0">
            <div className="text-sm font-semibold">{last ? 'Resume studying' : 'Start studying'}</div>
            <div className="truncate text-sm text-muted">{last ? `${last.title ?? last.path} · ${timeAgo(last.at)}` : 'Choose a course to explore its modules.'}</div>
          </div>
          {last && <button className="btn" onClick={() => nav(last.path)}>Continue <ArrowRight size={15} /></button>}
        </div>
        {plan.exams.length ? <ExamCountdowns exams={plan.exams} compact /> :
          <Link to="/settings" className="flex items-center gap-2 text-sm text-muted hover:text-accent">
            <CalendarClock size={17} /> Add your exams
          </Link>}
        <Link className="btn" to="/review"><Repeat size={15} /> Reviews due <b className="ml-1 rounded bg-panel2 px-1.5">{due.length}</b></Link>
      </div>
      {plan.exams.some((e) => e.daysLeft >= 0) && (
        <div className="card mb-6 p-4" data-testid="today-plan">
          <div className="mb-2 flex items-center gap-2">
            <h2 className="mr-auto flex items-center gap-2 font-semibold"><CalendarDays size={18} className="text-accent" /> Today's plan {plan.days[0] && <span className="text-xs font-normal text-muted">{fmtMinutes(plan.days[0].minutes)}</span>}</h2>
            <Link to="/plan" className="btn btn-sm">Full plan <ArrowRight size={14} /></Link>
          </div>
          {planLoading ? <div className="h-16 animate-pulse rounded-lg bg-panel2" /> : <PlanItems items={plan.days[0]?.items ?? []} exams={plan.exams} />}
          {plan.exams.some((e) => e.unscheduledMinutes > 0) && <div className="mt-2 flex items-center gap-1.5 text-xs text-warn"><AlertTriangle size={13} /> Not everything fits before your exams. <Link to="/plan" className="underline">See the plan</Link></div>}
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">My courses</h2>
        <button className="btn-primary" onClick={() => nav('/quiz')}><Dumbbell size={16} /> Build a quiz</button>
      </div>
      {terms.map(term => (
        <section key={term.name} aria-label={term.name} className="mb-8">
          <TermBanner term={term} />
          {store.listLoaded && !term.courses.length && <p className="text-sm text-muted">No courses available.</p>}
          <div className={cn('grid gap-3 sm:grid-cols-2', term.courses.length === 5 ? 'md:grid-cols-3 lg:grid-cols-5' : 'lg:grid-cols-4')}>
            {term.courses.map(g => {
              const percent = Math.round(courseMastery(g) * 100);
              return (
                <button key={g.course} type="button" aria-haspopup="dialog" data-testid="course-card" data-course={g.course}
                  onClick={() => setParams({ course: g.course }, { replace: true })}
                  className="card group p-4 text-left transition hover:border-accent/50 hover:shadow-md">
                  <span className="flex items-center gap-3">
                    <CourseIcon course={g.course} />
                    <span className="min-w-0 flex-1 break-words">
                      <span className="block text-lg font-bold">{g.course}</span>
                      <span className="block text-sm text-muted">{g.modules.length ? `${g.modules.length} module${g.modules.length === 1 ? '' : 's'}` : 'No modules yet'}</span>
                    </span>
                    <ChevronRight size={18} className="text-muted group-hover:text-accent" />
                  </span>
                  {!!g.modules.length && <span className="mt-5 block">
                    <span className="mb-2 flex justify-between text-xs text-muted">Mastery <b>{percent}%</b></span>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full bg-good" style={{ width: percent + '%' }} /></span>
                  </span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {focused && <CourseDialog course={focused} onClose={() => setParams({}, { replace: true })} />}

      {weak.length > 0 && (
        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Target size={18} /> Weakest skills</h2>
            <div className="flex flex-wrap gap-2">
              {weakCourses.map((c) => <button key={c} className="btn" onClick={() => nav(`/quiz?course=${q(c)}&mode=weak&start=1`)}>Practice {multiCourse ? `${c} ` : ''}weak spots</button>)}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {weak.map((w) => {
              const lvl = levelOf(w.effective, w.n);
              return (
                <div key={w.skillKey} className="card flex items-center gap-3 px-3 py-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: w.mod!.manifest.color }} />
                  <span className="flex-1 text-sm"><b>{w.label}</b> <span className="text-muted">· {multiCourse ? `${w.course} · ` : ''}{w.mod!.manifest.shortTitle}</span></span>
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line"><div className={cn('h-full', LEVEL_COLOR[lvl])} style={{ width: `${w.effective * 100}%` }} /></div>
                  <span className="w-16 text-right text-xs text-muted">{lvl}</span>
                  <Link className="btn btn-sm" to={`/quiz?modules=${w.mid}&skills=${w.mid}:${w.sid}&start=1`}>Drill</Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const DISMISSED_KEY = 'kodigo-dismissed-highlights';
const readDismissed = (): string[] => { try { return JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]'); } catch { return []; } };

const BACKUP_HIGHLIGHT: Highlight = { id: 'backup-progress', title: 'Back up your progress', blurb: 'Your progress lives only in this browser, which may clear it under storage pressure. Download a copy in Settings.', to: '/settings', badge: 'Today' };

function Highlights({ items }: { items: Highlight[] }) {
  const [dismissed, setDismissed] = useState(readDismissed);
  const shown = items.filter((h) => !dismissed.includes(h.id));
  if (!shown.length) return null;
  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    try { localStorage.setItem(DISMISSED_KEY, JSON.stringify(next)); } catch {}
  };
  return (
    <section className="mb-6 grid gap-3" aria-label="What's new" data-testid="highlights">
      {shown.map((h) => {
        const body = (
          <>
            {h.festive ? <span className="shrink-0 text-[28px] leading-none" aria-hidden>🎄</span> : <Sparkles className="shrink-0 text-accent" size={28} />}
            <div className="min-w-0 flex-1 break-words">
              <div className="flex flex-wrap items-center gap-2">
                <span className="label">{h.course ? `${h.course} · ` : ''}{h.festive ? 'Christmas countdown' : "What's new"}</span>
                <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', h.to ? 'tone-good mark-bg' : 'tone-accent mark-bg')}>{h.badge}</span>
              </div>
              <div className="font-semibold">{h.title}</div>
              <div className="text-sm text-muted">{h.blurb}</div>
            </div>
            {h.to && <span className="btn-primary hidden sm:inline-flex">{h.festive ? 'Open' : 'Try it'} <ArrowRight size={15} /></span>}
          </>
        );
        return (
          <div key={h.id} className={cn('card relative overflow-hidden', h.festive ? 'border-[rgb(var(--xmas-red)/0.4)]' : 'border-accent/40')} data-highlight={h.id}>
            <div className={cn('absolute inset-y-0 left-0', h.festive ? 'xmas-stripe w-1.5' : 'w-1 bg-accent')} />
            {h.to
              ? <Link to={h.to} className="flex items-center gap-3 p-4 pr-10 transition hover:bg-panel2">{body}</Link>
              : <div className="flex items-center gap-3 p-4 pr-10">{body}</div>}
            <button className="btn-ghost btn-sm absolute right-1.5 top-1.5" onClick={() => dismiss(h.id)} title="Dismiss" aria-label={`Dismiss ${h.title}`}><X size={14} /></button>
          </div>
        );
      })}
    </section>
  );
}

export function CourseDialog({ course, onClose }: { course: string; onClose: () => void }) {
  const { terms } = useCourses();
  const term = terms.find(t => t.courses.some(g => g.course === course));
  const group = term?.courses.find(g => g.course === course);
  const { mods, errors } = useModuleIndex();
  const progress = useAllProgress();
  const mastery = useMastery();
  const ref = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  const initial = useRef(location);
  useEffect(() => {
    if (initial.current !== location) onClose();
  }, [location]);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [group]);
  if (!group) return null;
  const count = group.modules.length;
  const sections = groupByAssessment(group.modules);
  return createPortal(
    <dialog ref={ref} id="course-panel" aria-label={course + ' modules'} onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto max-h-[85dvh] w-[min(94vw,640px)] overflow-y-auto rounded-2xl bg-panel text-ink shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm">
      <div>
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-panel p-5">
          <CourseIcon course={course} />
          <div className="flex-1">
            <p className="text-xs text-muted">{term?.name} · {count} module{count === 1 ? '' : 's'}</p>
            <h2 className="text-xl font-bold">{course}</h2>
          </div>
          {!!count && <Link className="btn" to={`/quiz?course=${encodeURIComponent(course)}`} aria-label={`Quiz on ${course}`}><Dumbbell size={16} /> Quiz</Link>}
          <button className="btn-ghost p-2" aria-label="Close" onClick={onClose}><X size={19} /></button>
        </div>
        {count === 0 && <div className="py-14 text-center"><BookOpen className="mx-auto mb-3 text-muted" size={32} /><p className="font-semibold">No modules yet</p></div>}
        <div className="divide-y divide-line px-5">
          {sections.map(section => (
            <div key={section.assessment ?? '-'} className="divide-y divide-line" data-testid="assessment-group">
              {sections.length > 1 && <h3 className="label bg-panel2 px-2 py-1.5">{section.assessment ?? 'Other modules'}</h3>}
              {section.modules.map(m => {
                const mod = mods.find(x => x.id === m.id);
                return <div key={m.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <Link to={`/m/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:text-accent">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white" style={{ background: m.color ?? 'rgb(var(--accent))' }}><ModuleIcon name={m.icon} size={18} /></span>
                      <span className="min-w-0"><b className="block text-sm">{m.shortTitle}</b><span className="block text-xs text-muted">{m.title}</span></span>
                    </Link>
                    <Link className="btn btn-sm" to={`/m/${m.id}/path`}>Study <ArrowRight size={13} /></Link>
                  </div>
                  {errors[m.id] && <p className="text-sm text-bad">{errors[m.id]}</p>}
                  {mod && <details className="ml-12 mt-1 text-xs text-muted">
                    <summary className="cursor-pointer hover:text-accent">Progress &amp; practice</summary>
                    <ModuleCard mod={mod} progress={progress} mastery={mastery} />
                  </details>}
                </div>;
              })}
            </div>
          ))}
        </div>
      </div>
    </dialog>, document.body);
}

function ModuleCard({ mod, progress, mastery }: { mod: ModuleIndex; progress: ReturnType<typeof useAllProgress>; mastery: ReturnType<typeof useMastery> }) {
  const m = mod.manifest;
  const p = progress.filter((x) => x.moduleId === mod.id);
  const scenes = mod.scenes.length || 1;
  const intuition = p.filter((x) => x.tab === 'intuition' && x.status === 'done').length / scenes;
  const math = p.filter((x) => x.tab === 'math-code').length / (mod.sections.length || 1);
  const decisions = mod.application.decisions;
  const appDone = p.filter((x) => x.tab === 'application' && x.status === 'done' && (decisions.includes(x.itemId) || x.itemId === 'explain-back')).length / (decisions.length + 1);
  const skills = m.skills.map((s) => mastery.find((x) => x.skillKey === `${mod.id}:${s.id}`));
  const quiz = skills.reduce((a, s) => a + (s?.effective ?? 0), 0) / (skills.length || 1);
  return (
    <div className="py-2">
        <Markdown text={m.summary} raw className="mt-2 line-clamp-3 text-sm text-muted" />
        <div className="mt-3 flex justify-between px-1">
          <Ring value={intuition} label="Intuition" color={m.color} />
          <Ring value={math} label={workbenchShortLabel(m)} color={m.color} />
          <Ring value={appDone} label="Apply" color={m.color} />
          <Ring value={quiz} label="Mastery" color="rgb(var(--good))" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1" title="skill mastery">
          {m.skills.map((s, i) => {
            const sk = skills[i];
            const lvl = levelOf(sk?.effective ?? 0, sk?.n ?? 0);
            return <span key={s.id} title={`${s.label}: ${lvl}`} className={cn('h-1.5 flex-1 rounded-full', LEVEL_COLOR[lvl])} />;
          })}
        </div>
        <Link to={`/quiz?modules=${mod.id}&start=1`} className="btn mt-3"><Dumbbell size={14} /> Practice</Link>
    </div>
  );
}
