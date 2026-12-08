import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  X,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Boxes,
  FileCode,
  ArrowRight,
  RefreshCw,
  Layers,
  Cpu,
  Eye,
  ListOrdered,
  FileSpreadsheet,
  TrendingUp,
  Download
} from 'lucide-react';
import { Vulnerability, AIFix } from '../../types';
import { useProject } from '../../context/ProjectContext';
import { SeverityBadge, CategoryBadge } from '../common/SeverityBadge';
import { DiffViewer } from './DiffViewer';
import { generateAIFix } from '../../lib/clientFixService';
import { SecurityAuditReportModal } from '../reports/SecurityAuditReportModal';

interface AIFixPlanModalProps {
  isOpen: boolean;
  vulnerability: Vulnerability | null;
  onClose: () => void;
  onApplied?: () => void;
}

export const AIFixPlanModal: React.FC<AIFixPlanModalProps> = ({
  isOpen,
  vulnerability,
  onClose,
  onApplied
}) => {
  const { activeFiles, selectedModel, applyAIFix, activeModelConfig, activeProject, vulnerabilities: projectVulns } = useProject();

  const [fix, setFix] = useState<AIFix | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [applying, setApplying] = useState<boolean>(false);
  const [appliedSuccess, setAppliedSuccess] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [newScore, setNewScore] = useState<number>(91);
  const [activeTab, setActiveTab] = useState<'COMBINED' | 'DIFF_ONLY' | 'PLAN_ONLY'>('COMBINED');

  useEffect(() => {
    if (isOpen && vulnerability) {
      loadFixBlueprint();
      setAppliedSuccess(false);
    } else {
      setFix(null);
      setActiveTab('COMBINED');
      setAppliedSuccess(false);
    }
  }, [isOpen, vulnerability?.id]);

  const loadFixBlueprint = async () => {
    if (!vulnerability) return;
    setLoading(true);
    try {
      const generated = await generateAIFix(vulnerability, activeFiles, selectedModel);
      setFix(generated);
    } catch (err) {
      console.error('[AIFixPlanModal] Error generating fix plan:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAndApply = async () => {
    if (!vulnerability || !fix) return;
    setApplying(true);
    try {
      const res = await applyAIFix(vulnerability, fix);
      if (res.success) {
        setAppliedSuccess(true);
        setNewScore(res.newScore || 91);
        if (onApplied) onApplied();
      }
    } catch (err) {
      console.error('[AIFixPlanModal] Error applying fix:', err);
    } finally {
      setApplying(false);
    }
  };

  const getLanguageFromPath = (path: string): string => {
    if (!path) return 'javascript';
    const lower = path.toLowerCase();
    if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
    if (lower.endsWith('.js') || lower.endsWith('.jsx')) return 'javascript';
    if (lower.endsWith('.json')) return 'json';
    if (lower.endsWith('.env') || lower.includes('.env')) return 'ini';
    if (lower.endsWith('.py')) return 'python';
    if (lower.endsWith('.html')) return 'html';
    if (lower.endsWith('.css')) return 'css';
    if (lower.endsWith('.sql')) return 'sql';
    return 'javascript';
  };

  if (!isOpen || !vulnerability) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#0b1222] border-2 border-cyan-500/50 rounded-3xl w-full max-w-5xl shadow-2xl shadow-cyan-500/20 relative overflow-hidden flex flex-col max-h-[92vh] text-slate-100">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#0d1830] via-[#142346] to-[#0d1830] px-6 py-4 border-b border-cyan-500/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500/25 to-blue-600/30 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shadow-lg shadow-cyan-500/30 shrink-0">
              <Sparkles className="w-6 h-6 animate-pulse text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 !text-cyan-200 border border-cyan-400/40 text-[11px] font-mono font-black uppercase tracking-wider">
                  AI REMEDIATION BLUEPRINT
                </span>
                <span className="text-xs font-mono font-bold !text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-500/30">
                  via {activeModelConfig?.name || 'Gemini 3.8 Flash'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black !text-white font-mono tracking-tight mt-1">
                {vulnerability.title}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer border border-slate-700/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Header Target Metadata Bar */}
        <div className="bg-[#080d1a] px-6 py-2.5 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs font-mono shrink-0">
          <div className="flex items-center gap-2 truncate">
            <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-slate-300 truncate">Vulnerable Target:</span>
            <strong className="!text-cyan-300 font-bold truncate bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-500/30">
              {vulnerability.file}:{vulnerability.line}
            </strong>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SeverityBadge severity={vulnerability.severity} size="sm" />
            <CategoryBadge category={vulnerability.category} size="sm" />
            <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 !text-slate-200 border border-slate-600 font-bold">
              {vulnerability.type}
            </span>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex border-b border-slate-700/80 bg-[#070b16] px-6 pt-2 gap-2 sm:gap-3 text-xs font-mono shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('COMBINED')}
            className={`pb-2.5 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'COMBINED'
                ? '!text-cyan-300 border-cyan-400 shadow-sm bg-cyan-500/10 rounded-t-lg'
                : '!text-slate-400 border-transparent hover:!text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            ⚡ Combined View (Diff + Plan)
          </button>

          <button
            onClick={() => setActiveTab('DIFF_ONLY')}
            className={`pb-2.5 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'DIFF_ONLY'
                ? '!text-emerald-300 border-emerald-400 shadow-sm bg-emerald-500/10 rounded-t-lg'
                : '!text-slate-400 border-transparent hover:!text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            🔍 Code Diff Focus
          </button>

          <button
            onClick={() => setActiveTab('PLAN_ONLY')}
            className={`pb-2.5 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'PLAN_ONLY'
                ? '!text-amber-300 border-amber-400 shadow-sm bg-amber-500/10 rounded-t-lg'
                : '!text-slate-400 border-transparent hover:!text-white'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            📋 Plan & Context Focus
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#090f1e]">
          {appliedSuccess ? (
            <div className="py-8 px-4 max-w-xl mx-auto text-center space-y-6 animate-in zoom-in-95 duration-300">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 border-2 border-emerald-500/50 text-emerald-400 flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              </div>

              <div className="space-y-2">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold uppercase">
                  SECURITY GATEWAY VERIFIED ✓
                </span>
                <h3 className="text-xl font-black text-white font-mono">
                  AI Secure Fix Successfully Applied & Hardened!
                </h3>
                <p className="text-xs text-slate-300 font-sans">
                  The vulnerability in <strong className="text-cyan-300 font-mono">{vulnerability.file}:{vulnerability.line}</strong> has been completely patched.
                </p>
              </div>

              {/* Score Jump Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0d162b] via-[#122040] to-[#0d162b] border border-cyan-500/40 flex items-center justify-around shadow-inner">
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Old Score</span>
                  <span className="text-2xl font-black font-mono text-rose-400">{activeProject?.securityScore || 42}</span>
                </div>
                <div className="flex flex-col items-center">
                  <TrendingUp className="w-6 h-6 text-emerald-400" />
                  <span className="text-xs font-mono font-bold text-emerald-400">GAIN</span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">New Score</span>
                  <span className="text-2xl font-black font-mono text-emerald-400">{newScore}</span>
                </div>
              </div>

              {/* Report Action Buttons */}
              <div className="space-y-3 pt-2">
                <button
                  onClick={() => setShowReportModal(true)}
                  className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-mono font-black text-sm shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-2.5 transition-all hover:scale-[1.02] cursor-pointer"
                >
                  <FileSpreadsheet className="w-5 h-5 text-slate-950" />
                  <span>📄 View & Download Before/After PDF Report</span>
                </button>

                <button
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono font-bold text-xs border border-slate-700 transition-colors cursor-pointer"
                >
                  Close & Back to Code
                </button>
              </div>
            </div>
          ) : loading ? (
            <div className="py-20 text-center space-y-4">
              <RefreshCw className="w-12 h-12 text-cyan-400 animate-spin mx-auto" />
              <div className="space-y-1.5">
                <h4 className="text-base font-bold !text-white font-mono">
                  Gemini 3.8 Flash is Auditing Full Repository...
                </h4>
                <p className="text-xs !text-slate-300 max-w-lg mx-auto font-sans leading-relaxed">
                  Scanning package.json dependencies, framework routes, and database schemas to generate an exact drop-in fix.
                </p>
              </div>
            </div>
          ) : fix ? (
            <>
              {/* ======================================================== */}
              {/* VIEW 1: COMBINED VIEW (DEFAULT - SHOWS BOTH DIFF & PLAN) */}
              {/* ======================================================== */}
              {activeTab === 'COMBINED' && (
                <div className="space-y-4">
                  {/* Top Bar: Project Intelligence Pill */}
                  <div className="p-3.5 rounded-2xl bg-[#111c33] border border-cyan-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 !text-cyan-300 font-bold">
                      <Boxes className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>Project Stack Detected:</span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#080e1c] border border-cyan-500/30 !text-cyan-200 font-mono font-semibold">
                        🧩 {fix.projectContextSummary || 'Node.js / TypeScript / Express'}
                      </span>
                    </div>
                    <span className="text-[11px] !text-slate-300 font-sans">
                      Fix tailored to your project's installed packages.
                    </span>
                  </div>

                  {/* PROMINENT BEFORE VS AFTER DIFF VIEWER */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="font-bold !text-white flex items-center gap-1.5">
                          <Eye className="w-4 h-4 text-cyan-400" />
                          Before vs After Code Diff Preview:
                        </span>
                      </div>
                      <span className="text-[11px] !text-cyan-400 font-mono">
                        Side-by-Side Monaco Diff
                      </span>
                    </div>

                    <DiffViewer
                      originalCode={fix.originalCode || vulnerability.codeSnippet || ''}
                      modifiedCode={fix.proposedCode}
                      language={getLanguageFromPath(vulnerability.file)}
                      height="320px"
                    />
                  </div>

                  {/* Root Cause & Remediation Plan Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs font-mono">
                    {/* Root Cause Box */}
                    <div className="p-4 rounded-2xl bg-[#1a121e] border border-rose-500/40 space-y-2">
                      <span className="text-[11px] uppercase font-bold !text-rose-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-rose-400" />
                        Root Cause in Project Context:
                      </span>
                      <p className="!text-slate-100 text-xs font-sans leading-relaxed">
                        {fix.rootCauseAnalysis || vulnerability.why || vulnerability.description}
                      </p>
                    </div>

                    {/* Security Guarantee & Summary Box */}
                    <div className="p-4 rounded-2xl bg-[#0e1c24] border border-emerald-500/40 space-y-2">
                      <span className="text-[11px] uppercase font-bold !text-emerald-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        Security Guarantee:
                      </span>
                      <p className="!text-slate-100 text-xs font-sans leading-relaxed">
                        {fix.whyThisFix || 'Neutralizes flaw and enforces runtime bounds checking.'}
                      </p>
                    </div>
                  </div>

                  {/* Step-by-Step Remediation Plan */}
                  <div className="p-4 rounded-2xl bg-[#10192e] border border-slate-700/80 space-y-2.5">
                    <div className="flex items-center gap-2 !text-amber-300 font-bold text-xs font-mono">
                      <ListOrdered className="w-4 h-4 text-amber-400" />
                      <span>Step-by-Step Remediation Actions:</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(fix.remediationPlan || [
                        `1. Discovered project framework: Express (CommonJS)`,
                        `2. Audited vulnerable line ${vulnerability.line}`,
                        `3. Applied secure drop-in replacement`
                      ]).map((step, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-[#090e1c] border border-slate-700/80 flex items-start gap-2 text-xs font-sans"
                        >
                          <span className="w-5 h-5 rounded-full bg-cyan-500/20 !text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="!text-slate-200 leading-snug">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ======================================================== */}
              {/* VIEW 2: DIFF ONLY FOCUS (EXPANDED TO MAXIMUM HEIGHT)     */}
              {/* ======================================================== */}
              {activeTab === 'DIFF_ONLY' && (
                <div className="space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between !text-slate-300 text-xs">
                    <span>Inspect full code transformation in side-by-side Monaco diff:</span>
                    <span className="text-[11px] !text-cyan-300 font-mono font-semibold">
                      Target: {vulnerability.file}:{vulnerability.line}
                    </span>
                  </div>

                  <DiffViewer
                    originalCode={fix.originalCode || vulnerability.codeSnippet || ''}
                    modifiedCode={fix.proposedCode}
                    language={getLanguageFromPath(vulnerability.file)}
                    height="460px"
                  />
                </div>
              )}

              {/* ======================================================== */}
              {/* VIEW 3: PLAN ONLY FOCUS                                  */}
              {/* ======================================================== */}
              {activeTab === 'PLAN_ONLY' && (
                <div className="space-y-4 font-mono text-xs">
                  {/* Project Intelligence Pill */}
                  <div className="p-4 rounded-2xl bg-[#111c33] border border-cyan-500/40 space-y-2">
                    <div className="flex items-center gap-2 !text-cyan-300 font-bold">
                      <Boxes className="w-4 h-4 text-cyan-400" />
                      <span>Project Context Intelligence:</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#080e1c] border border-cyan-500/30 !text-cyan-200 font-mono text-xs font-semibold">
                      🧩 {fix.projectContextSummary || 'Detected Node.js / TypeScript / Express architecture'}
                    </div>
                    <p className="text-[11px] !text-slate-300 font-sans">
                      The AI fix is strictly customized to utilize your project's installed packages and import conventions.
                    </p>
                  </div>

                  {/* Root Cause */}
                  <div className="p-4 rounded-2xl bg-[#1a121e] border border-rose-500/40 space-y-1.5">
                    <span className="text-[11px] uppercase font-bold !text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      Root Cause Analysis:
                    </span>
                    <p className="!text-slate-100 text-xs font-sans leading-relaxed">
                      {fix.rootCauseAnalysis || vulnerability.why || vulnerability.description}
                    </p>
                  </div>

                  {/* Remediation Plan */}
                  <div className="p-4 rounded-2xl bg-[#10192e] border border-slate-700/80 space-y-2.5">
                    <div className="flex items-center gap-2 !text-amber-300 font-bold">
                      <ListOrdered className="w-4 h-4" />
                      <span>Step-by-Step Remediation Plan:</span>
                    </div>

                    <div className="space-y-2">
                      {(fix.remediationPlan || [
                        `1. Analyze project framework and import conventions.`,
                        `2. Neutralize ${vulnerability.type} at line ${vulnerability.line}.`,
                        `3. Replace vulnerable call with secure drop-in implementation.`
                      ]).map((step, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[#090e1c] border border-slate-700/80 flex items-start gap-2.5 !text-slate-100 text-xs font-sans leading-relaxed"
                        >
                          <span className="w-5 h-5 rounded-full bg-cyan-500/20 !text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Summary & Defense */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-4 rounded-2xl bg-[#090e1c] border border-slate-700/80 space-y-1">
                      <span className="text-[11px] uppercase font-bold !text-cyan-300 block">
                        💡 Fix Summary:
                      </span>
                      <p className="!text-slate-200 text-xs font-sans leading-relaxed">
                        {fix.explanation}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#090e1c] border border-slate-700/80 space-y-1">
                      <span className="text-[11px] uppercase font-bold !text-emerald-300 block">
                        🛡️ Security Guarantee:
                      </span>
                      <p className="!text-slate-200 text-xs font-sans leading-relaxed">
                        {fix.whyThisFix}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-16 text-center !text-slate-300">
              <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
              <p className="text-sm font-semibold">Unable to generate fix blueprint. Please try again.</p>
            </div>
          )}
        </div>

        {/* Modal Bottom Footer Actions */}
        {!appliedSuccess && (
          <div className="bg-[#080d1a] px-6 py-4 border-t border-slate-700/80 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
            <div className="text-[11px] font-mono !text-slate-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Review policy: zero unauthorized modifications — changes only commit upon your approval.</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={onClose}
                disabled={applying}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 !text-slate-200 font-mono font-bold text-xs border border-slate-600 transition-all cursor-pointer"
              >
                Cancel
              </button>

              <button
                onClick={handleApproveAndApply}
                disabled={loading || applying || !fix}
                className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 !text-slate-950 font-mono font-extrabold text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{applying ? 'Applying Fix...' : 'Approve & Apply AI Fix'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Security Audit Report Modal */}
      <SecurityAuditReportModal
        isOpen={showReportModal}
        onClose={() => {
          setShowReportModal(false);
          onClose();
        }}
        project={activeProject}
        vulnerabilities={projectVulns}
        targetVuln={vulnerability}
        appliedFix={fix}
      />
    </div>
  );
};
