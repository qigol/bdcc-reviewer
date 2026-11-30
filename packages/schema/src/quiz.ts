/**
 * Quiz instances (template × seed) and answer checkers. Isomorphic, shared by the
 * web quiz runner and the validator's smoke test (guide §5.10, plan §9).
 */
import { createRng, hashSeed, approx } from '@kodigo/sdk';
import type { Template, Term, StageWidget, LessonRef, GeneratorOutput, NumericAnswer, Value } from './schemas';
import { getPath, resolveRefs, type Scope } from './interpolate';
import { amountOf, entryTotals, normAccount, type ExpectedEntry } from './journal';

export interface NumericSpec {
  value: number;
  tol: number;
  relTol?: number;
  accept: ('decimal' | 'fraction' | 'percent')[];
  /** read "(500)" as −500 (accounting). Default: only when the expected answer is negative */
  parenNegative?: boolean;
  /** answer in percent units: a typed "%" is stripped, and a bare decimal is also tried × 100 */
  percent?: boolean;
}
export interface ResolvedMisconception { value: number; feedback: string }

export interface QuizInstance {
  key: string;
  moduleId: string;
  templateId: string;
  seed: number;
  type: Template['type'];
  difficulty: 1 | 2 | 3;
  skills: string[];
  tags: string[];
  lessonRef?: LessonRef;
  scope: Scope;
  prompt: string;
  explanation: string;
  show?: StageWidget[];
  /** progressive hints (practice only) */
  hints?: string[];
  /** the template's `calculator` flag (see calculatorMode) */
  calculator?: boolean;
  // mcq / multi
  options?: string[];
  answer?: number | number[];
  optionFeedback?: Record<number, string>;
  // numeric
  numeric?: NumericSpec;
  misconceptions?: ResolvedMisconception[];
  // code-fill
  code?: string;
  lang?: string;
  blanks?: Record<string, { accept?: string[]; regex?: string; hint?: string }>;
  // match
  pairs?: [string, string][];
  rightOrder?: number[];
  // order (with distractors: items = the right lines in order, then the decoys; nCorrect = how many are right)
  items?: string[];
  startOrder?: number[];
  nCorrect?: number;
  /** order / find-error: render the lines as code */
  codeLines?: boolean;
  // numeric: estimate-first choice
  estimate?: { prompt: string; options: string[]; answer: number; feedback?: string };
  // find-error
  lines?: string[];
  wrong?: number;
  fix?: NumericSpec;
  fixPrompt?: string;
  stepFeedback?: Record<number, string>;
  // two-tier
  reasonPrompt?: string;
  reasons?: string[];
  reasonAnswer?: number;
  reasonFeedback?: Record<number, string>;
  // explain
  model?: string;
  checklist?: string[];
  // case
  parts?: QuizInstance[];
  // hand-calc
  steps?: { prompt: string; numeric: NumericSpec; misconceptions: ResolvedMisconception[]; hint?: string }[];
  // journal-entry
  accounts?: string[];
  entries?: ExpectedEntry[];
  // schedule-fill
  schedule?: { columns?: string[]; rows: QuizScheduleCellRow[] };
  /** money / amount tolerance for journal-entry and schedule-fill */
  amountTol?: { tol: number; relTol: number };
  /** problems found while building (unresolved vars …) */
  problems: string[];
}

export interface QuizScheduleCellRow {
  label: string;
  indent?: number;
  style?: 'line' | 'heading' | 'subtotal' | 'total';
  format?: 'money' | 'number' | 'pct' | 'ratio' | 'units';
  /** one entry per column (a single-column schedule has one) */
  cells: (number | string | null)[];
  blank: boolean;
  /** columns of a blank row that are printed, not asked */
  given?: number[];
  tol?: number;
}

export interface BuildContext {
  moduleId: string;
  /** dataset id → payload */
  datasets: Record<string, any>;
}

function numSpec(a: NumericAnswer, scope: Scope, problems: string[], where: string): NumericSpec {
  let value = a.value as number;
  if (a.var !== undefined) {
    const r = getPath(scope, a.var);
    if (!r.found) problems.push(`${where}: answer var "${a.var}" is not in scope`);
    value = r.value;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) problems.push(`${where}: answer is not a finite number (${JSON.stringify(value)})`);
  return { value, tol: a.tol ?? defaultTol(value), relTol: a.relTol, accept: a.accept ?? ['decimal', 'fraction'], percent: a.percent };
}

/**
 * A generator's misconceptions that belong to this answer: those keyed `for` this answer var, plus unkeyed ones.
 * Hand-calc steps (`stepsOnly`) take only keyed ones, so a step never gets another step's feedback.
 */
