// Minimal inline formatter: **bold**, `code`, *em*.
import { Fragment } from 'react';

export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>;
        if (p.startsWith('`') && p.endsWith('`')) return <code key={i} style={{ fontFamily: 'var(--mono)', fontSize: '.88em', background: 'rgba(94,231,255,.1)', border: '1px solid rgba(94,231,255,.2)', color: '#b6f3ff', padding: '0 5px', borderRadius: 5 }}>{p.slice(1, -1)}</code>;
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}
