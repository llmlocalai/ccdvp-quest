'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';
import { track } from '@/lib/events';
import { Rich } from './Rich';

type Para = { en: string; zh: string; h?: boolean; links?: string[] };
type Ch = { id: string; title: string; zh: string; weight: number; intro: string; introZh: string; paras: Para[] };
type T = { starts: number[]; dur: number } | null;

export default function BookClient({ ch, en, zh, next, prev, titles }: { ch: Ch; en: T; zh: T; next?: string; prev?: string; titles: Record<string, string> }) {
  const router = useRouter();
  const [lang, setLang] = useState<'en' | 'zh'>('en');
  const [show, setShow] = useState<'both' | 'en' | 'zh'>('both');
  const [cur, setCur] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const a = useRef<HTMLAudioElement>(null);
  const speed = useGame((s) => s.speed);
  const setG = useGame((s) => s.set);
  const t = lang === 'en' ? en : zh;
  const src = lang === 'en' ? `/audio/book/${ch.id}.mp3` : `/audio/book-zh/${ch.id}.mp3`;

  useEffect(() => { try { const l = localStorage.getItem('ccdvp-book-lang'); if (l === 'en' || l === 'zh') setLang(l); if (sessionStorage.getItem('ccdvp-book-autoplay') === '1') { sessionStorage.removeItem('ccdvp-book-autoplay'); setTimeout(() => a.current?.play().catch(() => {}), 400); } } catch { /* */ } }, []);
  useEffect(() => { try { localStorage.setItem('ccdvp-book-lang', lang); } catch { /* */ } }, [lang]);
  useEffect(() => {
    const el = a.current; if (!el || !t) return;
    el.playbackRate = speed;
    const on = () => { let k = -1; t.starts.forEach((s, i) => { if (el.currentTime + 0.05 >= s) k = i; }); setCur(k); };
    const end = () => {
      track('book', ch.id, { lang, done: true });
      if (next) { try { sessionStorage.setItem('ccdvp-book-autoplay', '1'); } catch { /* */ } router.push(`/book/${next}/`); } else setPlaying(false);
    };
    const p1 = () => setPlaying(true); const p2 = () => setPlaying(false);
    el.addEventListener('timeupdate', on); el.addEventListener('ended', end); el.addEventListener('play', p1); el.addEventListener('pause', p2);
    return () => { el.removeEventListener('timeupdate', on); el.removeEventListener('ended', end); el.removeEventListener('play', p1); el.removeEventListener('pause', p2); };
  }, [t, speed, ch.id, lang, next, router]);
  useEffect(() => { if (cur >= 0) document.getElementById(`p-${cur}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [cur]);

  const seek = (i: number) => { if (a.current && t) { a.current.currentTime = t.starts[i] + 0.01; if (a.current.paused) a.current.play().catch(() => {}); } };
  const toggle = () => { const el = a.current; if (!el) return; sfx.click(); if (el.paused) el.play().catch(() => {}); else el.pause(); };

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Link href="/book/" className="chip">← All chapters</Link>
        <span className="chip">{ch.id} · {ch.weight}% of the exam</span>
      </div>
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: 34, lineHeight: 1.2 }}>{ch.title}</h1>
        <div className="zh" style={{ fontSize: 19 }}>{ch.zh}</div>
        <p style={{ fontSize: 18, lineHeight: 1.65, color: '#dbe8f5', maxWidth: 880 }}>{ch.intro}</p>
        <p className="zh" style={{ maxWidth: 880 }}>{ch.introZh}</p>
      </div>
      <div className="panel" style={{ position: 'sticky', top: 70, zIndex: 20, background: 'rgba(4,19,41,.96)', backdropFilter: 'blur(8px)' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn primary" style={{ minWidth: 140 }} onClick={toggle} disabled={!t}>{!t ? (lang === 'en' ? 'Audio rendering…' : '音频生成中…') : playing ? '❚❚ Pause · 暂停' : '▶ Play · 播放'}</button>
          <div className="seg">
            <button className={lang === 'en' ? 'on' : ''} onClick={() => { a.current?.pause(); setLang('en'); setCur(-1); }}>English voice</button>
            <button className={lang === 'zh' ? 'on' : ''} onClick={() => { a.current?.pause(); setLang('zh'); setCur(-1); }}>中文语音</button>
          </div>
          <div className="seg">
            {(['both', 'en', 'zh'] as const).map((s) => <button key={s} className={show === s ? 'on' : ''} onClick={() => setShow(s)}>{s === 'both' ? 'EN + 中文' : s === 'en' ? 'EN text' : '中文文本'}</button>)}
          </div>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            {[0.85, 1, 1.15, 1.3].map((s) => <button key={s} className={`chip ${speed === s ? 'solid' : ''}`} onClick={() => setG({ speed: s })}>{s}×</button>)}
          </span>
        </div>
        {t && <audio ref={a} key={src} src={src} controls preload="metadata" style={{ width: '100%', marginTop: 10 }} />}
        <div className="dimmer mono" style={{ fontSize: 11.5, marginTop: 6 }}>Playback continues into the next chapter until you pause. Click any paragraph to jump there. · 会自动连播下一章，直到你暂停。点击任意段落可跳转。</div>
      </div>
      <article className="book">
        {ch.paras.map((p, i) => (
          <div key={i} id={`p-${i}`} className={`bp ${p.h ? 'bh' : ''} ${i === cur ? 'on' : ''}`} onClick={() => seek(i)}>
            {show !== 'zh' && (p.h ? <h2>{p.en}</h2> : <p><Rich text={p.en} /></p>)}
            {show !== 'en' && (p.h ? <h3 className="zh">{p.zh}</h3> : <p className="zh bzh">{p.zh}</p>)}
            {p.links && p.links.length > 0 && !p.h && (
              <div className="blinks">{p.links.map((l) => <Link key={l} href={`/concept/${l}/`} className="chip" onClick={(e) => e.stopPropagation()}>▶ {l}{titles[l] ? ` · ${titles[l]}` : ''}</Link>)}</div>
            )}
          </div>
        ))}
      </article>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        {prev ? <Link href={`/book/${prev}/`} className="btn ghost">← {prev}</Link> : <span />}
        {next ? <Link href={`/book/${next}/`} className="btn">{next} →</Link> : <Link href="/book/" className="btn">Back to the book</Link>}
      </div>
    </div>
  );
}
