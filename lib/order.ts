import type { Item } from './types';

// Deterministic shuffle so option order is stable for an item but not authored order.
export function order(item: Item) {
  const n = item.options.length;
  const idx = item.options.map((_, i) => i);
  let h = 0; for (const ch of item.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let i = idx.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  // Place correct options at slots chosen so answers spread evenly over A-D across the bank.
  const m = /^D(\d)\.(\d)-q(\d+)$/.exec(item.id);
  if (!m) return idx;
  const t = (Number(m[1]) + 2 * Number(m[2]) + Number(m[3])) % n;
  const correct = idx.filter((i) => item.options[i].ok);
  const wrong = idx.filter((i) => !item.options[i].ok);
  const out: number[] = new Array(n).fill(-1);
  correct.forEach((c, k) => { out[(t + k) % n] = c; });
  let w = 0; for (let k = 0; k < n; k++) if (out[k] < 0) out[k] = wrong[w++];
  return out;
}
