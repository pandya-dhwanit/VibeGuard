export interface AntigravityModel {
  id: string;
  name: string;
  displayName: string;
  badge: 'High' | 'Medium' | 'Low' | 'Thinking';
  badgeColor: string;
  isFast?: boolean;
  latencyMs: number;
  latencyDisplay: string;
  tier: string;
  description: string;
  bestFor: string;
  category: 'Google DeepMind' | 'Anthropic' | 'Open Source';
}

export const ANTIGRAVITY_MODELS: AntigravityModel[] = [
  {
    id: 'antigravity-local-core',
    name: 'Antigravity Local Core (Offline / 0 API)',
    displayName: 'Antigravity Local Core (Offline / 0 API)',
    badge: 'High',
    badgeColor: 'text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30',
    isFast: true,
    latencyMs: 15,
    latencyDisplay: '15ms (Offline)',
    tier: 'local-core',
    description: '100% localhost-native engine utilizing local AST compilation, sink-source taint analysis, and deterministic patch generation with ZERO external API calls.',
    bestFor: 'Completely offline scanning, zero API cost, 100% data privacy & instant local audit',
    category: 'Open Source'
  },
  {
    id: 'antigravity-gemini-3-8-flash',
    name: 'Gemini 3.8 Flash',
    displayName: 'Gemini 3.8 Flash (High, Fast)',
    badge: 'High',
    badgeColor: 'text-cyan-600 bg-cyan-50 dark:text-cyan-400 dark:bg-cyan-500/10 border-cyan-300 dark:border-cyan-500/30',
    isFast: true,
    latencyMs: 95,
    latencyDisplay: '95ms',
    tier: 'gemini-3-8-flash',
    description: 'Next-gen Google DeepMind model with whole-project AST context awareness, autonomous fix reasoning, and instant execution.',
    bestFor: 'Full-codebase understanding, autonomous AI fix generation & instant security scanning',
    category: 'Google DeepMind'
  },
  {
    id: 'antigravity-gemini-3-8-pro',
    name: 'Gemini 3.8 Pro',
    displayName: 'Gemini 3.8 Pro (Extended Thinking)',
    badge: 'Thinking',
    badgeColor: 'text-teal-600 bg-teal-50 dark:text-teal-400 dark:bg-teal-500/10 border-teal-300 dark:border-teal-500/30',
    isFast: false,
    latencyMs: 240,
    latencyDisplay: '240ms',
    tier: 'gemini-3-8-pro',
    description: 'Deep cognitive reasoning model for full-repository architecture audits, cryptographic flaw fixes, and taint graph flow synthesis.',
    bestFor: 'Complex multi-file refactoring, deep architectural reasoning & cryptographic security',
    category: 'Google DeepMind'
  },
  {
    id: 'antigravity-gemini-3-7-flash',
    name: 'Gemini 3.7 Flash',
    displayName: 'Gemini 3.7 Flash (High, Fast)',
    badge: 'High',
    badgeColor: 'text-cyan-600 bg-cyan-50 dark:text-cyan-400 dark:bg-cyan-500/10 border-cyan-200 dark:border-cyan-500/20',
    isFast: true,
    latencyMs: 120,
    latencyDisplay: '120ms',
    tier: 'gemini-3-7-flash',
    description: 'Ultra high-speed multimodal reasoning, deep AST analysis, zero-latency taint verification.',
    bestFor: 'Real-time code editing, high-frequency AST scanning & rapid triage',
    category: 'Google DeepMind'
  },
  {
    id: 'antigravity-gemini-3-6-flash',
    name: 'Gemini 3.6 Flash',
    displayName: 'Gemini 3.6 Flash (Medium, Fast)',
    badge: 'Medium',
    badgeColor: 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20',
    isFast: true,
    latencyMs: 180,
    latencyDisplay: '180ms',
    tier: 'gemini-3-6-flash',
    description: 'Balanced speed & precision AST heuristic validation and container security analyzer.',
    bestFor: 'Container configuration, IaC files & dependency vulnerability scanning',
    category: 'Google DeepMind'
  },
  {
    id: 'antigravity-gemini-3-1-pro',
    name: 'Gemini 3.1 Pro',
    displayName: 'Gemini 3.1 Pro (Low)',
    badge: 'Low',
    badgeColor: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20',
    isFast: false,
    latencyMs: 280,
    latencyDisplay: '280ms',
    tier: 'gemini-3-1-pro',
    description: 'High reasoning depth for complex business logic, auth invariants, and multi-file taint traces.',
    bestFor: 'Multi-file taint graph reconstruction & deep auth logic auditing',
    category: 'Google DeepMind'
  },
  {
    id: 'antigravity-claude-sonnet-4-6',
    name: 'Claude Sonnet 4.6 (Thinking)',
    displayName: 'Claude Sonnet 4.6 (Thinking)',
    badge: 'Thinking',
    badgeColor: 'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20',
    isFast: false,
    latencyMs: 410,
    latencyDisplay: '410ms',
    tier: 'claude-sonnet-4-6',
    description: 'Extended thinking budget for step-by-step cryptographic flaw analysis and autonomous fix synthesis.',
    bestFor: 'Autonomous AI fix generation, diff synthesis & cryptographic verification',
    category: 'Anthropic'
  },
  {
    id: 'antigravity-claude-opus-4-6',
    name: 'Claude Opus 4.6 (Thinking)',
    displayName: 'Claude Opus 4.6 (Thinking)',
    badge: 'Thinking',
    badgeColor: 'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20',
    isFast: false,
    latencyMs: 620,
    latencyDisplay: '620ms',
    tier: 'claude-opus-4-6',
    description: 'Flagship cognitive security engine for adversarial threat modeling and full-codebase architectural audits.',
    bestFor: 'Enterprise threat modeling & full-codebase architectural review',
    category: 'Anthropic'
  },
  {
    id: 'antigravity-gpt-oss-120b',
    name: 'GPT-OSS 120B (Medium)',
    displayName: 'GPT-OSS 120B (Medium)',
    badge: 'Medium',
    badgeColor: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20',
    isFast: false,
    latencyMs: 290,
    latencyDisplay: '290ms',
    tier: 'gpt-oss-120b',
    description: 'Open-weights security reasoning model for air-gapped IaC & Dockerfile compliance scanning.',
    bestFor: 'Air-gapped compliance, secret detection & open-source governance',
    category: 'Open Source'
  }
];

