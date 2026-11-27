'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useGame, rankOf } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';

const NAV = [
  ['/map/', 'Campaign'],
  ['/web/', 'Knowledge Web'],
  ['/detective/', 'Detective'],
  ['/arcade/', 'Arcade'],
  ['/review/', 'Review'],
  ['/incident/', 'Incidents'],
  ['/dex/', 'Dex'],
  ['/mock/', 'Mock'],
  ['/listen/', 'Listen'],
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
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
            <path d="M2 20 L8 14 L24 14 L30 20 L26 24 L6 24 Z" fill="none" stroke="#5ee7ff" strokeWidth="1.6" />
            <path d="M12 14 L12 9 L18 9 L19 14" fill="none" stroke="#5ee7ff" strokeWidth="1.6" />
            <circle cx="16" cy="19" r="1.6" fill="#5ee7ff" />
          </svg>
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