function genMiscFor(gen: GeneratorOutput | undefined, answerVar: string | undefined, stepsOnly = false) {
  return (gen?.misconceptions ?? []).filter((m) => {
    if (m.for === undefined) return !stepsOnly;
    const fors = Array.isArray(m.for) ? m.for : [m.for];
    return answerVar !== undefined && fors.includes(answerVar);
  }).map(({ var: v, value, feedback }) => ({ var: v, value, feedback }));
}

function resolveMisc(list: { var?: string; value?: number; feedback: string }[] | undefined, scope: Scope, problems: string[], where: string): ResolvedMisconception[] {
  const out: ResolvedMisconception[] = [];
  for (const m of list ?? []) {
    let v = m.value;
    if (m.var !== undefined) {
      const r = getPath(scope, m.var);
      if (!r.found) { problems.push(`${where}: misconception var "${m.var}" is not in scope`); continue; }
      v = r.value;
    }
    if (typeof v !== 'number' || !Number.isFinite(v)) { problems.push(`${where}: misconception value is not finite`); continue; }
    out.push({ value: v, feedback: m.feedback });
  }
  return out;
}

/** How many scenarios a template has (its own fields count as scenario 0). */
export function variantCount(t: Template): number {
  return 'variants' in t && t.variants?.length ? t.variants.length + 1 : 1;
}

/** The template with scenario `k` applied (0 = the template's own fields). */
export function withVariant(t: Template, k: number): Template {
  if (!('variants' in t) || !t.variants?.length || k <= 0) return t;
  const v = t.variants[(k - 1) % t.variants.length];
  const picked = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined));
  return { ...t, optionFeedback: undefined, ...(t.type === 'two-tier' && v.reasons ? { reasonFeedback: undefined } : {}), ...picked } as Template;
}

/** The scenario an attempt gets: fixed by template id and seed, so a resumed or reviewed question rebuilds the same one. */
export function variantIndex(t: Template, seed: number): number {
  const n = variantCount(t);
  return n > 1 ? createRng(hashSeed(`${t.id}:${seed}:variant`)).int(0, n - 1) : 0;
}

const badKeys = (fb: Record<string, unknown> | undefined, n: number) => Object.keys(fb ?? {}).filter((k) => !(Number.isInteger(Number(k)) && Number(k) >= 0 && Number(k) < n));

