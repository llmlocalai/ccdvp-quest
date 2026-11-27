'use client';
import { DOMAINS } from '@/content/domains';
import { objMastery, type ObjProgress } from './store';

export interface IdxRow { id: string; domain: string; title: string; zh: string; level: string; minutes: number; nItems: number; nCards: number }

const GAP: Record<string, number> = { weak: 1, untested: 0.9, solid: 0.45 };

// weight x gap: domain weight times how far the objective is from mastery, scaled by the diagnostic level.
export function priorityList(idx: IdxRow[], progress: Record<string, ObjProgress>) {
  return idx
    .map((o) => {
      const d = DOMAINS.find((x) => x.id === o.domain)!;
      const per = d.weight / d.objectives.length;
      const m = objMastery(progress[o.id]) / 100;
      const score = per * (1 - m) * (GAP[o.level] ?? 0.8) * (d.priority === 'High' ? 1.15 : 1);
      return { ...o, score, mastery: Math.round(m * 100) };
    })
    .sort((a, b) => b.score - a.score);
}

export function domainMastery(idx: IdxRow[], progress: Record<string, ObjProgress>) {
  const out: Record<string, number> = {};
  DOMAINS.forEach((d) => {
    const ids = d.objectives;
    out[d.id] = Math.round(ids.reduce((s, id) => s + objMastery(progress[id]), 0) / ids.length);
  });
  return out;
}

// Rough readiness estimate from recent item accuracy weighted by blueprint. Not an official scale.
export function readiness(items: Record<string, { lastOk: boolean; n: number; ok: number }>) {
  const byDomain: Record<string, [number, number]> = {};
  Object.entries(items).forEach(([id, l]) => {
    const dom = id.slice(0, 2);
    byDomain[dom] = byDomain[dom] ?? [0, 0];
    byDomain[dom][0] += l.lastOk ? 1 : 0;
    byDomain[dom][1] += 1;
  });
  let w = 0, s = 0;
  DOMAINS.forEach((d) => {
    const v = byDomain[d.id];
    if (v && v[1] > 0) { s += d.weight * (v[0] / v[1]); w += d.weight; }
  });
  const covered = w;
  const acc = w ? s / w : 0;
  const scaled = Math.round(100 + 900 * acc);
  return { acc, scaled, covered, byDomain };
}
