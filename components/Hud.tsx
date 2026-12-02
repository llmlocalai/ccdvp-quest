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

type Lnk = [string, string, string];
const GROUPS: { label: string; zh: string; items: Lnk[] }[] = [
  { label: 'Learn', zh: '学习', items: [['/book/', 'Overview book', '概览全书'], ['/map/', 'Campaign', '战役地图'], ['/web/', 'Knowledge web', '知识网'], ['/listen/', 'Listen', '收听']] },
  { label: 'Practice', zh: '练习', items: [['/bank/', 'Question bank', '题库'], ['/scenarios/', 'Scenarios', '场景清单'], ['/flashcards/', 'Flashcards', '闪卡'], ['/review/', 'Review due', '到期复习'], ['/mock/', 'Mock exam', '模拟考'], ['/record/', 'Study record', '学习记录'], ['/supp/tomar-fieldguide.html', 'SUPP · Tomar field guide', '补充 · Tomar 指南']] },
  { label: 'Play', zh: '游戏', items: [['/arcade/', 'Arcade', '街机'], ['/detective/', 'Detective', '侦探'], ['/incident/', 'Incidents', '事故演练'], ['/dex/', 'Trap Dex', '陷阱图鉴']] },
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
        </Link>
        <nav>
          {GROUPS.map((gr) => <NavGroup key={gr.label} gr={gr} path={path} />)}
          <Link href="/stats/" className={'top' + (path.startsWith('/stats') ? ' on' : '')} onClick={() => sfx.click()}>Stats</Link>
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

function NavGroup({ gr, path }: { gr: { label: string; zh: string; items: Lnk[] }; path: string }) {
  const [open, setOpen] = useState(false);
  const on = gr.items.some(([h]) => path.startsWith(h));
  const cur = gr.items.find(([h]) => path.startsWith(h));
  useEffect(() => setOpen(false), [path]);
  return (
    <div className={'navgroup' + (open ? ' open' : '')} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className={'top' + (on ? ' on' : '')} onClick={() => setOpen(!open)} aria-expanded={open}>
        {gr.label}{cur ? <span className="cur"> · {cur[1]}</span> : null} <span className="caret">▾</span>
      </button>
      {open && (
        <div className="menu">
          {gr.items.map(([h, en, zh]) => h.endsWith('.html') ? (
            <a key={h} href={h} onClick={() => { sfx.click(); setOpen(false); }}>
              <span>{en}</span><span className="zh">{zh}</span>
            </a>
          ) : (
            <Link key={h} href={h} className={path.startsWith(h) ? 'on' : ''} onClick={() => { sfx.click(); setOpen(false); }}>
              <span>{en}</span><span className="zh">{zh}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
