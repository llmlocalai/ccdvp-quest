'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { track } from './events';
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card as FCard, type Grade } from 'ts-fsrs';

const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.92, maximum_interval: 30 }));

export type Conf = 1 | 2 | 3; // 1 guess, 2 fairly sure, 3 certain

export interface ObjProgress {
  briefing: boolean;
  chapter: boolean;
  cards: boolean;
  combat: boolean;
  best: number; // best combat accuracy 0-1
  sectionsRead: string[];
}
export interface ConceptProg { heard?: boolean; built?: boolean; tries?: number; at?: number }
export interface ItemLog { n: number; ok: number; lastOk: boolean; lastConf: Conf; at: number; hyper?: boolean }
// ms: time on the item. mockId: the mock form it belongs to. noConf: no confidence was asked (mock), so skip calibration.
export interface AnswerMeta { ms?: number; mockId?: string; noConf?: boolean }
export interface MockLog { at: number; correct: number; total: number; byDomain: Record<string, [number, number]>; scaled: number; id?: string; startedAt?: number; seconds?: number; items?: { id: string; picks: number[]; ms?: number; flagged?: boolean }[] }

interface State {
  xp: number;
  streak: number;
  lastDay: string; // yyyy-mm-dd of last counted day
  dayXp: number;
  freezes: number;
  examDate: string; // yyyy-mm-dd
  sfx: boolean;
  zhSubs: boolean;
  speed: number;
  progress: Record<string, ObjProgress>;
  items: Record<string, ItemLog>;
  srs: Record<string, FCard>;
  calib: { c: Conf; ok: boolean }[];
  dex: Record<string, { met: number; beat: number }>;
  incidents: Record<string, number>;
  mocks: MockLog[];
  concepts: Record<string, ConceptProg>;
  arcade: Record<string, number>;
  detective: Record<string, number>;
  toasts: { id: number; text: string; kind: 'xp' | 'rank' | 'streak' | 'info' }[];

  addXp: (n: number, why?: string) => void;
  touchDay: () => void;
  markObj: (id: string, patch: Partial<ObjProgress>) => void;
  readSection: (id: string, sec: string) => void;
  logItem: (itemId: string, ok: boolean, conf: Conf, misHit: string[], misBeat: string[], picks?: number[], source?: string, meta?: AnswerMeta) => { xp: number; hyper: boolean };
  reviewCard: (cardId: string, grade: Grade) => void;
  ensureCards: (ids: string[]) => void;
  dueIds: (ids: string[]) => string[];
  setIncident: (id: string, score: number) => void;
  addMock: (m: MockLog) => void;
  markConcept: (id: string, patch: Partial<ConceptProg>) => void;
  setBest: (kind: 'arcade' | 'detective', id: string, score: number) => void;
  set: (p: Partial<State>) => void;
  dismissToast: (id: number) => void;
  reset: () => void;
}

export const RANKS = [
  { xp: 0, name: 'Intern', zh: '实习生' },
  { xp: 300, name: 'Associate Engineer', zh: '助理工程师' },
  { xp: 900, name: 'Engineer I', zh: '一级工程师' },
  { xp: 1800, name: 'Engineer II', zh: '二级工程师' },
  { xp: 3000, name: 'Senior Engineer', zh: '高级工程师' },
  { xp: 4600, name: 'Staff Engineer', zh: '资深工程师' },
  { xp: 6600, name: 'Senior Staff Engineer', zh: '高级资深工程师' },
  { xp: 9000, name: 'Principal Engineer', zh: '首席工程师' },
  { xp: 12000, name: 'Distinguished Engineer', zh: '杰出工程师' },
  { xp: 16000, name: 'Fellow', zh: '院士级工程师' },
];
export function rankOf(xp: number) {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].xp) i = k;
  const next = RANKS[i + 1];
  return { i, ...RANKS[i], next, pct: next ? (xp - RANKS[i].xp) / (next.xp - RANKS[i].xp) : 1 };
}

const today = () => new Date().toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
let toastSeq = 1;

const DEFAULT_EXAM = (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10); })();
const empty = (): ObjProgress => ({ briefing: false, chapter: false, cards: false, combat: false, best: 0, sectionsRead: [] });

