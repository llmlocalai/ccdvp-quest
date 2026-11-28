'use client';
// Append-only interaction log. Every answer, review, and score is queued here and flushed to the database.
const KEY = 'ccdvp-event-queue';
export type Ev = { id: string; at: number; type: string; ref?: string; payload?: unknown };
const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
export function readQueue(): Ev[] { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }
export function writeQueue(q: Ev[]) { try { localStorage.setItem(KEY, JSON.stringify(q.slice(-5000))); } catch { /* storage full or blocked */ } }
export function track(type: string, ref?: string, payload?: unknown) {
  if (typeof window === 'undefined') return;
  const q = readQueue(); q.push({ id: uid(), at: Date.now(), type, ref, payload }); writeQueue(q);
  window.dispatchEvent(new Event('ccdvp-track'));
}
