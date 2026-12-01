/**
 * validateModule(): the import-time contract check (plan §11, guide §8/§12).
 * Steps: 1 structure · 2 YAML · 3 schema · 4 references · 5 logic (examples) · 6 quiz smoke · 7 lints.
 * Steps 5–6 need a LogicHost (browser worker, Node vm); pass none to run static checks only.
 */
import YAML, { LineCounter, isNode } from 'yaml';
import type { ZodError, ZodTypeAny } from 'zod';
import {
  Manifest, Dataset, ExamplesFile, GlossaryFile, IntuitionFile, MathCodeFile, ApplicationFile, QuizFile, ExamFile,
  REQUIRED_FILES, OPTIONAL_FILES, IDENT_RE,
  type Scene, type Section, type StageWidget, type Template, type Derive, type GeneratorOutput, type TraceStep,
} from './schemas';
import { WIDGET_BY_NAME, WIDGET_NAMES, COMMON_COMMANDS } from './widgets';
import { collectInterps, collectRefs, collectTermLinks, isRef, resolveRefs, interpolate, getPath, wordCount, type Scope } from './interpolate';
import { journalAnchors, journalIsDynamic, journalProblems, resolveJournal, entryTotals, normAccount } from './journal';
import { termHomes } from './guided';
import { texAnchors, parseCodeAnchors } from './anchors';
import { sectionLiveWidgets, liveRoleTarget, PANE_ROLES } from './live';
import { parseExpr, varsOf } from './expr';
import { buildInstance, valuesEqual, variantCount, type QuizInstance } from './quiz';
import type { FileMap } from './bundle';

export type Step = 'structure' | 'yaml' | 'schema' | 'refs' | 'logic' | 'quiz' | 'lint';
export const STEPS: { step: Step; label: string }[] = [
  { step: 'structure', label: 'Structure' },
  { step: 'yaml', label: 'YAML syntax' },
  { step: 'schema', label: 'Schema' },
  { step: 'refs', label: 'References' },
  { step: 'logic', label: 'Logic & lecture examples' },
  { step: 'quiz', label: 'Quiz smoke test' },
  { step: 'lint', label: 'Lints' },
];

export interface Issue {
  level: 'error' | 'warning';
  step: Step;
  file?: string;
  path?: string;
  line?: number;
  col?: number;
  message: string;
}

export interface ParsedModule {
  manifest: Manifest;
  sourceNotes: string;
  datasets: Record<string, Dataset>;
  logic: string;
  examples: ExamplesFile['examples'];
  glossary: GlossaryFile['terms'];
  intuition: IntuitionFile['scenes'];
  mathCode: MathCodeFile['sections'];
  application: ApplicationFile;
  quiz: QuizFile['templates'];
  /** optional mock exam (exam.yaml) */
  exam?: ExamFile;
  widgetRequests?: string;
  animations?: string;
  assets: string[];
  /** byte size of each asset file (for size warnings) */
  assetSizes: Record<string, number>;
  sources: string[];
  labels: Record<string, string>;
}

export interface StepStatus { step: Step; label: string; status: 'ok' | 'warn' | 'error' | 'skipped'; }
export interface ValidationReport {
  ok: boolean;
  id?: string;
  version?: string;
  title?: string;
  issues: Issue[];
  steps: StepStatus[];
  stats?: { examples: number; examplesPassed: number; templates: number; instances: number; scenes: number; sections: number };
}

export interface LogicHost {
  fns: string[];
  generators: string[];
  call(fn: string, args: any): Promise<any>;
  generate(name: string, seed: number, difficulty: number): Promise<{ output?: GeneratorOutput; ms: number; error?: string }>;
  dispose?(): void;
}
export type LogicHostFactory = (source: string) => Promise<LogicHost>;

// ------------------------------------------------------------ helpers
const YAML_FILES: Record<string, ZodTypeAny> = {
  manifest: Manifest,
  examples: ExamplesFile,
  glossary: GlossaryFile,
  intuition: IntuitionFile,
  'math-code': MathCodeFile,
  application: ApplicationFile,
  quiz: QuizFile,
};

/** Find `name.yaml|yml|json` in the file map. */
function findFile(files: FileMap, base: string): string | undefined {
  for (const ext of ['yaml', 'yml', 'json']) if (typeof files[`${base}.${ext}`] === 'string') return `${base}.${ext}`;
  return undefined;
}

export function datasetPayload(ds: Dataset): any {
  switch (ds.kind) {
    case 'transactions': return ds.transactions;
    case 'matrix': return { rows: ds.rows, cols: ds.cols, values: ds.values };
    case 'table': return { columns: ds.columns, rows: ds.rows };
    case 'list': return ds.items;
    case 'json': return ds.value;
  }
}

export function datasetScope(mod: Pick<ParsedModule, 'datasets'>, ids?: string[]): Scope {
  const s: Scope = {};
  for (const id of ids ?? []) if (mod.datasets[id]) s[id] = datasetPayload(mod.datasets[id]);
  return s;
}
export function allDatasetPayloads(mod: Pick<ParsedModule, 'datasets'>): Record<string, any> {
  return Object.fromEntries(Object.entries(mod.datasets).map(([k, d]) => [k, datasetPayload(d)]));
}

interface YamlDoc { doc: YAML.Document; lc: LineCounter }

function zodIssues(err: ZodError, file: string, ydoc?: YamlDoc): Issue[] {
  return err.issues.map((i) => {
    const at = issuePath(i.path);
    const pos = ydoc ? posOf(ydoc, at) : undefined;
    return { level: 'error', step: 'schema', file, path: fmtPath(at), line: pos?.line, col: pos?.col, message: i.message };
  });
}

/** zod paths may hold symbols in theory; module documents never have symbol keys */
const issuePath = (p: readonly PropertyKey[]) => p.filter((x): x is string | number => typeof x !== 'symbol');

function fmtPath(path: (string | number)[]): string {
  return path.map((p, i) => (typeof p === 'number' ? `[${p}]` : i === 0 ? p : `.${p}`)).join('');
}

function posOf(y: YamlDoc, path: (string | number)[]): { line: number; col: number } | undefined {
  for (let n = path.length; n >= 0; n--) {
    try {
      const node = y.doc.getIn(path.slice(0, n), true);
      if (node && isNode(node) && node.range) {
        const p = y.lc.linePos(node.range[0]);
        return { line: p.line, col: p.col };
      }
    } catch { /* keep walking up */ }
  }
  return undefined;
}

export { transformLogicSource } from './logicSource';

