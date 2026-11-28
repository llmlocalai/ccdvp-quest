// Server-side content loader (runs at build time for static export).
import fs from 'node:fs';
import path from 'node:path';
import type { Objective, Incident } from './types';

const OBJ_DIR = path.join(process.cwd(), 'content', 'objectives');
const INC_DIR = path.join(process.cwd(), 'content', 'incidents');

export function allObjectives(): Objective[] {
  if (!fs.existsSync(OBJ_DIR)) return [];
  return fs.readdirSync(OBJ_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(OBJ_DIR, f), 'utf8')) as Objective)
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}

export function getObjective(id: string): Objective | null {
  const p = path.join(OBJ_DIR, `${id}.json`);
  return fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf8')) as Objective) : null;
}

export function allIncidents(): Incident[] {
  if (!fs.existsSync(INC_DIR)) return [];
  return fs.readdirSync(INC_DIR).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(INC_DIR, f), 'utf8')) as Incident);
}

export function audioTimings(id: string): number[] | null {
  const p = path.join(process.cwd(), 'public', 'audio', `${id}.json`);
  if (!fs.existsSync(p)) return null;
  const j = JSON.parse(fs.readFileSync(p, 'utf8')) as { starts: number[] };
  return j.starts;
}

// Lightweight index for pages that need every objective (map, review, mock).
export function objectiveIndex() {
  return allObjectives().map((o) => ({
    id: o.id, domain: o.domain, title: o.title, zh: o.zh, level: o.level, minutes: o.minutes,
    nItems: o.items.length, nCards: o.cards.length,
  }));
}
export type ObjIndex = ReturnType<typeof objectiveIndex>;

const BANK_DIR = path.join(process.cwd(), 'content', 'bank');
import type { Item } from './types';
// Extra practice bank (content/bank/D*.json). Same Item schema as mission items.
export function allBankItems(): Item[] {
  if (!fs.existsSync(BANK_DIR)) return [];
  return fs.readdirSync(BANK_DIR).filter((f) => f.endsWith('.json')).sort()
    .flatMap((f) => JSON.parse(fs.readFileSync(path.join(BANK_DIR, f), 'utf8')) as Item[]);
}
// Every practice item: mission items plus the bank, sorted by objective then number.
export function allQuestions(): Item[] {
  const all = [...allObjectives().flatMap((o) => o.items), ...allBankItems()];
  const key = (id: string) => { const m = id.match(/^D(\d)\.(\d)-q(\d+)$/); return m ? +m[1] * 1e6 + +m[2] * 1e3 + +m[3] : 9e9; };
  return all.sort((a, b) => key(a.id) - key(b.id));
}
