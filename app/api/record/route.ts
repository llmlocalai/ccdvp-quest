import { NextResponse } from 'next/server';
import { sql, ensureSchema, validId } from '@/lib/db';
import { resolveSyncId } from '@/lib/auth';
import { record, type Ev } from '@/lib/record';
import { scenarioItems } from '@/lib/content';
import { order } from '@/lib/order';

export const dynamic = 'force-dynamic';

// Study record: every graded answer and mock for this learner, plus the aggregates the Record page shows.
// ?format=csv returns every attempt as CSV; ?format=json returns attempts and mocks in full.
export async function GET(req: Request) {
  const id = await resolveSyncId(req);
  if (!validId(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  await ensureSchema();
  const q = sql();
  // Backfill: answer and mock events logged before the record tables existed.
  const old = await q`SELECT e.id, e.at, e.type, e.ref, e.payload FROM learner_event e
    WHERE e.sync_id = ${id} AND ((e.type = 'answer' AND NOT EXISTS (SELECT 1 FROM answer_attempt a WHERE a.id = e.id))
      OR (e.type = 'mock' AND NOT EXISTS (SELECT 1 FROM mock_attempt m WHERE m.id = e.id OR m.id = e.payload->>'id')))
    LIMIT 2000`;
  if (old.length) await record(id, old.map((r) => ({ ...r, at: Number(r.at) })) as Ev[]);

  const format = new URL(req.url).searchParams.get('format');
  if (format === 'csv' || format === 'json') {
    const rows = await q`SELECT at, item_id, domain, objective, scenario, source, mock_id, picks, correct, ok, conf, ms, mis_hit FROM answer_attempt WHERE sync_id = ${id} ORDER BY at`;
    if (format === 'json') {
      const mocks = await q`SELECT * FROM mock_attempt WHERE sync_id = ${id} ORDER BY at`;
      return NextResponse.json({ attempts: rows, mocks }, { headers: { 'content-disposition': 'attachment; filename="ccdvp-study-record.json"' } });
    }
    const L = 'ABCDE';
    const pos: Record<string, number[]> = {};
    scenarioItems().forEach((it) => { const p: number[] = []; order(it).forEach((a, k) => { p[a] = k; }); pos[it.id] = p; });
    const let_ = (id: string, a: number[]) => a.map((n) => L[pos[id]?.[n] ?? n]).sort().join('');
    const esc = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const head = 'time,item,domain,objective,scenario,source,mock,picked,correct,result,confidence,seconds,traps';
    const lines = rows.map((r) => [new Date(Number(r.at)).toISOString(), r.item_id, r.domain, r.objective, r.scenario, r.source, r.mock_id,
      let_(r.item_id, r.picks as number[]), let_(r.item_id, r.correct as number[]), (r.picks as number[]).length ? (r.ok ? 'right' : 'wrong') : 'skipped',
      r.conf ?? '', r.ms != null ? (Number(r.ms) / 1000).toFixed(1) : '', (r.mis_hit as string[]).join(' ')].map(esc).join(','));
    return new NextResponse([head, ...lines].join('\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="ccdvp-study-record.csv"' } });
  }

  const [totals, perItem, byDomain, byObjective, bySource, byScenario, byConf, traps, daily, recent, mocks] = await Promise.all([
    q`SELECT count(*)::int AS attempts, count(*) FILTER (WHERE ok)::int AS ok, count(DISTINCT item_id) FILTER (WHERE jsonb_array_length(picks) > 0)::int AS items,
        count(*) FILTER (WHERE jsonb_array_length(picks) = 0)::int AS skipped,
        coalesce(avg(ms) FILTER (WHERE ms >= 2000 AND jsonb_array_length(picks) > 0), 0)::int AS avg_ms, min(at) AS first_at, max(at) AS last_at FROM answer_attempt WHERE sync_id = ${id}`,
    q`SELECT item_id, domain, objective, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS ok,
        (array_agg(ok ORDER BY at))[1] AS first_ok, (array_agg(ok ORDER BY at DESC))[1] AS last_ok, max(at) AS last_at
      FROM answer_attempt WHERE sync_id = ${id} AND jsonb_array_length(picks) > 0 GROUP BY item_id, domain, objective`,
    q`SELECT domain AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS ok FROM answer_attempt WHERE sync_id = ${id} GROUP BY domain ORDER BY domain`,
    q`SELECT objective AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS ok, max(at) AS last_at FROM answer_attempt WHERE sync_id = ${id} GROUP BY objective ORDER BY objective`,
    q`SELECT source AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS ok FROM answer_attempt WHERE sync_id = ${id} GROUP BY source ORDER BY n DESC`,
    q`SELECT coalesce(scenario, '-') AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS ok FROM answer_attempt WHERE sync_id = ${id} GROUP BY 1 ORDER BY 1`,
    q`SELECT conf AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS ok FROM answer_attempt WHERE sync_id = ${id} AND conf IS NOT NULL GROUP BY conf ORDER BY conf`,
    q`SELECT m AS k, count(*)::int AS n FROM answer_attempt, unnest(mis_hit) AS m WHERE sync_id = ${id} GROUP BY m ORDER BY n DESC`,
    q`SELECT to_char(to_timestamp(at / 1000) AT TIME ZONE 'America/New_York', 'YYYY-MM-DD') AS k, count(*)::int AS n, count(*) FILTER (WHERE ok)::int AS ok
      FROM answer_attempt WHERE sync_id = ${id} GROUP BY 1 ORDER BY 1`,
    q`SELECT id, at, item_id, source, picks, correct, ok, conf, ms, mis_hit FROM answer_attempt WHERE sync_id = ${id} ORDER BY at DESC LIMIT 300`,
    q`SELECT id, started_at, at, seconds, total, correct, scaled, by_domain, items FROM mock_attempt WHERE sync_id = ${id} ORDER BY at DESC LIMIT 50`,
  ]);
  return NextResponse.json({ totals: totals[0], perItem, byDomain, byObjective, bySource, byScenario, byConf, traps, daily, recent, mocks });
}