// ------------------------------------------------------------ steps 1–3
export function parseModule(files: FileMap): { module?: ParsedModule; issues: Issue[] } {
  const issues: Issue[] = [];
  const err = (step: Step, message: string, extra: Partial<Issue> = {}) => issues.push({ level: 'error', step, message, ...extra });
  const warn = (step: Step, message: string, extra: Partial<Issue> = {}) => issues.push({ level: 'warning', step, message, ...extra });

  // 1. structure
  const paths = Object.keys(files);
  for (const req of REQUIRED_FILES) {
    const base = req.replace(/\.yaml$/, '');
    const found = req.endsWith('.yaml') ? findFile(files, base) : typeof files[req] === 'string' ? req : undefined;
    if (!found) err('structure', `Missing required file ${req}`, { file: req });
  }
  const datasetFiles = paths.filter((p) => /^datasets\/[^/]+\.(ya?ml|json)$/.test(p));
  if (!datasetFiles.length) err('structure', 'At least one dataset is required in datasets/<id>.yaml', { file: 'datasets/' });
  const known = new Set<string>([...REQUIRED_FILES, ...OPTIONAL_FILES]);
  for (const p of paths) {
    const base = p.replace(/\.(ya?ml|json)$/, '.yaml');
    if (known.has(p) || known.has(base) || /^(datasets|assets|sources)\//.test(p)) continue;
    if (/^README(\.md)?$/i.test(p)) continue;
    warn('structure', `Unknown file ${p} (ignored)`, { file: p });
  }
  if (issues.some((i) => i.level === 'error')) return { issues };

  // 2–3. parse + schema
  const parsed: Record<string, any> = {};
  const docs: Record<string, YamlDoc> = {};
  const parseYaml = (file: string): any => {
    const text = files[file] as string;
    const lc = new LineCounter();
    const doc = YAML.parseDocument(text, { lineCounter: lc, prettyErrors: true, uniqueKeys: true });
    for (const e of doc.errors) {
      const p = e.linePos?.[0];
      err('yaml', e.message.split('\n')[0], { file, line: p?.line, col: p?.col });
    }
    for (const w of doc.warnings) {
      const p = w.linePos?.[0];
      warn('yaml', w.message.split('\n')[0], { file, line: p?.line, col: p?.col });
    }
    docs[file] = { doc, lc };
    if (doc.errors.length) return undefined;
    return doc.toJS({ maxAliasCount: 0 });
  };

  for (const [key, schema] of Object.entries(YAML_FILES)) {
    const file = findFile(files, key)!;
    let data: any;
    try { data = parseYaml(file); } catch (e: any) { err('yaml', String(e?.message ?? e), { file }); continue; }
    if (data === undefined) continue;
    const r = schema.safeParse(data);
    if (!r.success) issues.push(...zodIssues(r.error, file, docs[file]));
    else parsed[key] = r.data;
  }
  const examFile = findFile(files, 'exam');
  if (examFile) {
    let data: any;
    try { data = parseYaml(examFile); } catch (e: any) { err('yaml', String(e?.message ?? e), { file: examFile }); }
    if (data !== undefined) {
      const r = ExamFile.safeParse(data);
      if (!r.success) issues.push(...zodIssues(r.error, examFile, docs[examFile]));
      else parsed.exam = r.data;
    }
  }

  const datasets: Record<string, Dataset> = {};
  for (const file of datasetFiles) {
    let data: any;
    try { data = parseYaml(file); } catch (e: any) { err('yaml', String(e?.message ?? e), { file }); continue; }
    if (data === undefined) continue;
    const r = Dataset.safeParse(data);
    if (!r.success) { issues.push(...zodIssues(r.error, file, docs[file])); continue; }
    const expected = file.replace(/^datasets\//, '').replace(/\.(ya?ml|json)$/, '');
    if (r.data.id !== expected) err('schema', `Dataset id "${r.data.id}" must match its file name (${expected})`, { file, path: 'id' });
    if (datasets[r.data.id]) err('schema', `Duplicate dataset id "${r.data.id}"`, { file });
    datasets[r.data.id] = r.data;
  }

  if (issues.some((i) => i.level === 'error')) return { issues };

  const labels: Record<string, string> = {};
  for (const d of Object.values(datasets)) Object.assign(labels, (d as any).labels ?? {});

  const module: ParsedModule = {
    manifest: parsed.manifest,
    sourceNotes: files['SOURCE_NOTES.md'] as string,
    datasets,
    logic: files['logic.js'] as string,
    examples: parsed.examples.examples,
    glossary: parsed.glossary.terms,
    intuition: parsed.intuition.scenes,
    mathCode: parsed['math-code'].sections,
    application: parsed.application,
    quiz: parsed.quiz.templates,
    exam: parsed.exam,
    widgetRequests: typeof files['WIDGET_REQUESTS.md'] === 'string' ? (files['WIDGET_REQUESTS.md'] as string) : undefined,
    animations: typeof files['ANIMATIONS.md'] === 'string' ? (files['ANIMATIONS.md'] as string) : undefined,
    assets: paths.filter((p) => p.startsWith('assets/')),
    assetSizes: Object.fromEntries(paths.filter((p) => p.startsWith('assets/')).map((p) => {
      const c = files[p];
      return [p, typeof c === 'string' ? new TextEncoder().encode(c).length : (c as Uint8Array).byteLength];
    })),
    sources: paths.filter((p) => p.startsWith('sources/')),
    labels,
  };
  return { module, issues };
}

// ------------------------------------------------------------ step 4: references
interface Ctx {
  mod: ParsedModule;
  issues: Issue[];
  usedWidgets: Set<string>;
  fnRefs: { fn: string; file: string; path: string }[];
  genRefs: { gen: string; file: string; path: string }[];
}

function uniqueIds(list: { id?: string }[], kind: string, file: string, ctx: Ctx, pathPrefix: string) {
  const seen = new Set<string>();
  list.forEach((x, i) => {
    if (!x.id) return;
    if (seen.has(x.id)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${pathPrefix}[${i}].id`, message: `Duplicate ${kind} id "${x.id}"` });
    seen.add(x.id);
  });
}

function checkText(text: unknown, scope: Set<string> | null, file: string, path: string, ctx: Ctx) {
  if (typeof text !== 'string') return;
  // {=a+b} isn't an interpolation (paths only), so it would be printed literally
  for (const m of text.matchAll(/\{=([^}|]*[+*/][^}|]*)(\|[^}]*)?\}/g)) ctx.issues.push({ level: 'error', step: 'refs', file, path, message: `{=${m[1]}} is an expression; interpolation takes a path only (compute it in the generator)` });
  if (scope === null) return;
  for (const { path: p, format } of collectInterps(text)) {
    const head = p.split('.')[0];
    if (!scope.has(head)) ctx.issues.push({ level: 'error', step: 'refs', file, path, message: `{=${p}} does not resolve: "${head}" is not a dataset, state key or derived value in this scope` });
    if (format && !/^(\d|\df|frac|pct\d?|int|set|list|text|comma\d?|money\d?)$/.test(format)) ctx.issues.push({ level: 'warning', step: 'refs', file, path, message: `Unknown format "|${format}" in {=${p}|${format}}` });
  }
}

function checkDeepText(value: unknown, scope: Set<string> | null, file: string, path: string, ctx: Ctx) {
  if (typeof value === 'string') checkText(value, scope, file, path, ctx);
  else if (Array.isArray(value)) value.forEach((v, i) => checkDeepText(v, scope, file, `${path}[${i}]`, ctx));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) checkDeepText(v, scope, file, `${path}.${k}`, ctx);
}

function checkRefsIn(value: unknown, scope: Set<string> | null, file: string, path: string, ctx: Ctx) {
  if (scope === null) return;
  for (const r of collectRefs(value)) {
    const head = r.split('.')[0];
    if (!scope.has(head)) ctx.issues.push({ level: 'error', step: 'refs', file, path, message: `Reference '@${r}' does not resolve: "${head}" is not in this scope` });
  }
}

function hasRefDeep(v: unknown): boolean {
  if (isRef(v)) return true;
  if (typeof v === 'string') return v.includes('{=');
  if (Array.isArray(v)) return v.some(hasRefDeep);
  if (v && typeof v === 'object') return Object.values(v).some(hasRefDeep);
  return false;
}

function buildScope(ctx: Ctx, file: string, path: string, opts: { data?: string[]; state?: Record<string, any>; derive?: Derive[]; extra?: string[] }): Set<string> {
  const names = new Map<string, string>();
  const add = (n: string, src: string) => {
    if (names.has(n)) ctx.issues.push({ level: 'error', step: 'refs', file, path, message: `Scope name "${n}" is defined twice (${names.get(n)} and ${src})` });
    names.set(n, src);
  };
  for (const d of opts.data ?? []) {
    if (!ctx.mod.datasets[d]) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${path}.data`, message: `Unknown dataset "${d}"` });
    add(d, 'dataset');
  }
  for (const k of Object.keys(opts.state ?? {})) add(k, 'state');
  (opts.derive ?? []).forEach((d, i) => {
    add(d.out, 'derive');
    ctx.fnRefs.push({ fn: d.fn, file, path: `${path}.derive[${i}].fn` });
  });
  for (const e of opts.extra ?? []) add(e, 'StepPlayer out');
  const scope = new Set(names.keys());
  // derive inputs may reference earlier outputs and anything in scope
  (opts.derive ?? []).forEach((d, i) => checkRefsIn(d.in, scope, file, `${path}.derive[${i}].in`, ctx));
  return scope;
}

function checkStage(stage: StageWidget[], scope: Set<string> | null, stateKeys: Set<string>, file: string, path: string, ctx: Ctx, seenIds?: Set<string>) {
  const ids = seenIds ?? new Set<string>();
  stage.forEach((w, i) => {
    const p = `${path}[${i}]`;
    if (ids.has(w.id)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.id`, message: `Duplicate widget id "${w.id}"` });
    ids.add(w.id);
    const meta = WIDGET_BY_NAME[w.widget];
    if (!meta) {
      ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.widget`, message: `Unknown widget "${w.widget}". Available: ${WIDGET_NAMES.join(', ')}` });
      return;
    }
    ctx.usedWidgets.add(w.widget);
    const props = w.props ?? {};
    for (const [k, v] of Object.entries(props)) {
      const shape = meta.props[k] as ZodTypeAny | undefined;
      if (!shape) {
        ctx.issues.push({ level: 'warning', step: 'refs', file, path: `${p}.props.${k}`, message: `${w.widget} has no prop "${k}" (ignored)` });
        continue;
      }
      if (hasRefDeep(v)) continue;
      const r = shape.safeParse(v);
      if (!r.success) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.props.${k}`, message: `${w.widget}.${k}: ${r.error.issues[0]?.message ?? 'invalid'} (${fmtPath(issuePath(r.error.issues[0]?.path ?? []))})` });
    }
    for (const [k, s] of Object.entries(meta.props)) {
      if ((s as ZodTypeAny).isOptional()) continue;
      const bound = w.bind && Object.keys(w.bind).includes(k);
      if (!(k in props) && !bound) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.props`, message: `${w.widget} requires prop "${k}"` });
    }
    if (w.widget === 'Matrix' && !('data' in props) && !('values' in props)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.props`, message: 'Matrix needs `data` or `rows`/`cols`/`values`' });
    if (w.widget === 'Animation') checkAnimation(props, file, p, ctx);
    if (w.widget === 'Formula' && !('tex' in props) && !('steps' in props)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.props`, message: 'Formula needs `tex` or `steps`' });
    for (const [out, key] of Object.entries(w.bind ?? {})) {
      if (!(out in meta.bind)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.bind.${out}`, message: `${w.widget} has no bind output "${out}" (has: ${Object.keys(meta.bind).join(', ') || 'none'})` });
      if (scope !== null && !stateKeys.has(key)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.bind.${out}`, message: `bind target "${key}" must be a state key declared in \`state:\`` });
    }
    checkRefsIn(props, scope, file, `${p}.props`, ctx);
    checkDeepText(props, scope, file, `${p}.props`, ctx);
    if (w.widget === 'StepPlayer' && typeof props.fn === 'string') ctx.fnRefs.push({ fn: props.fn, file, path: `${p}.props.fn` });
    if (w.widget === 'FunctionPlot' && typeof props.fn === 'string') ctx.fnRefs.push({ fn: props.fn, file, path: `${p}.props.fn` });
  });
  // StepPlayer roles must point at stage ids
  stage.forEach((w, i) => {
    if (w.widget !== 'StepPlayer') return;
    const roles = (w.props?.roles ?? {}) as Record<string, string>;
    for (const [role, target] of Object.entries(roles)) {
      if (typeof target === 'string' && !ids.has(target)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${path}[${i}].props.roles.${role}`, message: `Role "${role}" points at unknown widget id "${target}"` });
    }
  });
  return ids;
}

// ------------------------------------------------------------ Animation files (guide §9a.5)
const ANIM_VIDEO = /\.(webm|mp4|m4v)$/i;
const ANIM_IMAGE = /\.(gif|webp|apng)$/i;
const FRAME_IMAGE = /\.(png|jpe?g|webp)$/i;
const POSTER_IMAGE = /\.(jpe?g|png|webp)$/i;
const ANIM_WARN_BYTES = 8 * 1024 * 1024;

/** What an Animation `src` entry is: a video, an animated image, a frame folder, or something the site can't play. */
export function animationKind(path: string): 'video' | 'image' | 'frames' | 'unsupported' {
  if (path.endsWith('/')) return 'frames';
  if (ANIM_VIDEO.test(path)) return 'video';
  if (ANIM_IMAGE.test(path)) return 'image';
  return 'unsupported';
}

/** Frame files inside a frame folder (direct children with an image extension), sorted by name. */
export function animationFrames(folder: string, assets: string[]): string[] {
  return assets
    .filter((a) => a.startsWith(folder) && !a.slice(folder.length).includes('/') && FRAME_IMAGE.test(a))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function checkAnimation(props: Record<string, unknown>, file: string, p: string, ctx: Ctx) {
  const mod = ctx.mod;
  const err = (path: string, message: string) => ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.props.${path}`, message });
  const warn = (path: string, message: string) => ctx.issues.push({ level: 'warning', step: 'refs', file, path: `${p}.props.${path}`, message });
  const isRef = (v: unknown) => typeof v === 'string' && v.startsWith('@');
  const clip = (s: string) => s.replace(/\/$/, '').split('/').pop()!.replace(/\.[^.]+$/, '');
  const convert = (s: string) => `pnpm kodigo animation <render> modules/${mod.manifest.id}/assets/anim/${clip(s)}`;
  const sizeWarn = (key: string, path: string) => {
    const n = mod.assetSizes[path] ?? 0;
    if (n > ANIM_WARN_BYTES) warn(key, `"${path}" is ${(n / 1048576).toFixed(1)} MB; aim for ≤ 3 MB per clip (re-run the converter with a higher --crf-webm/--crf-mp4 or a smaller --width)`);
  };
  const checkSources = (key: 'src' | 'srcDark') => {
    const v = props[key];
    if (v === undefined || isRef(v)) return;
    const list = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string' && !isRef(x));
    const kinds = new Set<string>();
    for (const s of list) {
      if (!s.startsWith('assets/')) { err(key, `"${s}" must be a path inside the module's assets/ folder`); continue; }
      const kind = animationKind(s);
      if (kind === 'unsupported') {
        const why = /\.mov$/i.test(s) ? 'a .mov plays only in Safari' : /\.m3u8$/i.test(s) ? 'HLS playlists do not play here' : /\.html?$/i.test(s) ? 'a composition needs the HyperFrames runtime; render it first' : 'the site cannot play this format';
        err(key, `"${s}": ${why}. Convert it: ${convert(s)}`);
        continue;
      }
      kinds.add(kind === 'video' ? 'video' : 'image');
      if (kind === 'frames') {
        const frames = animationFrames(s, mod.assets);
        if (frames.length < 2) err(key, `frame folder "${s}" needs at least 2 frames (.png/.jpg/.webp), found ${frames.length}`);
        const total = frames.reduce((a, f) => a + (mod.assetSizes[f] ?? 0), 0);
        if (total > ANIM_WARN_BYTES) warn(key, `frame folder "${s}" is ${(total / 1048576).toFixed(1)} MB; convert it to video: ${convert(s)}`);
      } else if (!mod.assets.includes(s)) err(key, `no file "${s}" in the module`);
      else sizeWarn(key, s);
    }
    if (kinds.size > 1) err(key, 'a source list holds the same clip in several formats: don\'t mix videos with images or frame folders');
  };
  checkSources('src');
  checkSources('srcDark');
  for (const key of ['poster', 'posterDark'] as const) {
    const v = props[key];
    if (typeof v !== 'string' || isRef(v)) continue;
    if (!v.startsWith('assets/')) err(key, `"${v}" must be a path inside the module's assets/ folder`);
    else if (!POSTER_IMAGE.test(v)) err(key, `"${v}": a poster is a still image (.jpg, .png or .webp)`);
    else if (!mod.assets.includes(v)) err(key, `no file "${v}" in the module`);
  }
  const start = typeof props.start === 'number' ? props.start : 0;
  if (typeof props.start === 'number' && props.start < 0) err('start', '`start` must be ≥ 0');
  if (typeof props.end === 'number' && props.end <= start) err('end', '`end` must come after `start`');
  if (typeof props.rate === 'number' && !(props.rate > 0)) err('rate', '`rate` must be > 0');
  if (typeof props.fps === 'number' && !(props.fps > 0)) err('fps', '`fps` must be > 0');
  if (typeof props.aspect === 'string' && !/^\d+(\.\d+)?[:/]\d+(\.\d+)?$/.test(props.aspect)) err('aspect', "`aspect` is a ratio like '16:9'");
  if (Array.isArray(props.stills)) {
    const end = typeof props.end === 'number' ? props.end : Infinity;
    for (const t of props.stills) if (typeof t === 'number' && (t < start || t > end)) warn('stills', `still at ${t} s lies outside the clip's segment`);
  }
}

function checkLessonRef(ref: { tab: string; id: string } | undefined, file: string, path: string, ctx: Ctx) {
  if (!ref) return;
  const m = ctx.mod;
  const ok =
    ref.tab === 'intuition' ? m.intuition.some((s) => s.id === ref.id)
    : ref.tab === 'math-code' ? m.mathCode.some((s) => s.id === ref.id)
    : m.application.case.cells.some((c) => c.id === ref.id) || m.application.case.id === ref.id;
  if (!ok) ctx.issues.push({ level: 'error', step: 'refs', file, path, message: `lessonRef ${ref.tab}/${ref.id} does not exist` });
}

function checkSkills(skills: string[] | undefined, file: string, path: string, ctx: Ctx) {
  const known = new Set(ctx.mod.manifest.skills.map((s) => s.id));
  for (const s of skills ?? []) if (!known.has(s)) ctx.issues.push({ level: 'error', step: 'refs', file, path, message: `Unknown skill "${s}" (declare it in manifest.skills)` });
}

function stepPlayerOuts(stage: StageWidget[]): string[] {
  return stage.filter((w) => w.widget === 'StepPlayer' && typeof w.props?.out === 'string').map((w) => w.props!.out as string);
}

function checkScene(scene: Scene, i: number, ctx: Ctx) {
  const file = 'intuition.yaml';
  const p = `scenes[${i}]`;
  checkSkills(scene.skills, file, `${p}.skills`, ctx);
  const scope = buildScope(ctx, file, p, { data: scene.data, state: scene.state, derive: scene.derive, extra: stepPlayerOuts(scene.stage) });
  const stateKeys = new Set(Object.keys(scene.state ?? {}));
  const ids = checkStage(scene.stage, scope, stateKeys, file, `${p}.stage`, ctx);
  const byId = Object.fromEntries(scene.stage.map((w) => [w.id, w]));
  checkText(scene.goal, scope, file, `${p}.goal`, ctx);
  checkText(scene.takeaway, scope, file, `${p}.takeaway`, ctx);
  scene.beats.forEach((b, j) => {
    const bp = `${p}.beats[${j}]`;
    checkText(b.say, scope, file, `${bp}.say`, ctx);
    for (const k of Object.keys(b.set ?? {})) if (!stateKeys.has(k)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.set.${k}`, message: `set: "${k}" is not a declared state key` });
    checkRefsIn(b.set, scope, file, `${bp}.set`, ctx);
    for (const id of [...(b.show ?? []), ...(b.hide ?? [])]) if (!ids.has(id)) ctx.issues.push({ level: 'error', step: 'refs', file, path: bp, message: `show/hide: unknown widget id "${id}"` });
    (b.do ?? []).forEach((c, k) => {
      const w = byId[c.target];
      if (!w) { ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.do[${k}]`, message: `do: unknown target "${c.target}"` }); return; }
      const meta = WIDGET_BY_NAME[w.widget];
      if (meta && !(c.cmd in meta.commands) && !(c.cmd in COMMON_COMMANDS))
        ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.do[${k}].cmd`, message: `${w.widget} has no command "${c.cmd}" (has: ${[...Object.keys(meta.commands), ...Object.keys(COMMON_COMMANDS)].join(', ')})` });
      checkRefsIn(c.args, scope, file, `${bp}.do[${k}].args`, ctx);
    });
    const termIds = new Set(ctx.mod.glossary.map((t) => t.id));
    (b.define ?? []).forEach((t, k) => {
      if (!termIds.has(t)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.define[${k}]`, message: `define: "${t}" is not a glossary term id` });
    });
    const g = b.gate;
    if (!g) return;
    if (g.type === 'practice') {
      checkText(g.prompt, scope, file, `${bp}.gate.prompt`, ctx);
      if (!ctx.mod.quiz.some((t) => t.id === g.template)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.gate.template`, message: `practice gate: unknown quiz template "${g.template}"` });
    } else if (g.type === 'reflect') {
      checkText(g.prompt, scope, file, `${bp}.gate.prompt`, ctx);
      checkText(g.model, scope, file, `${bp}.gate.model`, ctx);
    } else if (g.type === 'predict') {
      checkText(g.question, scope, file, `${bp}.gate.question`, ctx);
      checkText(g.explain, scope, file, `${bp}.gate.explain`, ctx);
      g.options?.forEach((o, k) => checkText(o, scope, file, `${bp}.gate.options[${k}]`, ctx));
      if (g.options) {
        const a = typeof g.answer === 'number' ? g.answer : g.answer.value;
        if (!Number.isInteger(a) || a < 0 || a >= g.options.length) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.gate.answer`, message: `predict answer must be an option index 0..${g.options.length - 1}` });
        for (const k of Object.keys(g.optionFeedback ?? {})) if (!(Number(k) >= 0 && Number(k) < g.options.length)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.gate.optionFeedback`, message: `optionFeedback key "${k}" is not an option index` });
      }
    } else if (g.type === 'when') {
      checkText(g.prompt, scope, file, `${bp}.gate.prompt`, ctx);
      try {
        const node = parseExpr(g.when);
        for (const v of varsOf(node)) if (!scope.has(v.split('.')[0])) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.gate.when`, message: `when: "${v.split('.')[0]}" is not in scope` });
      } catch (e: any) {
        ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.gate.when`, message: `when expression does not parse: ${e.message}` });
      }
    } else if (g.type === 'event') {
      checkText(g.prompt, scope, file, `${bp}.gate.prompt`, ctx);
      const w = byId[g.target];
      if (!w) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.gate.target`, message: `event gate: unknown target "${g.target}"` });
      else if (WIDGET_BY_NAME[w.widget] && !(g.event in WIDGET_BY_NAME[w.widget].events))
        ctx.issues.push({ level: 'error', step: 'refs', file, path: `${bp}.gate.event`, message: `${w.widget} never emits "${g.event}" (emits: ${Object.keys(WIDGET_BY_NAME[w.widget].events).join(', ') || 'nothing'})` });
    }
  });
}

