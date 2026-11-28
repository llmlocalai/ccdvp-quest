'use client';
import { useEffect, useState } from 'react';
import { syncId, setSyncId, pushState, flushEvents, onStatus, type SyncStatus } from '@/lib/sync';
import { readQueue } from '@/lib/events';

export default function SyncPanel() {
  const [id, setId] = useState(''); const [st, setSt] = useState<SyncStatus>('idle');
  const [sum, setSum] = useState<{ type: string; n: number }[] | null>(null);
  const [other, setOther] = useState(''); const [copied, setCopied] = useState(false); const [db, setDb] = useState('…');
  const load = () => fetch(`/api/events/?id=${syncId()}`, { cache: 'no-store' }).then((r) => r.json()).then((j) => setSum(j.summary ?? [])).catch(() => setSum(null));
  useEffect(() => {
    setId(syncId()); const u = onStatus(setSt); load();
    fetch('/api/health/', { cache: 'no-store' }).then((r) => r.json()).then((j) => setDb(j.db === 'ok' ? 'connected' : 'error')).catch(() => setDb('unreachable'));
    return u;
  }, []);
  const link = typeof window !== 'undefined' ? `${location.origin}/?sync=${id}` : '';
  return (
    <div className="panel corners" style={{ marginTop: 16 }}>
      <div className="kicker">DATABASE SYNC · 数据库同步</div>
      <p className="dim" style={{ fontSize: 14.5, lineHeight: 1.6 }}>
        Every answer, flashcard review, chain, case, arcade round, mock, XP, and streak is saved to the Neon Postgres database: a snapshot of your progress plus an append-only log of each interaction. Your browser holds a copy so the site works offline and catches up later.
        <br /><span className="zh">每一次答题、闪卡复习、推理链、案件、街机、模拟考、经验值和连续天数都会保存到 Neon Postgres 数据库：一份进度快照，加上一份逐条追加的交互日志。浏览器保留一份副本，离线时也能用，联网后再补传。</span>
      </p>
      <div className="grid g3" style={{ marginTop: 8 }}>
        <div><div className="mono dimmer" style={{ fontSize: 11 }}>DATABASE</div><b className={db === 'connected' ? 'green' : 'amber'}>{db}</b></div>
        <div><div className="mono dimmer" style={{ fontSize: 11 }}>LAST SYNC</div><b>{st}</b></div>
        <div><div className="mono dimmer" style={{ fontSize: 11 }}>QUEUED EVENTS</div><b>{typeof window !== 'undefined' ? readQueue().length : 0}</b></div>
      </div>
      {sum && sum.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
          {sum.map((s) => <span key={s.type} className="chip solid">{s.type} · {s.n}</span>)}
        </div>
      )}
      <div className="kicker" style={{ marginTop: 16 }}>Your sync key · 你的同步密钥</div>
      <p className="dimmer" style={{ fontSize: 13 }}>This key is your account. Open the link on another device to load the same progress. Keep it private. · 这个密钥就是你的账户。在其他设备打开链接即可载入同样的进度。请保密。</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <code className="mono" style={{ fontSize: 12.5, padding: '6px 10px', border: '1px solid var(--line-2)', borderRadius: 8 }}>{id}</code>
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? 'Copied ✓' : 'Copy device link'}</button>
        <button className="btn ghost" onClick={async () => { await pushState(); await flushEvents(); load(); }}>Save now</button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <input value={other} onChange={(e) => setOther(e.target.value.trim())} placeholder="Paste a sync key from another device · 粘贴其他设备的同步密钥" style={{ flex: 1, background: '#041329', color: '#e6f2ff', border: '1px solid var(--line-2)', borderRadius: 8, padding: '8px 10px' }} />
        <button className="btn warn" disabled={!/^[0-9a-f-]{36}$/i.test(other)} onClick={() => { if (confirm('Switch this browser to that sync key? Progress will load from the database.')) setSyncId(other); }}>Use this key</button>
      </div>
    </div>
  );
}
