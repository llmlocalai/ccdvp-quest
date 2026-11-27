// Server-side loader for the concept layer: knowledge map + reasoning chains.
import fs from 'node:fs';
import path from 'node:path';

type Pair = [string, string];
export interface Concept {
  id: string;
  group: string; // D1..D8, P, F, FW
  objective: string | null; // e.g. D2.1
  title: string;
  zh: string;
  summary: string;
  summaryZh: string;
  plain: Pair;
  chain: Pair[];
  analogy: Pair;
  facts: { t: string; src: string }[];
  traps: { trap: string; trapZh: string; move: string; moveZh: string }[];
  cues: string[];
  links: { to: string; label: string; labelZh: string }[];
  sources: string[];
}
export interface Source { t: string; u: string; k: string }

const ROOT = process.cwd();
let cache: { concepts: Concept[]; sources: Record<string, Source>; objectives: Record<string, { en: string; zh: string; domain: string }>; domains: Record<string, { en: string; zh: string }> } | null = null;

function load() {
  if (cache) return cache;
  const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'knowledge-map.json'), 'utf8'));
  const chains: Record<string, { plain: Pair; chain: Pair[]; analogy: Pair }> = {};
  const dir = path.join(ROOT, 'content', 'concepts');
  for (const f of fs.readdirSync(dir).filter((x) => x.startsWith('chains-'))) Object.assign(chains, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const concepts: Concept[] = [];
  const objectives: Record<string, { en: string; zh: string; domain: string }> = {};
  const domains: Record<string, { en: string; zh: string }> = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const walk = (n: any, depth: number, group: string, objective: string | null) => {
    if (depth === 1) { domains[n.id] = { en: n.en, zh: n.zh }; group = n.id; }
    if (depth === 2 && n.id.startsWith('D')) { objectives[n.id] = { en: n.en, zh: n.zh, domain: group }; objective = n.id; }
    const leaf = depth === 3 || (depth === 2 && !n.id.startsWith('D'));
    if (leaf && chains[n.id]) {
      const c = chains[n.id];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const lk = new Map<string, { to: string; label: string; labelZh: string }>();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const x of [...(n.x ?? []), ...(n.bx ?? [])] as any[]) if (!lk.has(x[0])) lk.set(x[0], { to: x[0], label: x[1], labelZh: x[2] });
      concepts.push({
        id: n.id, group, objective, title: n.en.replace(/^P\d\s/, ''), zh: n.zh, summary: n.s ?? '', summaryZh: n.sz ?? '',
        plain: c.plain, chain: c.chain, analogy: c.analogy,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        facts: (n.f ?? []).map((f: any) => ({ t: f[0], src: f[1] })),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        traps: (n.t ?? []).map((t: any) => ({ trap: t[0], trapZh: t[1], move: t[2] ?? '', moveZh: t[3] ?? '' })),
        cues: n.c ?? [], links: [...lk.values()], sources: n.src ?? [],
      });
    }
    for (const k of n.children ?? []) walk(k, depth + 1, group, objective);
  };
  walk(map.tree, 0, '', null);
  // Keep only links that point at concepts (or objectives, resolved to their first concept).
  const ids = new Set(concepts.map((c) => c.id));
  for (const c of concepts) {
    c.links = c.links.map((l) => (ids.has(l.to) ? l : { ...l, to: concepts.find((k) => k.id.startsWith(l.to + '.'))?.id ?? '' })).filter((l) => l.to && l.to !== c.id);
  }
  cache = { concepts, sources: map.sources, objectives, domains };
  return cache;
}

export const allConcepts = () => load().concepts;
export const getConcept = (id: string) => load().concepts.find((c) => c.id === id) ?? null;
export const conceptSources = () => load().sources;
export const conceptMeta = () => ({ objectives: load().objectives, domains: load().domains });
export function conceptAudio(id: string): { starts: number[]; dur: number } | null {
  const p = path.join(ROOT, 'public', 'audio', 'c', `${id}.json`);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}
// Light index for client pages (graph, lists).
export function conceptIndex() {
  return allConcepts().map((c) => ({ id: c.id, group: c.group, objective: c.objective, title: c.title, zh: c.zh, plain: c.plain, links: c.links.map((l) => ({ to: l.to, label: l.label, labelZh: l.labelZh })) }));
}
export type ConceptIdx = ReturnType<typeof conceptIndex>;
