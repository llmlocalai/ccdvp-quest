// Client-safe scenario lookup for chips and filters.
import data from '@/content/scenarios.json';
export interface ScenarioMeta { id: string; name: string; zh: string; icon: string; industry: string }
export const SCENARIOS: ScenarioMeta[] = (data as ScenarioMeta[]).map(({ id, name, zh, icon, industry }) => ({ id, name, zh, icon, industry }));
export const SCEN: Record<string, ScenarioMeta> = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