/**
 * Anchors of a section. `code` = the workbench pane's anchors: the code block's markers and/or the
 * journal pane's line, row and T-account anchors (guide §4.6, §5.8b).
 */
export function sectionAnchors(s: Section) {
  const tex = new Set<string>();
  s.steps.forEach((st) => texAnchors(st.tex).forEach((a) => tex.add(a)));
  texAnchors(s.keyFormula).forEach((a) => tex.add(a));
  const main = s.code ? parseCodeAnchors(s.code.source, s.code.lang ?? 'python') : { anchors: {}, problems: [], lines: [] };
  const code = new Set([...Object.keys(main.anchors), ...journalAnchors(s.journal)]);
  const extra = new Set<string>();
  for (const e of s.extraCode ?? []) Object.keys(parseCodeAnchors(e.source, e.lang ?? 'python').anchors).forEach((a) => extra.add(a));
  return { tex, code, extra, problems: main.problems, lines: main.lines.length };
}

/** Lines of displayed code, not counting Python docstrings (they document the code; the 30-line limit is about the logic). */
export function codeLineCount(source: string, lang = 'python'): number {
  const lines = parseCodeAnchors(source, lang).lines;
  if (lang !== 'python') return lines.length;
  let n = 0, inDoc = false;
  for (const l of lines) {
    const t = l.trim();
    const quotes = (t.match(/"""/g) ?? []).length;
    if (inDoc) { if (quotes % 2 === 1) inDoc = false; continue; }
    if (t.startsWith('"""')) { if (quotes % 2 === 1) inDoc = true; continue; }
    n++;
  }
  return n;
}

function checkSection(s: Section, i: number, ctx: Ctx) {
  const file = 'math-code.yaml';
  const p = `sections[${i}]`;
  checkSkills(s.skills, file, `${p}.skills`, ctx);
  const scope = buildScope(ctx, file, p, { data: s.data, state: s.state, derive: s.derive });
  if (s.live) checkStage(s.live, scope, new Set(Object.keys(s.state ?? {})), file, `${p}.live`, ctx);
  checkText(s.summary, scope, file, `${p}.summary`, ctx);
  s.steps.forEach((st, j) => { checkText(st.tex, scope, file, `${p}.steps[${j}].tex`, ctx); checkText(st.say, scope, file, `${p}.steps[${j}].say`, ctx); });
  if (s.keyFormula && s.keyFormula.includes('{=')) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.keyFormula`, message: 'keyFormula goes to the cheat sheet and must not contain {=…}' });
  s.links.forEach((l, j) => checkText(l.say, scope, file, `${p}.links[${j}].say`, ctx));
  s.pitfalls?.forEach((t, j) => checkText(t, scope, file, `${p}.pitfalls[${j}]`, ctx));
  checkText(s.examTip, scope, file, `${p}.examTip`, ctx);
  const wb = ctx.mod.manifest.workbench ?? 'code';
  const strict = ctx.mod.manifest.guide === 2;
  if (wb === 'journal' && !s.journal) ctx.issues.push({ level: strict ? 'error' : 'warning', step: 'refs', file, path: p, message: 'workbench is journal, so this section needs a `journal` pane (entries, schedule or T-accounts)' });
  if (wb === 'code' && !s.code) ctx.issues.push({ level: 'error', step: 'refs', file, path: p, message: 'workbench is code, so this section needs `code`' });
  if (s.journal) {
    checkRefsIn(s.journal, scope, file, `${p}.journal`, ctx);
    checkDeepText(s.journal, scope, file, `${p}.journal`, ctx);
    s.journal.blocks.forEach((b, j) => {
      if (b.kind === 'entries' && Array.isArray(b.entries)) {
        const ids = new Set<string>();
        b.entries.forEach((e, k) => {
          if (ids.has(e.id)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.journal.blocks[${j}].entries[${k}].id`, message: `Duplicate entry id "${e.id}"` });
          ids.add(e.id);
          const allStatic = e.lines.every((l) => typeof (l.debit ?? l.credit) === 'number');
          if (allStatic) {
            const t = entryTotals(e);
            if (Math.abs(t.debit - t.credit) > 0.005) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.journal.blocks[${j}].entries[${k}]`, message: `entry "${e.id}" does not balance: debits ${t.debit} ≠ credits ${t.credit}` });
          }
          e.lines.forEach((l, i) => {
            const v = l.debit ?? l.credit;
            if (typeof v === 'string' && !isRef(v)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.journal.blocks[${j}].entries[${k}].lines[${i}]`, message: `journal amounts are numbers or '@refs' (got "${v}")` });
          });
        });
      }
      if (b.kind === 'schedule' && Array.isArray(b.rows)) {
        const n = b.columns?.length ?? 1;
        b.rows.forEach((r, k) => {
          if (r.amounts && r.amounts.length !== n) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.journal.blocks[${j}].rows[${k}].amounts`, message: `${r.amounts.length} amounts for ${n} column(s)` });
          if (r.amount !== undefined && r.amounts) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.journal.blocks[${j}].rows[${k}]`, message: 'use `amount` or `amounts`, not both' });
        });
      }
    });
  }
  for (const [k, id] of (s.tryIt ?? []).entries()) if (!ctx.mod.quiz.some((t) => t.id === id)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.tryIt[${k}]`, message: `tryIt: unknown quiz template "${id}"` });
  const a = sectionAnchors(s);
  for (const pr of a.problems) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.code.source`, message: pr });
  // a journal whose lists come from '@refs' is paired at the logic step, once resolved
  if (!journalIsDynamic(s.journal)) pairAnchors(s, a, ctx.issues, 'refs', p);
  const linkAnchors = new Set(s.links.map((l) => l.anchor));
  for (const x of a.tex) if (!linkAnchors.has(x)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.links`, message: `anchor "${x}" is missing from links` });
  for (const x of linkAnchors) if (!a.tex.has(x)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.links`, message: `links lists "${x}" but no \\anchor{${x}} exists in this section` });
  if (s.trace) {
    ctx.fnRefs.push({ fn: s.trace.fn, file, path: `${p}.trace.fn` });
    checkRefsIn(s.trace.in, scope, file, `${p}.trace.in`, ctx);
  }
  for (const e of s.examples ?? []) if (!ctx.mod.examples.some((x) => x.id === e)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.examples`, message: `Unknown example "${e}"` });
}

/** Every derivation anchor has a partner in the workbench pane (code or journal) and vice versa. */
function pairAnchors(s: Section, a: ReturnType<typeof sectionAnchors>, issues: Issue[], step: Step, p: string) {
  const file = 'math-code.yaml';
  const paneName = s.code ? 'code' : 'journal';
  for (const x of a.tex) if (!a.code.has(x) && !a.extra.has(x)) issues.push({ level: 'error', step, file, path: `${p}.steps`, message: s.code ? `\\anchor{${x}} has no matching "# @a ${x}" in the code${s.journal ? ' or `anchor: ' + x + '` in the journal' : ''}` : `\\anchor{${x}} has no matching \`anchor: ${x}\` on a journal line, schedule row or T-account` });
  for (const x of a.code) if (!a.tex.has(x)) issues.push({ level: 'error', step, file, path: `${p}.${paneName}`, message: `${paneName} anchor "${x}" has no matching \\anchor{${x}}{…} in the derivation` });
}

