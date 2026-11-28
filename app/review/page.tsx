import ReviewClient from '@/components/ReviewClient';
import { allQuestions } from '@/lib/content';
import { buildDeck } from '@/lib/deck';
export default function Page() {
  return <ReviewClient items={allQuestions()} cards={buildDeck().map(({ id, c }) => ({ id, c }))} />;
}
