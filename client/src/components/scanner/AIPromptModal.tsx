import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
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
  ExternalLink
} from 'lucide-react';
import { Vulnerability } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import {
  generateVulnerabilityAIPrompt,
  PromptMode,
  AITargetFormat
} from '../../lib/aiPromptGeneratorService';
import { extractCodebaseContext } from '../../lib/codebaseContextExtractor';
import { useProject } from '../../context/ProjectContext';

interface AIPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  vulnerability: Vulnerability | null;
  onInspectInMonaco?: (v: Vulnerability) => void;
  onAskInChat?: (v: Vulnerability) => void;
}

export const AIPromptModal: React.FC<AIPromptModalProps> = ({
  isOpen,
  onClose,
  vulnerability,
  onInspectInMonaco,
  onAskInChat
}) => {
  const { activeFiles } = useProject();

  const [promptMode, setPromptMode] = useState<PromptMode>('FIX');
  const [targetFormat, setTargetFormat] = useState<AITargetFormat>('CURSOR_COPILOT');
  const [customInstructions, setCustomInstructions] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const projectContext = useMemo(() => {
    return extractCodebaseContext(activeFiles || []);
  }, [activeFiles]);

  const generatedPrompt = useMemo(() => {
    if (!vulnerability) return null;
    return generateVulnerabilityAIPrompt(
      vulnerability,
      projectContext,
      promptMode,
      targetFormat,
      customInstructions
    );
  }, [vulnerability, projectContext, promptMode, targetFormat, customInstructions]);

  if (!isOpen || !vulnerability || !generatedPrompt) return null;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(generatedPrompt.fullPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      {/* Backdrop Click Dismiss */}
      <div className="fixed inset-0" onClick={onClose} />

      <div className="bg-white dark:bg-[#0c1222] border-2 border-amber-500/40 rounded-3xl max-w-4xl w-full p-5 sm:p-7 max-h-[92vh] flex flex-col shadow-2xl relative z-10 my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-md shadow-amber-500/20 shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-mono tracking-tight flex items-center gap-2">
                Context-Aware AI Prompt Studio
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-mono font-black uppercase tracking-wider animate-pulse shadow-sm">
                NEW
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-xs">
              <SeverityBadge severity={vulnerability.severity} size="sm" />
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {vulnerability.title}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-[#070b14] text-cyan-700 dark:text-cyan-400 border border-slate-200 dark:border-[#1e2a40] text-[11px] font-bold">
                {vulnerability.file}:{vulnerability.line}
              </span>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 font-mono text-xs pr-1">
          
          {/* Controls: Prompt Mode & Target Format */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* 1. Prompt Objective Presets */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                1. Select AI Objective / Preset:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPromptMode('FIX')}
                  className={`p-2.5 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                    promptMode === 'FIX'
                      ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-300 shadow-sm'
                      : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Code2 className="w-3.5 h-3.5 text-amber-500" />
                    <span>Drop-in Fix</span>
                  </div>
                  <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                    Production code patch
                  </span>
                </button>

                <button
                  onClick={() => setPromptMode('TESTS')}
                  className={`p-2.5 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                    promptMode === 'TESTS'
                      ? 'bg-purple-500/15 border-purple-500 text-purple-900 dark:text-purple-300 shadow-sm'
                      : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-purple-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
                    <span>Unit Tests</span>
                  </div>
                  <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                    Jest / Pytest test cases
                  </span>
                </button>

                <button
                  onClick={() => setPromptMode('EXPLAIN')}
                  className={`p-2.5 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                    promptMode === 'EXPLAIN'
                      ? 'bg-cyan-500/15 border-cyan-500 text-cyan-900 dark:text-cyan-300 shadow-sm'
                      : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-cyan-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Lightbulb className="w-3.5 h-3.5 text-cyan-500" />
                    <span>Root Cause</span>
                  </div>
                  <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                    Exploit & attack walk
                  </span>
                </button>

                <button
                  onClick={() => setPromptMode('HARDENING')}
                  className={`p-2.5 rounded-2xl border text-[11px] font-bold text-left transition-all ${
                    promptMode === 'HARDENING'
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-emerald-300 shadow-sm'
                      : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Hardening</span>
                  </div>
                  <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 block font-sans">
                    Defense-in-depth refactor
                  </span>
                </button>
              </div>
            </div>

            {/* 2. Target AI Assistant */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block tracking-wider">
                2. Target AI Assistant / IDE Optimization:
              </span>
              <div className="space-y-1.5">
                {[
                  { id: 'CURSOR_COPILOT', label: 'Cursor / Copilot IDE (@file syntax)', icon: Terminal },
                  { id: 'CLAUDE_CHATGPT', label: 'Claude / ChatGPT (Structured Markdown)', icon: Bot },
                  { id: 'ANTIGRAVITY', label: 'Antigravity (Pair Programmer Directives)', icon: Layers },
                ].map(fmt => {
                  const Icon = fmt.icon;
                  const isSelected = targetFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      onClick={() => setTargetFormat(fmt.id as AITargetFormat)}
                      className={`w-full p-2 rounded-xl border text-[11px] font-bold text-left flex items-center justify-between transition-all ${
                        isSelected
                          ? 'bg-cyan-500/15 border-cyan-500 text-cyan-900 dark:text-cyan-300 shadow-sm'
                          : 'bg-slate-50 dark:bg-[#111726] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-cyan-400'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-cyan-500' : 'text-slate-400'}`} />
                        <span>{fmt.label}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-cyan-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Optional Custom Instructions Input */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 tracking-wider">
              <Sliders className="w-3 h-3 text-cyan-500" />
              <span>Optional Custom Constraints / Instructions:</span>
            </label>
            <input
              type="text"
              value={customInstructions}
              onChange={e => setCustomInstructions(e.target.value)}
              placeholder="e.g. Do not add external npm packages; Use async/await syntax; Target Node 20+..."
              className="w-full bg-slate-50 dark:bg-[#070b14] border border-slate-300 dark:border-[#1e2a40] rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 transition-colors shadow-inner"
            />
          </div>

          {/* Live Generated Prompt Code Viewer */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 tracking-wider">
                <FileCode className="w-3.5 h-3.5 text-amber-500" />
                Live Context-Enriched Prompt ({generatedPrompt.fullPrompt.length} chars):
              </span>
              <button
                onClick={handleCopyPrompt}
                className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400 hover:underline font-bold text-xs"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPrompt ? 'Copied to Clipboard!' : 'Copy to Clipboard'}
              </button>
            </div>

            <div className="relative rounded-2xl bg-[#060912] border border-slate-800 shadow-2xl overflow-hidden group">
              <pre className="p-4 text-slate-300 font-mono text-[11px] leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-72 overflow-y-auto selection:bg-amber-500/30 selection:text-white">
                {generatedPrompt.fullPrompt}
              </pre>

              <button
                onClick={handleCopyPrompt}
                className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-[#141d30] hover:bg-[#1d2942] text-white border border-[#212f4c] font-bold text-xs flex items-center gap-1.5 shadow-lg transition-all active:scale-95"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                <span>{copiedPrompt ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onAskInChat && (
              <button
                onClick={() => {
                  onClose();
                  onAskInChat(vulnerability);
                }}
                className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-[#151f33] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-800 dark:text-slate-200 font-mono font-bold text-xs border border-slate-300 dark:border-[#212f4c] flex items-center justify-center gap-1.5 transition-all shadow-sm"
              >
                <MessageSquare className="w-4 h-4 text-cyan-500" />
                Ask in AI Copilot Chat
              </button>
            )}

            {onInspectInMonaco && (
              <button
                onClick={() => {
                  onClose();
                  onInspectInMonaco(vulnerability);
                }}
                className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-[#151f33] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-slate-800 dark:text-slate-200 font-mono font-bold text-xs border border-slate-300 dark:border-[#212f4c] flex items-center justify-center gap-1.5 transition-all shadow-sm"
              >
                <Eye className="w-4 h-4 text-blue-500" />
                Inspect in Monaco
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono font-bold text-xs transition-colors"
            >
              Close
            </button>

            <button
              onClick={handleCopyPrompt}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-mono font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-1.5 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              {copiedPrompt ? <Check className="w-4 h-4 stroke-[3]" /> : <Copy className="w-4 h-4" />}
              <span>{copiedPrompt ? 'Prompt Copied!' : 'Copy AI Prompt'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
