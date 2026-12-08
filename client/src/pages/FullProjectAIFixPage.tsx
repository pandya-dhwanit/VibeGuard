import React, { useState, useMemo } from 'react';
import {
  Wand2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  FileCode,
  ArrowRight,
  RefreshCw,
  Search,
  Download,
  ChevronDown,
  ChevronUp,
  FileText,
  Zap,
  Check,
  Eye,
  SlidersHorizontal,
  Package
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { SeverityBadge } from '../components/common/SeverityBadge';
import { Vulnerability, AIFix } from '../types';
import { generateAIFix } from '../lib/clientFixService';
import { SecurityAuditReportModal } from '../components/reports/SecurityAuditReportModal';
import { DiffViewer } from '../components/fixes/DiffViewer';
import { downloadCodebaseAsZip } from '../lib/exportCodebase';
import confetti from 'canvas-confetti';

interface FullProjectAIFixPageProps {
  setCurrentTab: (tab: string) => void;
}

export const FullProjectAIFixPage: React.FC<FullProjectAIFixPageProps> = ({ setCurrentTab }) => {
  const {
    activeProject,
    activeFiles,
    vulnerabilities,
    applyAIFix,
    selectedModel,
    activeModelConfig
  } = useProject();

  const [synthesizing, setSynthesizing] = useState<boolean>(false);
  const [applyingAll, setApplyingAll] = useState<boolean>(false);
  const [appliedCount, setAppliedCount] = useState<number>(0);
  const [batchFixes, setBatchFixes] = useState<Record<string, AIFix>>({});
  const [expandedVulnId, setExpandedVulnId] = useState<string | null>(null);
  const [expandAll, setExpandAll] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [isExportingZip, setIsExportingZip] = useState<boolean>(false);
  const [downloadSuccessMsg, setDownloadSuccessMsg] = useState<string | null>(null);
  
  // Search and filter state for simple, easy navigation
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterTab, setFilterTab] = useState<'ALL' | 'OPEN' | 'FIXED'>('ALL');

  const openVulns = vulnerabilities.filter((v) => v.status !== 'FIXED');
  const fixedVulns = vulnerabilities.filter((v) => v.status === 'FIXED');
  const allFixed = openVulns.length === 0 && vulnerabilities.length > 0;

  const scoreBefore = activeProject?.securityScore || 100;

  // Filtered vulnerabilities based on search and tab
  const filteredVulns = useMemo(() => {
    return vulnerabilities.filter((v) => {
      // Tab filter
      if (filterTab === 'OPEN' && v.status === 'FIXED') return false;
      if (filterTab === 'FIXED' && v.status !== 'FIXED') return false;

      // Search query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        v.title.toLowerCase().includes(q) ||
        v.file.toLowerCase().includes(q) ||
        v.type.toLowerCase().includes(q) ||
        v.severity.toLowerCase().includes(q)
      );
    });
  }, [vulnerabilities, filterTab, searchQuery]);

  // 1-Click Fix All: Automatically synthesizes and applies fixes across all files
  const handleFixAllWithAI = async () => {
    if (openVulns.length === 0) return;
    setApplyingAll(true);
    let count = 0;

    try {
      for (const vuln of openVulns) {
        const fix = batchFixes[vuln.id] || (await generateAIFix(vuln, activeFiles, selectedModel));
        const res = await applyAIFix(vuln, fix);
        if (res.success) {
          count++;
          setAppliedCount(count);
        }
      }

      // Confetti burst on completion
      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 }
        });
      } catch (e) {}
    } catch (err) {
      console.error('[FullProjectAIFix] Error fixing all with AI:', err);
    } finally {
      setApplyingAll(false);
    }
  };

  // Download entire codebase as a ZIP archive containing all applied fixes
  const handleDownloadZip = async () => {
    if (!activeFiles || activeFiles.length === 0) {
      alert('No files available in this project to download.');
      return;
    }

    setIsExportingZip(true);
    setDownloadSuccessMsg(null);
    try {
      const res = await downloadCodebaseAsZip(
        activeProject?.name || 'project',
        activeFiles,
        {
          vulnerabilities,
          securityScore: activeProject?.securityScore,
          suffix: allFixed ? 'fully-fixed-codebase' : 'remediated-codebase'
        }
      );

      setDownloadSuccessMsg(`✅ Successfully downloaded ${res.fileName} (${res.fileCount} files)!`);
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {}

      setTimeout(() => {
        setDownloadSuccessMsg(null);
      }, 6000);
    } catch (err: any) {
      console.error('[Download Codebase] Error:', err);
      alert(err.message || 'Failed to generate ZIP archive.');
    } finally {
      setIsExportingZip(false);
    }
  };

  const getLanguageFromPath = (path: string): string => {
    if (!path) return 'javascript';
    const lower = path.toLowerCase();
    if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
    if (lower.endsWith('.js') || lower.endsWith('.jsx')) return 'javascript';
    if (lower.endsWith('.json')) return 'json';
    if (lower.endsWith('.py')) return 'python';
    if (lower.endsWith('.html')) return 'html';
    if (lower.endsWith('.sql')) return 'sql';
    return 'javascript';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16 animate-in fade-in duration-200">
      
      {/* Download Success Notification Toast */}
      {downloadSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 font-mono text-xs flex items-center justify-between shadow-xl animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{downloadSuccessMsg}</span>
          </div>
          <button
            onClick={() => setDownloadSuccessMsg(null)}
            className="text-emerald-400/70 hover:text-emerald-300 text-xs px-2 py-0.5 rounded cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. SIMPLE, ELEGANT HERO BANNER                           */}
      {/* ======================================================== */}
      {allFixed ? (
        // Celebratory Clean Card when 100% Fixed
        <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-[#0d1f1c] to-cyan-950/40 border border-emerald-500/40 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-lg shrink-0">
              <ShieldCheck className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ALL VULNERABILITIES REMEDIATED
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {activeProject?.name}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight">
                Repository 100% Protected & Hardened
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 font-sans mt-0.5">
                All {fixedVulns.length} security flaws have been fixed and verified with AST defenses.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 w-full md:w-auto flex-wrap">
            <button
              onClick={handleDownloadZip}
              disabled={isExportingZip || activeFiles.length === 0}
              className="w-full md:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-mono font-black text-xs shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-50"
              title="Download full project codebase with all applied AI fixes"
            >
              <Download className="w-4 h-4 text-slate-950" />
              <span>{isExportingZip ? 'Packaging ZIP...' : '📦 Download Fixed Codebase (.zip)'}</span>
            </button>

            <button
              onClick={() => setShowReportModal(true)}
              className="w-full md:w-auto px-4 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 font-mono font-semibold text-xs border border-slate-700 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>Download Audit PDF</span>
            </button>
          </div>
        </div>
      ) : (
        // Action Card when Flaws Require Remediation
        <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-purple-950/40 via-[#131b2e] to-cyan-950/40 border border-purple-500/40 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">
                AUTONOMOUS REMEDIATION
              </span>
              <span className="text-xs font-mono text-cyan-400">
                via {activeModelConfig?.name || 'Gemini 3.8 Flash'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight">
              Fix with AI (Full Repository Batch Fix)
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-sans">
              Found <strong className="text-rose-400">{openVulns.length} open vulnerabilities</strong> across {activeFiles.length} files. 1-click will fix all of them with AST-verified defenses.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 w-full md:w-auto flex-wrap">
            <button
              onClick={handleFixAllWithAI}
              disabled={applyingAll || openVulns.length === 0}
              className="w-full md:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-mono font-bold text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              <span>{applyingAll ? `Fixing (${appliedCount}/${openVulns.length})...` : '⚡ 1-Click Fix All with AI'}</span>
            </button>

            {/* Quick Export Codebase (.zip) Button */}
            <button
              onClick={handleDownloadZip}
              disabled={isExportingZip || activeFiles.length === 0}
              className="px-4 py-3 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-300 font-mono font-bold text-xs border border-cyan-500/40 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              title="Download all project files including any applied fixes as a ZIP"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>{isExportingZip ? 'Packaging...' : '📦 Export Codebase (.zip)'}</span>
            </button>

            <button
              onClick={() => setShowReportModal(true)}
              className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono font-semibold text-xs border border-slate-700 flex items-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>Preview Report</span>
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. SIMPLE FILTER & SEARCH TOOLBAR                        */}
      {/* ======================================================== */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0d1424] p-3 rounded-xl border border-slate-800 text-xs font-mono">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => setFilterTab('ALL')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
              filterTab === 'ALL'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Findings ({vulnerabilities.length})
          </button>
          <button
            onClick={() => setFilterTab('OPEN')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
              filterTab === 'OPEN'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Needs Fix ({openVulns.length})
          </button>
          <button
            onClick={() => setFilterTab('FIXED')}
            className={`px-3 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
              filterTab === 'FIXED'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Remediated ({fixedVulns.length})
          </button>
        </div>

        {/* Search Bar & Expand/Collapse Toggle */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by file or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#121c32] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            onClick={() => setExpandAll(!expandAll)}
            className="px-3 py-1.5 rounded-lg bg-[#121c32] hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer shrink-0"
            title={expandAll ? 'Collapse All Diffs' : 'Expand All Diffs'}
          >
            {expandAll ? 'Collapse Diffs' : 'Expand All Diffs'}
          </button>

          <button
            onClick={handleDownloadZip}
            disabled={isExportingZip || activeFiles.length === 0}
            className="px-3 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900/80 text-cyan-300 border border-cyan-500/40 transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 font-bold disabled:opacity-50"
            title="Download all project files with latest AI fixes as a ZIP"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isExportingZip ? 'Packaging...' : 'Download ZIP'}</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. STREAMLINED FINDINGS LIST                             */}
      {/* ======================================================== */}
      <div className="space-y-3">
        {filteredVulns.length === 0 ? (
          <div className="p-8 text-center text-slate-400 font-mono bg-[#0c1222] rounded-xl border border-slate-800">
            No findings match your current search or filter.
          </div>
        ) : (
          filteredVulns.map((vuln, index) => {
            const isFixed = vuln.status === 'FIXED';
            const fix = batchFixes[vuln.id] || vuln.appliedFix;
            const isExpanded = expandAll || expandedVulnId === vuln.id;

            return (
              <div
                key={vuln.id || index}
                className={`rounded-xl border transition-all ${
                  isFixed
                    ? 'bg-[#0b1622] border-emerald-500/30'
                    : 'bg-[#0d1424] border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Header Row */}
                <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-300 font-mono font-bold text-xs flex items-center justify-center border border-cyan-500/30">
                      #{index + 1}
                    </span>
                    <SeverityBadge severity={vuln.severity} size="sm" />
                    <div>
                      <h3 className="text-sm font-bold text-white font-mono">
                        {vuln.title}
                      </h3>
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-400 mt-0.5">
                        <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-cyan-400 font-semibold">{vuln.file}:{vuln.line}</span>
                        <span>•</span>
                        <span className="text-slate-400">{vuln.type}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 font-mono text-xs w-full sm:w-auto justify-end">
                    {isFixed ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Fixed & Verified
                      </span>
                    ) : (
                      <button
                        onClick={async () => {
                          const singleFix = fix || (await generateAIFix(vuln, activeFiles, selectedModel));
                          await applyAIFix(vuln, singleFix);
                        }}
                        className="px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                      >
                        <Zap className="w-3 h-3" />
                        Fix Now
                      </button>
                    )}

                    <button
                      onClick={() => setExpandedVulnId(isExpanded ? null : vuln.id)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      <span>{isExpanded ? 'Hide' : 'View Diff'}</span>
                    </button>
                  </div>
                </div>

                {/* Expandable Side-by-Side Diff Section */}
                {isExpanded && (
                  <div className="p-4 pt-0 space-y-3 border-t border-slate-800/80 animate-in fade-in duration-150">
                    <div className="text-xs font-mono text-slate-400 flex items-center justify-between mt-3">
                      <span className="font-semibold text-slate-300">
                        Side-by-Side Code Diff (Before vs After AI Patch):
                      </span>
                      <span className="text-[11px] text-cyan-400">
                        File: {vuln.file}
                      </span>
                    </div>

                    <DiffViewer
                      originalCode={fix?.originalCode || vuln.codeSnippet || '// Vulnerable code'}
                      modifiedCode={fix?.proposedCode || '// Secure code fix'}
                      language={getLanguageFromPath(vuln.file)}
                      height="200px"
                    />

                    {/* Explanations */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-sans">
                      <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-500/30">
                        <span className="text-[10px] font-mono font-bold uppercase text-rose-400 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Root Cause:
                        </span>
                        <p className="text-rose-200/90 text-xs mt-0.5">
                          {vuln.why || vuln.description}
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30">
                        <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" /> AI Remediation & Hardening:
                        </span>
                        <p className="text-emerald-200/90 text-xs mt-0.5">
                          {fix?.whyThisFix || vuln.recommendation}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ======================================================== */}
      {/* 4. MODAL INSTANCE (Full Multi-Page Light PDF)            */}
      {/* ======================================================== */}
      <SecurityAuditReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        project={activeProject}
        vulnerabilities={vulnerabilities}
        projectFiles={activeFiles}
        initialMode="FULL_CODE"
        initialTheme="LIGHT"
      />
    </div>
  );
};
