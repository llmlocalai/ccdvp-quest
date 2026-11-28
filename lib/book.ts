// Server-side loader for the CCDV-P overview book (one chapter per exam domain).
import fs from 'node:fs';
import path from 'node:path';

export interface Para { en: string; zh: string; h?: boolean; links?: string[] }
export interface Chapter { id: string; order: number; title: string; zh: string; weight: number; minutes: number; intro: string; introZh: string; paras: Para[] }
const DIR = path.join(process.cwd(), 'content', 'book');
export function allChapters(): Chapter[] {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as Chapter).sort((a, b) => a.order - b.order);
}
export function bookTiming(id: string, lang: 'en' | 'zh') {
  const p = path.join(process.cwd(), 'public', 'audio', lang === 'en' ? 'book' : 'book-zh', `${id}.json`);
  return fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf8')) as { starts: number[]; dur: number }) : null;
}
