// Server-only: turn answer and mock events into graded study-record rows.
import { sql } from './db';
import { grade } from './answerKey';

export type Ev = { id: string; at: number; type: string; ref?: string; payload?: unknown };

type AnswerPayload = { picks?: number[]; conf?: number | null; source?: string; ms?: number; mockId?: string };
type MockPayload = { id?: string; startedAt?: number; seconds?: number; items?: { id: string; picks: number[]; ms?: number; flagged?: boolean }[] };

// Copy answer and mock events into the structured study-record tables, graded here.
export async function record(syncId: string, evs: Ev[]) {
  const answers = evs.filter((e) => e.type === 'answer' && e.ref).flatMap((e) => {
    const p = (e.payload ?? {}) as AnswerPayload;
    const g = grade(e.ref!, Array.isArray(p.picks) ? p.picks : []);
    if (!g) return [];
    return [{ id: e.id, at: e.at, item: e.ref, d: g.domain, o: g.objective, sc: g.scenario, src: String(p.source ?? 'combat').slice(0, 20),
      mock: p.mockId ?? null, picks: g.picks, correct: g.correct, ok: g.ok, conf: [1, 2, 3].includes(Number(p.conf)) ? Number(p.conf) : null,
      ms: Number.isFinite(p.ms) ? Math.min(Math.round(p.ms!), 86_400_000) : null, mis: g.misHit }];
  });
  const q = sql();
  if (answers.length) await q`INSERT INTO answer_attempt (id, sync_id, at, item_id, domain, objective, scenario, source, mock_id, picks, correct, ok, conf, ms, mis_hit)
    SELECT a->>'id', ${syncId}, (a->>'at')::bigint, a->>'item', a->>'d', a->>'o', a->>'sc', a->>'src', a->>'mock', a->'picks', a->'correct', (a->>'ok')::boolean,
      (a->>'conf')::smallint, (a->>'ms')::integer, ARRAY(SELECT jsonb_array_elements_text(a->'mis'))
    FROM jsonb_array_elements(${JSON.stringify(answers)}::jsonb) AS a
    ON CONFLICT (id) DO NOTHING`;
  for (const e of evs.filter((x) => x.type === 'mock')) {
    const p = (e.payload ?? {}) as MockPayload;
    if (!Array.isArray(p.items) || !p.items.length) continue;
    const rows = p.items.map((it) => { const g = grade(it.id, it.picks ?? []); return g ? { id: it.id, d: g.domain, o: g.objective, picks: g.picks, correct: g.correct, ok: g.ok, ms: it.ms ?? null, flagged: !!it.flagged } : null; }).filter(Boolean) as { d: string; ok: boolean }[];
    const byDomain: Record<string, [number, number]> = {};
    rows.forEach((r) => { byDomain[r.d] = byDomain[r.d] ?? [0, 0]; byDomain[r.d][1]++; if (r.ok) byDomain[r.d][0]++; });
    const correct = rows.filter((r) => r.ok).length;
    const scaled = Math.round(100 + 900 * (correct / Math.max(1, rows.length)));
    await q`INSERT INTO mock_attempt (id, sync_id, started_at, at, seconds, total, correct, scaled, by_domain, items)
      VALUES (${String(p.id ?? e.id)}, ${syncId}, ${p.startedAt ?? null}, ${e.at}, ${p.seconds ?? null}, ${rows.length}, ${correct}, ${scaled}, ${JSON.stringify(byDomain)}::jsonb, ${JSON.stringify(rows)}::jsonb)
      ON CONFLICT (id) DO NOTHING`;
  }
}
