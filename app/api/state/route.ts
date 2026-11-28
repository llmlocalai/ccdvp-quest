import { NextResponse } from 'next/server';
import { sql, ensureSchema, validId } from '@/lib/db';
import { resolveSyncId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const id = await resolveSyncId(req);
  if (!validId(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  await ensureSchema();
  const rows = await sql()`SELECT state, updated_at FROM learner_state WHERE sync_id = ${id}`;
  if (!rows.length) return NextResponse.json({ state: null, updatedAt: 0 });
  return NextResponse.json({ state: rows[0].state, updatedAt: Number(rows[0].updated_at) });
}

export async function PUT(req: Request) {
  const id = await resolveSyncId(req);
  if (!validId(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  const body = await req.json().catch(() => null) as { state?: unknown; updatedAt?: number } | null;
  if (!body?.state || typeof body.updatedAt !== 'number') return NextResponse.json({ error: 'bad body' }, { status: 400 });
  const text = JSON.stringify(body.state);
  if (text.length > 4_000_000) return NextResponse.json({ error: 'too large' }, { status: 413 });
  await ensureSchema();
  // Last writer wins, but never overwrite a newer snapshot with an older one.
  const rows = await sql()`
    INSERT INTO learner_state (sync_id, state, updated_at) VALUES (${id}, ${text}::jsonb, ${body.updatedAt})
    ON CONFLICT (sync_id) DO UPDATE SET state = EXCLUDED.state, updated_at = EXCLUDED.updated_at
    WHERE learner_state.updated_at <= EXCLUDED.updated_at
    RETURNING updated_at`;
  return NextResponse.json({ ok: true, applied: rows.length > 0 });
}
