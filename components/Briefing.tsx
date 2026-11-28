'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import BlueprintScene from './BlueprintScene';
import type { Scene } from '@/lib/types';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';

interface Props { id: string; scene: Scene; lines: string[]; linesZh?: string[]; starts: number[] | null; onDone?: () => void; compact?: boolean }

// Plays the narration MP3 and keeps the blueprint scene and subtitles on the current line.
// With no audio file it falls back to a timed read-along.
export default function Briefing({ id, scene, lines, linesZh, starts, onDone, compact }: Props) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [line, setLine] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const speed = useGame((s) => s.speed);
  const zhSubs = useGame((s) => s.zhSubs);
  const setG = useGame((s) => s.set);
  const hasAudio = !!starts;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneRef = useRef(false);

  const finish = useCallback(() => { setPlaying(false); if (!doneRef.current) { doneRef.current = true; onDone?.(); } }, [onDone]);

  // audio-driven line tracking
  useEffect(() => {
    const a = audio.current; if (!a || !starts) return;
    const onTime = () => {
      setT(a.currentTime);
      let k = -1;
      for (let i = 0; i < starts.length; i++) if (a.currentTime + 0.05 >= starts[i]) k = i;
      setLine((prev) => (prev !== k ? k : prev));
    };
    const onMeta = () => setDur(a.duration);
    const onEnd = () => { setLine(lines.length - 1); finish(); };
    a.addEventListener('timeupdate', onTime); a.addEventListener('loadedmetadata', onMeta); a.addEventListener('ended', onEnd);
    return () => { a.removeEventListener('timeupdate', onTime); a.removeEventListener('loadedmetadata', onMeta); a.removeEventListener('ended', onEnd); };
  }, [starts, lines.length, finish]);

  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed]);

  // timed fallback
  useEffect(() => {
    if (hasAudio || !playing) return;
    const cur = Math.max(0, line);
    const ms = Math.max(2600, lines[cur]?.length * 62) / speed;
    timer.current = setTimeout(() => {
      if (cur >= lines.length - 1) finish(); else setLine(cur + 1);
    }, line < 0 ? 300 : ms);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [hasAudio, playing, line, lines, speed, finish]);

  const play = () => {
    sfx.click();
    if (hasAudio && audio.current) {
      if (playing) { audio.current.pause(); setPlaying(false); } else { audio.current.play(); setPlaying(true); }
    } else { setPlaying((p) => !p); if (line < 0) setLine(0); }
  };
  const jump = (k: number) => {
    const n = Math.max(0, Math.min(lines.length - 1, k));
    setLine(n);
    if (hasAudio && audio.current && starts) audio.current.currentTime = starts[n] + 0.01;
  };

  const cur = Math.max(0, line);
  return (
    <div>
      {hasAudio && <audio ref={audio} src={`/audio/${id}.mp3`} preload="metadata" />}
      <BlueprintScene scene={scene} line={line} height={compact ? 360 : 470} />
      <div style={{ minHeight: 96, marginTop: 14, textAlign: 'center', padding: '0 12px' }}>
        <AnimatePresence mode="wait">
          {line >= 0 ? (
            <motion.div key={cur} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
              <div style={{ fontSize: 19, lineHeight: 1.5, fontWeight: 600, color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,.6)' }}>{lines[cur]}</div>
              {zhSubs && linesZh?.[cur] && <div className="zh" style={{ marginTop: 6, fontSize: 16 }}>{linesZh[cur]}</div>}
            </motion.div>
          ) : (
            <motion.div key="idle" className="dim" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              Press play for the briefing. The blueprint draws itself in step with the narration. · 点击播放，图纸会随旁白逐步绘制。
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
        <button className="btn ghost" onClick={() => { sfx.click(); jump(cur - 1); }} aria-label="Previous line">⏮</button>
        <button className="btn primary" onClick={play} style={{ minWidth: 110 }}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
        <button className="btn ghost" onClick={() => { sfx.click(); jump(cur + 1); }} aria-label="Next line">⏭</button>
        <div style={{ flex: 1, minWidth: 160, display: 'flex', gap: 3, alignItems: 'center' }}>
          {lines.map((_, i) => (
            <button key={i} onClick={() => jump(i)} title={`Line ${i + 1}`}
              style={{ flex: 1, height: 8, border: 'none', borderRadius: 3, cursor: 'pointer', background: i < cur ? 'var(--cyan-2)' : i === cur && line >= 0 ? 'var(--cyan)' : 'rgba(120,200,255,.18)', boxShadow: i === cur && line >= 0 ? '0 0 10px var(--cyan)' : undefined }} />
          ))}
        </div>
        <span className="mono dimmer" style={{ fontSize: 12 }}>{hasAudio ? `${fmt(t)} / ${fmt(dur)}` : `${cur + 1}/${lines.length}`}</span>
        <select value={speed} onChange={(e) => setG({ speed: Number(e.target.value) })} className="pill mono" style={{ color: 'var(--white)' }}>
          {[0.85, 1, 1.15, 1.3, 1.5].map((s) => <option key={s} value={s}>{s}×</option>)}
        </select>
        <label className="pill mono" style={{ cursor: 'pointer' }}><input type="checkbox" checked={zhSubs} onChange={(e) => setG({ zhSubs: e.target.checked })} /> 中文</label>
      </div>
    </div>
  );
}
const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
