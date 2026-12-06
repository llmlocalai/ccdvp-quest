import type { Domain, Misconception } from '@/lib/types';

// Blueprint weights from the CCDV-P Exam Guide v1.0, Section 5.
export const DOMAINS: Domain[] = [
  {
    id: 'D2', title: 'Production Integration, Reliability & Grounding', zh: '生产集成、可靠性与知识落地',
    weight: 20, priority: 'High', zone: 'Integration Hall 2 · Supply Lines',
    blurb: 'Keep the agent up under failure and load, change prompts and models safely, ground every number.',
    objectives: ['D2.1', 'D2.2', 'D2.3', 'D2.4'], pos: { x: 250, y: 170 },
  },
  {
    id: 'D3', title: 'Observability & Production Monitoring', zh: '可观测性与生产监控',
    weight: 12, priority: 'High', zone: 'Signal Room 3 · Telemetry',
    blurb: 'See what the agent is doing: traces, token and cost metrics, quality SLOs, drift, cohorts.',
    objectives: ['D3.1', 'D3.2', 'D3.3'], pos: { x: 470, y: 110 },
  },
  {
    id: 'D5', title: 'Evaluation Engineering & QA', zh: '评测工程与质量保证',
    weight: 12, priority: 'High', zone: 'Test Lab 5 · Eval Trials',
    blurb: 'Build evals that gate releases, calibrate judges before trusting them, measure live quality.',
    objectives: ['D5.1', 'D5.2', 'D5.3'], pos: { x: 690, y: 160 },
  },
  {
    id: 'D4', title: 'Advanced Debugging & Incident Response', zh: '高级调试与事故响应',
    weight: 10, priority: 'High', zone: 'Incident Room 4',
    blurb: 'Find the first bad hop, then run the incident like an operator: classify, mitigate, roll back, learn.',
    objectives: ['D4.1', 'D4.2'], pos: { x: 820, y: 330 },
  },
  {
    id: 'D8', title: 'Agent Fleet Operations for Software Delivery', zh: '面向软件交付的 Agent 集群运维',
    weight: 10, priority: 'High', zone: 'Agent Floor 8 · Coding Agents',
    blurb: 'Run many coding agents: isolate parallel work, verify faster than you generate, govern config.',
    objectives: ['D8.1', 'D8.2', 'D8.3', 'D8.4'], pos: { x: 640, y: 450 },
  },
  {
    id: 'D1', title: 'Advanced Agent Architecture & Orchestration', zh: '高级 Agent 架构与编排',
    weight: 17, priority: 'Medium', zone: 'Architecture Room 1',
    blurb: 'Who delegates to whom, what survives a restart, when to stay a workflow, what stays in context.',
    objectives: ['D1.1', 'D1.2', 'D1.3', 'D1.4'], pos: { x: 120, y: 360 },
  },
  {
    id: 'D7', title: 'Runtime Guardrails & Production Security', zh: '运行时护栏与生产安全',
    weight: 11, priority: 'Medium', zone: 'Security Vault 7 · Defense in Depth',
    blurb: 'Layer guardrails by risk, cut the lethal trifecta in code, give every agent a scoped identity.',
    objectives: ['D7.1', 'D7.2', 'D7.3'], pos: { x: 380, y: 470 },
  },
  {
    id: 'D6', title: 'Cost & Latency Optimization at Scale', zh: '规模化成本与延迟优化',
    weight: 8, priority: 'Medium', zone: 'Cost Desk 6',
    blurb: 'Read the cost and latency data, then pull the right lever: cache, route, batch, stream, effort.',
    objectives: ['D6.1', 'D6.2'], pos: { x: 450, y: 300 },
  },
];

export const DOMAIN_ORDER: string[] = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];

export const MOCK_BLUEPRINT: Record<string, number> = { D1: 12, D2: 14, D3: 8, D4: 7, D5: 8, D6: 6, D7: 8, D8: 7 };

