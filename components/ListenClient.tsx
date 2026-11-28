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

  useEffect(() => {
    const el = a.current; if (!el || !au) return;
    el.playbackRate = speed;
    const on = () => { let n = 0; au.starts.forEach((s, i) => { if (el.currentTime + 0.05 >= s) n = i; }); setLine(n); };
    const end = () => {
      track('listen', ep.id, { lang, done: true });
      if (want.current && k + 1 < list.length) { setK(k + 1); setLine(0); } else { want.current = false; setPlaying(false); }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => { if (!el.ended) { setPlaying(false); want.current = false; } };
    const ready = () => { el.playbackRate = speed; if (want.current) el.play().catch(() => { want.current = false; setPlaying(false); }); };
    el.addEventListener('timeupdate', on); el.addEventListener('ended', end); el.addEventListener('play', onPlay); el.addEventListener('pause', onPause); el.addEventListener('canplay', ready);
    return () => { el.removeEventListener('timeupdate', on); el.removeEventListener('ended', end); el.removeEventListener('play', onPlay); el.removeEventListener('pause', onPause); el.removeEventListener('canplay', ready); };
  }, [au, speed, k, list.length, ep, lang]);

  useEffect(() => { document.getElementById(`ln-${line}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [line]);

  const toggle = () => {
    const el = a.current; if (!el) return; sfx.click();
    if (playing) { want.current = false; el.pause(); } else { want.current = true; el.play().catch(() => { want.current = false; }); }
  };
  const pick = (i: number) => { sfx.click(); want.current = true; setK(i); setLine(0); };
  const switchLang = (l: Lang) => {
    if (l === lang) return; sfx.select();
    const id = ep?.id; const wasPlaying = want.current;
    setLang(l);
    const nl = eps.filter((e) => (l === 'en' ? e.en : e.zhA) && (group === 'all' || e.group === group));
    const ni = Math.max(0, nl.findIndex((e) => e.id === id && e.group === ep?.group));
    setK(ni); setLine(0); want.current = wasPlaying;
  };

  return (
    <div className="grid" style={{ gap: 14 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div>
          <div className="kicker">COMMUTE MODE · 通勤模式</div>
          <h1 style={{ margin: '4px 0 0', fontSize: 30 }}>Listen · 收听</h1>
        </div>
        <div className="seg" style={{ marginLeft: 'auto' }}>
          <button className={lang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>English voice</button>
          <button className={lang === 'zh' ? 'on' : ''} onClick={() => switchLang('zh')}>中文语音</button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {GROUPS.map(([g, en, zh]) => <button key={g} className={`chip ${group === g ? 'solid' : ''}`} onClick={() => { setGroup(g); setK(0); }}>{en} · {zh}</button>)}
        <span className="chip" style={{ marginLeft: 'auto' }}>{list.length} episodes · {lang === 'en' ? 'English' : '中文'}</span>
      </div>

      {!ep ? <div className="panel">Audio for this selection is still rendering. · 这部分音频仍在生成中。</div> : (
        <div className="grid" style={{ gridTemplateColumns: 'minmax(240px, 340px) 1fr', gap: 16 }}>
          <div className="panel" style={{ alignSelf: 'start', maxHeight: '74vh', overflowY: 'auto' }}>
            <p className="dim" style={{ fontSize: 13.5, marginTop: 0 }}>Press play once. Episodes continue one after another until you pause. · 按一次播放，节目会一集接一集连续播放，直到你暂停。</p>
            <div className="grid" style={{ gap: 6 }}>
              {list.map((e, i) => (
                <button key={e.group + e.id} onClick={() => pick(i)}
                  style={{ textAlign: 'left', padding: '8px 10px', borderRadius: 9, cursor: 'pointer', border: `1px solid ${i === k ? 'var(--cyan)' : 'var(--line)'}`, background: i === k ? 'rgba(94,231,255,.1)' : 'transparent', color: 'var(--white)' }}>
                  <span className="mono" style={{ color: e.group === 'book' ? 'var(--amber)' : e.group === 'chain' ? '#c4b5fd' : 'var(--cyan)', fontSize: 12 }}>{e.group === 'book' ? 'BOOK' : e.group === 'chain' ? 'CHAIN' : 'MISSION'} {e.id}</span>
                  <div style={{ fontSize: 14 }}>{lang === 'en' ? e.title : e.zh}</div>
                  <div className="zh" style={{ fontSize: 12 }}>{lang === 'en' ? e.zh : e.title}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="panel corners">
            <div className="kicker">NOW PLAYING · {k + 1}/{list.length}</div>
            <h2 style={{ margin: '6px 0 4px' }}>{lang === 'en' ? ep.title : ep.zh}</h2>
            <div className="zh" style={{ marginBottom: 10 }}>{lang === 'en' ? ep.zh : ep.title}</div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn ghost" onClick={() => k > 0 && pick(k - 1)}>⏮</button>
              <button className="btn primary" style={{ minWidth: 150, fontSize: 17 }} onClick={toggle}>{playing ? '❚❚ Pause · 暂停' : '▶ Play · 播放'}</button>
              <button className="btn ghost" onClick={() => k + 1 < list.length && pick(k + 1)}>⏭</button>
              <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                {[0.85, 1, 1.15, 1.3, 1.5].map((s) => <button key={s} className={`chip ${speed === s ? 'solid' : ''}`} onClick={() => setG({ speed: s })}>{s}×</button>)}
              </span>
            </div>
            <audio ref={a} key={au?.src} src={au?.src} controls preload="auto" style={{ width: '100%', marginTop: 10 }} />
            <div className="fade-edge" style={{ maxHeight: '56vh', overflowY: 'auto', padding: '10px 4px' }}>
              {primary.map((l, i) => (
                <motion.div id={`ln-${i}`} key={i} animate={{ opacity: i === line ? 1 : 0.42 }}
                  onClick={() => { if (a.current && au) a.current.currentTime = au.starts[i] ?? 0; }}
                  style={{ padding: '8px 10px', borderRadius: 8, cursor: 'pointer', borderLeft: i === line ? '3px solid var(--cyan)' : '3px solid transparent', fontSize: lang === 'zh' ? 18 : 17, lineHeight: 1.6 }}>
                  {l}{secondary[i] && <div className={lang === 'en' ? 'zh' : 'dim'} style={{ fontSize: 14 }}>{secondary[i]}</div>}
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
