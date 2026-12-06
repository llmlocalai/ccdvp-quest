// Case-set bank (v2): 3 mocks x 12 company cases x 5 items, single answer, layered answer keys.
// Loaded on the server; the API grades every recorded case answer against this file.
import fs from 'node:fs';
import path from 'node:path';

export interface CaseItem {
  id: string; n: number; d: string; obj: string; kp: string;
  issue: string; ask: string; A: string; B: string; C: string; D: string; ans: 'A' | 'B' | 'C' | 'D';
  lc: string; le: string; ln: string; la: string; why: string;
  xA: string; xB: string; xC: string; xD: string; trap: string; rule: string; zh: string; src: string;
}
export interface CaseSet {
  id: string; name: string; industry: string; platform: string; system: string;
  need: string; success: string; constraints: string; architecture: string; items: CaseItem[];
}
export interface MockSet { mock: number; cases: CaseSet[] }

let _bank: MockSet[] | null = null;
export function caseBank(): MockSet[] {
  if (_bank) return _bank;
  const p = path.join(process.cwd(), 'content', 'cases', 'bank.json');
  _bank = fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf8')) as MockSet[]) : [];
  return _bank;
}
export const LETTERS = ['A', 'B', 'C', 'D'] as const;
let _key: Map<string, { d: string; obj: string; caseId: string; correct: number }> | null = null;
export function caseKey() {
  if (_key) return _key;
  _key = new Map();
  for (const m of caseBank()) for (const c of m.cases) for (const it of c.items)
    _key.set(it.id, { d: it.d, obj: it.obj, caseId: c.id, correct: LETTERS.indexOf(it.ans) });
  return _key;
}