function checkApplication(ctx: Ctx) {
  const file = 'application.yaml';
  const app = ctx.mod.application;
  const c = app.case;
  const outs = c.cells.flatMap((cell) => [cell.stage ?? [], ...Object.values(cell.decision?.outcomes ?? {}).map((o) => o.stage ?? [])].flatMap(stepPlayerOuts));
  const scope = buildScope(ctx, file, 'case', { data: c.data, state: c.state, derive: c.derive, extra: outs });
  const stateKeys = new Set(Object.keys(c.state ?? {}));
  checkText(c.story, scope, file, 'case.story', ctx);
  uniqueIds(c.cells, 'cell', file, ctx, 'case.cells');
  const ids = new Set<string>();
  c.cells.forEach((cell, i) => {
    const p = `case.cells[${i}]`;
    checkText(cell.say, scope, file, `${p}.say`, ctx);
    if (cell.stage) checkStage(cell.stage, scope, stateKeys, file, `${p}.stage`, ctx, ids);
    if (cell.decision) {
      checkText(cell.decision.prompt, scope, file, `${p}.decision.prompt`, ctx);
      checkText(cell.decision.model, scope, file, `${p}.decision.model`, ctx);
      if (cell.decision.type === 'mcq') {
        const n = cell.decision.options?.length ?? 0;
        if (n < 2) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.decision`, message: 'mcq decision needs ≥ 2 options' });
        if (cell.decision.answer !== undefined && (cell.decision.answer < 0 || cell.decision.answer >= n)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.decision.answer`, message: 'answer index out of range' });
        for (const k of Object.keys(cell.decision.optionFeedback ?? {})) if (!(Number(k) >= 0 && Number(k) < n)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.decision.optionFeedback`, message: `optionFeedback key "${k}" is not an option index` });
      }
      for (const [k, o] of Object.entries(cell.decision.outcomes ?? {})) {
        const op = `${p}.decision.outcomes.${k}`;
        if (cell.decision.type !== 'mcq' || !(Number(k) >= 0 && Number(k) < (cell.decision.options?.length ?? 0))) ctx.issues.push({ level: 'error', step: 'refs', file, path: op, message: `outcomes key "${k}" is not an option index of an mcq decision` });
        if (!o.say && !o.stage?.length) ctx.issues.push({ level: 'error', step: 'refs', file, path: op, message: 'an outcome needs say or stage' });
        if (o.say) checkText(o.say, scope, file, `${op}.say`, ctx);
        if (o.stage) checkStage(o.stage, scope, stateKeys, file, `${op}.stage`, ctx, ids);
      }
    }
  });
}

function checkExam(ctx: Ctx) {
  const exam = ctx.mod.exam;
  if (!exam) return;
  const file = 'exam.yaml';
  const ids = new Set(ctx.mod.quiz.map((t) => t.id));
  ctx.genRefs.push({ gen: exam.story, file, path: 'story' });
  checkText(exam.intro, null, file, 'intro', ctx);
  if (exam.guide) checkText(exam.guide, null, file, 'guide', ctx);
  uniqueIds(exam.problems, 'problem', file, ctx, 'problems');
  exam.problems.forEach((p, i) => {
    checkText(p.spec, null, file, `problems[${i}].spec`, ctx);
    checkText(p.hint, null, file, `problems[${i}].hint`, ctx);
    p.items.forEach((it, j) => {
      if (!ids.has(it.template)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `problems[${i}].items[${j}].template`, message: `Unknown quiz template "${it.template}"` });
      else if (ctx.mod.quiz.find((t) => t.id === it.template)?.type === 'explain') ctx.issues.push({ level: 'error', step: 'refs', file, path: `problems[${i}].items[${j}].template`, message: 'explain templates are self-graded and cannot be scored in an exam' });
    });
  });
  const c = exam.coding;
  if (c) {
    ctx.genRefs.push({ gen: c.story, file, path: 'coding.story' });
    uniqueIds(c.problems, 'coding problem', file, ctx, 'coding.problems');
    checkText(c.intro, null, file, 'coding.intro', ctx);
    c.problems.forEach((p, i) => {
      checkText(p.spec, null, file, `coding.problems[${i}].spec`, ctx);
      checkText(p.hint, null, file, `coding.problems[${i}].hint`, ctx);
      (p.walkthrough ?? []).forEach((s, j) => checkText(s.say, null, file, `coding.problems[${i}].walkthrough[${j}].say`, ctx));
      uniqueIds(p.twists ?? [], 'twist', file, ctx, `coding.problems[${i}].twists`);
      (p.twists ?? []).forEach((t, j) => { checkText(t.change, null, file, `coding.problems[${i}].twists[${j}].change`, ctx); checkText(t.spec, null, file, `coding.problems[${i}].twists[${j}].spec`, ctx); });
    });
  }
}

function checkTemplate(t: Template, i: number, ctx: Ctx, at?: string) {
  const file = 'quiz.yaml';
  const p = at ?? `templates[${i}]`;
  checkSkills(t.skills, file, `${p}.skills`, ctx);
  checkLessonRef(t.lessonRef, file, `${p}.lessonRef`, ctx);
  for (const d of t.data ?? []) if (!ctx.mod.datasets[d]) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.data`, message: `Unknown dataset "${d}"` });
  if (t.generator) ctx.genRefs.push({ gen: t.generator, file, path: `${p}.generator` });
  const scope = t.generator ? null : new Set(t.data ?? []);
  checkText(t.prompt, scope, file, `${p}.prompt`, ctx);
  checkText(t.explanation, scope, file, `${p}.explanation`, ctx);
  if (t.show) checkStage(t.show, scope, new Set(), file, `${p}.show`, ctx);
  switch (t.type) {
    case 'mcq':
    case 'multi':
      if (!t.generator && (!t.options || t.answer === undefined)) ctx.issues.push({ level: 'error', step: 'refs', file, path: p, message: `${t.type} without a generator needs static options and answer` });
      break;
    case 'numeric':
      if (t.answer.var && !t.generator) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.answer.var`, message: 'answer.var needs a generator (or use answer.value)' });
      break;
    case 'hand-calc':
      t.steps.forEach((s, j) => { if (s.answer.var && !t.generator) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.steps[${j}].answer.var`, message: 'answer.var needs a generator' }); });
      break;
    case 'code-fill': {
      const inCode = new Set([...t.code.matchAll(/__BLANK_(\d+)__/g)].map((m) => m[1]));
      const declared = new Set(Object.keys(t.blanks));
      for (const b of inCode) if (!declared.has(b)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.blanks`, message: `__BLANK_${b}__ has no entry in blanks` });
      for (const b of declared) if (!inCode.has(b)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.blanks.${b}`, message: `blank "${b}" does not appear as __BLANK_${b}__ in the code` });
      for (const [k, b] of Object.entries(t.blanks)) {
        if (!b.accept?.length && !b.regex) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.blanks.${k}`, message: 'each blank needs accept[] or regex' });
        if (b.regex) { try { new RegExp(b.regex); } catch (e: any) { ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.blanks.${k}.regex`, message: `invalid regex: ${e.message}` }); } }
      }
      break;
    }
    case 'match':
      if (t.pick && t.pick > t.pairs.length) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.pick`, message: 'pick is larger than the number of pairs' });
      break;
    case 'journal-entry': {
      if ((typeof t.accounts === 'string' || typeof t.entries === 'string') && !t.generator) ctx.issues.push({ level: 'error', step: 'refs', file, path: p, message: "'@refs' in accounts/entries need a generator" });
      if (Array.isArray(t.accounts) && Array.isArray(t.entries)) {
        const known = new Set(t.accounts.map(normAccount));
        t.entries.forEach((e, k) => e.lines.forEach((l, i) => {
          if (!known.has(normAccount(l.account))) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.entries[${k}].lines[${i}].account`, message: `"${l.account}" is not in accounts` });
        }));
        const used = new Set(t.entries.flatMap((e) => e.lines.map((l) => normAccount(l.account))));
        if (t.accounts.length - used.size < 2) ctx.issues.push({ level: 'warning', step: 'lint', file, path: `${p}.accounts`, message: 'offer at least 2 distractor accounts besides the ones in the answer' });
      }
      if (Array.isArray(t.entries)) t.entries.forEach((e, k) => {
        if (e.lines.every((l) => typeof (l.debit ?? l.credit) === 'number')) {
          const tot = entryTotals(e);
          if (Math.abs(tot.debit - tot.credit) > 0.005) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.entries[${k}]`, message: `expected entry ${k + 1} does not balance` });
        }
        checkText(e.prompt, scope, file, `${p}.entries[${k}].prompt`, ctx);
      });
      break;
    }
    case 'find-error': {
      const refs = typeof t.steps === 'string' || typeof t.wrong === 'string' || !!t.fix?.var;
      if (refs && !t.generator) ctx.issues.push({ level: 'error', step: 'refs', file, path: p, message: "'@refs' in steps/wrong and fix.var need a generator" });
      if (Array.isArray(t.steps) && typeof t.wrong === 'number' && t.wrong >= t.steps.length) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.wrong`, message: 'wrong is not a step index' });
      if (Array.isArray(t.steps)) t.steps.forEach((x, k) => checkText(x, scope, file, `${p}.steps[${k}]`, ctx));
      checkText(t.fixPrompt, scope, file, `${p}.fixPrompt`, ctx);
      if (t.fix && (t.misconceptions?.length ?? 0) < 1 && !t.generator) ctx.issues.push({ level: 'warning', step: 'lint', file, path: p, message: 'a find-error fix should name at least one misconception' });
      break;
    }
    case 'two-tier': {
      const refs = [t.options, t.reasons, t.answer, t.reasonAnswer].some((x) => typeof x === 'string');
      if (refs && !t.generator) ctx.issues.push({ level: 'error', step: 'refs', file, path: p, message: "'@refs' in options/reasons/answers need a generator" });
      if (Array.isArray(t.options) && typeof t.answer === 'number' && t.answer >= t.options.length) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.answer`, message: 'answer index out of range' });
      if (Array.isArray(t.reasons) && typeof t.reasonAnswer === 'number' && t.reasonAnswer >= t.reasons.length) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.reasonAnswer`, message: 'reasonAnswer index out of range' });
      if (!t.reasonFeedback && !t.optionFeedback) ctx.issues.push({ level: 'warning', step: 'lint', file, path: p, message: 'two-tier: give reasonFeedback (or optionFeedback) naming the misconception behind each wrong choice' });
      break;
    }
    case 'explain':
      checkText(t.model, scope, file, `${p}.model`, ctx);
      t.checklist.forEach((c, k) => checkText(c, scope, file, `${p}.checklist[${k}]`, ctx));
      break;
    case 'case':
      t.parts.forEach((part, k) => checkTemplate({ ...part, id: `${t.id}#${k + 1}`, skills: t.skills, difficulty: t.difficulty, tags: t.tags, generator: t.generator, data: t.data, explanation: part.explanation ?? '' } as Template, i, ctx, `${p}.parts[${k}]`));
      break;
    case 'order':
      if (t.distractors?.some((d) => t.items.includes(d))) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.distractors`, message: 'a distractor repeats one of the items' });
      break;
    case 'schedule-fill':
      if (typeof t.rows === 'string' && !t.generator) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.rows`, message: "a '@ref' for rows needs a generator" });
      if (Array.isArray(t.rows)) {
        if (!t.rows.some((r) => r.blank)) ctx.issues.push({ level: 'error', step: 'refs', file, path: `${p}.rows`, message: 'mark at least one row `blank: true`' });
        t.rows.forEach((r, k) => checkText(r.label, scope, file, `${p}.rows[${k}].label`, ctx));
      }
      break;
  }
  t.hints?.forEach((h, k) => checkText(h, scope, file, `${p}.hints[${k}]`, ctx));
}

