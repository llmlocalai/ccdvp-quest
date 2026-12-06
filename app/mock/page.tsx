import { CaseMock } from '@/components/CaseClient';
import { caseBank } from '@/lib/cases';
export const metadata = { title: 'Mock Exam · CCDV-P Quest' };
export default function Page() { return <CaseMock bank={caseBank()} />; }
