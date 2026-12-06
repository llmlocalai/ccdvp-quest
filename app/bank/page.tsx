import { CaseBank } from '@/components/CaseClient';
import { caseBank } from '@/lib/cases';
export const metadata = { title: 'Case Bank · CCDV-P Quest' };
export default function Page() { return <CaseBank bank={caseBank()} />; }
