// Content schema for CCDV-P Quest. One Objective JSON per exam objective.

export type DomainId = 'D1' | 'D2' | 'D3' | 'D4' | 'D5' | 'D6' | 'D7' | 'D8';

export interface Domain {
  id: DomainId;
  title: string;
  zh: string;
  weight: number; // percent of scored items
  priority: 'High' | 'Medium';
  zone: string; // operations-floor zone name in the campaign
  blurb: string;
  objectives: string[]; // objective ids
  pos: { x: number; y: number }; // campaign map position (0-1000 x 0-600)
}

export interface Section {
  id: string;
  kind: 'story' | 'background' | 'how' | 'why' | 'case' | 'exam' | 'unwrap' | 'compare';
  title: string;
  zh?: string; // Chinese summary of the section
  body: string[]; // paragraphs; **bold** and `code` supported
  bullets?: string[];
  table?: { head: string[]; rows: string[][] };
  code?: { lang: string; text: string; caption?: string };
}

export interface Rule { en: string; zh: string }
export interface Trap { trap: string; move: string; why: string; mis?: string }

export interface SceneNode {
  id: string;
  x: number; // 0-1000
  y: number; // 0-560
  w?: number;
  h?: number;
  label: string;
  sub?: string;
  kind?: 'box' | 'model' | 'tool' | 'store' | 'gate' | 'user' | 'alert' | 'cloud';
}
export interface SceneEdge { id: string; from: string; to: string; label?: string; dashed?: boolean; curve?: number }
export interface SceneStep {
  line: number; // narration line index that triggers this step
  show?: string[];
  hi?: string[]; // highlight (cyan pulse)
  warn?: string[]; // amber
  bad?: string[]; // red
  ok?: string[]; // green
  strike?: string[]; // red strike-through
  caption?: string;
}
export interface Scene { title: string; nodes: SceneNode[]; edges: SceneEdge[]; steps: SceneStep[] }

export interface Card { q: string; a: string; zh?: string }

export interface Option { t: string; ok: boolean; why: string; mis?: string }
export interface Item {
  id: string;
  tag: string; // e.g. "D2 · Reliability Engineering"
  stem: string;
  evidence?: string[];
  ask: string; // the question line with qualifier
  select: number; // how many to select
  options: Option[];
  pattern?: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
  takeaway: string;
  takeawayZh?: string;
  reasoning?: [string, string][]; // step-by-step: classify, rule, act (EN, ZH)
  scenario?: string; // scenario id from content/scenarios.json, e.g. S1
}

export interface Scenario {
  id: string; name: string; zh: string; industry: string; icon: string;
  summary: string; summaryZh: string; platform: string; scale: string;
  components: string[]; slo: string; constraints: string; risks: string;
  domains: string[]; origin: string;
}

export interface IncidentChoice { t: string; tag: 'classify' | 'mitigate' | 'measure' | 'rollback' | 'learn' | 'redesign' | 'wrong'; pts: number; fb: string }
export interface IncidentStage {
  clock: string; // "T+00:04"
  reveal: { kind: 'trace' | 'metric' | 'log' | 'page' | 'chat'; title: string; lines: string[] }[];
  prompt: string;
  choices: IncidentChoice[];
}
export interface Incident {
  id: string;
  title: string;
  domain: DomainId;
  objectives: string[];
  brief: string;
  stages: IncidentStage[];
  debrief: string[];
  regressionEvals: string[];
  monitors: string[];
}

export interface Objective {
  id: string; // D2.1
  domain: DomainId;
  title: string;
  zh: string;
  guide: string; // exam guide objective text
  level: 'weak' | 'untested' | 'solid'; // from the knowledge map
  minutes: number; // estimated study minutes
  hook: string; // one-paragraph hook
  sections: Section[];
  rules: Rule[];
  traps: Trap[];
  cues: string[]; // stem cues that signal this objective
  scene: Scene;
  narration: string[]; // English narration lines, one per subtitle
  narrationZh?: string[]; // optional Chinese subtitle per line
  cards: Card[];
  items: Item[];
  links?: string[]; // related objective ids
}

export interface Misconception { id: string; name: string; zh: string; lure: string; truth: string; seen: string[] }
