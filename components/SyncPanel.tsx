'use client';
import { useEffect, useState } from 'react';
import { syncId, setSyncId, pushState, flushEvents, onStatus, getMe, type Me, type SyncStatus } from '@/lib/sync';
import { readQueue } from '@/lib/events';

export default function SyncPanel() {
  const [id, setId] = useState(''); const [st, setSt] = useState<SyncStatus>('idle');
  const [sum, setSum] = useState<{ type: string; n: number }[] | null>(null);
  const [me, setMe] = useState<Me | null>(null); const [authMsg, setAuthMsg] = useState(''); const [other, setOther] = useState(''); const [copied, setCopied] = useState(false); const [db, setDb] = useState('…');
  const load = () => fetch(`/api/events/?id=${syncId()}`, { cache: 'no-store' }).then((r) => r.json()).then((j) => setSum(j.summary ?? [])).catch(() => setSum(null));
  useEffect(() => {
    setId(syncId()); const u = onStatus(setSt); load(); getMe().then(setMe); const a = new URLSearchParams(location.search).get('auth'); if (a) setAuthMsg(a);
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
      <div className="kicker" style={{ marginTop: 16 }}>ACCOUNT · 账户</div>
      {authMsg && authMsg !== 'ok' && authMsg !== 'out' && <div className="amber" style={{ fontSize: 13, marginBottom: 8 }}>Sign-in did not complete ({authMsg}). · 登录未完成（{authMsg}）。</div>}
      {me?.user ? (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {me.user.avatar && <img src={me.user.avatar} alt="" width={28} height={28} style={{ borderRadius: 14 }} />}
          <span>Signed in with GitHub as <b>{me.user.login}</b>. Every device where you sign in loads the same progress. · 已用 GitHub 登录。任何设备登录后都会载入同一份进度。</span>
          <button className="btn ghost" onClick={async () => { await pushState(); await flushEvents(); location.href = '/api/auth/logout/'; }}>Sign out · 退出</button>
        </div>
      ) : me?.configured ? (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <a className="btn primary" href="/api/auth/login/">Sign in with GitHub · 用 GitHub 登录</a>
          <span className="dimmer" style={{ fontSize: 13 }}>First sign-in uploads this browser&apos;s progress to your account. · 首次登录会把本浏览器的进度上传到你的账户。</span>
        </div>
      ) : (
        <div className="dimmer" style={{ fontSize: 13 }}>{me ? 'GitHub sign-in is not configured on the server yet. · 服务器还没有配置 GitHub 登录。' : '…'}</div>
      )}
      {!me?.user && (
        <details style={{ marginTop: 12 }}>
          <summary className="dimmer" style={{ cursor: 'pointer', fontSize: 13 }}>Without sign-in: device key · 不登录时：设备密钥</summary>
          <div style={{ marginTop: 8 }}>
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
        </details>
      )}
    </div>
  );
}