/** Every learner-facing string of a built question (parts of a case included), for the unresolved-{=} check. */
function instanceTexts(inst: QuizInstance): string[] {
  return [inst.prompt, inst.explanation, ...(inst.options ?? []), ...(inst.steps?.map((x) => x.prompt) ?? []), ...(inst.misconceptions?.map((m) => m.feedback) ?? []),
    ...(inst.hints ?? []), ...(inst.entries?.map((e) => e.prompt ?? '') ?? []), ...(inst.schedule?.rows.map((r) => r.label) ?? []),
    ...(inst.lines ?? []), ...(inst.reasons ?? []), inst.fixPrompt ?? '', inst.reasonPrompt ?? '', inst.model ?? '', ...(inst.checklist ?? []),
    ...(inst.estimate ? [inst.estimate.prompt, ...inst.estimate.options, inst.estimate.feedback ?? ''] : []),
    ...Object.values(inst.optionFeedback ?? {}), ...Object.values(inst.reasonFeedback ?? {}), ...Object.values(inst.stepFeedback ?? {}),
    ...(inst.parts ?? []).flatMap(instanceTexts)];
}

/** [[term-id]] links must name glossary terms (guide §4.2). */
function checkTermLinks(mod: ParsedModule, ctx: Ctx) {
  const ids = new Set(mod.glossary.map((t) => t.id));
  const walk = (v: unknown, file: string, path: string) => {
    if (typeof v === 'string') {
      for (const l of collectTermLinks(v)) if (!ids.has(l.id)) ctx.issues.push({ level: 'error', step: 'refs', file, path, message: `[[${l.id}]] is not a glossary term id` });
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, file, `${path}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, file, path ? `${path}.${k}` : k);
  };
  walk(mod.intuition, 'intuition.yaml', 'scenes');
  walk(mod.mathCode, 'math-code.yaml', 'sections');
  walk(mod.application, 'application.yaml', '');
  walk(mod.quiz, 'quiz.yaml', 'templates');
  walk(mod.glossary.map((t) => t.long ?? ''), 'glossary.yaml', 'long');
}

/** Every glossary term is introduced (`define`) in some Intuition beat (guide §7.1). Errors under guide: 2. */
function checkTermCoverage(mod: ParsedModule, ctx: Ctx) {
  const homes = termHomes(mod.intuition);
  const missing = mod.glossary.filter((t) => !homes[t.id]).map((t) => t.id);
  if (!missing.length) return;
  const strict = mod.manifest.guide === 2;
  ctx.issues.push({
    level: strict ? 'error' : 'warning',
    step: strict ? 'refs' : 'lint',
    file: 'intuition.yaml',
    message: `${missing.length} glossary term(s) are never introduced in an Intuition beat (add them to a beat's \`define:\`): ${missing.join(', ')}`,
  });
}

export function checkIntegrity(mod: ParsedModule): { issues: Issue[]; fnRefs: Ctx['fnRefs']; genRefs: Ctx['genRefs']; usedWidgets: string[] } {
  const ctx: Ctx = { mod, issues: [], usedWidgets: new Set(), fnRefs: [], genRefs: [] };
  const m = mod.manifest;
  uniqueIds(m.skills, 'skill', 'manifest.yaml', ctx, 'skills');
  if (m.prerequisites?.includes(m.id)) ctx.issues.push({ level: 'error', step: 'refs', file: 'manifest.yaml', path: 'prerequisites', message: 'A module cannot be its own prerequisite' });
  uniqueIds(mod.examples, 'example', 'examples.yaml', ctx, 'examples');
  uniqueIds(mod.glossary, 'term', 'glossary.yaml', ctx, 'terms');
  uniqueIds(mod.intuition, 'scene', 'intuition.yaml', ctx, 'scenes');
  uniqueIds(mod.mathCode, 'section', 'math-code.yaml', ctx, 'sections');
  uniqueIds(mod.quiz, 'template', 'quiz.yaml', ctx, 'templates');
  const dsIds = new Set(Object.keys(mod.datasets));
  mod.examples.forEach((e, i) => {
    ctx.fnRefs.push({ fn: e.fn, file: 'examples.yaml', path: `examples[${i}].fn` });
    checkRefsIn(e.in, dsIds, 'examples.yaml', `examples[${i}].in`, ctx);
  });
  const termIds = new Set(mod.glossary.map((t) => t.id));
  mod.glossary.forEach((t, i) => {
    for (const r of t.related ?? []) if (!termIds.has(r)) ctx.issues.push({ level: 'error', step: 'refs', file: 'glossary.yaml', path: `terms[${i}].related`, message: `Unknown related term "${r}"` });
    checkLessonRef(t.lessonRef, 'glossary.yaml', `terms[${i}].lessonRef`, ctx);
    checkSkills(t.skills, 'glossary.yaml', `terms[${i}].skills`, ctx);
    for (const f of ['short', 'long', 'formula'] as const) if (typeof t[f] === 'string' && (t[f] as string).includes('{=')) ctx.issues.push({ level: 'error', step: 'refs', file: 'glossary.yaml', path: `terms[${i}].${f}`, message: 'Glossary text has no scope; remove {=…}' });
  });
  (m.objectives ?? []).forEach((o, i) => checkSkills(o.skills, 'manifest.yaml', `objectives[${i}].skills`, ctx));
  uniqueIds(m.objectives ?? [], 'objective', 'manifest.yaml', ctx, 'objectives');
  mod.intuition.forEach((s, i) => checkScene(s, i, ctx));
  mod.mathCode.forEach((s, i) => checkSection(s, i, ctx));
  checkApplication(ctx);
  mod.quiz.forEach((t, i) => checkTemplate(t, i, ctx));
  checkExam(ctx);
  checkTermLinks(mod, ctx);
  checkTermCoverage(mod, ctx);
  const listed = new Set(m.requires.widgets);
  for (const w of m.requires.widgets) if (!WIDGET_BY_NAME[w]) ctx.issues.push({ level: 'error', step: 'refs', file: 'manifest.yaml', path: 'requires.widgets', message: `Unknown widget "${w}"` });
  for (const w of ctx.usedWidgets) if (!listed.has(w)) ctx.issues.push({ level: 'error', step: 'refs', file: 'manifest.yaml', path: 'requires.widgets', message: `Widget "${w}" is used but not listed in requires.widgets` });
  for (const w of listed) if (!ctx.usedWidgets.has(w) && WIDGET_BY_NAME[w]) ctx.issues.push({ level: 'warning', step: 'refs', file: 'manifest.yaml', path: 'requires.widgets', message: `Widget "${w}" is listed but never used` });
  return { issues: ctx.issues, fnRefs: ctx.fnRefs, genRefs: ctx.genRefs, usedWidgets: [...ctx.usedWidgets] };
}

// ------------------------------------------------------------ step 7: lints
export function lintModule(mod: ParsedModule): Issue[] {
  const out: Issue[] = [];
  const w = (file: string, message: string, path?: string) => out.push({ level: 'warning', step: 'lint', file, path, message });
  const limit = (text: string | undefined, max: number, file: string, path: string, what: string) => {
    if (!text) return;
    const n = wordCount(text);
    if (n > max) w(file, `${what} has ${n} words (limit ${max})`, path);
  };
  const m = mod.manifest;
  const strict = m.guide === 2;
  const wb = m.workbench ?? 'code';
  if (strict && (m.objectives?.length ?? 0) < 3) w('manifest.yaml', `${m.objectives?.length ?? 0} objectives (guide: 3–6, each tied to skills)`, 'objectives');
  if (!m.course?.trim()) w('manifest.yaml', 'no `course`: the site files this module under its default course. Set `course:` (e.g. BDCC) so it lands in the right course menu and quiz pool', 'course');
  if (m.skills.length < 6 || m.skills.length > 12) w('manifest.yaml', `${m.skills.length} skills (guide: 6–12)`, 'skills');
  limit(m.summary, 50, 'manifest.yaml', 'summary', 'summary');
  if (mod.intuition.length < 6 || mod.intuition.length > 10) w('intuition.yaml', `${mod.intuition.length} scenes (guide: 6–10)`);
  let interactive = 0;
  mod.intuition.forEach((s, i) => {
    const p = `scenes[${i}]`;
    if (s.beats.length < 4 || s.beats.length > 10) w('intuition.yaml', `scene "${s.id}" has ${s.beats.length} beats (guide: 4–10)`, p);
    if (!s.beats.some((b) => b.gate?.type === 'predict')) w('intuition.yaml', `scene "${s.id}" has no predict gate`, p);
    if (s.beats.some((b) => b.gate?.type === 'when' || b.gate?.type === 'event')) interactive++;
    s.beats.forEach((b, j) => {
      limit(b.say, 60, 'intuition.yaml', `${p}.beats[${j}].say`, 'beat narration');
      if (b.gate?.type === 'reflect') limit(b.gate.model, 80, 'intuition.yaml', `${p}.beats[${j}].gate.model`, 'reflect model answer');
      // a numeric predict whose answer is printed in the same beat's narration is a giveaway (guide §7.1b)
      if (b.gate?.type === 'predict' && !b.gate.options) {
        const v = typeof b.gate.answer === 'number' ? b.gate.answer : b.gate.answer.value;
        const forms = new Set([String(v), v.toLocaleString('en-US'), v.toLocaleString('en-US', { maximumFractionDigits: 2 })]);
        const said = b.say.replace(/[₱$]/g, '');
        // only a stated result ("= 75", "≈ 0.57"): an input that happens to equal the answer is not a giveaway
        const hit = [...forms].find((f) => f.replace(/[^0-9]/g, '').length >= 2 && new RegExp(`[=≈]\\s*\\$?\\s*${f.replace(/[.,]/g, (c) => `\\${c}`)}(?![0-9]|[.,][0-9])`).test(said));
        if (hit) w('intuition.yaml', `beat narration states the predict answer (${hit}) while the gate is open; reveal it on the next beat (guide §7.1b)`, `${p}.beats[${j}]`);
      }
      for (const id of b.define ?? []) {
        const t = mod.glossary.find((x) => x.id === id);
        if (!t) continue;
        const said = b.say.toLowerCase();
        const named = [t.term, ...(t.aka ?? [])].some((n) => said.includes(n.toLowerCase())) || collectTermLinks(b.say).some((l) => l.id === id);
        if (!named) w('intuition.yaml', `beat defines "${id}" but its narration never names "${t.term}" (say it, or link [[${id}]])`, `${p}.beats[${j}]`);
      }
    });
    limit(s.takeaway, 25, 'intuition.yaml', `${p}.takeaway`, 'takeaway');
  });
  const defined: Record<string, number> = {};
  mod.intuition.forEach((s) => s.beats.forEach((b) => (b.define ?? []).forEach((t) => (defined[t] = (defined[t] ?? 0) + 1))));
  for (const [t, n] of Object.entries(defined)) if (n > 1) w('intuition.yaml', `glossary term "${t}" is defined in ${n} beats (define it once, where it first appears; link it with [[${t}]] afterwards)`);
  if (strict) {
    const gates = mod.intuition.flatMap((s) => s.beats.map((b) => b.gate?.type));
    const practice = gates.filter((g) => g === 'practice').length;
    const reflect = gates.filter((g) => g === 'reflect').length;
    if (practice < 3) w('intuition.yaml', `${practice} practice gates (guide: ≥ 3, one per major skill)`);
    if (reflect < 2) w('intuition.yaml', `${reflect} reflect gates (guide: ≥ 2)`);
  }
  if (mod.intuition.length && interactive / mod.intuition.length < 0.5) w('intuition.yaml', `only ${interactive}/${mod.intuition.length} scenes have an interactive (when/event) gate (guide: ≥ 50%)`);
  mod.mathCode.forEach((s, i) => {
    const p = `sections[${i}]`;
    limit(s.summary, 60, 'math-code.yaml', `${p}.summary`, 'section summary');
    if (!s.examTip) w('math-code.yaml', `section "${s.id}" has no examTip`, p);
    if (s.code) {
      const lines = codeLineCount(s.code.source, s.code.lang ?? 'python');
      if (lines > 30) w('math-code.yaml', `section "${s.id}" code has ${lines} lines, not counting docstrings (limit 30)`, `${p}.code`);
    }
    if (s.journal) {
      s.journal.blocks.forEach((b, j) => {
        if (b.kind === 'entries' && Array.isArray(b.entries)) b.entries.forEach((e) => { if (e.lines.length > 8) w('math-code.yaml', `entry "${e.id}" has ${e.lines.length} lines (keep entries ≤ 8 lines; split compound entries)`, `${p}.journal.blocks[${j}]`); });
        if (b.kind === 'schedule' && Array.isArray(b.rows) && b.rows.length > 20) w('math-code.yaml', `schedule has ${b.rows.length} rows (limit 20)`, `${p}.journal.blocks[${j}]`);
      });
    }
    if (strict && !s.tryIt?.length) w('math-code.yaml', `section "${s.id}" has no tryIt ("Your turn" practice)`, p);
    const a = sectionAnchors(s);
    if (a.tex.size < 2 && s.steps.length > 2) w('math-code.yaml', `section "${s.id}" has fewer than 2 anchors`, p);
  });
  mod.application.case.cells.forEach((c, i) => limit(c.say, 90, 'application.yaml', `case.cells[${i}].say`, 'cell narration'));
  const cells = mod.application.case.cells.length;
  if (cells < 5 || cells > 9) w('application.yaml', `${cells} cells (guide: 5–9)`);
  const decisions = mod.application.case.cells.filter((c) => c.decision).length;
  if (decisions < 3) w('application.yaml', `${decisions} decision cells (guide: ≥ 3)`);
  if (!mod.application.atScale) w('application.yaml', 'no atScale section');
  if (!mod.application.tradeoffs) w('application.yaml', 'no tradeoffs table');
  mod.glossary.forEach((t, i) => limit(t.short, 25, 'glossary.yaml', `terms[${i}].short`, `glossary "${t.id}" short`));
  if (mod.glossary.length < 10) w('glossary.yaml', `${mod.glossary.length} terms (guide: typically 10–25)`);
  // a term with no links either way is a lone dot in the glossary graph (guide §5.6)
  const linkedTerms = new Set<string>();
  mod.glossary.forEach((t) => {
    const to = [...(t.related ?? []), ...collectTermLinks(t.long).map((l) => l.id)];
    if (to.length) linkedTerms.add(t.id);
    to.forEach((r) => linkedTerms.add(r));
  });
  mod.glossary.forEach((t, i) => { if (!linkedTerms.has(t.id)) w('glossary.yaml', `term "${t.id}" is not linked to any other term (add 2–5 \`related\` ids so it joins the glossary graph)`, `terms[${i}]`); });
  const q = mod.quiz;
  if (q.length < 25) w('quiz.yaml', `${q.length} templates (guide: ≥ 25)`);
  q.forEach((t, i) => limit(t.explanation, 120, 'quiz.yaml', `templates[${i}].explanation`, 'explanation'));
  if (strict) {
    const withHints = q.filter((t) => t.hints?.length).length;
    if (withHints < Math.ceil(q.length / 2)) w('quiz.yaml', `${withHints}/${q.length} templates have hints (guide: at least half, and every numeric, hand-calc, journal-entry and schedule-fill template)`);
  }
  const bySkill: Record<string, number> = {};
  q.forEach((t) => t.skills.forEach((s) => (bySkill[s] = (bySkill[s] ?? 0) + 1)));
  for (const s of m.skills) if ((bySkill[s.id] ?? 0) < 2) w('quiz.yaml', `skill "${s.id}" has ${bySkill[s.id] ?? 0} templates (guide: ≥ 2)`);
  const count = (f: (t: Template) => boolean) => q.filter(f).length;
  const quotas: [string, number, number][] = [
    ['generator-driven numeric/hand-calc', count((t) => (t.type === 'numeric' || t.type === 'hand-calc') && !!t.generator), 8],
    ['hand-calc', count((t) => t.type === 'hand-calc'), 2],
    ['mcq/multi', count((t) => t.type === 'mcq' || t.type === 'multi'), 6],
    wb === 'journal'
      ? ['journal-entry/schedule-fill', count((t) => t.type === 'journal-entry' || t.type === 'schedule-fill'), 4]
      : ['code-fill', count((t) => t.type === 'code-fill'), 4],
    ['order', count((t) => t.type === 'order'), 2],
    ['match', count((t) => t.type === 'match'), 2],
  ];
  for (const [label, n, min] of quotas) if (n < min) w('quiz.yaml', `${n} ${label} templates (guide: ≥ ${min})`);
  const scenesSkills = new Set(mod.intuition.flatMap((s) => s.skills ?? []));
  const sectionSkills = new Set(mod.mathCode.flatMap((s) => s.skills));
  for (const s of m.skills) {
    if (!scenesSkills.has(s.id)) w('intuition.yaml', `skill "${s.id}" appears in no scene`);
    if (!sectionSkills.has(s.id)) w('math-code.yaml', `skill "${s.id}" appears in no math-code section`);
  }
  const notesErrata = /##\s*Errata\s*\n([\s\S]*?)(\n##\s|$)/i.exec(mod.sourceNotes ?? '');
  const hasNotesErrata = !!notesErrata && /^\s*-\s+\S/m.test(notesErrata[1]) && !/^\s*-\s*(none|n\/a)/im.test(notesErrata[1]);
  const hasModuleErrata =
    mod.mathCode.some((s) => s.errata?.length) ||
    JSON.stringify(mod.intuition).includes('"errata"') ||
    JSON.stringify(mod.application).includes('"errata"');
  if (hasNotesErrata && !hasModuleErrata) w('SOURCE_NOTES.md', 'SOURCE_NOTES lists errata but no section `errata` or errata Callout shows them');
  const text = JSON.stringify([mod.intuition, mod.mathCode, mod.application, mod.quiz, mod.glossary]);
  if (/\bTODO\b|\bTBD\b|lorem ipsum/i.test(text)) w('module', 'placeholder text (TODO/TBD/lorem) found');
  return out;
}

// ------------------------------------------------------------ steps 5–6: logic + quiz smoke
export async function runDerive(host: LogicHost, derive: Derive[] | undefined, scope: Scope): Promise<Scope> {
  for (const d of derive ?? []) {
    const args = resolveRefs(d.in, scope);
    scope[d.out] = await host.call(d.fn, args);
  }
  return scope;
}

export interface LogicCheckResult { issues: Issue[]; examples: number; examplesPassed: number; instances: number }

export async function runLogicChecks(
  mod: ParsedModule,
  host: LogicHost,
  refs: { fnRefs: Ctx['fnRefs']; genRefs: Ctx['genRefs'] },
  opts: { seeds?: number; skipQuiz?: boolean } = {},
): Promise<LogicCheckResult> {
  const issues: Issue[] = [];
  const E = (step: Step, file: string, path: string | undefined, message: string) => issues.push({ level: 'error', step, file, path, message });
  const W = (step: Step, file: string, path: string | undefined, message: string) => issues.push({ level: 'warning', step, file, path, message });
  const fnSet = new Set(host.fns);
  const genSet = new Set(host.generators);
  for (const r of refs.fnRefs) if (!fnSet.has(r.fn)) E('logic', r.file, r.path, `logic.js has no fn "${r.fn}" (fns: ${host.fns.join(', ')})`);
  for (const r of refs.genRefs) if (!genSet.has(r.gen)) E('logic', r.file, r.path, `logic.js has no generator "${r.gen}" (generators: ${host.generators.join(', ')})`);
  const data = allDatasetPayloads(mod);

  // examples
  let passed = 0;
  for (const [i, ex] of mod.examples.entries()) {
    if (!fnSet.has(ex.fn)) continue;
    const missing: string[] = [];
    const args = resolveRefs(ex.in, data, missing);
    if (missing.length) { E('logic', 'examples.yaml', `examples[${i}].in`, `unresolved ${missing.join(', ')}`); continue; }
    try {
      const out = await host.call(ex.fn, args);
      const tol = ex.tol ?? 0.005;
      const fails: string[] = [];
      for (const [path, expected] of Object.entries(ex.expect)) {
        const r = getPath(out ?? {}, path);
        if (!r.found || !valuesEqual(r.value, expected, tol)) fails.push(`${path}: expected ${JSON.stringify(expected)}, got ${r.found ? JSON.stringify(r.value) : 'nothing'}`);
      }
      if (fails.length) E('logic', 'examples.yaml', `examples[${i}]`, `example "${ex.id}" (${ex.source}) failed: ${fails.join('; ')}`);
      else passed++;
    } catch (e: any) {
      E('logic', 'examples.yaml', `examples[${i}]`, `example "${ex.id}" threw: ${e?.message ?? e}`);
    }
  }

  // derive + trace smoke for scenes, sections, case
  const checkTrace = (result: any, file: string, path: string, anchorSets?: { tex: Set<string>; code: Set<string>; extra: Set<string> }, liveTargets?: StageWidget[]) => {
    const trace = result?.trace as TraceStep[] | undefined;
    if (!Array.isArray(trace) || !trace.length) { E('logic', file, path, 'trace fn returned no `trace` array'); return; }
    if (trace.length > 400) W('logic', file, path, `trace has ${trace.length} steps (limit 400)`);
    trace.forEach((st, k) => {
      if (typeof st.label !== 'string') E('logic', file, path, `trace step ${k} has no label`);
      else if (wordCount(st.label) > 20) W('lint', file, path, `trace step ${k} label has ${wordCount(st.label)} words (limit 20)`);
      if (anchorSets) {
        if (st.code && !anchorSets.code.has(st.code) && !anchorSets.extra.has(st.code)) W('logic', file, path, `trace step ${k} lights code anchor "${st.code}" that this section's code does not define`);
        if (st.math && !anchorSets.tex.has(st.math)) W('logic', file, path, `trace step ${k} lights math anchor "${st.math}" that this section's derivation does not define`);
      }
      if (liveTargets) for (const op of st.ops ?? []) {
        if (!PANE_ROLES.has(op.role) && !liveRoleTarget(op.role, liveTargets)) W('logic', file, path, `trace step ${k} has an op for role "${op.role}", which matches no live widget (ids: ${liveTargets.map((w) => w.id).join(', ') || 'none'})`);
      }
    });
  };
  const checkResolved = (value: unknown, scope: Scope, file: string, path: string) => {
    const missing: string[] = [];
    resolveRefs(value, scope, missing);
    for (const m of missing) W('refs', file, path, `${m} does not resolve with the initial state`);
    const texts: string[] = [];
    const walk = (v: unknown) => { if (typeof v === 'string') texts.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk(value);
    for (const t of texts) {
      const r = interpolate(t, scope, { mode: 'md', labels: mod.labels });
      for (const m of r.missing) W('refs', file, path, `{=${m}} does not resolve with the initial state`);
    }
  };
  const smokeStage = async (stage: StageWidget[], scope: Scope, file: string, path: string) => {
    for (const [i, w] of stage.entries()) {
      checkResolved(w.props ?? {}, scope, file, `${path}[${i}].props`);
      if (w.widget === 'StepPlayer' && typeof w.props?.fn === 'string' && fnSet.has(w.props.fn)) {
        try {
          const res = await host.call(w.props.fn, resolveRefs(w.props.in ?? {}, scope));
          checkTrace(res, file, `${path}[${i}]`);
          if (typeof w.props.out === 'string') scope[w.props.out] = res;
        } catch (e: any) { E('logic', file, `${path}[${i}]`, `StepPlayer fn "${w.props.fn}" threw: ${e?.message ?? e}`); }
      }
      if (w.widget === 'FunctionPlot' && typeof w.props?.fn === 'string' && fnSet.has(w.props.fn)) {
        try {
          const dom = resolveRefs(w.props.domain, scope) as number[];
          const args = resolveRefs(w.props.args ?? {}, scope);
          const r = await host.call(w.props.fn, { ...args, x: (dom[0] + dom[1]) / 2 });
          if (typeof r?.y !== 'number') E('logic', file, `${path}[${i}]`, `FunctionPlot fn "${w.props.fn}" must return {y: number}`);
        } catch (e: any) { E('logic', file, `${path}[${i}]`, `FunctionPlot fn threw: ${e?.message ?? e}`); }
      }
    }
  };
  const allFns = (d?: Derive[]) => (d ?? []).every((x) => fnSet.has(x.fn));
  for (const [i, s] of mod.intuition.entries()) {
    if (!allFns(s.derive)) continue;
    const p = `scenes[${i}]`;
    try {
      const scope = await runDerive(host, s.derive, { ...datasetScope(mod, s.data), ...structuredClone(s.state ?? {}) });
      await smokeStage(s.stage, scope, 'intuition.yaml', `${p}.stage`);
      s.beats.forEach((b, j) => checkResolved([b.say, b.gate ?? null], scope, 'intuition.yaml', `${p}.beats[${j}]`));
    } catch (e: any) { E('logic', 'intuition.yaml', p, `derive failed with the initial state: ${e?.message ?? e}`); }
  }
  for (const [i, s] of mod.mathCode.entries()) {
    if (!allFns(s.derive)) continue;
    const p = `sections[${i}]`;
    try {
      const scope = await runDerive(host, s.derive, { ...datasetScope(mod, s.data), ...structuredClone(s.state ?? {}) });
      checkResolved([s.steps, s.summary, s.links], scope, 'math-code.yaml', p);
      if (s.journal) {
        const missingJ: string[] = [];
        const resolved = resolveJournal(s.journal, scope, missingJ);
        for (const m of missingJ) E('logic', 'math-code.yaml', `${p}.journal`, `${m} does not resolve with the initial state`);
        const probs = missingJ.length ? [] : journalProblems(resolved);
        for (const pr of probs) E('logic', 'math-code.yaml', `${p}.journal`, pr);
        if (!missingJ.length && !probs.length && journalIsDynamic(s.journal)) {
          const a = sectionAnchors(s);
          journalAnchors(resolved).forEach((x) => a.code.add(x));
          pairAnchors(s, a, issues, 'logic', p);
        }
      }
      if (s.live) await smokeStage(s.live, scope, 'math-code.yaml', `${p}.live`);
      if (s.trace && fnSet.has(s.trace.fn)) {
        const res = await host.call(s.trace.fn, resolveRefs(s.trace.in, scope));
        const anchors = sectionAnchors(s);
        if (s.journal && journalIsDynamic(s.journal)) journalAnchors(resolveJournal(s.journal, scope)).forEach((x) => anchors.code.add(x));
        checkTrace(res, 'math-code.yaml', `${p}.trace`, anchors, sectionLiveWidgets(s, mod.datasets));
      }
    } catch (e: any) { E('logic', 'math-code.yaml', p, `derive/trace failed: ${e?.message ?? e}`); }
  }
  {
    const c = mod.application.case;
    if (allFns(c.derive)) {
      try {
        const scope = await runDerive(host, c.derive, { ...datasetScope(mod, c.data), ...structuredClone(c.state ?? {}) });
        for (const [i, cell] of c.cells.entries()) {
          if (cell.stage) await smokeStage(cell.stage, scope, 'application.yaml', `case.cells[${i}].stage`);
          for (const [k, o] of Object.entries(cell.decision?.outcomes ?? {})) if (o.stage) await smokeStage(o.stage, scope, 'application.yaml', `case.cells[${i}].decision.outcomes.${k}.stage`);
          checkResolved([cell.say, cell.decision ?? null], scope, 'application.yaml', `case.cells[${i}]`);
        }
      } catch (e: any) { E('logic', 'application.yaml', 'case', `derive failed: ${e?.message ?? e}`); }
    }
  }

  // quiz smoke
  let instances = 0;
  if (!opts.skipQuiz) {
    const seeds = opts.seeds ?? 25;
    for (const [i, t] of mod.quiz.entries()) {
      const p = `templates[${i}]`;
      if (t.generator && !genSet.has(t.generator)) continue;
      const nSeeds = t.generator ? seeds : 1;
      const problems = new Set<string>();
      // every scenario of a variant template is built and checked, not only the one a seed happens to pick
      if (!t.generator) for (let k = 1; k < variantCount(t); k++) {
        const vi = buildInstance({ moduleId: mod.manifest.id, datasets: data }, t, 1, undefined, k);
        vi.problems.forEach((x) => problems.add(`scenario ${k + 1}: ${x}`));
        for (const tx of instanceTexts(vi)) for (const m of interpolate(tx, vi.scope, { mode: 'md', labels: mod.labels }).missing) problems.add(`scenario ${k + 1}: unresolved {=${m}}`);
        instances++;
      }
      let slow = 0;
      let collapsed = 0;
      let misconceptionCount = (t.type === 'numeric' ? t.misconceptions?.length ?? 0 : 0);
      for (let s = 1; s <= nSeeds; s++) {
        let gen: GeneratorOutput | undefined;
        if (t.generator) {
          const r = await host.generate(t.generator, s, t.difficulty);
          if (r.error) { problems.add(`generator threw: ${r.error}`); continue; }
          if (r.ms > 50) slow = Math.max(slow, r.ms);
          gen = r.output;
          if (!gen || typeof gen.vars !== 'object') { problems.add('generator must return { vars }'); continue; }
        }
        const inst = buildInstance({ moduleId: mod.manifest.id, datasets: data }, t, s, gen);
        inst.problems.forEach((x) => problems.add(x));
        instances++;
        if (inst.numeric) misconceptionCount = Math.max(misconceptionCount, inst.misconceptions?.length ?? 0);
        // a misconception within tolerance of the answer is dropped, so that wrong method is graded correct
        const checks = inst.numeric ? [{ spec: inst.numeric, miscs: inst.misconceptions }] : inst.fix ? [{ spec: inst.fix, miscs: inst.misconceptions }] : (inst.steps ?? []).map((st) => ({ spec: st.numeric, miscs: st.misconceptions }));
        if (checks.some(({ spec, miscs }) => miscs?.some((m) => Math.abs(m.value - spec.value) <= Math.max(spec.tol, (spec.relTol ?? 0) * Math.abs(spec.value)) + 1e-12))) collapsed++;
        const texts: string[] = instanceTexts(inst);
        for (const tx of texts) for (const m of interpolate(tx, inst.scope, { mode: 'md', labels: mod.labels }).missing) problems.add(`unresolved {=${m}}`);
        if (t.show) {
          const missing: string[] = [];
          resolveRefs(t.show.map((w) => w.props ?? {}), inst.scope, missing);
          missing.forEach((m) => problems.add(`show: ${m} does not resolve`));
        }
        if (inst.numeric && inst.misconceptions?.some((m) => Math.abs(m.value - inst.numeric!.value) <= inst.numeric!.tol) && s <= 3) {
          // allowed (engine ignores it) but worth knowing
        }
      }
      for (const pr of problems) E('quiz', 'quiz.yaml', p, `template "${t.id}": ${pr}`);
      // find-error: the misconception is the value printed on the "wrong" step, so if it equals the fix the step isn't wrong at all
      if (t.type === 'find-error' && collapsed) E('quiz', 'quiz.yaml', p, `template "${t.id}": in ${collapsed} of ${nSeeds} seeds the wrong step's value equals the corrected value, so the "error" is correct (redraw those cases in the generator)`);
      else if (t.generator && collapsed / nSeeds > 0.1) W('lint', 'quiz.yaml', p, `template "${t.id}": in ${collapsed} of ${nSeeds} seeds a misconception lands within tolerance of the answer: either the wrong method is then graded correct, or the data never separates it from the right one, so the question doesn't test it (redraw such cases, guide §5.10)`);
      if (slow) W('quiz', 'quiz.yaml', p, `template "${t.id}": generator took ${slow.toFixed(0)} ms (limit 50 ms)`);
      if (t.type === 'numeric' && misconceptionCount < 2) W('lint', 'quiz.yaml', p, `numeric template "${t.id}" has ${misconceptionCount} misconceptions (guide: ≥ 2)`);
    }
    // exam: one seed must give one story, so every scored generator draws the same data as the story generator
    const exam = mod.exam;
    if (exam && genSet.has(exam.story)) {
      const problems = new Set<string>();
      for (let s = 1; s <= seeds; s++) {
        const st = await host.generate(exam.story, s, 3);
        if (st.error || !st.output) { problems.add(`story generator "${exam.story}" threw: ${st.error}`); continue; }
        const key = st.output.vars.storyKey;
        if (key === undefined) { problems.add(`story generator "${exam.story}" must return a storyKey var`); break; }
        for (const tx of [exam.intro, ...exam.problems.flatMap((p) => [p.spec, p.hint ?? ''])]) for (const m of interpolate(tx, st.output.vars, { mode: 'md', labels: mod.labels }).missing) problems.add(`unresolved {=${m}} (story vars)`);
        for (const pr of exam.problems) for (const it of pr.items) {
          const t = mod.quiz.find((x) => x.id === it.template);
          if (!t?.generator || !genSet.has(t.generator)) continue;
          const r = await host.generate(t.generator, s, t.difficulty);
          if (r.output && r.output.vars.storyKey !== key) problems.add(`problem "${pr.id}": template "${t.id}" (generator ${t.generator}) draws a different story than "${exam.story}" (storyKey differs at seed ${s}); call the shared data draw first`);
        }
      }
      for (const pr of problems) E('quiz', 'exam.yaml', 'problems', pr);
    }
    // coding exam: every file var is text, and every {=…} in files, specs, stubs and tests resolves
    const c = exam?.coding;
    if (c && genSet.has(c.story)) {
      const problems = new Set<string>();
      for (let s = 1; s <= Math.min(seeds, 10); s++) {
        const st = await host.generate(c.story, s, 3);
        if (st.error || !st.output) { problems.add(`coding story generator "${c.story}" threw: ${st.error}`); continue; }
        const vars = st.output.vars;
        for (const [p, v] of Object.entries(c.files)) {
          if (typeof vars[v] !== 'string') problems.add(`file ${p}: story var "${v}" is not text`);
          for (const m of interpolate(p, vars, { mode: 'md' }).missing) problems.add(`file path: unresolved {=${m}}`);
        }
        const texts = [c.intro, c.setup, ...c.problems.flatMap((p) => [
          p.spec, p.hint ?? '', p.stub, ...p.tests.map((t) => t.code),
          ...(p.walkthrough ?? []).flatMap((s) => [s.say, s.code]),
          ...(p.twists ?? []).flatMap((t) => [t.change, t.spec, t.stub, t.solution, ...t.tests]),
        ])];
        for (const tx of texts) for (const m of interpolate(tx, vars, { mode: 'md', labels: mod.labels }).missing) problems.add(`unresolved {=${m}} (coding story vars)`);
      }
      for (const pr of problems) E('quiz', 'exam.yaml', 'coding', pr);
    }
  }
  return { issues, examples: mod.examples.length, examplesPassed: passed, instances };
}

// ------------------------------------------------------------ orchestrator
export async function validateModule(
  files: FileMap,
  opts: { hostFactory?: LogicHostFactory; seeds?: number; skipQuiz?: boolean } = {},
): Promise<ValidationReport & { module?: ParsedModule }> {
  const issues: Issue[] = [];
  const { module, issues: parseIssues } = parseModule(files);
  issues.push(...parseIssues);
  let stats: ValidationReport['stats'];
  let logicRan = false;
  let quizRan = false;
  if (module) {
    const integ = checkIntegrity(module);
    issues.push(...integ.issues);
    issues.push(...lintModule(module));
    if (opts.hostFactory) {
      let host: LogicHost | undefined;
      try {
        host = await opts.hostFactory(module.logic);
      } catch (e: any) {
        issues.push({ level: 'error', step: 'logic', file: 'logic.js', message: `logic.js failed to load: ${e?.message ?? e}` });
      }
      if (host) {
        try {
          const r = await runLogicChecks(module, host, integ, { seeds: opts.seeds, skipQuiz: opts.skipQuiz });
          issues.push(...r.issues);
          logicRan = true;
          quizRan = !opts.skipQuiz;
          stats = { examples: r.examples, examplesPassed: r.examplesPassed, templates: module.quiz.length, instances: r.instances, scenes: module.intuition.length, sections: module.mathCode.length };
        } finally {
          host.dispose?.();
        }
      }
    }
  }
  const steps: StepStatus[] = STEPS.map(({ step, label }) => {
    const mine = issues.filter((i) => i.step === step);
    let status: StepStatus['status'] = mine.some((i) => i.level === 'error') ? 'error' : mine.length ? 'warn' : 'ok';
    if (!module && ['refs', 'logic', 'quiz', 'lint'].includes(step) && !mine.length) status = 'skipped';
    if (step === 'logic' && !logicRan && !mine.length) status = 'skipped';
    if (step === 'quiz' && !quizRan && !mine.length) status = 'skipped';
    return { step, label, status };
  });
  // put errors first
  issues.sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1));
  return {
    ok: !issues.some((i) => i.level === 'error'),
    id: module?.manifest.id,
    version: module?.manifest.version,
    title: module?.manifest.title,
    issues,
    steps,
    stats,
    module,
  };
}

