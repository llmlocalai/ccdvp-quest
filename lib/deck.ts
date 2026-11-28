// Server-side flashcard deck: mission cards plus cards generated from concept chains.
import { allObjectives } from './content';
import { allConcepts } from './concepts';
import type { Card } from './types';

export interface DeckCard { id: string; domain: string; kind: 'mission' | 'plain' | 'rule' | 'trap' | 'fact'; c: Card }

export function buildDeck(): DeckCard[] {
  const out: DeckCard[] = [];
  for (const o of allObjectives()) o.cards.forEach((c, k) => out.push({ id: `${o.id}#c${k}`, domain: o.domain, kind: 'mission', c }));
  for (const x of allConcepts()) {
    const domain = /^D\d/.test(x.group) ? x.group : 'Core';
    out.push({ id: `k:${x.id}:plain`, domain, kind: 'plain', c: { q: `In plain words, what is **${x.title}**?`, a: x.plain[0], zh: `${x.zh}：${x.plain[1]}` } });
    const rule = x.chain[3];
    if (rule) out.push({ id: `k:${x.id}:rule`, domain, kind: 'rule', c: { q: `${x.title}: what do you see, and what is the rule? ${x.chain[0][0]}`, a: rule[0], zh: rule[1] } });
    x.traps.slice(0, 2).forEach((t, k) => out.push({ id: `k:${x.id}:trap${k}`, domain, kind: 'trap', c: { q: `Trap check (${x.title}): "${t.trap}" Why is this wrong, and what is the right move?`, a: t.move, zh: `陷阱：${t.trapZh} → 正确：${t.moveZh}` } }));
    x.facts.slice(0, 1).forEach((f, k) => out.push({ id: `k:${x.id}:fact${k}`, domain, kind: 'fact', c: { q: `Fact check (${x.title}): state the documented fact.`, a: f.t } }));
  }
  return out;
}
