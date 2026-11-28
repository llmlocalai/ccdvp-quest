import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { authConfigured, STATE } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  if (!authConfigured()) return NextResponse.redirect(`${origin}/stats/?auth=not-configured`);
  const state = crypto.randomBytes(16).toString('hex');
  const u = new URL('https://github.com/login/oauth/authorize');
  u.searchParams.set('client_id', process.env.GITHUB_ID!);
  u.searchParams.set('redirect_uri', `${origin}/api/auth/callback/`);
  u.searchParams.set('state', state);
  u.searchParams.set('allow_signup', 'false');
  const res = NextResponse.redirect(u.toString());
  res.cookies.set(STATE, state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  return res;
}
