import React, { useState } from 'react';
import { History, ShieldCheck, ArrowRight, Cpu, Clock, Flame, Zap, Play, Terminal, Eye, ShieldAlert, Sparkles } from 'lucide-react';
import { useProject } from '../../context/ProjectContext';

interface RecentScansListProps {
  onNavigateWorkspace: () => void;
  onNavigateApprovals?: () => void;
  onNavigateProviders?: () => void;
}

export const RecentScansList: React.FC<RecentScansListProps> = ({
  onNavigateWorkspace,
  onNavigateApprovals,
  onNavigateProviders
}) => {
  const { activeScans, activeProject, scanActiveProject, scanProgress, vulnerabilities } = useProject();
  const [selectedScanDetail, setSelectedScanDetail] = useState<any | null>(null);

  const fallbackScans = [
    {
      id: 'scan-1',
      date: 'Just now',
      duration: '1.2s',
      provider: 'Antigravity Gemini-1 (Primary)',
      critical: 2,
      high: 2,
      score: 42,
      status: 'COMPLETED',
      rulesEvaluated: 48,
      filesScanned: 5
    },
    {
      id: 'scan-2',
      date: '10m ago',
      duration: '0.8s',
      provider: 'Antigravity Gemini-2 (AST Traversal)',
      critical: 2,
      high: 2,
      score: 42,
      status: 'COMPLETED',
      rulesEvaluated: 48,
      filesScanned: 5
    },
    {
      id: 'scan-3',
      date: '1h ago',
      duration: '0.4s',
      provider: 'Antigravity Flash-Lite (Secret Filter)',
      critical: 0,
      high: 1,
      score: 88,
      status: 'COMPLETED',
      rulesEvaluated: 32,
      filesScanned: 5
    }
  ];

  const displayedScans = activeScans.length > 0 ? activeScans : fallbackScans;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Recent Scans (2 cols) */}
      <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-xl card-3d transform-3d transition-all">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-[#162035]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-100 dark:bg-cyan-500/15 border border-cyan-300 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans">
                Audit Timeline & Scan History
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">Real-time scan logs with failover metrics</p>
            </div>
          </div>

          <button
            onClick={onNavigateWorkspace}
            className="text-xs text-cyan-600 dark:text-cyan-400 hover:underline font-mono font-bold flex items-center gap-1 transition-colors"
          >
            Explorer View <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-3">
          {displayedScans.slice(0, 4).map((s: any, idx) => (
            <div
              key={s.id || idx}
              onClick={() => setSelectedScanDetail(selectedScanDetail?.id === (s.id || idx) ? null : { ...s, id: s.id || idx })}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#192338] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-cyan-500/40 transition-all cursor-pointer group card-3d"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-500/10 border border-cyan-300 dark:border-cyan-500/20 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shadow-sm group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white font-sans">
                      {activeProject?.name || 'College E-Commerce'}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/20">
                      {s.status || 'COMPLETED'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                    <span className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400">
                      <Cpu className="w-3 h-3" /> {s.providerUsed || s.provider || 'Gemini-1 Primary'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {s.durationMs ? `${(s.durationMs / 1000).toFixed(1)}s` : s.duration || '1.2s'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between w-full sm:w-auto gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-[#192338]">
                <div className="text-left sm:text-right">
                  <div className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">
                    {s.criticalCount ?? s.critical ?? 0} Critical • {s.highCount ?? s.high ?? 0} High
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Posture: <strong className="text-cyan-600 dark:text-cyan-400">{s.securityScore ?? s.score ?? activeProject?.securityScore ?? 100}/100</strong>
                  </div>
                </div>

                <div className="p-1.5 rounded-lg bg-slate-200 dark:bg-[#151f33] text-slate-600 dark:text-slate-300 group-hover:text-cyan-400 transition-colors">
                  <Eye className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Antigravity AI Engine Quick Scanner Card (1 col) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-xl flex flex-col justify-between card-3d transform-3d transition-all">
        <div>
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-[#162035]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              AI Threat Scanner HUD
            </h3>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 font-mono font-bold border border-cyan-300 dark:border-cyan-500/30">
              Router Ready
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4 font-mono">
            Execute AST invariant analysis, secret entropy filtering, and cross-file taint verification.
          </p>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#192338] space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-slate-500">Target:</span>
              <strong className="text-cyan-600 dark:text-cyan-400 truncate max-w-[140px]">{activeProject?.name || 'College E-Commerce'}</strong>
            </div>
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-slate-500">Threats:</span>
              <strong className="text-rose-600 dark:text-rose-400 font-bold">{vulnerabilities.length} active</strong>
            </div>
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-slate-500">Security Score:</span>
              <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{activeProject?.securityScore || 100}/100</strong>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-4">
          <button
            onClick={() => scanActiveProject()}
            disabled={scanProgress.isScanning || !activeProject}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono font-bold text-xs shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 group"
          >
            <Play className="w-3.5 h-3.5 fill-current group-hover:translate-x-0.5 transition-transform" />
            {scanProgress.isScanning ? 'Scanning Codebase...' : 'Execute Full Security Scan'}
          </button>

          {onNavigateProviders && (
            <button
              onClick={onNavigateProviders}
              className="w-full py-2 text-center text-xs font-mono text-slate-500 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
            >
              Configure AI Router & Rate Limits ➔
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