export const useGame = create<State>()(
  persist(
    (set, get) => ({
      xp: 0, streak: 0, lastDay: '', dayXp: 0, freezes: 1, examDate: DEFAULT_EXAM,
      sfx: true, zhSubs: true, speed: 1,
      progress: {}, items: {}, srs: {}, calib: [], dex: {}, incidents: {}, mocks: [], toasts: [],
      concepts: {}, arcade: {}, detective: {},

      markConcept: (id, patch) => {
        track('concept', id, patch);
        const c = { ...(get().concepts?.[id] ?? {}), ...patch, at: Date.now() };
        set({ concepts: { ...(get().concepts ?? {}), [id]: c } });
      },
      setBest: (kind, id, score) => {
        track(kind, id, { score });
        const cur = (get()[kind] ?? {}) as Record<string, number>;
        if ((cur[id] ?? -1) >= score) return;
        set({ [kind]: { ...cur, [id]: score } } as Partial<State>);
      },

      touchDay: () => {
        const t = today();
        const { lastDay, streak, freezes } = get();
        if (lastDay === t) return;
        if (!lastDay) { set({ lastDay: t, streak: 1, dayXp: 0 }); return; }
        const gap = daysBetween(lastDay, t);
        if (gap === 1) set({ lastDay: t, streak: streak + 1, dayXp: 0 });
        else if (gap > 1 && freezes >= gap - 1) set({ lastDay: t, streak: streak + 1, freezes: freezes - (gap - 1), dayXp: 0 });
        else set({ lastDay: t, streak: 1, dayXp: 0 });
        const s = get().streak;
        if (s > 0 && s % 7 === 0 && get().freezes < 2) set({ freezes: get().freezes + 1 });
      },

      addXp: (n, why) => {
        get().touchDay();
        const before = rankOf(get().xp).i;
        const xp = Math.max(0, get().xp + n);
        set({ xp, dayXp: get().dayXp + Math.max(0, n) });
        const after = rankOf(xp);
        const toasts = [...get().toasts];
        if (n > 0 && why) toasts.push({ id: toastSeq++, text: `+${n} XP · ${why}`, kind: 'xp' });
        if (after.i > before) toasts.push({ id: toastSeq++, text: `Promoted to ${after.name} · 晋升 ${after.zh}`, kind: 'rank' });
        set({ toasts: toasts.slice(-4) });
      },

      markObj: (id, patch) => {
        track('mission', id, patch);
        const p = { ...(get().progress[id] ?? empty()), ...patch };
        set({ progress: { ...get().progress, [id]: p } });
      },
      readSection: (id, sec) => {
        const p = get().progress[id] ?? empty();
        if (p.sectionsRead.includes(sec)) return;
        set({ progress: { ...get().progress, [id]: { ...p, sectionsRead: [...p.sectionsRead, sec] } } });
      },

      logItem: (itemId, ok, conf, misHit, misBeat, picks, source, meta) => {
        track('answer', itemId, { ok, conf: meta?.noConf ? null : conf, picks, misHit, misBeat, source: source ?? 'combat', ms: meta?.ms, mockId: meta?.mockId });
        const prev = get().items[itemId];
        const hyper = !ok && conf === 3;
        const log: ItemLog = { n: (prev?.n ?? 0) + 1, ok: (prev?.ok ?? 0) + (ok ? 1 : 0), lastOk: ok, lastConf: conf, at: Date.now(), hyper };
        const dex = { ...get().dex };
        misHit.forEach((m) => { dex[m] = { met: (dex[m]?.met ?? 0) + 1, beat: dex[m]?.beat ?? 0 }; });
        misBeat.forEach((m) => { dex[m] = { met: (dex[m]?.met ?? 0) + 1, beat: (dex[m]?.beat ?? 0) + 1 }; });
        set({ items: { ...get().items, [itemId]: log }, calib: meta?.noConf ? get().calib : [...get().calib, { c: conf, ok }].slice(-400), dex });
        // XP: base for correct, wager bonus/penalty by confidence.
        let xp = ok ? 20 : 4;
        if (ok && conf === 3) xp += 15;
        if (ok && conf === 2) xp += 6;
        if (!ok && conf === 3) xp -= 10;
        get().addXp(xp, ok ? (conf === 3 ? 'Certain and correct' : 'Correct') : 'Learned from a miss');
        // Feed the scheduler: a miss is Again; certainty maps to ease.
        get().ensureCards([itemId]);
        const g: Grade = !ok ? Rating.Again : conf === 1 ? Rating.Hard : conf === 2 ? Rating.Good : Rating.Easy;
        get().reviewCard(itemId, g);
        return { xp, hyper };
      },

      ensureCards: (ids) => {
        const srs = { ...get().srs };
        let changed = false;
        ids.forEach((id) => { if (!srs[id]) { srs[id] = createEmptyCard(new Date()); changed = true; } });
        if (changed) set({ srs });
      },
      reviewCard: (cardId, grade) => {
        if (!cardId.includes('-q')) track('card', cardId, { grade });
        const card = get().srs[cardId] ?? createEmptyCard(new Date());
        const fixed = { ...card, due: new Date(card.due), last_review: card.last_review ? new Date(card.last_review) : undefined } as FCard;
        const next = scheduler.next(fixed, new Date(), grade).card;
        set({ srs: { ...get().srs, [cardId]: next } });
      },
      dueIds: (ids) => {
        const now = Date.now();
        const srs = get().srs;
        return ids.filter((id) => srs[id] && new Date(srs[id].due).getTime() <= now);
      },

      setIncident: (id, score) => (track('incident', id, { score }), set({ incidents: { ...get().incidents, [id]: Math.max(score, get().incidents[id] ?? 0) } })),
      addMock: (m) => { track('mock', undefined, m); set({ mocks: [...get().mocks, m] }); },
      set: (p) => set(p),
      dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
      reset: () => set({ xp: 0, streak: 0, lastDay: '', dayXp: 0, freezes: 1, progress: {}, items: {}, srs: {}, calib: [], dex: {}, incidents: {}, mocks: [], concepts: {}, arcade: {}, detective: {} }),
    }),
    { name: 'ccdvp-quest-v1', partialize: (s) => { const { toasts, ...rest } = s; return rest as unknown as State; } }
  )
);

export function objMastery(p: ObjProgress | undefined) {
  if (!p) return 0;
  return Math.round((p.briefing ? 15 : 0) + (p.chapter ? 25 : 0) + (p.cards ? 10 : 0) + p.best * 50);
}

// Calibration: for each confidence level, the share that was correct.
export function calibration(c: { c: Conf; ok: boolean }[]) {
  const out = { 1: [0, 0], 2: [0, 0], 3: [0, 0] } as Record<Conf, [number, number]>;
  c.forEach((x) => { out[x.c][1]++; if (x.ok) out[x.c][0]++; });
  return out;
}