export function formatIssue(i: Issue): string {
  const loc = [i.file, i.line ? `${i.line}:${i.col ?? 1}` : null].filter(Boolean).join(':');
  return `${i.level === 'error' ? '✗' : '⚠'} [${i.step}] ${loc}${i.path ? ` (${i.path})` : ''} — ${i.message}`;
}

/** "Copy fix request for LLM" (plan §11). */
export function fixRequest(report: ValidationReport, id = report.id ?? 'module'): string {
  const errors = report.issues.filter((i) => i.level === 'error');
  const warnings = report.issues.filter((i) => i.level === 'warning');
  const files = [...new Set(errors.map((e) => e.file).filter(Boolean))] as string[];
  const lines: string[] = [];
  lines.push(`Your module \`${id}\`${report.version ? ` (version ${report.version})` : ''} failed validation.`);
  lines.push('');
  lines.push(`Errors (${errors.length}):`);
  errors.forEach((e, n) => lines.push(`${n + 1}. ${formatIssue(e)}`));
  if (warnings.length) {
    lines.push('');
    lines.push(`Warnings (${warnings.length}, fix if easy):`);
    warnings.slice(0, 25).forEach((e) => lines.push(`- ${formatIssue(e)}`));
    if (warnings.length > 25) lines.push(`- … and ${warnings.length - 25} more`);
  }
  lines.push('');
  lines.push(`Re-output ONLY the affected files${files.length ? ` (${files.join(', ')})` : ''}, each complete, in bundle format (<<<BUNDLE ${id}@${report.version ?? '1.0.0'}>>> … <<<END BUNDLE>>>). Keep the same id and version, and never rename existing IDs. Follow MODULE_AUTHORING_GUIDE.md.`);
  return lines.join('\n');
}

export { IDENT_RE };
