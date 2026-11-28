'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useGame, rankOf } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';
import CarrierLogo from './CarrierLogo';
import { onStatus, getMe, type SyncStatus } from '@/lib/sync';
import { useState } from 'react';

const NAV = [
  ['/book/', 'Overview'],
  ['/map/', 'Campaign'],
  ['/web/', 'Web'],
  ['/bank/', 'Bank'],
  ['/flashcards/', 'Cards'],
  ['/review/', 'Review'],
  ['/mock/', 'Mock'],
  ['/listen/', 'Listen'],
  ['/arcade/', 'Arcade'],
  ['/detective/', 'Detective'],
  ['/incident/', 'Incidents'],
  ['/dex/', 'Dex'],
  ['/stats/', 'Stats'],
];

export default function Hud() {
  const path = usePathname();
  const h = useHydrated();
  const g = useGame();
  const r = rankOf(g.xp);
  const daysLeft = Math.max(0, Math.ceil((Date.parse(g.examDate) - Date.now()) / 86400000));
  return (
    <>
      <header className="hud">
        <Link href="/" className="brand" onClick={() => sfx.click()}>
          <CarrierLogo width={50} />
          <span>CCDV-P QUEST</span>
          <span className="tag">CVN 79</span>
        </Link>
        <nav>
          {NAV.map(([href, label]) => {
            const on = href === '/' ? path === '/' : path.startsWith(href);
            return <Link key={href} href={href} className={on ? 'on' : ''} onClick={() => sfx.click()}>{label}</Link>;
          })}
        </nav>
        {h && (
          <div className="stats">
            <SyncPill />
            <span className="pill" title="Days to exam">⏱ {daysLeft}d</span>
            <span className="pill" title="Streak / freezes">🔥 {g.streak} <span className="dimmer">❄{g.freezes}</span></span>
            <span className="pill" title={r.name}>
              ★ {r.name.split(' ')[0]}
              <span className="xpbar"><i style={{ width: `${Math.round(r.pct * 100)}%` }} /></span>
              {g.xp}
            </span>
          </div>
        )}
      </header>
      <Toasts />
    </>
  );
}

function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToast);
  useEffect(() => {
    if (!toasts.length) return;
    const last = toasts[toasts.length - 1];
    if (last.kind === 'rank') sfx.levelUp();
    const t = setTimeout(() => dismiss(toasts[0].id), 2600);
    return () => clearTimeout(t);
  }, [toasts, dismiss]);
  return (
    <div className="toasts">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} className={`toast ${t.kind}`} initial={{ x: 80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 80, opacity: 0 }}>
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function SyncPill() {
  const [st, setSt] = useState<SyncStatus>('idle');
  const [who, setWho] = useState('');
  useEffect(() => { getMe().then((m) => setWho(m.user?.login ?? '')); return onStatus(setSt); }, []);
  const m: Record<SyncStatus, [string, string]> = { idle: ['☁ …', 'var(--dim)'], saving: ['☁ saving', 'var(--cyan)'], saved: ['☁ saved', 'var(--green)'], offline: ['☁ offline', 'var(--amber)'], error: ['☁ error', 'var(--red)'] };
  return <Link href="/stats/" className="pill" title="Progress is saved to the database · 进度保存在数据库" style={{ color: m[st][1] }}>{m[st][0]}{who ? ` · ${who}` : ' · sign in'}</Link>;
}
