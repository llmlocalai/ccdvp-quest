import MockClient from '@/components/MockClient';
import { allQuestions } from '@/lib/content';
export default function Page() { return <MockClient items={allQuestions()} />; }
