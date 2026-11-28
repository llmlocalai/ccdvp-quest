import { NextResponse } from 'next/server';
import { sql, ensureSchema } from '@/lib/db';

export const dynamic = 'force-dynamic';
export async function GET() {
  try { await ensureSchema(); const r = await sql()`SELECT now() AS t`; return NextResponse.json({ db: 'ok', t: r[0].t }); }
  catch (e) { return NextResponse.json({ db: 'error', message: String(e).slice(0, 200) }, { status: 500 }); }
}
