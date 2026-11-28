import BankClient from '@/components/BankClient';
import { allQuestions } from '@/lib/content';
export const metadata = { title: 'Question Bank · CCDV-P Quest' };
export default function Page() { return <BankClient items={allQuestions()} />; }
