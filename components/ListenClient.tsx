'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';
import { track } from '@/lib/events';

type Audio = { src: string; starts: number[] } | null;
export interface Ep { id: string; title: string; zh: string; group: 'book' | 'mission' | 'chain'; en: Audio; zhA: Audio; lines: string[]; linesZh: string[] }
type Lang = 'en' | 'zh';
const GROUPS: [Ep['group'] | 'all', string, string][] = [['all', 'All', '全部'], ['book', 'Overview book', '概览全书'], ['mission', 'Missions', '任务'], ['chain', 'Reasoning chains', '推理链']];

// Commute mode: one continuous playlist. Press play once; it keeps going until you pause.
export default function ListenClient({ eps }: { eps: Ep[] }) {
  const [lang, setLang] = useState<Lang>('en');
  const [group, setGroup] = useState<Ep['group'] | 'all'>('all');
  const list = useMemo(() => eps.filter((e) => (lang === 'en' ? e.en : e.zhA) && (group === 'all' || e.group === group)), [eps, lang, group]);
  const [k, setK] = useState(0);
  const [line, setLine] = useState(0);
  const [playing, setPlaying] = useState(false);
  const want = useRef(false);
  const a = useRef<HTMLAudioElement>(null);
  const speed = useGame((s) => s.speed);
  const setG = useGame((s) => s.set);
  const ep = list[Math.min(k, list.length - 1)];
  const au = ep ? (lang === 'en' ? ep.en : ep.zhA) : null;
  const primary = ep ? (lang === 'en' ? ep.lines : ep.linesZh) : [];
  const secondary = ep ? (lang === 'en' ? ep.linesZh : ep.lines) : [];

  useEffect(() => { try { const l = localStorage.getItem('ccdvp-listen-lang'); if (l === 'zh' || l === 'en') setLang(l); } catch { /* */ } }, []);
  useEffect(() => { try { localStorage.setItem('ccdvp-listen-lang', lang); } catch { /* */ } }, [lang]);

  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [follow, setFollow] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const listBox = useRef<HTMLDivElement>(null);
  const userScrollAt = useRef(0);

  useEffect(() => {
    const el = a.current; if (!el || !au) return;
    el.playbackRate = speed;
    const on = () => { let n = 0; au.starts.forEach((s, i) => { if (el.currentTime + 0.05 >= s) n = i; }); setLine(n); setPos(el.currentTime); };
    const meta = () => setDur(Number.isFinite(el.duration) ? el.duration : 0);
    const end = () => {
      track('listen', ep.id, { lang, done: true });
      if (want.current && k + 1 < list.length) { setK(k + 1); setLine(0); } else { want.current = false; setPlaying(false); }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => { if (!el.ended) { setPlaying(false); want.current = false; } };
    const ready = () => { el.playbackRate = speed; meta(); if (want.current) el.play().catch(() => { want.current = false; setPlaying(false); }); };
    setPos(0); setDur(0);
    el.addEventListener('timeupdate', on); el.addEventListener('ended', end); el.addEventListener('play', onPlay); el.addEventListener('pause', onPause); el.addEventListener('canplay', ready); el.addEventListener('loadedmetadata', meta); el.addEventListener('durationchange', meta);
    return () => { el.removeEventListener('timeupdate', on); el.removeEventListener('ended', end); el.removeEventListener('play', onPlay); el.removeEventListener('pause', onPause); el.removeEventListener('canplay', ready); el.removeEventListener('loadedmetadata', meta); el.removeEventListener('durationchange', meta); };
  }, [au, speed, k, list.length, ep, lang]);

  // Follow the spoken line by scrolling the transcript box only. scrollIntoView would also scroll the
  // window, which pushed the player off screen. Manual scrolling pauses following for 6 seconds.
  const centerLine = (n: number, smooth = true) => {
    const c = box.current; const el = document.getElementById(`ln-${n}`); if (!c || !el) return;
    const top = el.offsetTop - c.offsetTop - c.clientHeight / 2 + el.clientHeight / 2;
    c.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
  };
  useEffect(() => { if (follow && Date.now() - userScrollAt.current > 6000) centerLine(line); }, [line, follow]);
  useEffect(() => { box.current?.scrollTo({ top: 0 }); }, [k, lang]);
  // Keep the current episode visible in the list.
  useEffect(() => {
    const c = listBox.current; const el = document.getElementById(`ep-${k}`); if (!c || !el) return;
    if (el.offsetTop < c.scrollTop || el.offsetTop + el.clientHeight > c.scrollTop + c.clientHeight) c.scrollTo({ top: el.offsetTop - c.offsetTop - 40 });
  }, [k, drawer]);

  const toggle = () => {
    const el = a.current; if (!el) return; sfx.click();
    if (playing) { want.current = false; el.pause(); } else { want.current = true; el.play().catch(() => { want.current = false; }); }
  };
  const pick = (i: number) => { sfx.click(); want.current = true; setK(i); setLine(0); setDrawer(false); setFollow(true); };
  const skip = (sec: number) => { const el = a.current; if (el) el.currentTime = Math.max(0, Math.min((el.duration || 0) - 0.2, el.currentTime + sec)); };
  const seekTo = (t: number) => { const el = a.current; if (el) { el.currentTime = t; setPos(t); } };
  const switchLang = (l: Lang) => {
    if (l === lang) return; sfx.select();
    const id = ep?.id; const wasPlaying = want.current;
    setLang(l);
    const nl = eps.filter((e) => (l === 'en' ? e.en : e.zhA) && (group === 'all' || e.group === group));
    const ni = Math.max(0, nl.findIndex((e) => e.id === id && e.group === ep?.group));
    setK(ni); setLine(0); want.current = wasPlaying;
  };

  // Keyboard: Space or K play/pause, J/L or arrows back/forward 10 s, N/P next/previous episode.
  const keys = useRef({ toggle, skip, pick, k, n: list.length });
  keys.current = { toggle, skip, pick, k, n: list.length };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return;
      const c = keys.current;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); c.toggle(); }
      else if (e.key === 'ArrowLeft' || e.key === 'j') { e.preventDefault(); c.skip(-10); }
      else if (e.key === 'ArrowRight' || e.key === 'l') { e.preventDefault(); c.skip(10); }
      else if (e.key === 'n' && c.k + 1 < c.n) c.pick(c.k + 1);
      else if (e.key === 'p' && c.k > 0) c.pick(c.k - 1);
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);
  // Lock screen, headset, and car buttons (Media Session API).
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !ep) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({ title: lang === 'en' ? ep.title : ep.zh, artist: 'CCDV-P Quest', album: `Listen · ${k + 1}/${list.length}` });
    const set = (act: MediaSessionAction, fn: MediaSessionActionHandler | null) => { try { ms.setActionHandler(act, fn); } catch { /* unsupported */ } };
    set('play', () => { want.current = true; a.current?.play().catch(() => {}); });
    set('pause', () => { want.current = false; a.current?.pause(); });
    set('previoustrack', () => keys.current.k > 0 && keys.current.pick(keys.current.k - 1));
    set('nexttrack', () => keys.current.k + 1 < keys.current.n && keys.current.pick(keys.current.k + 1));
    set('seekbackward', () => keys.current.skip(-10));
    set('seekforward', () => keys.current.skip(10));
  }, [ep, lang, k, list.length]);
  useEffect(() => { if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; }, [playing]);

  const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const episodes = (
    <div className="grid" style={{ gap: 6 }}>
      {list.map((e, i) => (
        <button key={e.group + e.id} id={`ep-${i}`} onClick={() => pick(i)}
          style={{ textAlign: 'left', padding: '8px 10px', borderRadius: 9, cursor: 'pointer', border: `1px solid ${i === k ? 'var(--cyan)' : 'var(--line)'}`, background: i === k ? 'rgba(94,231,255,.1)' : 'transparent', color: 'var(--white)' }}>
          <span className="mono" style={{ color: e.group === 'book' ? 'var(--amber)' : e.group === 'chain' ? '#c4b5fd' : 'var(--cyan)', fontSize: 12 }}>{i === k && playing ? '♪ ' : ''}{e.group === 'book' ? 'BOOK' : e.group === 'chain' ? 'CHAIN' : 'MISSION'} {e.id}</span>
          <div style={{ fontSize: 14 }}>{lang === 'en' ? e.title : e.zh}</div>
          <div className="zh" style={{ fontSize: 12 }}>{lang === 'en' ? e.zh : e.title}</div>
        </button>
      ))}
    </div>
  );

  return (
    <div className="listen-app">
      <div className="la-head">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontSize: 24 }}>Listen · 收听 <span className="kicker la-hide-sm" style={{ fontSize: 11 }}>COMMUTE MODE · 通勤模式</span></h1>
          <div className="seg" style={{ marginLeft: 'auto' }}>
            <button className={lang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>English</button>
            <button className={lang === 'zh' ? 'on' : ''} onClick={() => switchLang('zh')}>中文</button>
          </div>
        </div>
        <div className="la-chips">
          {GROUPS.map(([g, en, zh]) => <button key={g} className={`chip ${group === g ? 'solid' : ''}`} onClick={() => { setGroup(g); setK(0); }}>{en} · {zh}</button>)}
          <span className="chip la-hide-sm" style={{ marginLeft: 'auto' }}>{list.length} episodes · {lang === 'en' ? 'English' : '中文'}</span>
        </div>
      </div>

      {!ep ? <div className="panel">Audio for this selection is still rendering. · 这部分音频仍在生成中。</div> : <>
        <div className="panel la-player">
          <div className="la-row">
            <button className="btn ghost la-eps-btn" onClick={() => setDrawer(!drawer)} aria-expanded={drawer} title="Episodes">☰ {k + 1}/{list.length}</button>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="kicker la-hide-sm">NOW PLAYING · {k + 1}/{list.length}</div>
              <div className="la-title" title={lang === 'en' ? ep.title : ep.zh}>{lang === 'en' ? ep.title : ep.zh}</div>
              <div className="zh la-sub">{lang === 'en' ? ep.zh : ep.title}</div>
            </div>
          </div>
          <div className="la-row" style={{ marginTop: 8 }}>
            <button className="btn ghost la-ico" onClick={() => k > 0 && pick(k - 1)} disabled={k === 0} title="Previous episode (P)">⏮</button>
            <button className="btn ghost la-ico" onClick={() => skip(-10)} title="Back 10 s (←)">↺10</button>
            <button className="btn primary la-play" onClick={toggle} title="Play / pause (Space)">{playing ? <>❚❚ Pause<span className="la-zh"> · 暂停</span></> : <>▶ Play<span className="la-zh"> · 播放</span></>}</button>
            <button className="btn ghost la-ico" onClick={() => skip(10)} title="Forward 10 s (→)">10↻</button>
            <button className="btn ghost la-ico" onClick={() => k + 1 < list.length && pick(k + 1)} disabled={k + 1 >= list.length} title="Next episode (N)">⏭</button>
            <select className="la-speed" value={speed} onChange={(e) => setG({ speed: Number(e.target.value) })} title="Speed">
              {[0.85, 1, 1.15, 1.3, 1.5, 1.75].map((s) => <option key={s} value={s}>{s}×</option>)}
            </select>
          </div>
          <div className="la-row" style={{ marginTop: 6, gap: 10 }}>
            <span className="mono dim" style={{ fontSize: 12, minWidth: 40 }}>{fmt(pos)}</span>
            <input type="range" className="la-seek" min={0} max={dur || 1} step={0.5} value={Math.min(pos, dur || 1)} onChange={(e) => seekTo(Number(e.target.value))} aria-label="Seek" />
            <span className="mono dim" style={{ fontSize: 12, minWidth: 40, textAlign: 'right' }}>{fmt(dur)}</span>
          </div>
          <audio ref={a} key={au?.src} src={au?.src} preload="auto" />
        </div>

        <div className="la-body">
          <div ref={listBox} className={'panel la-list' + (drawer ? ' open' : '')}>
            <p className="dim" style={{ fontSize: 13, marginTop: 0 }}>Press play once. Episodes continue one after another until you pause. · 按一次播放，节目会一集接一集连续播放，直到你暂停。</p>
            {episodes}
          </div>
          <div className="panel corners la-text-wrap">
            <div ref={box} className="la-text fade-edge" onWheel={() => { userScrollAt.current = Date.now(); }} onTouchMove={() => { userScrollAt.current = Date.now(); }}>
              {primary.map((l, i) => (
                <motion.div id={`ln-${i}`} key={i} animate={{ opacity: i === line ? 1 : 0.42 }}
                  onClick={() => { if (a.current && au) { a.current.currentTime = au.starts[i] ?? 0; userScrollAt.current = 0; } }}
                  style={{ padding: '8px 10px', borderRadius: 8, cursor: 'pointer', borderLeft: i === line ? '3px solid var(--cyan)' : '3px solid transparent', fontSize: lang === 'zh' ? 18 : 17, lineHeight: 1.6 }}>
                  {l}{secondary[i] && <div className={lang === 'en' ? 'zh' : 'dim'} style={{ fontSize: 14 }}>{secondary[i]}</div>}
                </motion.div>
              ))}
            </div>
            <button className="chip la-follow" onClick={() => { userScrollAt.current = 0; setFollow(true); centerLine(line); }}>⤓ Current line · 当前句</button>
          </div>
        </div>
      </>}
    </div>
  );
}