export function buildInstance(ctx: BuildContext, t0: Template, seed: number, gen?: GeneratorOutput, variant?: number): QuizInstance {
  const t = withVariant(t0, variant ?? variantIndex(t0, seed));
  const problems: string[] = [];
  const scope: Scope = {};
  for (const d of t.data ?? []) scope[d] = ctx.datasets[d];
  if (gen?.vars) Object.assign(scope, gen.vars);
  const rng = createRng(hashSeed(`${t.id}:${seed}:layout`));
  const inst: QuizInstance = {
    key: `${ctx.moduleId}/${t.id}`,
    moduleId: ctx.moduleId,
    templateId: t.id,
    seed,
    type: t.type,
    difficulty: t.difficulty,
    skills: t.skills,
    tags: t.tags,
    lessonRef: t.lessonRef,
    scope,
    prompt: t.prompt,
    explanation: t.explanation,
    show: t.show,
    hints: t.hints,
    calculator: t.calculator,
    problems,
  };
  switch (t.type) {
    case 'mcq':
    case 'multi': {
      const options = (gen?.options ?? t.options ?? []).slice();
      const answer: any = gen?.answer ?? t.answer;
      if (!options.length) problems.push('no options');
      if (t.type === 'mcq' && typeof answer !== 'number') problems.push('mcq needs a numeric answer index');
      if (t.type === 'multi' && !Array.isArray(answer)) problems.push('multi needs an array of answer indexes');
      const fb: Record<number, string> = {};
      if (t.optionFeedback) for (const [k, v] of Object.entries(t.optionFeedback)) fb[Number(k)] = v;
      let perm = options.map((_, i) => i);
      if (t.shuffle !== false) perm = rng.shuffle(perm);
      inst.options = perm.map((i) => options[i]);
      const map = (i: number) => perm.indexOf(i);
      inst.answer = Array.isArray(answer) ? answer.map(map).sort((a, b) => a - b) : typeof answer === 'number' ? map(answer) : undefined;
      inst.optionFeedback = Object.fromEntries(Object.entries(fb).map(([k, v]) => [map(Number(k)), v]));
      const idx = Array.isArray(answer) ? answer : [answer];
      if (idx.some((i: any) => typeof i !== 'number' || i < 0 || i >= options.length)) problems.push('answer index out of range');
      if (new Set(options).size !== options.length) problems.push(`options are not distinct: ${JSON.stringify(options)}`);
      for (const k of badKeys(t.optionFeedback, options.length)) problems.push(`optionFeedback key "${k}" is not an option index`);
      break;
    }
    case 'numeric':
      inst.numeric = numSpec(t.answer, scope, problems, 'answer');
      inst.misconceptions = resolveMisc([...(t.misconceptions ?? []), ...genMiscFor(gen, t.answer.var)], scope, problems, 'misconception');
      if (t.estimate) {
        const options = resolveRefs(t.estimate.options, scope) as unknown;
        const answer = resolveRefs(t.estimate.answer, scope) as unknown;
        if (!Array.isArray(options) || options.length < 2 || !options.every((o) => typeof o === 'string')) problems.push('estimate.options must resolve to ≥ 2 strings');
        else if (typeof answer !== 'number' || answer < 0 || answer >= options.length) problems.push('estimate.answer is not an option index');
        else inst.estimate = { prompt: t.estimate.prompt, options: options as string[], answer, feedback: t.estimate.feedback };
      }
      break;
    case 'code-fill':
      inst.code = t.code;
      inst.lang = t.lang ?? 'python';
      inst.blanks = t.blanks;
      break;
    case 'find-error': {
      const lines = resolveRefs(t.steps, scope) as unknown;
      const wrong = resolveRefs(t.wrong, scope) as unknown;
      if (!Array.isArray(lines) || lines.length < 3 || !lines.every((l) => typeof l === 'string')) { problems.push('steps must resolve to ≥ 3 strings'); break; }
      if (typeof wrong !== 'number' || !Number.isInteger(wrong) || wrong < 0 || wrong >= lines.length) problems.push(`wrong must be a step index (got ${JSON.stringify(wrong)})`);
      inst.lines = lines as string[];
      inst.wrong = wrong as number;
      inst.codeLines = t.code;
      inst.stepFeedback = t.stepFeedback ? Object.fromEntries(Object.entries(t.stepFeedback).map(([k, v]) => [Number(k), v])) : undefined;
      for (const k of badKeys(t.stepFeedback, (lines as string[]).length)) problems.push(`stepFeedback key "${k}" is not a step index`);
      if (t.fix) {
        inst.fix = numSpec(t.fix, scope, problems, 'fix');
        inst.fixPrompt = t.fixPrompt;
        inst.misconceptions = resolveMisc([...(t.misconceptions ?? []), ...genMiscFor(gen, t.fix.var, true)], scope, problems, 'misconception');
      }
      break;
    }
    case 'two-tier': {
      const options = resolveRefs(t.options, scope) as unknown;
      const reasons = resolveRefs(t.reasons, scope) as unknown;
      const answer = resolveRefs(t.answer, scope) as unknown;
      const reasonAnswer = resolveRefs(t.reasonAnswer, scope) as unknown;
      const strs = (x: unknown) => Array.isArray(x) && x.length >= 2 && x.every((o) => typeof o === 'string');
      if (!strs(options) || !strs(reasons)) { problems.push('options and reasons must resolve to ≥ 2 strings each'); break; }
      const o = options as string[], r = reasons as string[];
      if (typeof answer !== 'number' || answer < 0 || answer >= o.length) problems.push('answer is not an option index');
      if (typeof reasonAnswer !== 'number' || reasonAnswer < 0 || reasonAnswer >= r.length) problems.push('reasonAnswer is not a reason index');
      if (new Set(o).size !== o.length || new Set(r).size !== r.length) problems.push('options/reasons are not distinct');
      for (const k of badKeys(t.optionFeedback, o.length)) problems.push(`optionFeedback key "${k}" is not an option index`);
      for (const k of badKeys(t.reasonFeedback, r.length)) problems.push(`reasonFeedback key "${k}" is not a reason index`);
      const po = t.shuffle === false ? o.map((_, i) => i) : rng.shuffle(o.map((_, i) => i));
      const pr = t.shuffle === false ? r.map((_, i) => i) : rng.shuffle(r.map((_, i) => i));
      const fbOf = (src: Record<string, string> | undefined, perm: number[]) => Object.fromEntries(Object.entries(src ?? {}).map(([k, v]) => [perm.indexOf(Number(k)), v]));
      inst.options = po.map((i) => o[i]);
      inst.answer = po.indexOf(answer as number);
      inst.optionFeedback = fbOf(t.optionFeedback, po);
      inst.reasons = pr.map((i) => r[i]);
      inst.reasonAnswer = pr.indexOf(reasonAnswer as number);
      inst.reasonFeedback = fbOf(t.reasonFeedback, pr);
      inst.reasonPrompt = t.reasonPrompt;
      break;
    }
    case 'explain':
      inst.model = t.model;
      inst.checklist = t.checklist;
      break;
    case 'case': {
      // every part sees the same generator draw; generator options/answer belong to no single part, and only
      // misconceptions keyed `for` a part's answer var reach it (an unkeyed one would land on every numeric part)
      const partGen = gen ? { vars: gen.vars, misconceptions: (gen.misconceptions ?? []).filter((m) => m.for !== undefined) } : undefined;
      inst.parts = t.parts.map((part, i) => {
        const sub = { ...part, id: `${t.id}#${i + 1}`, skills: t.skills, difficulty: t.difficulty, tags: t.tags, generator: t.generator, data: t.data, explanation: part.explanation ?? '' } as Template;
        const pi = buildInstance(ctx, sub, seed, partGen);
        pi.problems.forEach((p) => problems.push(`part ${i + 1}: ${p}`));
        return pi;
      });
      break;
    }
    case 'match': {
      let pairs = t.pairs.slice();
      if (t.pick && t.pick < pairs.length) pairs = rng.sample(pairs, t.pick);
      inst.pairs = pairs as [string, string][];
      inst.rightOrder = rng.shuffle(pairs.map((_, i) => i));
      break;
    }
    case 'order': {
      const all = [...t.items, ...(t.distractors ?? [])];
      inst.items = all;
      inst.nCorrect = t.items.length;
      inst.codeLines = t.code;
      let order = rng.shuffle(all.map((_, i) => i));
      if (order.every((v, i) => v === i) && order.length > 1) order = [...order.slice(1), order[0]];
      inst.startOrder = order;
      if (new Set(all).size !== all.length) problems.push('items and distractors must all be different');
      break;
    }
    case 'hand-calc':
      inst.steps = t.steps.map((s, i) => ({
        prompt: s.prompt,
        numeric: numSpec(s.answer, scope, problems, `step ${i + 1}`),
        misconceptions: resolveMisc([...(s.misconceptions ?? []), ...genMiscFor(gen, s.answer.var, true)], scope, problems, `step ${i + 1}`),
        hint: s.hint,
      }));
      break;
    case 'journal-entry': {
      const accounts = resolveRefs(t.accounts, scope) as unknown;
      const entries = resolveRefs(t.entries, scope) as any;
      if (!Array.isArray(accounts) || !accounts.every((a) => typeof a === 'string')) problems.push('accounts must resolve to a list of account names');
      if (!Array.isArray(entries) || !entries.length) { problems.push('entries must resolve to a non-empty list'); break; }
      const list = (Array.isArray(accounts) ? accounts : []) as string[];
      const known = new Set(list.map(normAccount));
      inst.entries = entries.map((e: any, k: number) => {
        const lines = (e?.lines ?? []).map((l: any) => ({ account: String(l?.account ?? ''), debit: l?.debit === undefined ? null : amountOf(l.debit), credit: l?.credit === undefined ? null : amountOf(l.credit) }));
        lines.forEach((l: any, i: number) => {
          const v = l.debit ?? l.credit;
          if (v === null || !Number.isFinite(v)) problems.push(`entry ${k + 1} line ${i + 1}: amount is not a number`);
          if (!known.has(normAccount(l.account))) problems.push(`entry ${k + 1}: account "${l.account}" is not in accounts`);
        });
        if (lines.length < 2) problems.push(`entry ${k + 1}: needs at least two lines`);
        const tot = entryTotals({ lines });
        if (Math.abs(tot.debit - tot.credit) > 0.005) problems.push(`entry ${k + 1} does not balance (debits ${tot.debit}, credits ${tot.credit})`);
        return { date: e?.date, prompt: e?.prompt, lines };
      });
      if (new Set(list.map(normAccount)).size !== list.length) problems.push('accounts list has duplicates');
      inst.accounts = list;
      inst.amountTol = { tol: t.tol ?? 0.01, relTol: t.relTol ?? 0.0005 };
      break;
    }
    case 'schedule-fill': {
      const rows = resolveRefs(t.rows, scope) as any;
      if (!Array.isArray(rows) || rows.length < 2) { problems.push('rows must resolve to a list of at least two rows'); break; }
      const nCols = Math.max(1, t.columns?.length ?? 1);
      let blanks = 0;
      inst.schedule = {
        columns: t.columns,
        rows: rows.map((r: any, i: number) => {
          const cells = (r?.amounts ?? (r?.amount === undefined ? [] : [r.amount])) as any[];
          const blank = !!r?.blank;
          const given: number[] | undefined = Array.isArray(r?.given) ? r.given : undefined;
          if (blank) {
            blanks += cells.length - (given?.length ?? 0);
            if (!cells.length) problems.push(`row ${i + 1} is blank but has no amount to check`);
            cells.forEach((c, j) => { if (!given?.includes(j) && (typeof c !== 'number' || !Number.isFinite(c))) problems.push(`row ${i + 1} cell ${j + 1}: a blank's answer must be a number (got ${JSON.stringify(c)})`); });
          }
          if (cells.length && cells.length !== nCols && !(nCols === 1 && cells.length === 1)) problems.push(`row ${i + 1} has ${cells.length} amounts for ${nCols} column(s)`);
          return { label: String(r?.label ?? ''), indent: r?.indent, style: r?.style, format: r?.format, cells: cells.map((c) => (c === undefined ? null : c)), blank, given, tol: r?.tol };
        }),
      };
      if (!blanks) problems.push('schedule-fill needs at least one row with blank: true');
      inst.amountTol = { tol: t.tol ?? 0.01, relTol: t.relTol ?? 0.0005 };
      break;
    }
  }
  return inst;
}

