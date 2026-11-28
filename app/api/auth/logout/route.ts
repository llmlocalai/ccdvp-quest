import { NextResponse } from 'next/server';
import { SESSION } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const res = NextResponse.redirect(`${new URL(req.url).origin}/stats/?auth=out`);
  res.cookies.delete(SESSION);
  return res;
}
