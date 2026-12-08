import React from 'react';
import { Bot, Sparkles, ArrowRight, ShieldCheck, Terminal, Flame, KeyRound, FileCheck } from 'lucide-react';

interface InteractiveAICopilotChipsProps {
  onSelectPrompt: (promptText: string) => void;
}

export const InteractiveAICopilotChips: React.FC<InteractiveAICopilotChipsProps> = ({
  onSelectPrompt
}) => {
  const suggestedPrompts = [
    {
      title: 'Explain SQL Injection in database.js',
      description: 'Break down untrusted req.query concatenation and remediation.',
      icon: Flame,
      color: 'text-rose-500 bg-rose-500/10 border-rose-500/20 hover:border-rose-500/50',
      prompt: 'Explain the SQL Injection vulnerability in src/database.js and show me how parameterized queries mitigate this risk.'
    },
    {
      title: 'Generate Parameterized Fix & Tests',
      description: 'Synthesize drop-in secure code with Jest security regression tests.',
      icon: ShieldCheck,
      color: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20 hover:border-cyan-500/50',
      prompt: 'Generate a drop-in secure parameterized fix for SQL injection along with unit tests to prevent regression.'
    },
    {
      title: 'Audit .env for Leaked Credentials',
      description: 'Check active secrets, API keys, and token masking directives.',
      icon: KeyRound,
      color: 'text-amber-500 bg-amber-500/10 border-amber-500/20 hover:border-amber-500/50',
      prompt: 'Audit the project .env and configuration files to ensure all API credentials and secrets are masked before AI processing.'
    },
    {
      title: 'OWASP Top 10 Compliance Matrix',
      description: 'Benchmark current repository against OWASP 2025 security standards.',
      icon: FileCheck,
      color: 'text-purple-500 bg-purple-500/10 border-purple-500/20 hover:border-purple-500/50',
      prompt: 'Generate an executive OWASP Top 10 (2025) compliance matrix for this repository, identifying passing and failing controls.'
    }
  ];

  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-xl card-3d transform-3d transition-all">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans">
              Ask VibeGuard AI Security Copilot
            </h3>
            <p className="text-xs text-slate-500 font-mono">1-Click Instant AI Security Directives</p>
          </div>
        </div>

        <span className="text-[11px] font-mono font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-300 dark:border-cyan-500/20 hidden sm:inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-cyan-500" /> Antigravity AI Engine
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {suggestedPrompts.map((p, idx) => {
          const Icon = p.icon;
          return (
            <button
              key={idx}
              onClick={() => onSelectPrompt(p.prompt)}
              className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between space-y-2.5 transition-all hover:scale-[1.02] active:scale-[0.98] group card-3d ${p.color}`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4" />
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-1 group-hover:text-cyan-400 transition-all" />
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white font-sans group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                  {p.title}
                </h4>
                <p className="text-[10px] text-slate-600 dark:text-slate-400 font-mono mt-0.5 line-clamp-2">
                  {p.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