// ------------------------------------------------------------ glossary auto-questions
export function glossaryTemplateIds(terms: Term[]): string[] {
  const ids: string[] = [];
  for (const t of terms) {
    ids.push(`glossary-def-${t.id}`, `glossary-term-${t.id}`);
    if (canProduce(t)) ids.push(`glossary-produce-${t.id}`);
    if (t.formula) ids.push(`glossary-formula-${t.id}`);
  }
  return ids;
}

/** The glossary question kinds and their type/difficulty, for the quiz builder's filters. */
export function glossaryKind(templateId: string): { type: 'mcq' | 'code-fill'; difficulty: 1 | 2 } {
  return templateId.startsWith('glossary-produce-') ? { type: 'code-fill', difficulty: 2 } : { type: 'mcq', difficulty: 1 };
}

/** Spellings accepted for a term: the term, its `aka`, and each without a parenthetical ("Support (absolute)" → "Support"). */
export function termSpellings(term: Pick<Term, 'term' | 'aka'>): string[] {
  const out = new Set<string>();
  for (const s of [term.term, ...(term.aka ?? [])]) {
    out.add(s);
    const bare = s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (bare) out.add(bare);
    // an abbreviation in parentheses, e.g. "Predetermined overhead rate (POHR)"
    for (const m of s.matchAll(/\(([A-Z][A-Z0-9]{1,7}s?)\)/g)) out.add(m[1]);
  }
  return [...out];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A produce question is only fair when the definition doesn't contain the answer. */
export function canProduce(term: Pick<Term, 'term' | 'aka' | 'short'>): boolean {
  const short = term.short ?? '';
  return !termSpellings(term).some((s) => s.length > 1 && new RegExp(`(^|[^A-Za-z])${escapeRe(s)}([^A-Za-z]|$)`, 'i').test(short));
}

/** Produce-the-term: the definition is shown and the learner types the term (a prose cloze). */
function glossaryProduce(moduleId: string, term: Term, templateId: string, seed: number): QuizInstance | null {
  if (!canProduce(term)) return null;
  const bare = term.term.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim() || term.term;
  const words = bare.split(/\s+/).filter(Boolean);
  const size = words.length > 1 ? `${words.length} words` : `${bare.replace(/[^A-Za-z0-9]/g, '').length} letters`;
  return {
    key: `${moduleId}/${templateId}`,
    moduleId,
    templateId,
    seed,
    type: 'code-fill',
    difficulty: 2,
    skills: term.skills?.length ? term.skills : [],
    tags: ['term'],
    lessonRef: term.lessonRef,
    scope: {},
    prompt: `Name the term from its definition.\n\n> ${term.short}`,
    explanation: `**${term.term}**: ${term.short}${term.long ? `\n\n${term.long}` : ''}`,
    code: 'The term is __BLANK_1__',
    lang: 'text',
    blanks: { '1': { accept: termSpellings(term), hint: `${bare.trim()[0]}… (${size})` } },
    problems: [],
  };
}

export function buildGlossaryInstance(moduleId: string, terms: Term[], templateId: string, seed: number): QuizInstance | null {
  const m = /^glossary-(def|term|formula|produce)-(.+)$/.exec(templateId);
  if (!m) return null;
  const [, kind, termId] = m;
  const term = terms.find((t) => t.id === termId);
  if (!term) return null;
  if (kind === 'produce') return glossaryProduce(moduleId, term, templateId, seed);
  if (terms.length < 2) return null;
  const rng = createRng(hashSeed(`${templateId}:${seed}`));
  const pool = terms.filter((t) => t.id !== termId && (kind !== 'formula' || t.formula));
  const others = rng.sample(pool, 3);
  const all = rng.shuffle([term, ...others]);
  const answer = all.indexOf(term);
  let prompt: string;
  let options: string[];
  if (kind === 'def') {
    prompt = `Which definition matches **${term.term}**?`;
    options = all.map((t) => t.short);
  } else if (kind === 'term') {
    prompt = `Which term is defined as: *${term.short}*`;
    options = all.map((t) => t.term);
  } else {
    prompt = `Which concept does this formula define?\n\n$$${term.formula}$$`;
    options = all.map((t) => t.term);
  }
  if (options.length < 2) return null;
  return {
    key: `${moduleId}/${templateId}`,
    moduleId,
    templateId,
    seed,
    type: 'mcq',
    difficulty: 1,
    skills: term.skills?.length ? term.skills : [],
    tags: ['term'],
    lessonRef: term.lessonRef,
    scope: {},
    prompt,
    explanation: `**${term.term}**: ${term.short}${term.long ? `\n\n${term.long}` : ''}`,
    options,
    answer,
    problems: [],
  };
}

// ------------------------------------------------------------ checkers
const CURRENCY = /^(?:₱|PHP|Php|P(?=\s*\d)|\$|€|£)\s*/;

/**
 * Read a typed number. Accepts currency symbols, thousands commas (`12,500`; a comma that isn't a
 * thousands separator, like `2,5`, is unreadable), fractions and percents per `accept`.
 * `parenNegative` (default true) reads the accounting `(1,200)` as −1,200; a fraction or percent in
 * parentheses, like `(2/3)`, is always plain grouping. Without `decimal` in `accept`, a plain number
 * is unreadable (e.g. `accept: ['percent']` insists on a typed `%`).
 */
export function parseNumber(raw: string, accept: NumericSpec['accept'] = ['decimal', 'fraction'], opts: { parenNegative?: boolean } = {}): number | null {
  if (raw === undefined || raw === null) return null;
  let s = String(raw).trim().replace(/^=\s*/, '').replace(/[−–]/g, '-');
  s = s.replace(/^(-?)\s*(?:₱|PHP|Php|P(?=\s*\d)|\$|€|£)\s*/, '$1');
  const paren = /^\((.+)\)$/.exec(s);
  if (paren) {
    const inner = paren[1].trim().replace(CURRENCY, '');
    const grouping = /[/%]/.test(inner) || opts.parenNegative === false;
    s = grouping ? inner : `-${inner}`;
  }
  // commas only as thousands separators
  if (s.includes(',')) {
    if (!/^-?\d{1,3}(,\d{3})+(\.\d+)?%?$/.test(s)) return null;
    s = s.replace(/,/g, '');
  }
  if (!s) return null;
  if (s.endsWith('%')) {
    if (!accept.includes('percent')) return null;
    const body = s.slice(0, -1).trim();
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(body)) return null;
    return Number(body) / 100;
  }
  const fr = /^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/.exec(s);
  if (fr) {
    if (!accept.includes('fraction')) return null;
    const d = Number(fr[2]);
    return d === 0 ? null : Number(fr[1]) / d;
  }
  if (!accept.includes('decimal')) return null;
  if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

const ALL_FORMS: NumericSpec['accept'] = ['decimal', 'fraction', 'percent'];
const FORM_NAME = { decimal: 'Decimals', fraction: 'Fractions', percent: 'Percentages' } as const;

/**
 * Why a typed number isn't accepted, when it is a real number written in a form this answer doesn't
 * take ("50%" where percent isn't accepted, "2/3" where only decimals are). Null when the input is
 * accepted, empty, or not a number at all (so half-typed input like "2/" shows nothing).
 * `percent: true` mirrors `checkNumeric`: a trailing "%" is always fine there.
 */
export function formMismatch(raw: string, accept: NumericSpec['accept'], opts: { percent?: boolean; parenNegative?: boolean } = {}): string | null {
  let s = String(raw ?? '').trim();
  if (!s) return null;
  let own = accept;
  if (opts.percent) {
    s = s.replace(/%\s*$/, '');
    own = accept.filter((a) => a !== 'percent').concat(['decimal']);
  }
  const p = { parenNegative: opts.parenNegative };
  if (parseNumber(s, own, p) !== null) return null;
  const v = parseNumber(s, ALL_FORMS, p);
  if (v === null) return null;
  const form = /%\s*\)?$/.test(s) ? 'percent' : s.includes('/') ? 'fraction' : 'decimal';
  const short = Number(v.toPrecision(4));
  const about = short === v ? '' : 'about ';
  const instead = own.includes('decimal') ? `type ${about}${short} instead`
    : own.includes('fraction') ? 'type it as a fraction, like 2/3'
    : `type ${about}${Number((v * 100).toFixed(2))}% instead`;
  return `${FORM_NAME[form]} aren't accepted here: ${instead}.`;
}

