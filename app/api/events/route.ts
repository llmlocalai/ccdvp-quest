import { NextResponse } from 'next/server';
import { sql, ensureSchema, validId } from '@/lib/db';
import { resolveSyncId } from '@/lib/auth';
import { record } from '@/lib/record';

export const dynamic = 'force-dynamic';
type Ev = { id: string; at: number; type: string; ref?: string; payload?: unknown };

export async function POST(req: Request) {
  const id = await resolveSyncId(req);
  if (!validId(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  const body = await req.json().catch(() => null) as { events?: Ev[] } | null;
  const evs = (body?.events ?? []).filter((e) => e && typeof e.id === 'string' && typeof e.at === 'number' && typeof e.type === 'string').slice(0, 500);
  if (!evs.length) return NextResponse.json({ ok: true, n: 0 });
  await ensureSchema();
  const q = sql();
  await q`INSERT INTO learner_event (id, sync_id, at, type, ref, payload)
    SELECT e->>'id', ${id}, (e->>'at')::bigint, e->>'type', e->>'ref', e->'payload'
    FROM jsonb_array_elements(${JSON.stringify(evs)}::jsonb) AS e
    ON CONFLICT (id) DO NOTHING`;
  await record(id, evs);
  return NextResponse.json({ ok: true, n: evs.length });
}

export async function GET(req: Request) {
  const id = await resolveSyncId(req);
  if (!validId(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  await ensureSchema();
  const rows = await sql()`SELECT type, count(*)::int AS n, max(at) AS last FROM learner_event WHERE sync_id = ${id} GROUP BY type ORDER BY n DESC`;
  return NextResponse.json({ summary: rows });
}

