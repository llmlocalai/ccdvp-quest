// Inline formatter: **bold**, `code`, *em*, plus glossary tooltips on technical terms.
import { Fragment, type ReactNode } from 'react';
import GLOSSARY from '@/content/glossary.json';

type G = { t: string; en: string; zh: string };
const LIST = (GLOSSARY as G[]).slice().sort((a, b) => b.t.length - a.t.length);
const BY = new Map(LIST.map((g) => [g.t.toLowerCase(), g]));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// One case-insensitive pattern; acronym case is checked in code. Word-ish boundaries on both sides.
const RX_SAFE = (() => { try { return new RegExp(`(?<![\\w-])(${LIST.map((g) => esc(g.t)).join('|')})(?![\\w-])`, 'gi'); } catch { return null; } })();

export function Term({ g, children }: { g: G; children: ReactNode }) {
  return (
    <span className="term" tabIndex={0}>
      {children}
      <span className="tip" role="tooltip">
        <b>{g.t}</b>
        <span>{g.en}</span>
        <span className="tipzh">{g.zh}</span>
      </span>
    </span>
  );
}

function gloss(text: string, seen: Set<string>, keyBase: string): ReactNode[] {
  const rx = RX_SAFE;
  if (!rx) return [text];
  const out: ReactNode[] = [];
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  rx.lastIndex = 0;
  while ((m = rx.exec(text))) {
    const word = m[1];
    const g = BY.get(word.toLowerCase());
    // Acronyms only when written in capitals; each term once per block.
    if (!g || (g.t === g.t.toUpperCase() && word !== g.t) || seen.has(g.t)) continue;
    seen.add(g.t);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<Term key={`${keyBase}-${i++}`} g={g}>{word}</Term>);
    last = m.index + word.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Rich({ text, plain = false }: { text: string; plain?: boolean }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  const seen = new Set<string>();
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{plain ? p.slice(2, -2) : gloss(p.slice(2, -2), seen, `b${i}`)}</strong>;
        if (p.startsWith('`') && p.endsWith('`')) {
          const inner = p.slice(1, -1);
          const code = <code key={i} style={{ fontFamily: 'var(--mono)', fontSize: '.88em', background: 'rgba(94,231,255,.1)', border: '1px solid rgba(94,231,255,.2)', color: '#b6f3ff', padding: '0 5px', borderRadius: 5 }}>{inner}</code>;
          const g = BY.get(inner.toLowerCase());
          if (!plain && g && !seen.has(g.t)) { seen.add(g.t); return <Term key={i} g={g}>{code}</Term>; }
          return code;
        }
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
        return <Fragment key={i}>{plain ? p : gloss(p, seen, `t${i}`)}</Fragment>;
      })}
    </>
  );
}