/** `formMismatch` for a numeric answer spec, with the same options `checkNumeric` uses. */
export const numericFormIssue = (raw: string, spec: NumericSpec) =>
  formMismatch(raw, spec.accept, { percent: spec.percent, parenNegative: spec.parenNegative ?? spec.value < 0 });

/**
 * Default absolute tolerance for a numeric answer: 0.01, but 10% of the answer for answers smaller
 * than 0.1, so typing 0 doesn't pass for an answer of 0.004.
 */
export function defaultTol(value: number): number {
  const a = Math.abs(value);
  return a > 0 && a < 0.1 ? Math.min(0.01, a * 0.1) : 0.01;
}

export function withinTol(x: number, target: number, tol: number, relTol?: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(target)) return false;
  const d = Math.abs(x - target);
  return d <= tol + 1e-12 || (relTol !== undefined && d <= relTol * Math.abs(target) + 1e-12);
}

export interface NumericResult {
  parsed: number | null;
  correct: boolean;
  score: number;
  feedback?: string;
}

export function checkNumeric(raw: string, spec: NumericSpec, misconceptions: ResolvedMisconception[] = []): NumericResult {
  const opts = { parenNegative: spec.parenNegative ?? spec.value < 0 };
  let parsed: number | null;
  let candidates: number[];
  if (spec.percent) {
    // percent units: "18.7%" and "18.7" mean 18.7; a bare "0.187" is also tried as 18.7
    const s = String(raw ?? '').trim();
    const pct = /%\s*$/.test(s);
    parsed = parseNumber(pct ? s.replace(/%\s*$/, '') : s, spec.accept.filter((a) => a !== 'percent').concat(['decimal']), opts);
    candidates = parsed === null ? [] : pct ? [parsed] : [parsed, parsed * 100];
  } else {
    parsed = parseNumber(raw, spec.accept, opts);
    candidates = parsed === null ? [] : [parsed];
  }
  if (parsed === null) return { parsed, correct: false, score: 0, feedback: numericFormIssue(raw, spec) ?? `Couldn't read that as a number${spec.accept.includes('fraction') ? ' (decimals like 0.67 or fractions like 2/3 work)' : ''}.` };
  const hit = candidates.find((c) => withinTol(c, spec.value, spec.tol, spec.relTol));
  if (hit !== undefined) return { parsed: hit, correct: true, score: 1 };
  for (const m of misconceptions) {
    if (withinTol(m.value, spec.value, spec.tol, spec.relTol)) continue; // engine ignores misconceptions equal to the answer
    if (candidates.some((c) => withinTol(c, m.value, spec.tol, spec.relTol))) return { parsed, correct: false, score: 0, feedback: m.feedback };
  }
  return { parsed, correct: false, score: 0 };
}

