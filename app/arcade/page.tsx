import fs from 'node:fs';
import path from 'node:path';
import ArcadeClient, { type Deck } from '@/components/ArcadeClient';

export const metadata = { title: 'Triage Arcade · CCDV-P Quest' };

export default function Page() {
  const decks = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', 'arcade.json'), 'utf8')) as Deck[];
  return <ArcadeClient decks={decks} />;
}