export const DEFAULT_ANTIGRAVITY_MODEL_ID = 'antigravity-gemini-3-8-flash';

export function getAntigravityModelById(id: string): AntigravityModel {
  const found = ANTIGRAVITY_MODELS.find(m => m.id === id || m.tier === id);
  if (found) return found;

  // Aliases for models
  if (id.includes('local') || id.includes('offline') || id.includes('0-api')) {
    return ANTIGRAVITY_MODELS[0]; // Local Core
  }
  if (id.includes('3-8-pro') || id.includes('gemini-3-8-pro')) {
    return ANTIGRAVITY_MODELS[2]; // Gemini 3.8 Pro
  }
  if (id.includes('3-8') || id.includes('gemini-3-8')) {
    return ANTIGRAVITY_MODELS[1]; // Gemini 3.8 Flash
  }
  if (id.includes('3-7') || id.includes('gemini-3-7')) {
    return ANTIGRAVITY_MODELS[3]; // Gemini 3.7 Flash
  }
  if (id.includes('claude-sonnet') || id.includes('claude-4-6') || id.includes('claude-3-7')) {
    return ANTIGRAVITY_MODELS[6]; // Claude Sonnet
  }
  if (id.includes('opus')) {
    return ANTIGRAVITY_MODELS[7]; // Claude Opus
  }
  if (id.includes('3-6')) {
    return ANTIGRAVITY_MODELS[4]; // Gemini 3.6 Flash
  }
  if (id.includes('pro')) {
    return ANTIGRAVITY_MODELS[5]; // Gemini 3.1 Pro
  }

  return ANTIGRAVITY_MODELS[1]; // Default to Flash
}