export const checkMcq = (choice: number | null, answer: number) => (choice === answer ? 1 : 0);

/**
 * Display order for lesson options (predict gates, Application decisions): a fixed shuffle keyed by
 * `key` (module + scene/cell + beat), so the right answer isn't always in the same slot but the order
 * survives reloads. `shuffle: false` keeps the authored order.
 */
export function optionOrder(n: number, key: string, shuffle = true): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  return shuffle && n > 1 ? createRng(hashSeed(`${key}:options`)).shuffle(idx) : idx;
}

/**
 * Grade a typed predict-gate answer. A typed "%" is read as a percent: "18.7%" matches an answer
 * stored as 0.187 or as 18.7. With `percent: true` (answer in percent units) a bare decimal is also
 * accepted: 0.9859 matches 98.59. Returns null when the input can't be read as a number.
 */
export function checkPredict(raw: string, ans: { value: number; tol?: number; percent?: boolean }): boolean | null {
  const tol = (ans.tol ?? defaultTol(ans.value)) + 1e-9;
  const s = String(raw ?? '').trim();
  const pct = /%\s*$/.test(s);
  const v = parseNumber(pct ? s.replace(/%\s*$/, '') : s, ['decimal', 'fraction']);
  if (v === null) return null;
  const candidates = pct ? [v / 100, v] : ans.percent ? [v, v * 100] : [v];
  return candidates.some((c) => Math.abs(c - ans.value) <= tol);
}

