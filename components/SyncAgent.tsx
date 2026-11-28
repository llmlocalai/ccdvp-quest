'use client';
import { useEffect } from 'react';
import { useGame } from '@/lib/store';
import { pullState, pushState, flushEvents, markLocalChange, setSyncId } from '@/lib/sync';

// Keeps the browser's progress and the database in step. Mounted once in the layout.
export default function SyncAgent() {
  useEffect(() => {
    const u = new URL(location.href); const link = u.searchParams.get('sync');
    if (link && /^[0-9a-f-]{36}$/i.test(link) && link !== localStorage.getItem('ccdvp-sync-id')) { u.searchParams.delete('sync'); history.replaceState(null, '', u.toString()); setSyncId(link); return; }
    let ready = false; let t: ReturnType<typeof setTimeout> | null = null;
    pullState().then(() => { ready = true; flushEvents(); });
    const unsub = useGame.subscribe((s, prev) => {
      if (!ready) return;
      const changed = Object.keys(s).some((k) => k !== 'toasts' && typeof (s as never)[k] !== 'function' && (s as never)[k] !== (prev as never)[k]);
      if (!changed) return;
      markLocalChange();
      if (t) clearTimeout(t); t = setTimeout(() => { pushState(); flushEvents(); }, 2500);
    });
    const onTrack = () => { if (ready) { if (t) clearTimeout(t); t = setTimeout(() => { pushState(); flushEvents(); }, 2500); } };
    const onHide = () => { if (document.visibilityState === 'hidden' && ready) { pushState(true); flushEvents(true); } };
    const iv = setInterval(() => { if (ready) flushEvents(); }, 30000);
    window.addEventListener('ccdvp-track', onTrack); document.addEventListener('visibilitychange', onHide);
    return () => { unsub(); clearInterval(iv); window.removeEventListener('ccdvp-track', onTrack); document.removeEventListener('visibilitychange', onHide); };
  }, []);
  return null;
}
