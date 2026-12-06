// Server-only answer key built from content/items. The server grades every recorded answer itself,
// so the study record holds the true right/wrong even if a client is out of date.
import { scenarioItems } from './content';
import { caseKey } from './cases';

export interface KeyRow { domain: string; objective: string; scenario: string | null; select: number; correct: number[]; mis: (string | null)[]; tag: string }
let key: Map<string, KeyRow> | null = null;
export function answerKey() {
  if (key) return key;
  key = new Map();
  for (const it of scenarioItems()) {
    key.set(it.id, {
      domain: it.id.slice(0, 2), objective: it.id.split('-')[0], scenario: it.scenario ?? null, select: it.select, tag: it.tag,
      correct: it.options.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0),
      mis: it.options.map((o) => o.mis ?? null),
    });
  }
  return key;
}
// picks are authored option indexes (not display letters).
export function grade(itemId: string, picks: number[]) {
  let k = answerKey().get(itemId);
  if (!k) {
    const c = caseKey().get(itemId); // v2 case-set items: one correct option, no misconception tags
    if (!c) return null;
    k = { domain: c.d, objective: c.obj.slice(0, 60), scenario: c.caseId, select: 1, correct: [c.correct], mis: [null, null, null, null], tag: `${c.d} · ${c.obj}` };
  }
  const row: KeyRow = k;
  const p = [...new Set(picks.filter((n) => Number.isInteger(n)))].sort((a, b) => a - b);
  const ok = p.length === row.correct.length && p.every((n) => row.correct.includes(n));
  const misHit = p.filter((n) => !row.correct.includes(n)).map((n) => row.mis[n]).filter((m): m is string => !!m);
  return { ...row, picks: p, ok, misHit };
}
