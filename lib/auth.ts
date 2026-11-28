// Minimal GitHub sign-in. A signed cookie carries the GitHub user id; the server maps it to one sync record.
import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION = 'ccdvp_session';
export const STATE = 'ccdvp_oauth_state';
export interface User { gid: number; login: string; avatar: string }

export const authConfigured = () => !!(process.env.GITHUB_ID && process.env.GITHUB_SECRET);
const key = () => crypto.createHash('sha256').update('ccdvp-session:' + (process.env.AUTH_SECRET || process.env.GITHUB_SECRET || '')).digest();
const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const sign = (body: string) => crypto.createHmac('sha256', key()).update(body).digest('base64url');

export function makeSession(u: User, days = 30) {
  const body = b64(JSON.stringify({ ...u, exp: Date.now() + days * 864e5 }));
  return `${body}.${sign(body)}`;
}
export function readSession(v: string | undefined): User | null {
  if (!v || !authConfigured()) return null;
  const [body, mac] = v.split('.');
  if (!body || !mac) return null;
  const want = sign(body);
  if (want.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(mac))) return null;
  try { const j = JSON.parse(Buffer.from(body, 'base64url').toString()); return j.exp > Date.now() ? { gid: j.gid, login: j.login, avatar: j.avatar } : null; } catch { return null; }
}
export async function currentUser(): Promise<User | null> { return readSession((await cookies()).get(SESSION)?.value); }

// Stable UUID-shaped record id for a GitHub account, so every signed-in device shares one record.
export function accountSyncId(gid: number) {
  const h = crypto.createHash('sha256').update('ccdvp-account:' + gid).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}
export const allowed = (login: string) => {
  const list = (process.env.AUTH_ALLOWED_LOGINS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return !list.length || list.includes(login.toLowerCase());
};
// Signed in: the account record. Otherwise: the browser's anonymous key from ?id=.
export async function resolveSyncId(req: Request): Promise<string | null> {
  const u = await currentUser();
  if (u) return accountSyncId(u.gid);
  return new URL(req.url).searchParams.get('id');
}
