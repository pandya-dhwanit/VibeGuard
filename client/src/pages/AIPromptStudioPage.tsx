import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  Zap,
  Copy,
  Check,
  Code2,
  ShieldCheck,
  Lightbulb,
  ShieldAlert,
  Terminal,
  Bot,
  Layers,
  Eye,
  MessageSquare,
  FileCode,
  Sliders,
  Download,
  Search,
  Flame,
  Filter,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  FolderGit2,
  PlusCircle,
  Package,
  Activity,
  BarChart2,
  CheckSquare
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { SeverityBadge } from '../components/common/SeverityBadge';
import { Vulnerability, Severity } from '../types';
import {
  generateVulnerabilityAIPrompt,
  PromptMode,
  AITargetFormat,
  PromptDepth
} from '../lib/aiPromptGeneratorService';
import { extractCodebaseContext } from '../lib/codebaseContextExtractor';
import { Card3DTilt } from '../components/common/Card3DTilt';

interface AIPromptStudioPageProps {
  setCurrentTab: (tab: string) => void;
}

export const AIPromptStudioPage: React.FC<AIPromptStudioPageProps> = ({ setCurrentTab }) => {
  const {
    vulnerabilities,
    activeProject,
    activeFiles,
    selectedVuln,
    setSelectedVuln,
    inspectVulnerability
  } = useProject();

  // Active selected vulnerability
  const [activeFinding, setActiveFinding] = useState<Vulnerability | null>(() => {
    return selectedVuln || (vulnerabilities.length > 0 ? vulnerabilities[0] : null);
  });

  // Sync if selectedVuln changes from outside
  useEffect(() => {
    if (selectedVuln) {
      setActiveFinding(selectedVuln);
    } else if (!activeFinding && vulnerabilities.length > 0) {
      setActiveFinding(vulnerabilities[0]);
    }
  }, [selectedVuln, vulnerabilities]);

  const [promptMode, setPromptMode] = useState<PromptMode>('FIX');
  const [targetFormat, setTargetFormat] = useState<AITargetFormat>('CURSOR_COPILOT');
  const [promptDepth, setPromptDepth] = useState<PromptDepth>('COMPREHENSIVE');
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Custom manual mode toggle
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customTitle, setCustomTitle] = useState<string>('Custom Security Flaw / Error');
  const [customFile, setCustomFile] = useState<string>('src/app.ts');
  const [customLine, setCustomLine] = useState<number>(1);
  const [customSnippet, setCustomSnippet] = useState<string>('// Paste your vulnerable code here\nconst query = `SELECT * FROM users WHERE id = ${req.params.id}`;');
  const [customDescription, setCustomDescription] = useState<string>('Unsanitized user input interpolated into database query.');

  // Extract stack context from active files
  const projectContext = useMemo(() => {
    return extractCodebaseContext(activeFiles || []);
  }, [activeFiles]);

  // Current vulnerability object for prompt generation
  const currentVulnObj: Vulnerability | null = useMemo(() => {
    if (isCustomMode) {
      return {
        id: 'custom-vuln-manual',
        scanId: 'scan-manual',
        projectId: activeProject?.id || 'proj-custom',
        title: customTitle || 'Custom Vulnerability',
        type: 'CODE_QUALITY',
        severity: 'HIGH',
        file: customFile || 'src/index.ts',
        line: customLine || 1,
        codeSnippet: customSnippet || '// Code',
        description: customDescription || 'Custom vulnerability issue',
        why: 'Improper validation or lack of secure handling controls.',
        risk: 'Potential system compromise or security bypass.',
        recommendation: 'Implement strict parameterized validation and modern security controls.',
        detectedBy: 'Developer Input',
        status: 'OPEN',
        created_at: new Date().toISOString()
      };
    }
    return activeFinding;
  }, [isCustomMode, customTitle, customFile, customLine, customSnippet, customDescription, activeFinding, activeProject]);

  // Generate live prompt
  const generatedPrompt = useMemo(() => {
    if (!currentVulnObj) return null;
    return generateVulnerabilityAIPrompt(
      currentVulnObj,
      projectContext,
      promptMode,
      targetFormat,
      customInstructions,
      promptDepth
    );
  }, [currentVulnObj, projectContext, promptMode, targetFormat, customInstructions, promptDepth]);

  // Filter vulnerabilities list
  const filteredVulnerabilities = useMemo(() => {
    return vulnerabilities.filter((v) => {
      if (severityFilter !== 'ALL' && v.severity !== severityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.file.toLowerCase().includes(q) ||
          (v.type && v.type.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [vulnerabilities, severityFilter, searchQuery]);

  const handleCopyPrompt = () => {
    if (!generatedPrompt) return;
    navigator.clipboard.writeText(generatedPrompt.fullPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const handleCopySnippet = (snippet: string) => {
    navigator.clipboard.writeText(snippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const handleQuickCopyItem = (e: React.MouseEvent, v: Vulnerability) => {
    e.stopPropagation();
    const prompt = generateVulnerabilityAIPrompt(v, projectContext, 'FIX', 'CURSOR_COPILOT', undefined, 'COMPREHENSIVE');
    navigator.clipboard.writeText(prompt.fullPrompt);
    setCopiedId(v.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleDownloadMarkdown = () => {
    if (!generatedPrompt || !currentVulnObj) return;
    const blob = new Blob([generatedPrompt.fullPrompt], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AI-Fix-Prompt-${currentVulnObj.type || 'vulnerability'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const criticalCount = vulnerabilities.filter(v => v.severity === 'CRITICAL').length;
  const highCount = vulnerabilities.filter(v => v.severity === 'HIGH').length;
  const mediumCount = vulnerabilities.filter(v => v.severity === 'MEDIUM').length;
  const lowCount = vulnerabilities.filter(v => v.severity === 'LOW').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      
      {/* Page Header Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-xl card-3d">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-mono text-[10px] font-bold border border-cyan-500/20">
              AI REMEDIATION HUB
            </span>
            <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-mono text-[9px] font-black uppercase tracking-wider animate-pulse shadow-sm">
              NEW
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/30">
              <Zap className="w-6 h-6" />
            </div>
            <span>AI Prompt Studio</span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-sans max-w-3xl">
            Context-aware, zero-hallucination prompt synthesis engine. Automatically injects project stack dependencies, exact AST coordinates, and remediation rules for 1-click solving in Cursor, GitHub Copilot, ChatGPT, Claude & Antigravity.
          </p>

          {activeProject && (
            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
              <span>Target: <strong className="text-cyan-600 dark:text-cyan-400 font-bold">{activeProject.name}</strong></span>
              <span>•</span>
              <span className="text-rose-500 font-bold">{criticalCount} Critical</span>
              <span>•</span>
              <span className="text-amber-500 font-bold">{highCount} High</span>
              <span>•</span>
              <span>{mediumCount + lowCount} Low/Med</span>
            </div>
          )}
        </div>

        {/* Top Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsCustomMode(!isCustomMode)}
            className={`px-3.5 py-2.5 rounded-2xl font-mono text-xs font-bold border flex items-center gap-1.5 transition-all shadow-sm ${
              isCustomMode
                ? 'bg-amber-500 text-white border-amber-600 shadow-amber-500/25'
                : 'bg-slate-100 dark:bg-[#151f33] text-slate-700 dark:text-slate-300 hover:text-amber-500 border-slate-200 dark:border-[#212f4c]'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            {isCustomMode ? 'Viewing Custom Prompt' : '+ Custom Snippet Mode'}
          </button>

          <button
            onClick={() => setCurrentTab('findings')}
            className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-[#151f33] text-slate-700 dark:text-slate-300 hover:text-cyan-400 font-mono text-xs font-bold border border-slate-200 dark:border-[#212f4c] flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Flame className="w-4 h-4 text-rose-500" /> All Findings ({vulnerabilities.length})
          </button>
        </div>
      </div>

      {/* Main Studio Grid: Left Findings List + Right Studio Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ================= LEFT COLUMN: VULNERABILITY NAVIGATOR (4 COLS) ================= */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-lg space-y-3 card-3d">
            
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-500" />
                Detected Findings ({vulnerabilities.length})
              </span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                Select to generate
              </span>
            </div>

            {/* Search Filter */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search findings, files, CVEs..."
                className="w-full pl-8 pr-3 py-1.5 text-xs font-mono rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#1e2a40] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Severity Filter Pills */}
            <div className="flex flex-wrap gap-1 font-mono text-[10px]">
              {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(s => (
                <button
                  key={s}
                  onClick={() => setSeverityFilter(s)}
                  className={`px-2 py-1 rounded-lg font-bold transition-all ${
                    severityFilter === s
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-[#141d30] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Findings Scrollable List */}
            <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1 font-mono text-xs">
              {filteredVulnerabilities.map(v => {
                const isSelected = !isCustomMode && activeFinding?.id === v.id;
                return (
                  <div
                    key={v.id}
                    onClick={() => {
                      setIsCustomMode(false);
                      setActiveFinding(v);
                      setSelectedVuln(v);
                    }}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 border-amber-500/60 shadow-md shadow-amber-500/10'
                        : 'bg-slate-50 dark:bg-[#080d18] border-slate-200 dark:border-[#192338] hover:border-slate-400 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <SeverityBadge severity={v.severity} size="sm" />
                        <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-bold truncate">
                          {v.file}:{v.line}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate font-sans">
                        {v.title}
                      </h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {v.description}
                      </p>
                    </div>

                    <button
                      onClick={(e) => handleQuickCopyItem(e, v)}
                      title="Quick Copy Prompt"
                      className="p-1.5 rounded-lg bg-slate-200 dark:bg-[#141d30] hover:bg-amber-500 hover:text-white text-slate-600 dark:text-slate-300 transition-colors shrink-0 mt-1"
                    >
                      {copiedId === v.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}

              {filteredVulnerabilities.length === 0 && (
                <div className="p-6 text-center text-slate-500 font-sans text-xs">
                  No findings match filter.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: INTERACTIVE PROMPT STUDIO (8 COLS) ================= */}
        <div className="lg:col-span-8 space-y-5">
          
          {/* Custom Mode Form (If toggled) */}
          {isCustomMode && (
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0c1222]/95 border-2 border-amber-500/50 shadow-xl space-y-4 font-mono text-xs card-3d">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-amber-600 dark:text-amber-400 text-sm flex items-center gap-2">
                  <PlusCircle className="w-4 h-4" /> Manual Vulnerability / Code Input
                </span>
                <span className="text-[10px] text-slate-500">
                  Generate prompt for any custom code
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Finding Title:</label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={e => setCustomTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                    placeholder="e.g. SQL Injection in Auth Endpoint"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">File & Line:</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customFile}
                      onChange={e => setCustomFile(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                      placeholder="src/file.ts"
                    />
                    <input
                      type="number"
                      value={customLine}
                      onChange={e => setCustomLine(Number(e.target.value))}
                      className="w-16 px-2 py-2 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                      placeholder="1"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500">Vulnerable Code Snippet:</label>
                <textarea
                  rows={4}
                  value={customSnippet}
                  onChange={e => setCustomSnippet(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060912] border border-slate-800 text-amber-300 text-xs font-mono leading-relaxed"
                  placeholder="// Paste your vulnerable snippet here"
                />
              </div>
            </div>
          )}

          {/* Active Finding Banner (When in standard mode) */}
          {!isCustomMode && activeFinding && (
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-xl space-y-3 card-3d">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <SeverityBadge severity={activeFinding.severity} size="sm" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase">
                      {activeFinding.type}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-[#070b14] text-cyan-800 dark:text-cyan-400 border border-slate-200 dark:border-[#1e2a40]">
                      {activeFinding.file}:{activeFinding.line}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-sans">
                    {activeFinding.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {activeFinding.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      inspectVulnerability(activeFinding);
                      setCurrentTab('workspace');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#141d30] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-700 dark:text-slate-300 font-mono font-bold text-xs border border-slate-200 dark:border-[#212f4c] flex items-center gap-1.5 transition-all"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-500" /> Monaco Editor
                  </button>

                  <button
                    onClick={() => {
                      inspectVulnerability(activeFinding);
                      setCurrentTab('ai-chatbot');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#141d30] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-700 dark:text-slate-300 font-mono font-bold text-xs border border-slate-200 dark:border-[#212f4c] flex items-center gap-1.5 transition-all"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-500" /> AI Copilot Chat
                  </button>
                </div>
              </div>

              {/* Vulnerable Code Location */}
              {activeFinding.codeSnippet && (
                <div className="mt-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 font-mono">
                    <span className="font-bold flex items-center gap-1 text-slate-700 dark:text-slate-300">
                      <Code2 className="w-3.5 h-3.5 text-rose-500" /> Vulnerable AST Location ({activeFinding.file}:{activeFinding.line}):
                    </span>
                    <button
                      onClick={() => handleCopySnippet(activeFinding.codeSnippet || '')}
                      className="flex items-center gap-1 text-cyan-600 hover:underline"
                    >
                      {copiedSnippet ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedSnippet ? 'Copied' : 'Copy Snippet'}
                    </button>
                  </div>
                  <pre className="p-3 rounded-2xl bg-[#060912] border border-rose-500/30 text-rose-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                    {activeFinding.codeSnippet}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Prompt Customization Studio Panel */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-xl space-y-5 card-3d font-mono text-xs">
            
            {/* Step 1 & Step 2 Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Step 1: Prompt Objective Preset */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                    1. Select AI Objective / Preset:
                  </span>
                  <div className="flex items-center gap-1 text-[10px]">
                    <span className={`px-1.5 py-0.5 rounded cursor-pointer ${promptDepth === 'COMPREHENSIVE' ? 'bg-amber-500/20 text-amber-500 font-bold' : 'text-slate-400'}`} onClick={() => setPromptDepth('COMPREHENSIVE')}>
                      Deep Dive
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPromptMode('FIX')}
                    className={`p-3 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                      promptMode === 'FIX'
                        ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-300 shadow-sm'
                        : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <Code2 className="w-4 h-4 text-amber-500" />
                      <span>Drop-in Fix</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                      Production code patch
                    </span>
                  </button>

                  <button
                    onClick={() => setPromptMode('TESTS')}
                    className={`p-3 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                      promptMode === 'TESTS'
                        ? 'bg-purple-500/15 border-purple-500 text-purple-900 dark:text-purple-300 shadow-sm'
                        : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-purple-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <ShieldCheck className="w-4 h-4 text-purple-500" />
                      <span>Unit Tests</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                      Jest / Pytest test cases
                    </span>
                  </button>

                  <button
                    onClick={() => setPromptMode('EXPLAIN')}
                    className={`p-3 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                      promptMode === 'EXPLAIN'
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-900 dark:text-cyan-300 shadow-sm'
                        : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <Lightbulb className="w-4 h-4 text-cyan-500" />
                      <span>Root Cause</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                      Exploit & attack walk
                    </span>
                  </button>

                  <button
                    onClick={() => setPromptMode('HARDENING')}
                    className={`p-3 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                      promptMode === 'HARDENING'
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-emerald-300 shadow-sm'
                        : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <ShieldAlert className="w-4 h-4 text-emerald-500" />
                      <span>Hardening</span>
                    </div>
                    <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                      Defense-in-depth refactor
                    </span>
                  </button>
                </div>
              </div>

              {/* Step 2: Target AI Assistant */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                  2. Target AI Assistant / IDE Optimization:
                </span>
                <div className="space-y-2">
                  {[
                    { id: 'CURSOR_COPILOT', label: 'Cursor / Copilot IDE (@file syntax)', icon: Terminal, desc: 'In-editor file referencing' },
                    { id: 'CLAUDE_CHATGPT', label: 'Claude / ChatGPT (Structured Markdown)', icon: Bot, desc: 'Detailed role prompt' },
                    { id: 'ANTIGRAVITY', label: 'Antigravity (Pair Programmer Directives)', icon: Layers, desc: 'Optimized for AGY runtime' },
                  ].map(fmt => {
                    const Icon = fmt.icon;
                    const isSelected = targetFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        onClick={() => setTargetFormat(fmt.id as AITargetFormat)}
                        className={`w-full p-2.5 rounded-2xl border text-[11px] font-bold text-left flex items-center justify-between transition-all ${
                          isSelected
                            ? 'bg-cyan-500/15 border-cyan-500 text-cyan-900 dark:text-cyan-300 shadow-sm'
                            : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-cyan-400'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-cyan-500' : 'text-slate-400'}`} />
                          <div>
                            <span>{fmt.label}</span>
                            <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                              {fmt.desc}
                            </span>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-cyan-500" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 3: Codebase Context & Tech Stack Inspector */}
            {projectContext && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#1e2a40] space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 tracking-wider">
                  <Package className="w-3.5 h-3.5 text-cyan-500" />
                  Auto-Extracted Codebase Context (Injected into Prompt):
                </span>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                    🚀 {projectContext.framework || 'Node.js'} ({projectContext.language || 'JS'})
                  </span>
                  {projectContext.orm && (
                    <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-purple-700 dark:text-purple-300 font-bold">
                      🗄️ {projectContext.orm} {projectContext.database ? `(${projectContext.database})` : ''}
                    </span>
                  )}
                  {projectContext.validation && (
                    <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300 font-bold">
                      🛡️ {projectContext.validation}
                    </span>
                  )}
                  {projectContext.securityMiddleware && projectContext.securityMiddleware.length > 0 && (
                    <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-amber-700 dark:text-amber-300 font-bold">
                      🔒 {projectContext.securityMiddleware.join(', ')}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Step 4: Additional Custom Directives Input */}
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 tracking-wider">
                <Sliders className="w-3 h-3 text-amber-500" />
                <span>3. Additional Custom Requirements / Directives (Optional):</span>
              </label>
              <input
                type="text"
                value={customInstructions}
                onChange={e => setCustomInstructions(e.target.value)}
                placeholder="e.g. Do not add external npm packages; Use async/await; Maintain existing TypeScript types..."
                className="w-full bg-slate-50 dark:bg-[#070b14] border border-slate-300 dark:border-[#1e2a40] rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 transition-colors shadow-inner"
              />
            </div>

            {/* Live Generated Prompt Code Viewer & Telemetry */}
            {generatedPrompt && (
              <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 tracking-wider">
                      <FileCode className="w-3.5 h-3.5 text-amber-500" />
                      Synthesized Security Prompt
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#080d18] border border-slate-300 dark:border-slate-700 text-cyan-600 dark:text-cyan-400 text-[10px] font-bold flex items-center gap-1">
                      <Activity className="w-3 h-3 text-emerald-500 animate-pulse" />
                      {generatedPrompt.linesCount} lines • {generatedPrompt.charCount} chars • ~{generatedPrompt.tokenEstimate} tokens
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleDownloadMarkdown}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#141d30] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#212f4c] text-[11px] font-bold flex items-center gap-1 transition-all"
                    >
                      <Download className="w-3 h-3" /> Save .md
                    </button>
                    <button
                      onClick={handleCopyPrompt}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-200" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedPrompt ? 'Copied to Clipboard!' : 'Copy Prompt'}
                    </button>
                  </div>
                </div>

                <Card3DTilt maxTilt={3} scale={1.005} glare={true} className="w-full">
                  <div className="relative rounded-2xl bg-[#060912] border border-cyan-500/30 shadow-2xl overflow-hidden group">
                    {/* Shimmer line */}
                    <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-shimmer-sweep" />

                    <pre className="p-4 sm:p-5 text-slate-300 font-mono text-[11px] leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-[440px] overflow-y-auto selection:bg-amber-500/30 selection:text-white">
                      {generatedPrompt.fullPrompt}
                    </pre>

                    <button
                      onClick={handleCopyPrompt}
                      className="absolute top-3 right-3 px-3.5 py-1.5 rounded-xl bg-[#141d30] hover:bg-[#1d2942] text-white border border-[#212f4c] font-bold text-xs flex items-center gap-1.5 shadow-lg transition-all active:scale-95 z-20"
                    >
                      {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                      <span>{copiedPrompt ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                </Card3DTilt>

                {/* Primary Action Buttons */}
                <div className="pt-3 flex flex-col sm:flex-row items-center gap-3">
                  <button
                    onClick={handleCopyPrompt}
                    className="w-full sm:flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white font-mono font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                  >
                    {copiedPrompt ? <Check className="w-4 h-4 stroke-[3]" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedPrompt ? '✓ Copied Full AI Prompt to Clipboard!' : '📋 Copy Full AI Prompt (Ready for IDE)'}</span>
                  </button>

                  <button
                    onClick={() => {
                      if (currentVulnObj) inspectVulnerability(currentVulnObj);
                      setCurrentTab('ai-chatbot');
                    }}
                    className="w-full sm:w-auto py-3.5 px-5 rounded-2xl bg-slate-100 dark:bg-[#151f33] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-[#212f4c] font-mono font-bold text-xs flex items-center justify-center gap-2 transition-all shrink-0"
                  >
                    <MessageSquare className="w-4 h-4 text-cyan-500" />
                    Ask in AI Copilot Chat
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};