export function checkMulti(chosen: number[], answer: number[]): number {
  chosen = [...new Set(chosen)];
  const A = new Set(answer);
  const tp = chosen.filter((c) => A.has(c)).length;
  const fp = chosen.length - tp;
  if (!answer.length) return chosen.length ? 0 : 1;
  return Math.max(0, (tp - fp) / answer.length);
}

export const normalizeCode = (s: string) => String(s ?? '').replace(/\s+/g, '').replace(/"/g, "'");

/** `ignoreCase` (prose cloze, `lang: text`): "Cost of Goods Sold" matches "cost of goods sold", and a trailing period is ignored. */
export function checkBlank(input: string, blank: { accept?: string[]; regex?: string }, opts: { ignoreCase?: boolean } = {}): boolean {
  const norm = (s: string) => { const c = normalizeCode(s); return opts.ignoreCase ? c.toLowerCase().replace(/[.,;:!]+$/, '') : c; };
  const n = norm(input);
  if (!n) return false;
  if (blank.accept?.some((a) => norm(a) === n)) return true;
  if (blank.regex) {
    try { return new RegExp(blank.regex, opts.ignoreCase ? 'i' : undefined).test(String(input).trim()); } catch { return false; }
  }
  return false;
}

/**
 * Parsons (order with distractors). `used` = the original indexes the learner put in the solution, in
 * order; indexes ≥ nCorrect are decoys. Credit: order agreement (Kendall tau) of the right lines used ×
 * the share of right lines used, minus one share per decoy kept.
 */
export function checkParsons(used: number[], nCorrect: number): number {
  const right = used.filter((i) => i < nCorrect);
  const decoys = used.length - right.length;
  if (decoys === 0 && right.length === nCorrect && right.every((v, i) => v === i)) return 1;
  const ranks = right.map((v) => right.filter((x) => x < v).length);
  const orderScore = right.length >= 2 ? (ranks.every((v, i) => v === i) ? 1 : checkOrder(ranks)) : right.length;
  const s = orderScore * (right.length / nCorrect) - decoys / nCorrect;
  return Math.max(0, Math.min(0.95, s));
}

/** find-error: picking the wrong step is worth everything, or half when a corrected value is also asked for. */
export function checkFindError(pick: number | null, fixRaw: string, inst: Pick<QuizInstance, 'wrong' | 'fix' | 'misconceptions' | 'stepFeedback'>): { score: number; pickRight: boolean; fixRight: boolean | null; feedback: string[] } {
  const feedback: string[] = [];
  const pickRight = pick === inst.wrong;
  if (!pickRight && pick !== null && inst.stepFeedback?.[pick]) feedback.push(inst.stepFeedback[pick]);
  if (!inst.fix) return { score: pickRight ? 1 : 0, pickRight, fixRight: null, feedback };
  const res = checkNumeric(fixRaw ?? '', inst.fix, inst.misconceptions);
  if (!res.correct && res.feedback && String(fixRaw ?? '').trim()) feedback.push(res.feedback);
  return { score: (pickRight ? 0.5 : 0) + (res.correct && pickRight ? 0.5 : 0), pickRight, fixRight: res.correct, feedback };
}

/** two-tier: half for the answer, half for the reason; the reason only counts with the right answer. */
export function checkTwoTier(choice: number | null, reason: number | null, answer: number, reasonAnswer: number): { score: number; answerRight: boolean; reasonRight: boolean } {
  const answerRight = choice === answer;
  const reasonRight = reason === reasonAnswer;
  return { score: (answerRight ? 0.5 : 0) + (answerRight && reasonRight ? 0.5 : 0), answerRight, reasonRight };
}

/** explain: the share of checklist points the learner says their explanation covered. */
export function checkExplain(ticks: boolean[], n: number): number {
  return n ? ticks.slice(0, n).filter(Boolean).length / n : 0;
}

/** order = the learner's sequence of original indexes (0 = first correct item). Kendall-tau partial credit. */
export function checkOrder(order: number[]): number {
  const n = order.length;
  if (order.every((v, i) => v === i)) return 1;
  let conc = 0, disc = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) (order[i] < order[j] ? conc++ : disc++);
  const tau = (conc - disc) / Math.max(1, conc + disc);
  return Math.max(0, Math.min(0.95, tau));
}

