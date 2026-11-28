import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { allowed, authConfigured, makeSession, SESSION, STATE } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const url = new URL(req.url); const origin = url.origin;
  const fail = (why: string) => NextResponse.redirect(`${origin}/stats/?auth=${why}`);
  if (!authConfigured()) return fail('not-configured');
  const code = url.searchParams.get('code'); const state = url.searchParams.get('state');
  const jar = await cookies();
  if (!code || !state || state !== jar.get(STATE)?.value) return fail('bad-state');
  const tok = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ client_id: process.env.GITHUB_ID, client_secret: process.env.GITHUB_SECRET, code, redirect_uri: `${origin}/api/auth/callback/` }),
  }).then((r) => r.json()).catch(() => null) as { access_token?: string } | null;
  if (!tok?.access_token) return fail('token');
  const gh = await fetch('https://api.github.com/user', { headers: { authorization: `Bearer ${tok.access_token}`, 'user-agent': 'ccdvp-quest' } })
    .then((r) => r.json()).catch(() => null) as { id?: number; login?: string; avatar_url?: string } | null;
  if (!gh?.id || !gh.login) return fail('profile');
  if (!allowed(gh.login)) return fail('not-allowed');
  const res = NextResponse.redirect(`${origin}/stats/?auth=ok`);
  res.cookies.set(SESSION, makeSession({ gid: gh.id, login: gh.login, avatar: gh.avatar_url ?? '' }), { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 30 * 86400 });
  res.cookies.delete(STATE);
  return res;
}
