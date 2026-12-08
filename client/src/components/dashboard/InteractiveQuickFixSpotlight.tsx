import React, { useState } from 'react';
import { Flame, Sparkles, ArrowRight, ShieldCheck, CheckCircle2, Lock, FileCode, Check, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import { SecurityAuditReportModal } from '../reports/SecurityAuditReportModal';

interface InteractiveQuickFixSpotlightProps {
  onNavigateWorkspace: () => void;
  onNavigateApprovals: () => void;
}

export const InteractiveQuickFixSpotlight: React.FC<InteractiveQuickFixSpotlightProps> = ({
  onNavigateWorkspace,
  onNavigateApprovals
}) => {
  const { vulnerabilities, inspectVulnerability, applyAIFix, activeProject } = useProject();
  const [isSynthesized, setIsSynthesized] = useState<boolean>(false);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);

  // Top Critical finding or fallback among open vulnerabilities
  const topCritical = vulnerabilities.find(v => v.severity === 'CRITICAL' && v.status !== 'FIXED') ||
    vulnerabilities.find(v => v.status !== 'FIXED');

  const handleApplyRealFix = async () => {
    if (!topCritical) return;
    setIsSynthesizing(true);
    try {
      const res = await applyAIFix(topCritical);
      if (res.success) {
        setIsSynthesized(true);
      }
    } catch (err) {
      console.error('Error applying fix from spotlight:', err);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleInspectTopFinding = () => {
    if (topCritical) {
      inspectVulnerability(topCritical);
      onNavigateWorkspace();
    }
  };

  if (!topCritical) {
    return (
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-cyan-500/10 border border-emerald-500/30 shadow-xl flex items-center justify-between gap-6 card-3d">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-500 shadow-lg shadow-emerald-500/20">
            <ShieldCheck className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white font-sans">
              All Guardrails Enforced & Active
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono mt-0.5">
              Zero pending vulnerabilities or approval actions. Codebase is in pristine security state.
            </p>
          </div>
        </div>

        <button
          onClick={onNavigateWorkspace}
          className="px-4 py-2 rounded-xl bg-white dark:bg-[#162035] text-slate-900 dark:text-white font-mono font-bold text-xs border border-slate-200 dark:border-[#233150] hover:border-cyan-500 flex items-center gap-1.5 transition-all hover:scale-[1.02]"
        >
          Inspect Codebase <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-3xl bg-gradient-to-br from-white via-rose-50/40 to-amber-50/20 dark:from-[#110e1c] dark:via-[#141224] dark:to-[#0a0d18] border border-rose-500/30 dark:border-rose-500/20 shadow-2xl card-3d transform-3d transition-all overflow-hidden relative">
      {/* Ambient background glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        {/* Left Side: Finding Overview */}
        <div className="space-y-3 max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-[11px] font-mono font-bold uppercase flex items-center gap-1.5 shadow-sm">
              <Flame className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
              #1 High Priority Remediation Spotlight
            </span>

            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#1a1c2e] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#282d47] text-[10px] font-mono font-bold flex items-center gap-1">
              <FileCode className="w-3 h-3 text-cyan-500" />
              {topCritical.file}:{topCritical.line}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-sans">
            {topCritical.title}
          </h3>

          <p className="text-xs text-slate-700 dark:text-slate-300 font-mono leading-relaxed bg-white/70 dark:bg-[#070913]/70 p-3 rounded-xl border border-slate-200/80 dark:border-[#1e2338]">
            <span className="text-rose-600 dark:text-rose-400 font-bold">Threat: </span>
            {topCritical.description || 'Direct user input concatenation inside SQL query allows bypass of authentication and full database takeover.'}
          </p>
        </div>

        {/* Right Side: Interactive AI Fix Synthesizer Preview */}
        <div className="w-full lg:w-auto shrink-0 flex flex-col gap-3 font-mono">
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#070913] border border-slate-200 dark:border-[#1c2237] shadow-lg text-xs space-y-2 min-w-[280px]">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pb-1.5 border-b border-slate-100 dark:border-[#141a2c]">
              <span className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                AI Fix Synthesis Preview
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {isSynthesized ? '✨ Fix Synthesized' : 'Ready'}
              </span>
            </div>

            {/* Code Diff preview */}
            <div className="text-[11px] space-y-1 bg-slate-900 text-slate-200 p-2.5 rounded-xl overflow-x-auto border border-slate-800">
              <div className="text-rose-400 flex items-center gap-1.5">
                <span className="font-bold">-</span> db.query(`SELECT * FROM users WHERE email='${'${email}'}'`)
              </div>
              <div className="text-emerald-400 flex items-center gap-1.5 font-bold">
                <span>+</span> db.query('SELECT * FROM users WHERE email = ?', [email])
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex items-center gap-2">
            {!isSynthesized ? (
              <button
                onClick={handleApplyRealFix}
                disabled={isSynthesizing}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-mono font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isSynthesizing ? 'animate-spin' : ''}`} />
                {isSynthesizing ? 'Synthesizing & Applying AI Fix...' : '⚡ Fix with AI Now'}
              </button>
            ) : (
              <>
                <button
                  onClick={handleInspectTopFinding}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white font-mono font-bold text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-1.5 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  ✓ Applied
                </button>

                <button
                  onClick={() => setShowReportModal(true)}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-mono font-black text-xs shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-1.5 transition-all hover:scale-[1.02] cursor-pointer"
                  title="Download Before vs After PDF Security Report"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-950" />
                  <span>PDF Report</span>
                </button>
              </>
            )}

            <button
              onClick={handleInspectTopFinding}
              className="py-2.5 px-3 rounded-xl bg-white dark:bg-[#162035] hover:bg-slate-100 dark:hover:bg-[#1f2d4a] text-slate-700 dark:text-slate-300 font-mono font-bold text-xs border border-slate-300 dark:border-[#2b3b5c] transition-all hover:scale-[1.02]"
              title="Inspect line in Monaco Editor"
            >
              <FileCode className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Security Audit Report Modal */}
      <SecurityAuditReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        project={activeProject}
        vulnerabilities={vulnerabilities}
        targetVuln={topCritical}
      />
    </div>
  );
};
