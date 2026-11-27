'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';

interface Ep { id: string; title: string; zh: string; lines: string[]; linesZh: string[]; starts: number[] | null; src?: string; kind?: 'mission' | 'chain' }

// Commute mode: audio-only playlist with a live transcript, plus recall pauses.
export default function ListenClient({ eps }: { eps: Ep[] }) {
  const withAudio = eps.filter((e) => e.starts);
  const [k, setK] = useState(0);
  const [line, setLine] = useState(0);
  const [auto, setAuto] = useState(true);
  const a = useRef<HTMLAudioElement>(null);
  const speed = useGame((s) => s.speed);
  const setG = useGame((s) => s.set);
  const ep = withAudio[k];

  useEffect(() => {
    const el = a.current; if (!el || !ep?.starts) return;
    el.playbackRate = speed;
    const on = () => { let n = 0; ep.starts!.forEach((s, i) => { if (el.currentTime + 0.05 >= s) n = i; }); setLine(n); };
    const end = () => { if (auto && k + 1 < withAudio.length) { setK(k + 1); setTimeout(() => a.current?.play(), 400); } };
    el.addEventListener('timeupdate', on); el.addEventListener('ended', end);
    return () => { el.removeEventListener('timeupdate', on); el.removeEventListener('ended', end); };
  }, [ep, speed, auto, k, withAudio.length]);

  useEffect(() => { document.getElementById(`ln-${line}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [line]);

  if (!withAudio.length) return <div className="panel">Audio episodes are rendering. · 音频生成中。</div>;
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(240px, 320px) 1fr', gap: 16 }}>
      <div className="panel" style={{ alignSelf: 'start', maxHeight: '78vh', overflowY: 'auto' }}>
        <div className="kicker">COMMUTE MODE · 通勤模式</div>
        <p className="dim" style={{ fontSize: 13.5 }}>Each mission briefing, followed by its reasoning chains, as audio episodes. Screen off, earbuds in. Auto-advances. · 每个任务简报及其推理链都是一集音频，自动连播。</p>
        <label className="mono dim" style={{ fontSize: 12 }}><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> auto-play next</label>
        <div className="grid" style={{ gap: 6, marginTop: 10 }}>
          {withAudio.map((e, i) => (
            <button key={e.id} onClick={() => { sfx.click(); setK(i); setLine(0); setTimeout(() => a.current?.play(), 200); }}
              style={{ textAlign: 'left', padding: '8px 10px', borderRadius: 9, cursor: 'pointer', border: `1px solid ${i === k ? 'var(--cyan)' : 'var(--line)'}`, background: i === k ? 'rgba(94,231,255,.1)' : 'transparent', color: 'var(--white)' }}>
              <span className="mono cyan">{e.id}</span> {e.title}<div className="zh" style={{ fontSize: 12.5 }}>{e.zh}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="panel corners">
        <div className="kicker">NOW PLAYING · {ep.id}</div>
        <h2 style={{ margin: '6px 0 10px' }}>{ep.title}</h2>
        <audio ref={a} src={ep.src ?? `/audio/${ep.id}.mp3`} controls style={{ width: '100%' }} />
        <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
          {[0.85, 1, 1.15, 1.3, 1.5, 1.75].map((s) => <button key={s} className="btn ghost" style={{ padding: '5px 10px', borderColor: speed === s ? 'var(--cyan)' : undefined }} onClick={() => setG({ speed: s })}>{s}×</button>)}
        </div>
        <div className="fade-edge" style={{ maxHeight: '58vh', overflowY: 'auto', padding: '10px 4px' }}>
          {ep.lines.map((l, i) => (
            <motion.div id={`ln-${i}`} key={i} animate={{ opacity: i === line ? 1 : 0.42, scale: i === line ? 1.01 : 1 }}
              onClick={() => { if (a.current && ep.starts) a.current.currentTime = ep.starts[i]; }}
              style={{ padding: '8px 10px', borderRadius: 8, cursor: 'pointer', borderLeft: i === line ? '3px solid var(--cyan)' : '3px solid transparent', fontSize: 17, lineHeight: 1.55 }}>
              {l}{ep.linesZh[i] && <div className="zh" style={{ fontSize: 14 }}>{ep.linesZh[i]}</div>}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