// The real misconceptions exam distractors are built from. Each is a "monster" in the Dex.
export const MISCONCEPTIONS: Misconception[] = [
  { id: 'M1', name: 'The One Retry Path', zh: '所有失败同样重试', lure: 'Retry every failure the same way.', truth: 'Classify first. Rate limits back off; length stops get a bigger budget; refusals go to a safety path; context overflow gets a smaller input.', seen: ['D2.1', 'D4.1'] },
  { id: 'M2', name: 'Retry Harder', zh: '加大重试或退避', lure: 'Add retries or widen backoff and more requests will succeed.', truth: 'More retries amplify cost and load. Shape load with queues and admission control; fix the class, not the count.', seen: ['D2.1', 'D2.2'] },
  { id: 'M3', name: 'The Bigger Judge', zh: '换更大的 judge 模型', lure: 'A larger judge model will agree with humans more often.', truth: 'Calibration is measured, not bought. Control bias, measure agreement on human labels, then decide.', seen: ['D5.2'] },
  { id: 'M4', name: 'Threshold Slide', zh: '降低门禁阈值', lure: 'Lower the gate threshold to catch more.', truth: 'Moving the threshold of an uncalibrated or stale gate makes it more permissive or noisier. Fix the measurement or the coverage.', seen: ['D5.1', 'D5.2', 'D8.2'] },
  { id: 'M5', name: 'Prompt Shield', zh: '单靠 prompt 当护栏', lure: 'A stronger system prompt will stop it.', truth: 'A prompt is advice to the model. Irreversible or exfiltrating actions need a deterministic control the model cannot talk past.', seen: ['D7.1', 'D7.2'] },
  { id: 'M6', name: 'The Log Ghost', zh: '日志等于预防', lure: 'Log everything and we are covered.', truth: 'Logs and audits detect and attribute after the fact. They do not prevent.', seen: ['D7.2', 'D7.3'] },
  { id: 'M7', name: 'Low-Effort Armor', zh: '降低 effort 防注入', lure: 'Lower effort so the model follows fewer injected steps.', truth: 'Effort changes token spend, not capability. The tool can still be called.', seen: ['D7.2', 'D6.2'] },
  { id: 'M8', name: 'Context Hoarder', zh: '上下文越多越好', lure: 'Put more into the context window to be safe.', truth: 'Stale tool results cost money, slow responses, and distract. Clear, compact, move exact facts to memory.', seen: ['D1.4'] },
  { id: 'M9', name: 'Parity Mirage', zh: '各平台功能相同', lure: 'Same model means same features on every platform.', truth: 'Bedrock, Vertex, and the first-party API differ. Check every feature the request uses on the target before failover.', seen: ['D2.1', 'D2.3'] },
  { id: 'M10', name: 'Key Rotator', zh: '静态密钥轮换即可', lure: 'Rotate the shared static API key more often.', truth: 'Still shared and long-lived. Give each agent a short-lived federated workload identity.', seen: ['D7.3'] },
  { id: 'M11', name: 'Instant Gatekeeper', zh: 'AI 审查不经 shadow mode 直接门禁', lure: 'The AI reviewer is fast, so let it gate merges now.', truth: 'Speed is not accuracy. Shadow mode, compare to human review, gate only when precision and recall meet target.', seen: ['D8.2'] },
  { id: 'M12', name: 'Permanent Detour', zh: '永久切到 fallback', lure: 'Route all traffic to the fallback for good.', truth: 'Degrade temporarily behind a circuit breaker and restore the primary when it is healthy.', seen: ['D2.1'] },
  { id: 'M13', name: 'The Architect', zh: '重新设计而不是先缓解', lure: 'Redesign the system so this never happens again.', truth: 'Operator order: classify, mitigate, measure, roll back. Redesign comes after the incident is contained.', seen: ['D4.2', 'D1.3'] },
  { id: 'M14', name: 'Stream Illusion', zh: 'streaming 能降总延迟', lure: 'Turn on streaming to meet the total-latency SLO.', truth: 'Streaming improves time to first token only. Total latency needs parallel tools, shorter output, lower effort, or a faster model.', seen: ['D6.2'] },
  { id: 'M15', name: 'Latest-Change Blame', zh: '归咎于最近的变更', lure: 'The last config change must be the cause.', truth: 'A recent change is a hypothesis. Pick the evidence that explains the failure count, hop by hop.', seen: ['D4.1', 'D3.3'] },
];
