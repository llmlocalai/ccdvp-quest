import DeckClient from '@/components/DeckClient';
import { buildDeck } from '@/lib/deck';
export const metadata = { title: 'Flashcards · CCDV-P Quest' };
export default function Page() { return <DeckClient deck={buildDeck()} />; }
