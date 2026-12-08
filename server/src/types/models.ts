export interface AntigravityModelInfo {
  id: string;
  name: string;
  displayName: string;
  badge: 'High' | 'Medium' | 'Low' | 'Thinking';
  isFast?: boolean;
  latencyMs: number;
  tier: string;
  description: string;
  bestFor: string;
}

export const ANTIGRAVITY_MODELS_SERVER: AntigravityModelInfo[] = [
  {
    id: 'antigravity-gemini-3-8-flash',
    name: 'Gemini 3.8 Flash',
    displayName: 'Gemini 3.8 Flash (High, Fast)',
    badge: 'High',
    isFast: true,
    latencyMs: 95,
    tier: 'gemini-3-8-flash',
    description: 'Next-gen Google DeepMind model with whole-project AST context awareness, autonomous fix reasoning, and instant execution.',
    bestFor: 'Full-codebase understanding, autonomous AI fix generation & instant security scanning'
  },
  {
    id: 'antigravity-gemini-3-8-pro',
    name: 'Gemini 3.8 Pro',
    displayName: 'Gemini 3.8 Pro (Extended Thinking)',
    badge: 'Thinking',
    isFast: false,
    latencyMs: 240,
    tier: 'gemini-3-8-pro',
    description: 'Deep cognitive reasoning model for full-repository architecture audits, cryptographic flaw fixes, and taint graph flow synthesis.',
    bestFor: 'Complex multi-file refactoring, deep architectural reasoning & cryptographic security'
  },
  {
    id: 'antigravity-gemini-3-7-flash',
    name: 'Gemini 3.7 Flash',
    displayName: 'Gemini 3.7 Flash (High, Fast)',
    badge: 'High',
    isFast: true,
    latencyMs: 120,
    tier: 'gemini-3-7-flash',
    description: 'Ultra high-speed multimodal reasoning, deep AST analysis, zero-latency taint verification.',
    bestFor: 'Real-time code editing, high-frequency AST scanning & rapid triage'
  },
  {
    id: 'antigravity-gemini-3-6-flash',
    name: 'Gemini 3.6 Flash',
    displayName: 'Gemini 3.6 Flash (Medium, Fast)',
    badge: 'Medium',
    isFast: true,
    latencyMs: 180,
    tier: 'gemini-3-6-flash',
    description: 'Balanced speed & precision AST heuristic validation and container security analyzer.',
    bestFor: 'Container configuration, IaC files & dependency vulnerability scanning'
  },
  {
    id: 'antigravity-gemini-3-1-pro',
    name: 'Gemini 3.1 Pro',
    displayName: 'Gemini 3.1 Pro (Low)',
    badge: 'Low',
    isFast: false,
    latencyMs: 280,
    tier: 'gemini-3-1-pro',
    description: 'High reasoning depth for complex business logic, auth invariants, and multi-file taint traces.',
    bestFor: 'Multi-file taint graph reconstruction & deep auth logic auditing'
  },
  {
    id: 'antigravity-claude-sonnet-4-6',
    name: 'Claude Sonnet 4.6 (Thinking)',
    displayName: 'Claude Sonnet 4.6 (Thinking)',
    badge: 'Thinking',
    isFast: false,
    latencyMs: 410,
    tier: 'claude-sonnet-4-6',
    description: 'Extended thinking budget for step-by-step cryptographic flaw analysis and autonomous fix synthesis.',
    bestFor: 'Autonomous AI fix generation, diff synthesis & cryptographic verification'
  },
  {
    id: 'antigravity-claude-opus-4-6',
    name: 'Claude Opus 4.6 (Thinking)',
    displayName: 'Claude Opus 4.6 (Thinking)',
    badge: 'Thinking',
    isFast: false,
    latencyMs: 620,
    tier: 'claude-opus-4-6',
    description: 'Flagship cognitive security engine for adversarial threat modeling and full-codebase architectural audits.',
    bestFor: 'Enterprise threat modeling & full-codebase architectural review'
  },
  {
    id: 'antigravity-gpt-oss-120b',
    name: 'GPT-OSS 120B (Medium)',
    displayName: 'GPT-OSS 120B (Medium)',
    badge: 'Medium',
    isFast: false,
    latencyMs: 290,
    tier: 'gpt-oss-120b',
    description: 'Open-weights security reasoning model for air-gapped IaC & Dockerfile compliance scanning.',
    bestFor: 'Air-gapped compliance, secret detection & open-source governance'
  }
];
