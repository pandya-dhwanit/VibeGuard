import React, { useState } from 'react';
import {
  Flame,
  Filter,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  FileCode,
  ShieldCheck,
  Eye,
  Info,
  FolderGit2,
  Search,
  Download,
  ChevronDown,
  ChevronUp,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Zap,
  FileSpreadsheet
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { SeverityBadge, CategoryBadge } from '../components/common/SeverityBadge';
import { Vulnerability, Severity } from '../types';
import { generateVulnerabilityAIPrompt } from '../lib/aiPromptGeneratorService';
import { extractCodebaseContext } from '../lib/codebaseContextExtractor';
import { AIPromptModal } from '../components/scanner/AIPromptModal';
import { AIFixPlanModal } from '../components/fixes/AIFixPlanModal';
import { SecurityAuditReportModal } from '../components/reports/SecurityAuditReportModal';

interface FindingsPageProps {
  setCurrentTab: (tab: string) => void;
}

export const FindingsPage: React.FC<FindingsPageProps> = ({ setCurrentTab }) => {
  const {
    vulnerabilities,
    activeProject,
    activeFiles,
    setSelectedVuln,
    inspectVulnerability,
    scanActiveProject,
    scanProgress,
    applyAIFix
  } = useProject();

  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedVulnId, setExpandedVulnId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [promptModalVuln, setPromptModalVuln] = useState<Vulnerability | null>(null);
  const [planModalVuln, setPlanModalVuln] = useState<Vulnerability | null>(null);
  const [fixingVulnId, setFixingVulnId] = useState<string | null>(null);
  const [fixedVulnIds, setFixedVulnIds] = useState<Set<string>>(new Set());
  const [reportModalVuln, setReportModalVuln] = useState<Vulnerability | null>(null);
  const [showFullReportModal, setShowFullReportModal] = useState<boolean>(false);

  const handleCopyAIPrompt = (v: Vulnerability) => {
    const projectContext = extractCodebaseContext(activeFiles || []);
    const res = generateVulnerabilityAIPrompt(v, projectContext, 'FIX', 'CURSOR_COPILOT');
    navigator.clipboard.writeText(res.fullPrompt);
    setCopiedPromptId(v.id);
    setTimeout(() => setCopiedPromptId(null), 2500);
  };

  const getPromptPreview = (v: Vulnerability) => {
    const projectContext = extractCodebaseContext(activeFiles || []);
    return generateVulnerabilityAIPrompt(v, projectContext, 'FIX', 'CURSOR_COPILOT').fullPrompt;
  };

  const openVulns = vulnerabilities.filter(v => v.status !== 'FIXED');
  const fixedVulns = vulnerabilities.filter(v => v.status === 'FIXED');
  const criticalCount = openVulns.filter(v => v.severity === 'CRITICAL').length;
  const highCount = openVulns.filter(v => v.severity === 'HIGH').length;
  const mediumCount = openVulns.filter(v => v.severity === 'MEDIUM').length;
  const lowCount = openVulns.filter(v => v.severity === 'LOW').length;
  const fixedCount = fixedVulns.length;

  // Category counts
  const securityCount = openVulns.filter(v => (v.category || 'SECURITY') === 'SECURITY').length;
  const syntaxCount = openVulns.filter(v => v.category === 'SYNTAX_COMPILE').length;
  const runtimeCount = openVulns.filter(v => v.category === 'RUNTIME_CRASH').length;
  const logicCount = openVulns.filter(v => v.category === 'LOGIC_BUG').length;
  const perfCount = openVulns.filter(v => v.category === 'PERFORMANCE').length;
  const qualityCount = openVulns.filter(v => v.category === 'CODE_QUALITY').length;

  const filtered = vulnerabilities.filter((v) => {
    if (categoryFilter !== 'ALL') {
      const itemCat = v.category || 'SECURITY';
      if (itemCat !== categoryFilter) return false;
    }
    if (severityFilter === 'OPEN' && v.status === 'FIXED') return false;
    if (severityFilter === 'FIXED' && v.status !== 'FIXED') return false;
    if (severityFilter !== 'ALL' && severityFilter !== 'OPEN' && severityFilter !== 'FIXED' && v.severity !== severityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.file.toLowerCase().includes(q) ||
        v.type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCopySnippet = (snippet: string, id: string) => {
    navigator.clipboard.writeText(snippet);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(vulnerabilities, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `vibeguard-findings-${activeProject?.name || 'report'}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-400 text-xs font-mono font-bold border border-cyan-300 dark:border-cyan-500/20">
              SECURITY AUDIT
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-400 font-mono font-semibold">
              DIAGNOSTICS & REMEDIATION
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight flex items-center gap-2">
            <Flame className="w-6 h-6 text-rose-600 dark:text-rose-400" />
            Vulnerability Findings ({vulnerabilities.length})
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium font-mono flex items-center gap-2 flex-wrap">
            <span>Target: <strong className="text-cyan-600 dark:text-cyan-400 font-bold">{activeProject?.name || 'No Project'}</strong></span>
            <span>•</span>
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20">
              Score: {activeProject?.securityScore || 100}/100
            </span>
            <span>•</span>
            <span>{criticalCount} Critical • {highCount} High • {fixedCount} Fixed</span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFullReportModal(true)}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500/20 via-teal-500/20 to-emerald-500/20 hover:from-cyan-500/30 hover:to-emerald-500/30 text-cyan-700 dark:text-cyan-300 text-xs font-mono font-bold border border-cyan-400/40 flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] cursor-pointer"
            title="Download Before vs After PDF Security Audit Report"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-500" />
            <span>📄 Before/After PDF Report</span>
          </button>

          <button
            onClick={handleExportJSON}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#151f33] text-slate-700 dark:text-slate-300 hover:text-cyan-400 text-xs font-mono font-bold border border-slate-200 dark:border-[#212f4c] flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02]"
            title="Export Findings to JSON"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>

          <button
            onClick={() => scanActiveProject()}
            disabled={scanProgress.isScanning || !activeProject}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono font-bold text-xs shadow-lg shadow-cyan-500/25 flex items-center gap-1.5 transition-all hover:scale-[1.02]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {scanProgress.isScanning ? 'Scanning...' : 'Re-Scan Codebase'}
          </button>
        </div>
      </div>

      {/* Category Filter Pills (All Types of Errors) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'ALL', label: 'All Categories', count: vulnerabilities.length, icon: '🔥' },
          { key: 'SECURITY', label: 'Security & CVEs', count: securityCount, icon: '🛡️' },
          { key: 'SYNTAX_COMPILE', label: 'Syntax & Build', count: syntaxCount, icon: '⚙️' },
          { key: 'RUNTIME_CRASH', label: 'Runtime Crashes', count: runtimeCount, icon: '💥' },
          { key: 'LOGIC_BUG', label: 'Logic Bugs', count: logicCount, icon: '🧩' },
          { key: 'PERFORMANCE', label: 'Performance', count: perfCount, icon: '⚡' },
          { key: 'CODE_QUALITY', label: 'Code Quality', count: qualityCount, icon: '🧹' },
        ].map((c) => {
          const isActive = categoryFilter === c.key;
          return (
            <button
              key={c.key}
              onClick={() => setCategoryFilter(c.key)}
              className={`px-3.5 py-2 rounded-2xl font-mono text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all border cursor-pointer ${
                isActive
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-600 dark:text-cyan-300 shadow-sm'
                  : 'bg-white dark:bg-[#0c1222] border-slate-200 dark:border-[#1a2338] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#2a3854] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{c.icon}</span>
              <span>{c.label}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                isActive
                  ? 'bg-cyan-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}>
                {c.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search and Interactive Filter Bar */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4 card-3d">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by title, CVE, file, or type..."
            className="w-full bg-slate-50 dark:bg-[#070b14] border border-slate-300 dark:border-[#1e2a40] rounded-2xl pl-10 pr-4 py-2 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition-colors shadow-inner"
          />
        </div>

        {/* Severity Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs w-full sm:w-auto">
          {[
            { key: 'ALL', label: `All (${vulnerabilities.length})` },
            { key: 'OPEN', label: `Open (${openVulns.length})`, count: openVulns.length, color: 'text-amber-500' },
            { key: 'FIXED', label: `Fixed (${fixedCount})`, count: fixedCount, color: 'text-emerald-500' },
            { key: 'CRITICAL', label: `Critical (${criticalCount})`, count: criticalCount, color: 'text-rose-500' },
            { key: 'HIGH', label: `High (${highCount})`, count: highCount, color: 'text-amber-500' },
            { key: 'MEDIUM', label: `Med (${mediumCount})`, count: mediumCount, color: 'text-yellow-500' },
            { key: 'LOW', label: `Low (${lowCount})`, count: lowCount, color: 'text-cyan-500' },
          ].map((s) => (
            <button
              key={s.key}
              onClick={() => setSeverityFilter(s.key)}
              className={`px-3 py-1.5 rounded-xl transition-all font-bold ${
                severityFilter === s.key
                  ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/25 scale-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#141d30]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Findings List */}
      <div className="space-y-4">
        {filtered.map((v) => {
          const isExpanded = expandedVulnId === v.id;

          return (
            <div
              key={v.id}
              className={`p-6 rounded-3xl border transition-all duration-300 shadow-xl card-3d transform-3d ${
                v.severity === 'CRITICAL'
                  ? 'bg-white dark:bg-[#0f1424] border-rose-500/40 hover:border-rose-500/70'
                  : 'bg-white dark:bg-[#0c1222] border-slate-200 dark:border-[#1a2338] hover:border-cyan-500/40'
              }`}
            >
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={v.severity} size="sm" />
                    <CategoryBadge category={v.category} size="sm" />
                    <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-400 uppercase">
                      {v.type}
                    </span>
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-xl bg-slate-100 dark:bg-[#070b14] text-cyan-800 dark:text-cyan-400 border border-slate-300 dark:border-[#1e2a40]">
                      {v.file}:{v.line}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-sans tracking-wide">
                    {v.title}
                  </h3>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl font-normal">
                    {v.description}
                  </p>
                </div>

                {/* Right Action Controls */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setPlanModalVuln(v)}
                    disabled={v.status === 'FIXED'}
                    className={`px-3 py-2 rounded-xl font-mono font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer ${
                      v.status === 'FIXED'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white shadow-amber-500/20 hover:scale-[1.02] active:scale-[0.98]'
                    }`}
                    title="Review whole-project context, AI remediation plan, and diff before applying"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {v.status === 'FIXED' ? '✓ Fixed' : '⚡ Fix with AI'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setSelectedVuln(v);
                      setCurrentTab('prompt-studio');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 text-amber-600 dark:text-amber-400 font-mono font-bold text-xs border border-amber-500/30 flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] cursor-pointer"
                    title="Open in dedicated AI Prompt Studio"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>⚡ AI Prompt Studio</span>
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full tracking-wider animate-pulse">
                      NEW
                    </span>
                  </button>

                  <button
                    onClick={() => handleCopyAIPrompt(v)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-[#141d30] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-700 dark:text-slate-300 font-mono font-bold text-xs border border-slate-200 dark:border-[#212f4c] flex items-center transition-all hover:scale-105"
                    title="Quick 1-Click Copy AI Prompt"
                  >
                    {copiedPromptId === v.id ? (
                      <Check className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Copy className="w-4 h-4 text-amber-500" />
                    )}
                  </button>

                  <button
                    onClick={() => setExpandedVulnId(isExpanded ? null : v.id)}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#141d30] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-700 dark:text-slate-300 font-mono font-bold text-xs border border-slate-200 dark:border-[#212f4c] flex items-center gap-1 transition-all"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {isExpanded ? 'Less' : 'Details'}
                  </button>

                  {v.status === 'FIXED' && (
                    <button
                      onClick={() => setReportModalVuln(v)}
                      className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-xs border border-emerald-500/30 flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                      title="View Before vs After Report for this fix"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                      <span>PDF Report</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      inspectVulnerability(v);
                      setCurrentTab('workspace');
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono font-bold text-xs shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Eye className="w-4 h-4" /> Inspect in Monaco
                  </button>
                </div>
              </div>

              {/* Expandable Deep Breakdown Drawer */}
              {isExpanded && (
                <div className="mt-5 pt-5 border-t border-slate-100 dark:border-[#162035] space-y-4 font-mono text-xs animate-in fade-in slide-in-from-top-2">
                  {/* Code Snippet Box */}
                  {v.codeSnippet && (
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                        <span className="font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <Code2 className="w-3.5 h-3.5 text-rose-500" /> Vulnerable Code Location
                        </span>
                        <button
                          onClick={() => handleCopySnippet(v.codeSnippet || '', v.id)}
                          className="flex items-center gap-1 text-cyan-600 hover:underline"
                        >
                          {copiedId === v.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          {copiedId === v.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <pre className="p-3.5 rounded-2xl bg-[#060912] border border-rose-500/30 text-rose-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap shadow-inner">
                        {v.codeSnippet}
                      </pre>
                    </div>
                  )}

                  {/* WHAT, WHY, RISK Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#192338]">
                      <span className="text-cyan-600 dark:text-cyan-400 font-bold uppercase block mb-1">WHAT:</span>
                      <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">{v.description}</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#192338]">
                      <span className="text-amber-600 dark:text-amber-400 font-bold uppercase block mb-1">WHY:</span>
                      <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">{v.why || 'Query structure can be altered by unsanitized client inputs.'}</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#192338]">
                      <span className="text-rose-600 dark:text-rose-400 font-bold uppercase block mb-1">RISK:</span>
                      <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">{v.risk || 'Data exfiltration and unauthorized command execution.'}</p>
                    </div>
                  </div>

                  {/* Context-Enriched Auto-Generated AI Fix Prompt */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/5 to-orange-500/5 border border-amber-500/30 space-y-2.5">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <span className="font-bold flex items-center gap-1.5 text-amber-900 dark:text-amber-300 text-xs">
                        <Zap className="w-3.5 h-3.5 text-amber-500" /> Context-Aware AI Fix Prompt
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full tracking-wider animate-pulse">
                          NEW
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedVuln(v);
                            setCurrentTab('prompt-studio');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#141d30] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-[#212f4c] text-[11px] font-bold flex items-center gap-1 transition-all shadow-sm"
                        >
                          <Zap className="w-3 h-3 text-amber-500" /> Open Prompt Studio →
                        </button>
                        <button
                          onClick={() => handleCopyAIPrompt(v)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold flex items-center gap-1 transition-colors shadow-sm"
                        >
                          {copiedPromptId === v.id ? <Check className="w-3 h-3 text-emerald-200" /> : <Copy className="w-3 h-3" />}
                          {copiedPromptId === v.id ? 'Copied!' : 'Copy Prompt'}
                        </button>
                      </div>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-[#060912] border border-amber-500/20 text-amber-200/90 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap max-h-52 overflow-y-auto shadow-inner leading-relaxed selection:bg-amber-500/30">
                      {getPromptPreview(v)}
                    </pre>
                  </div>

                  {/* Recommended Fix Callout */}
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-950 dark:text-emerald-300 text-xs">
                    🛡️ <strong>Recommended Mitigation:</strong> {v.recommendation}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Empty States Handling */}
        {filtered.length === 0 && (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200 dark:border-[#1a2338] shadow-xl space-y-3 card-3d">
            <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
            <h4 className="text-base font-bold text-slate-900 dark:text-white font-sans">
              No Vulnerabilities Match Your Filter!
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto font-mono">
              {searchQuery ? `No findings matching "${searchQuery}".` : 'All security controls in this tier are verified and clean.'}
            </p>
          </div>
        )}
      </div>

      {/* AI Prompt Studio Modal */}
      <AIPromptModal
        isOpen={!!promptModalVuln}
        vulnerability={promptModalVuln}
        onClose={() => setPromptModalVuln(null)}
        onInspectInMonaco={(vuln) => {
          inspectVulnerability(vuln);
          setCurrentTab('workspace');
        }}
        onAskInChat={(vuln) => {
          inspectVulnerability(vuln);
          setCurrentTab('ai-chatbot');
        }}
      />

      {/* AI Remediation Blueprint & Plan Modal (Explain & Plan First) */}
      <AIFixPlanModal
        isOpen={!!planModalVuln}
        vulnerability={planModalVuln}
        onClose={() => setPlanModalVuln(null)}
      />

      {/* Interactive Before vs After Security Audit Report Modal */}
      <SecurityAuditReportModal
        isOpen={showFullReportModal || !!reportModalVuln}
        onClose={() => {
          setShowFullReportModal(false);
          setReportModalVuln(null);
        }}
        project={activeProject}
        vulnerabilities={vulnerabilities}
        targetVuln={reportModalVuln}
      />
    </div>
  );
};
