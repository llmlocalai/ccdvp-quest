'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';

type Pair = [string, string];
export const STEPS = [
  { key: 'see', en: 'What you see', zh: '你看到什么', icon: '◉', color: '#5ee7ff', link: 'because', linkZh: '因为' },
  { key: 'inside', en: 'What is really happening', zh: '实际发生了什么', icon: '⚙', color: '#a78bfa', link: 'so', linkZh: '所以' },
  { key: 'matters', en: 'Why it matters', zh: '为什么重要', icon: '▲', color: '#ffb547', link: 'therefore', linkZh: '因此' },
  { key: 'rule', en: 'The rule', zh: '规则', icon: '✓', color: '#4ade80', link: 'but beware', linkZh: '但要小心' },
  { key: 'trap', en: 'The trap', zh: '陷阱', icon: '✕', color: '#ff5d73', link: '', linkZh: '' },
];

interface Props { id: string; title: string; titleZh: string; plain: Pair; chain: Pair[]; analogy: Pair; timing: { starts: number[]; dur: number } | null; onDone?: () => void }

// Lines: 0 title, 1 plain, 2..6 chain steps, 7 analogy.
export default function ChainPlayer({ id, title, titleZh, plain, chain, analogy, timing, onDone }: Props) {
  const lines: Pair[] = [[title, titleZh], plain, ...chain.map((c, i) => [`${STEPS[i].en}. ${c[0]}`, c[1]] as Pair), [`In your world. ${analogy[0]}`, analogy[1]]];
  const audio = useRef<HTMLAudioElement | null>(null);
  const [line, setLine] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const speed = useGame((s) => s.speed);
  const zh = useGame((s) => s.zhSubs);
  const setG = useGame((s) => s.set);
  const hasAudio = !!timing;
  const done = useRef(false);
  const utter = useRef(0);

  const finish = useCallback(() => { setPlaying(false); if (!done.current) { done.current = true; onDone?.(); } }, [onDone]);

  useEffect(() => {
    const a = audio.current; if (!a || !timing) return;
    const onTime = () => { let k = -1; timing.starts.forEach((s, i) => { if (a.currentTime + 0.05 >= s) k = i; }); setLine((p) => (p !== k ? k : p)); };
    const onEnd = () => { setLine(lines.length - 1); finish(); };
    a.addEventListener('timeupdate', onTime); a.addEventListener('ended', onEnd);
    return () => { a.removeEventListener('timeupdate', onTime); a.removeEventListener('ended', onEnd); };
  }, [timing, lines.length, finish]);
  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed]);
  useEffect(() => () => { if (typeof window !== 'undefined') window.speechSynthesis?.cancel(); }, []);

  // Browser-voice fallback for concepts whose recording is not ready yet.
  const speakFrom = useCallback((k: number) => {
    const ss = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (!ss) return;
    ss.cancel();
    const my = ++utter.current;
    const voices = ss.getVoices().filter((v) => v.lang.startsWith('en'));
    const pick = ['Natural', 'Aria', 'Jenny', 'Ava', 'Samantha', 'Google US English'].map((n) => voices.find((v) => v.name.includes(n))).find(Boolean) ?? voices[0];
    const say = (i: number) => {
      if (my !== utter.current) return;
      if (i >= lines.length) { finish(); return; }
      setLine(i);
      const u = new SpeechSynthesisUtterance(lines[i][0].replace(/[`*_]/g, ' '));
      if (pick) u.voice = pick; u.rate = 0.96 * speed;
      u.onend = () => setTimeout(() => say(i + 1), 350);
      ss.speak(u);
    };
    say(k);
  }, [lines, speed, finish]);

  const play = () => {
    sfx.click();
    if (hasAudio && audio.current) {
      if (playing) { audio.current.pause(); setPlaying(false); } else { audio.current.play(); setPlaying(true); }
      return;
    }
    if (playing) { window.speechSynthesis?.cancel(); utter.current++; setPlaying(false); }
    else { setPlaying(true); speakFrom(Math.max(0, line)); }
  };
  const jump = (k: number) => {
    const n = Math.max(0, Math.min(lines.length - 1, k));
    sfx.select(); setLine(n);
    if (hasAudio && audio.current && timing) audio.current.currentTime = timing.starts[n] + 0.01;
    else if (playing) speakFrom(n);
  };

  const step = line - 2; // active chain step index
  const cur = Math.max(0, line);
  return (
    <div className="chainplayer">
      {hasAudio && <audio ref={audio} src={`/audio/c/${id}.mp3`} preload="auto" />}
      <div className="cp-track">
        {STEPS.map((s, i) => {
          const on = step === i; const past = step > i || line >= 7;
          return (
            <div key={s.key} className="cp-node-wrap">
              <motion.button className={`cp-node ${on ? 'on' : ''} ${past ? 'past' : ''}`} style={{ ['--c' as string]: s.color }} onClick={() => jump(i + 2)}
                animate={on ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={{ duration: 1.2, repeat: on ? Infinity : 0 }}>
                <span className="cp-icon">{s.icon}</span>
                <span className="cp-lab">{s.en}</span>
                <span className="cp-labzh">{s.zh}</span>
              </motion.button>
              {i < STEPS.length - 1 && (
                <div className={`cp-link ${step > i || line >= 7 ? 'lit' : ''}`}>
                  <i style={{ background: `linear-gradient(90deg, ${s.color}, ${STEPS[i + 1].color})` }} />
                  {step === i + 1 && <motion.b className="cp-pulse" initial={{ left: '0%' }} animate={{ left: '100%' }} transition={{ duration: 0.6 }} />}
                  <em>{s.link}<br /><span>{s.linkZh}</span></em>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="cp-stage">
        <AnimatePresence mode="wait">
          <motion.div key={cur} initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}
            className={`cp-card ${cur >= 7 ? 'world' : ''}`} style={{ ['--c' as string]: cur >= 2 && cur <= 6 ? STEPS[cur - 2].color : cur >= 7 ? '#c084fc' : '#5ee7ff' }}>
            <div className="cp-kicker">
              {line < 0 ? 'Press play · 点击播放' : cur === 0 ? 'Concept · 概念' : cur === 1 ? 'In plain words · 白话' : cur >= 7 ? 'In your world · 在你的世界里' : `${STEPS[cur - 2].icon} ${STEPS[cur - 2].en} · ${STEPS[cur - 2].zh}`}
            </div>
            <div className="cp-text">
              {line < 0 ? <Rich text={plain[0]} /> : cur === 0 ? title : cur >= 2 && cur <= 6 ? <Rich text={chain[cur - 2][0]} /> : cur >= 7 ? <Rich text={analogy[0]} /> : <Rich text={plain[0]} />}
            </div>
            {zh && <div className="cp-zh">{line < 0 ? plain[1] : lines[cur][1]}</div>}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="cp-controls">
        <button className="btn ghost" onClick={() => jump(cur - 1)} aria-label="Previous">⏮</button>
        <button className="btn primary" onClick={play} style={{ minWidth: 120 }}>{playing ? '❚❚ Pause' : line >= lines.length - 1 && !playing ? '↺ Replay' : '▶ Play'}</button>
        <button className="btn ghost" onClick={() => jump(cur + 1)} aria-label="Next">⏭</button>
        <span className="dimmer mono" style={{ fontSize: 12 }}>{Math.max(0, line) + 1}/{lines.length}{!hasAudio && ' · browser voice'}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          {[0.85, 1, 1.15, 1.3].map((v) => <button key={v} className={`chip ${speed === v ? 'solid' : ''}`} onClick={() => setG({ speed: v })}>{v}×</button>)}
          <button className={`chip ${zh ? 'solid' : ''}`} onClick={() => setG({ zhSubs: !zh })}>中文</button>
        </span>
      </div>
    </div>
  );
}
