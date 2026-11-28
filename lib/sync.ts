'use client';
import { useGame } from './store';
import { readQueue, writeQueue } from './events';

const ID_KEY = 'ccdvp-sync-id';
const AT_KEY = 'ccdvp-local-at';
export type SyncStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';
let status: SyncStatus = 'idle'; const subs = new Set<(s: SyncStatus) => void>();
const setStatus = (s: SyncStatus) => { status = s; subs.forEach((f) => f(s)); };
export const onStatus = (f: (s: SyncStatus) => void) => { subs.add(f); f(status); return () => { subs.delete(f); }; };

export function syncId(): string {
  let id = localStorage.getItem(ID_KEY);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(ID_KEY, id); }
  return id;
}
export function setSyncId(id: string) { localStorage.setItem(ID_KEY, id); localStorage.setItem(AT_KEY, '0'); location.reload(); }
const localAt = () => Number(localStorage.getItem(AT_KEY) || '0');
const persisted = () => { const { toasts, ...rest } = useGame.getState() as unknown as Record<string, unknown>; void toasts; return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')); };

let pushing = false; let dirty = false;
export async function pushState(keepalive = false) {
  if (pushing) { dirty = true; return; }
  pushing = true; setStatus('saving');
  try {
    const r = await fetch(`/api/state/?id=${syncId()}`, { method: 'PUT', keepalive, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ state: persisted(), updatedAt: localAt() || Date.now() }) });
    setStatus(r.ok ? 'saved' : 'error');
  } catch { setStatus('offline'); }
  pushing = false;
  if (dirty) { dirty = false; pushState(); }
}
// After a failed flush, wait before trying again (60 s, doubling to 30 min) so an open tab
// does not call the server every 30 s while the database is down. Leaving the page
// (keepalive) still flushes at once, and nothing in the queue is dropped.
let failN = 0; let retryAt = 0;
const failed = () => { failN++; retryAt = Date.now() + Math.min(30_000 * 2 ** failN, 1_800_000); };
export async function flushEvents(keepalive = false) {
  const q = readQueue(); if (!q.length) return;
  if (!keepalive && Date.now() < retryAt) return;
  const batch = q.slice(0, 400);
  try {
    const r = await fetch(`/api/events/?id=${syncId()}`, { method: 'POST', keepalive, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ events: batch }) });
    if (r.ok) { failN = 0; retryAt = 0; const ids = new Set(batch.map((e) => e.id)); writeQueue(readQueue().filter((e) => !ids.has(e.id))); }
    else failed();
  } catch { failed(); setStatus('offline'); }
}
// Who is signed in (GitHub). Cached for the page's lifetime.
export interface Me { configured: boolean; user: { login: string; avatar: string; gid: number } | null }
let mePromise: Promise<Me> | null = null;
export const getMe = () => (mePromise ??= fetch('/api/auth/me/', { cache: 'no-store' }).then((r) => r.json() as Promise<Me>).catch(() => ({ configured: false, user: null })));

const ACCT_KEY = 'ccdvp-acct';
// Pull on start. Signed in: the server keys the record by GitHub account.
// First sign-in on a browser: adopt the account's record if it exists; otherwise upload this browser's progress.
// After that, and when signed out: the newer snapshot wins.
export async function pullState() {
  try {
    const me = await getMe();
    const acct = me.user ? String(me.user.gid) : null;
    const switched = !!acct && localStorage.getItem(ACCT_KEY) !== acct;
    const r = await fetch(`/api/state/?id=${syncId()}`, { cache: 'no-store' });
    if (!r.ok) { setStatus('error'); return; }
    const j = await r.json() as { state: Record<string, unknown> | null; updatedAt: number };
    if (acct) localStorage.setItem(ACCT_KEY, acct); else localStorage.removeItem(ACCT_KEY);
    if (j.state && (switched || j.updatedAt > localAt())) {
      useGame.setState(j.state as never); localStorage.setItem(AT_KEY, String(j.updatedAt || Date.now())); setStatus('saved');
    } else { if (!localAt() || switched) localStorage.setItem(AT_KEY, String(Date.now())); await pushState(); }
  } catch { setStatus('offline'); }
}
export function markLocalChange() { localStorage.setItem(AT_KEY, String(Date.now())); }