/**
 * assignment[i] = index of the right-hand item placed next to left item i. With `pairs`, a card
 * counts as right when its label equals the expected label, so two identical cards (e.g. two
 * "Controller" cards) are interchangeable instead of being graded by which copy went where.
 */
export function checkMatch(assignment: (number | null)[], pairs?: [string, string][]): number {
  if (!assignment.length) return 0;
  return assignment.filter((a, i) => matchSlotRight(a, i, pairs)).length / assignment.length;
}
export function matchSlotRight(a: number | null, i: number, pairs?: [string, string][]): boolean {
  if (a === i) return true;
  return !!pairs && a !== null && pairs[a]?.[1] === pairs[i]?.[1];
}

export function valuesEqual(actual: any, expected: Value, tol: number): boolean {
  if (typeof expected === 'number') return typeof actual === 'number' && Math.abs(actual - expected) <= tol + 1e-12;
  if (expected === null) return actual === null || actual === undefined;
  if (Array.isArray(expected)) return Array.isArray(actual) && actual.length === expected.length && expected.every((e, i) => valuesEqual(actual[i], e, tol));
  if (typeof expected === 'object') return !!actual && typeof actual === 'object' && Object.entries(expected).every(([k, v]) => valuesEqual(actual[k], v, tol));
  return actual === expected;
}

/** Question types that ask the learner to work out amounts, so the calculator opens for them by default. */
const CALC_TYPES: ReadonlySet<QuizInstance['type']> = new Set(['numeric', 'hand-calc', 'schedule-fill', 'journal-entry', 'case']);

/**
 * Whether the quiz calculator is offered for a question, and whether it opens on its own:
 * - 'auto': open it when the question appears;
 * - 'available': offer it (button) but leave it closed;
 * - 'off': no calculator.
 * Accounting modules (`workbench: journal`) always offer it and open it for the computational types;
 * a template's `calculator: true/false` overrides the type. Other workbenches only get it when a template asks.
 */
export function calculatorMode(inst: Pick<QuizInstance, 'type' | 'calculator'>, workbench?: string): 'auto' | 'available' | 'off' {
  if (inst.calculator === true) return 'auto';
  if (workbench !== 'journal') return 'off';
  if (inst.calculator === false) return 'available';
  return CALC_TYPES.has(inst.type) ? 'auto' : 'available';
}

export { approx };
