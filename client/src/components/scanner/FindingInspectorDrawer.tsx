import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Flame,
  ShieldAlert,
  AlertTriangle,
  Lightbulb,
  Cpu,
  X,
  Code2,
  BookOpen,
  Info,
  ExternalLink,
  Copy,
  Check,
  Play,
  ShieldCheck,
  Video,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  Send,
  Bot,
  User,
  RefreshCw,
  Search,
  ArrowUpRight,
  Layers,
  Database,
  Boxes,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Zap,
  Terminal,
  FileCode,
  CheckCheck,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { Vulnerability } from '../../types';
import { useProject } from '../../context/ProjectContext';
import { SeverityBadge } from '../common/SeverityBadge';
import { getSecurityKnowledge, SecurityKnowledgeEntry } from '../../lib/securityKnowledgeHub';
import { extractCodebaseContext } from '../../lib/codebaseContextExtractor';
import {
  sendChatMessage,
  generateDynamicSuggestions,
  ChatMessage
} from '../../lib/vibeGuardChatService';
import { StructuredMessageRenderer } from '../chat/StructuredMessageRenderer';
import { DiffViewer } from '../fixes/DiffViewer';
import { generateAIFix } from '../../lib/clientFixService';
import { AIFix } from '../../types';
import { SecurityAuditReportModal } from '../reports/SecurityAuditReportModal';

interface FindingInspectorDrawerProps {
  vulnerability: Vulnerability | null;
  onClose: () => void;
  onNavigateToLearningHub?: () => void;
}

export const FindingInspectorDrawer: React.FC<FindingInspectorDrawerProps> = ({
  vulnerability,
  onClose,
  onNavigateToLearningHub
}) => {
  const { activeFiles, selectedModel, setSelectedModel, applyAIFix, activeProject, vulnerabilities } = useProject();
  const [activeTab, setActiveTab] = useState<'CHAT' | 'DIAGNOSTIC' | 'FIX'>('CHAT');
  const [generatedFix, setGeneratedFix] = useState<AIFix | null>(null);
  const [isGeneratingFix, setIsGeneratingFix] = useState<boolean>(false);
  const [isApplyingFix, setIsApplyingFix] = useState<boolean>(false);
  const [fixAppliedSuccess, setFixAppliedSuccess] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);

  // Dynamic Width & Resizing State
  const [drawerWidth, setDrawerWidth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('vibeguard_inspector_drawer_width');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 360 && parsed <= 1200) return parsed;
      }
    }
    return 560;
  });
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Codebase Context Extraction
  const projectContext = useMemo(() => extractCodebaseContext(activeFiles || []), [activeFiles]);
  const [isStackAware, setIsStackAware] = useState<boolean>(true);
  const [showStackDetails, setShowStackDetails] = useState<boolean>(false);

  // Chatbot State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [suggestionSeed, setSuggestionSeed] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Drag to Resize Left Border Handler
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    const startX = e.clientX;
    const startWidth = isMaximized ? window.innerWidth * 0.85 : drawerWidth;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = startX - moveEvent.clientX;
      const minW = 360;
      const maxW = Math.min(window.innerWidth * 0.9, 1200);
      const newWidth = Math.max(minW, Math.min(maxW, startWidth + deltaX));
      setDrawerWidth(newWidth);
      setIsMaximized(false);
    };

    const onMouseUp = () => {
      setIsDragging(false);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      setDrawerWidth((latest) => {
        localStorage.setItem('vibeguard_inspector_drawer_width', String(latest));
        return latest;
      });
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleStepResize = (delta: number) => {
    setDrawerWidth(prev => {
      const minW = 360;
      const maxW = Math.min(window.innerWidth * 0.9, 1200);
      const next = Math.max(minW, Math.min(maxW, prev + delta));
      localStorage.setItem('vibeguard_inspector_drawer_width', String(next));
      return next;
    });
    setIsMaximized(false);
  };

  const handleSetPresetWidth = (width: number) => {
    setDrawerWidth(width);
    setIsMaximized(false);
    localStorage.setItem('vibeguard_inspector_drawer_width', String(width));
  };

  const handleToggleMaximize = () => {
    setIsMaximized(prev => !prev);
  };

  // Reset fix states on finding change
  useEffect(() => {
    setGeneratedFix(null);
    setFixAppliedSuccess(false);
  }, [vulnerability?.id]);

  const handleGenerateFix = async () => {
    if (!vulnerability) return;
    setIsGeneratingFix(true);
    try {
      const fix = await generateAIFix(vulnerability, activeFiles, selectedModel);
      setGeneratedFix(fix);
    } catch (err) {
      console.error('Failed to generate fix:', err);
    } finally {
      setIsGeneratingFix(false);
    }
  };

  const handleApplyFix = async () => {
    if (!vulnerability || !generatedFix) return;
    setIsApplyingFix(true);
    try {
      const res = await applyAIFix(vulnerability, generatedFix);
      if (res.success) {
        setFixAppliedSuccess(true);
      }
    } catch (err) {
      console.error('Failed to apply fix:', err);
    } finally {
      setIsApplyingFix(false);
    }
  };

  // Initialize or reset chat whenever vulnerability changes
  useEffect(() => {
    if (vulnerability) {
      const initialSuggestions = generateDynamicSuggestions(vulnerability, 0);
      setSuggestedQuestions(initialSuggestions);

      const knowledge = getSecurityKnowledge(vulnerability.type);
      const stackNote = isStackAware && projectContext.summaryString
        ? `\n\n🧩 **Auto-Detected Project Stack:** \`${projectContext.summaryString}\`\n*AI solutions will strictly utilize your project's installed packages and database models.*`
        : '';

      // Default welcome message showing detected error and suggested fixes
      setMessages([
        {
          id: 'welcome-msg',
          role: 'assistant',
          content: `### 🎯 Diagnostic & Remediation Summary
Loaded Finding: **${vulnerability.title}** in \`${vulnerability.file}\` (Line **${vulnerability.line}**).
${stackNote}

### 🔍 Root Cause Analysis
${vulnerability.why}

### 💻 Production Secure Solution
\`\`\`javascript
// ✅ Parameterized Query: Eliminates syntax interpolation
${knowledge.sampleFix.fixed}
\`\`\`

### 📚 Standards Compliance
- **Standard:** ${knowledge.standardCode}
- **CWE Identifier:** ${knowledge.cwe}

💬 Ask me anything about this flaw or how to fix it in any programming language!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          modelUsed: 'Antigravity Claude 3.7 (Thinking)',
          followUpChips: [
            "Explain this for non-technical managers & stakeholders",
            "Generate an automated Jest regression test for this fix",
            "Show me an attacker payload that attempts to bypass this fix"
          ]
        }
      ]);
    }
  }, [vulnerability?.id, isStackAware]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!vulnerability) return null;

  const knowledge: SecurityKnowledgeEntry = getSecurityKnowledge(vulnerability.type);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputPrompt;
    if (!textToSend.trim() || isTyping) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputPrompt('');
    setIsTyping(true);

    try {
      const response = await sendChatMessage(
        textToSend,
        vulnerability,
        [...messages, userMessage],
        selectedModel,
        isStackAware ? projectContext : undefined
      );

      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: response.modelUsed,
        isOffTopic: response.isOffTopic,
        followUpChips: response.suggestedQuestions
      };

      setMessages(prev => [...prev, aiMessage]);
      if (response.suggestedQuestions && response.suggestedQuestions.length > 0) {
        setSuggestedQuestions(response.suggestedQuestions);
      }
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          role: 'assistant',
          content: '⚠️ Unable to complete request. Falling back to local security rules database.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSuggestMoreQuestions = () => {
    const nextSeed = suggestionSeed + 1;
    setSuggestionSeed(nextSeed);
    const freshSuggestions = generateDynamicSuggestions(vulnerability, nextSeed);
    setSuggestedQuestions(freshSuggestions);
  };

  const currentDisplayWidth = isMaximized ? '85vw' : `${drawerWidth}px`;

  return (
    <div
      style={{ width: currentDisplayWidth, minWidth: '360px', maxWidth: '92vw' }}
      className={`relative h-full flex flex-col bg-white dark:bg-[#0d1322] border-l border-slate-200 dark:border-[#1f293d] shrink-0 shadow-2xl transition-[width] ${
        isDragging ? 'transition-none select-none' : 'duration-200'
      }`}
    >
      {/* Draggable Resizer Left Edge Bar */}
      <div
        onMouseDown={handleMouseDown}
        className={`absolute -left-1.5 top-0 bottom-0 w-3 cursor-col-resize z-50 flex items-center justify-center transition-colors group ${
          isDragging ? 'bg-cyan-500/40' : 'hover:bg-cyan-500/20'
        }`}
        title="Click and drag left/right to resize chat screen width"
      >
        <div className="w-1 h-12 rounded-full bg-slate-300 dark:bg-slate-700 group-hover:bg-cyan-500 transition-colors flex items-center justify-center">
          <GripVertical className="w-2.5 h-2.5 text-slate-500 dark:text-slate-400 group-hover:text-white" />
        </div>
      </div>

      {/* Top Header */}
      <div className="p-3 border-b border-slate-200 dark:border-[#1f293d] flex items-center justify-between bg-slate-50 dark:bg-[#0b101c] gap-2">
        <div className="flex items-center gap-2 truncate">
          <SeverityBadge severity={vulnerability.severity} size="sm" />
          <span className="text-xs font-mono font-bold text-slate-900 dark:text-white uppercase tracking-wider truncate">
            {vulnerability.type}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/20 font-mono font-bold shrink-0">
            {knowledge.cwe}
          </span>
        </div>

        {/* Screen Size Controls (Increase / Decrease / Presets / Maximize) */}
        <div className="flex items-center gap-1 shrink-0 font-mono">
          {/* Quick Step Buttons */}
          <div className="hidden sm:flex items-center bg-slate-200/80 dark:bg-slate-800/80 rounded-lg p-0.5 border border-slate-300 dark:border-slate-700 text-[10px]">
            <button
              onClick={() => handleStepResize(120)}
              className="px-1.5 py-0.5 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold flex items-center gap-0.5 transition-colors"
              title="Wider / Increase Drawer Width (+120px)"
            >
              <ChevronLeft className="w-3 h-3" />
              Wider
            </button>
            <button
              onClick={() => handleStepResize(-120)}
              className="px-1.5 py-0.5 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold flex items-center gap-0.5 transition-colors"
              title="Narrower / Decrease Drawer Width (-120px)"
            >
              Narrow
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {/* Quick Width Presets */}
          <div className="hidden md:flex items-center gap-0.5 text-[9px]">
            <button
              onClick={() => handleSetPresetWidth(480)}
              className={`px-1.5 py-1 rounded font-bold transition-all ${
                !isMaximized && drawerWidth <= 520
                  ? 'bg-cyan-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Standard Compact (480px)"
            >
              480px
            </button>
            <button
              onClick={() => handleSetPresetWidth(680)}
              className={`px-1.5 py-1 rounded font-bold transition-all ${
                !isMaximized && drawerWidth > 520 && drawerWidth <= 750
                  ? 'bg-cyan-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Medium Half-Screen (680px)"
            >
              680px
            </button>
            <button
              onClick={() => handleSetPresetWidth(900)}
              className={`px-1.5 py-1 rounded font-bold transition-all ${
                !isMaximized && drawerWidth > 750
                  ? 'bg-cyan-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Wide View (900px)"
            >
              900px
            </button>
          </div>

          {/* Maximize / Restore Button */}
          <button
            onClick={handleToggleMaximize}
            className={`p-1.5 rounded-lg border transition-colors ${
              isMaximized
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 border-transparent'
            }`}
            title={isMaximized ? 'Restore Default Width' : 'Maximize Drawer Screen Width'}
          >
            {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            title="Close Finding Inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 dark:border-[#1f293d] bg-slate-100 dark:bg-[#090d18] px-3 pt-2 gap-2 text-xs font-mono">
        <button
          onClick={() => setActiveTab('CHAT')}
          className={`pb-2 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'CHAT'
              ? 'text-cyan-700 dark:text-cyan-400 border-cyan-600 dark:border-cyan-400'
              : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          💬 Ask AI Copilot
        </button>

        <button
          onClick={() => setActiveTab('DIAGNOSTIC')}
          className={`pb-2 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'DIAGNOSTIC'
              ? 'text-purple-700 dark:text-purple-400 border-purple-600 dark:border-purple-400'
              : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          Diagnostic Overview
        </button>

        <button
          onClick={() => {
            setActiveTab('FIX');
            if (!generatedFix && !isGeneratingFix) {
              handleGenerateFix();
            }
          }}
          className={`pb-2 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'FIX'
              ? 'text-amber-500 border-amber-500'
              : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-amber-400'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
          ⚡ Fix with AI
          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-full">
            AI
          </span>
        </button>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-hidden flex flex-col">
        
        {/* ================= TAB 1: DYNAMIC AI CHATBOT ================= */}
        {activeTab === 'CHAT' && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-50/50 dark:bg-[#0a0e18]">
            {/* Model Selector Bar */}
            <div className="px-3 py-2 bg-slate-100 dark:bg-[#070a12] border-b border-slate-200 dark:border-[#1f293d] flex items-center justify-between font-mono text-[11px]">
              <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <Sparkles className="w-3 h-3 text-cyan-500" />
                <span className="font-bold">Model:</span>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="bg-white dark:bg-[#121829] border border-slate-300 dark:border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 font-mono font-bold"
                >
                  <option value="antigravity-gemini-3-8-flash">Gemini 3.8 Flash (High, Fast)</option>
                  <option value="antigravity-gemini-3-8-pro">Gemini 3.8 Pro (Extended Thinking)</option>
                  <option value="antigravity-gemini-3-7-flash">Gemini 3.7 Flash (High, Fast)</option>
                  <option value="antigravity-gemini-3-6-flash">Gemini 3.6 Flash (Medium, Fast)</option>
                  <option value="antigravity-gemini-3-1-pro">Gemini 3.1 Pro (Low)</option>
                  <option value="antigravity-claude-sonnet-4-6">Claude Sonnet 4.6 (Thinking)</option>
                  <option value="antigravity-claude-opus-4-6">Claude Opus 4.6 (Thinking)</option>
                  <option value="antigravity-gpt-oss-120b">GPT-OSS 120B (Medium)</option>
                </select>
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Online
              </span>
            </div>

            {/* Project Stack & Dependency Awareness Banner */}
            <div className="border-b border-slate-200 dark:border-[#1f293d] bg-cyan-500/5 dark:bg-cyan-950/20 text-xs font-mono">
              <div className="p-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 truncate">
                  <div className="p-1 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-400">
                    <Boxes className="w-3.5 h-3.5" />
                  </div>
                  <div className="truncate">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[10px] text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">
                        Project Stack:
                      </span>
                      <span className="text-[10px] text-slate-700 dark:text-slate-300 truncate font-semibold">
                        {projectContext.summaryString || 'Generic Stack'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setIsStackAware(!isStackAware)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                      isStackAware
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border border-slate-300 dark:border-slate-700'
                    }`}
                    title="Toggle whether AI strictly utilizes your project's installed packages and models"
                  >
                    {isStackAware ? '🧩 Stack-Aware ON' : 'Stack-Aware OFF'}
                  </button>

                  <button
                    onClick={() => setShowStackDetails(!showStackDetails)}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
                    title="View detected dependencies and database models"
                  >
                    {showStackDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Expandable Stack & Database Models Inspector */}
              {showStackDetails && (
                <div className="p-3 bg-white dark:bg-[#0b101c] border-t border-slate-200 dark:border-[#1f293d] space-y-2 text-[11px] animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#121829] border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-400 font-bold block mb-0.5">Runtime & Framework</span>
                      <span className="text-slate-800 dark:text-white font-bold">{projectContext.framework} ({projectContext.language})</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#121829] border border-slate-200 dark:border-slate-800">
                      <span className="text-slate-400 font-bold block mb-0.5">Database & ORM</span>
                      <span className="text-slate-800 dark:text-white font-bold">{projectContext.orm || 'Standard Driver'} {projectContext.database ? `(${projectContext.database})` : ''}</span>
                    </div>
                  </div>

                  {projectContext.databaseModels.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Database className="w-3 h-3 text-purple-400" /> Discovered Models:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {projectContext.databaseModels.map((m, idx) => (
                          <div key={idx} className="px-2 py-1 rounded bg-purple-500/10 border border-purple-500/20 text-purple-800 dark:text-purple-300 text-[10px]">
                            <strong>{m.name}</strong>: <span className="opacity-80 font-sans">{m.fields.join(', ')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {projectContext.allDependencies.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Boxes className="w-3 h-3 text-cyan-400" /> Installed Dependencies ({projectContext.allDependencies.length}):
                      </span>
                      <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pr-1">
                        {projectContext.allDependencies.slice(0, 25).map((d, idx) => (
                          <span key={idx} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[9px]">
                            {d}
                          </span>
                        ))}
                        {projectContext.allDependencies.length > 25 && (
                          <span className="px-1.5 py-0.5 rounded text-slate-400 text-[9px]">+{projectContext.allDependencies.length - 25} more</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Link to Dedicated Video & Docs Hub */}
            <div className="px-3 py-1.5 bg-rose-500/10 border-b border-rose-500/20 text-[10px] font-mono text-rose-700 dark:text-rose-300 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Video className="w-3 h-3 text-rose-500" />
                Want YouTube tutorials & OWASP docs?
              </span>
              {onNavigateToLearningHub && (
                <button
                  onClick={onNavigateToLearningHub}
                  className="font-bold underline hover:text-rose-400 flex items-center gap-0.5"
                >
                  Open Video Hub ➔
                </button>
              )}
            </div>

            {/* Chat Messages Stream */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        msg.isOffTopic
                          ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                          : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      }`}>
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                    )}

                    <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs ${
                      isUser
                        ? 'bg-cyan-600 text-white rounded-br-none shadow-sm'
                        : msg.isOffTopic
                        ? 'bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-500/30 text-amber-950 dark:text-amber-200 rounded-bl-none shadow-sm'
                        : 'bg-white dark:bg-[#111728] border border-slate-200 dark:border-[#1f293d] text-slate-900 dark:text-slate-200 rounded-bl-none shadow-sm'
                    }`}>
                      {/* Structured Message Content */}
                      <StructuredMessageRenderer content={msg.content} />

                      {/* ✨ Dynamic Smart Follow-up Chips */}
                      {!isUser && msg.followUpChips && msg.followUpChips.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80 space-y-1.5 animate-in fade-in duration-200">
                          <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-400">
                            <Sparkles className="w-3 h-3 text-cyan-500 animate-pulse" />
                            <span>Suggested Next Questions:</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.followUpChips.map((chip, chipIdx) => (
                              <button
                                key={chipIdx}
                                onClick={() => handleSendMessage(chip)}
                                className="text-[10px] text-left px-2 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border border-cyan-500/25 hover:border-cyan-500 font-sans font-medium transition-all truncate max-w-full hover:scale-[1.01]"
                                title={`Ask: "${chip}"`}
                              >
                                ✨ {chip}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Message Timestamp & Model Footer */}
                      <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-200/50 dark:border-slate-800/80 text-[9px] font-mono opacity-70">
                        <span>{msg.timestamp}</span>
                        {!isUser && msg.modelUsed && (
                          <span className="text-[9px] text-cyan-600 dark:text-cyan-400 font-bold">
                            via {msg.modelUsed}
                          </span>
                        )}
                      </div>
                    </div>

                    {isUser && (
                      <div className="w-6 h-6 rounded-lg bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Typing Animation */}
              {isTyping && (
                <div className="flex gap-2.5 items-center text-xs text-slate-400 font-mono">
                  <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="bg-white dark:bg-[#111728] border border-slate-200 dark:border-[#1f293d] px-3 py-2 rounded-2xl rounded-bl-none flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.4s]" />
                    <span className="ml-1 text-[11px] text-cyan-500 font-bold">Reasoning fix...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Dynamic Question Chips & Suggest More Button */}
            <div className="p-2.5 bg-slate-100 dark:bg-[#070a12] border-t border-slate-200 dark:border-[#1f293d] space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1">
                  <Lightbulb className="w-3 h-3 text-amber-400" />
                  Suggested Questions:
                </span>
                <button
                  onClick={handleSuggestMoreQuestions}
                  className="px-2 py-0.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-bold flex items-center gap-1 transition-all"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  ✨ Suggest More
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q)}
                    className="text-[10px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#121829] hover:bg-cyan-50 dark:hover:bg-cyan-950/40 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 text-slate-800 dark:text-slate-300 font-sans text-left transition-all truncate max-w-full"
                  >
                    💬 {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Box */}
            <div className="p-3 bg-white dark:bg-[#0d1322] border-t border-slate-200 dark:border-[#1f293d]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputPrompt}
                  onChange={(e) => setInputPrompt(e.target.value)}
                  placeholder={`Ask about ${vulnerability.type} or how to fix...`}
                  className="flex-1 bg-slate-100 dark:bg-[#121829] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!inputPrompt.trim() || isTyping}
                  className="p-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white transition-all shadow-sm"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================= TAB 2: DIAGNOSTIC DETAILS (WHAT, WHY, RISK) ================= */}
        {activeTab === 'DIAGNOSTIC' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs font-sans">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                {vulnerability.title}
              </h3>
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#090d18] border border-slate-300 dark:border-[#1f293d] font-mono text-[11px] text-slate-800 dark:text-slate-300">
                <span>File: <strong className="text-cyan-700 dark:text-cyan-400">{vulnerability.file}</strong></span>
                <span className="ml-3">Line: <strong className="text-rose-700 dark:text-rose-400">{vulnerability.line}</strong></span>
              </div>
            </div>

            {/* WHAT */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#141b2c] border border-slate-300 dark:border-[#1f293d] space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-cyan-700 dark:text-cyan-400 block">
                WHAT WAS DETECTED:
              </span>
              <p className="text-slate-900 dark:text-slate-200 leading-relaxed font-normal">
                {vulnerability.description}
              </p>
            </div>

            {/* WHY */}
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-rose-700 dark:text-rose-400 block">
                WHY IT'S A SECURITY RISK:
              </span>
              <p className="text-rose-950 dark:text-rose-200/90 leading-relaxed">
                {vulnerability.why}
              </p>
            </div>

            {/* RISK */}
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-amber-800 dark:text-amber-400 block">
                EXPLOITATION IMPACT:
              </span>
              <p className="text-amber-950 dark:text-amber-200/90 leading-relaxed">
                {vulnerability.risk}
              </p>
            </div>

            {/* RECOMMENDATION */}
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-emerald-800 dark:text-emerald-400 block">
                REMEDIATION GUIDANCE:
              </span>
              <p className="text-emerald-950 dark:text-emerald-200/90 leading-relaxed">
                {vulnerability.recommendation}
              </p>
            </div>

            {/* Code Snippet Box */}
            {vulnerability.codeSnippet && (
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-slate-700 dark:text-slate-400 block mb-1">
                  Vulnerable Line Snippet:
                </span>
                <pre className="p-3 rounded-xl bg-[#090d18] border border-rose-500/30 text-rose-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap shadow-inner">
                  {vulnerability.codeSnippet}
                </pre>
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-400 font-mono pt-2 border-t border-slate-200 dark:border-[#1f293d]">
              <Cpu className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Engine: <strong className="text-slate-900 dark:text-white font-bold">{vulnerability.detectedBy}</strong></span>
            </div>
          </div>
        )}

        {/* ================= TAB 3: AI SECURE FIX & DIFF ================= */}
        {activeTab === 'FIX' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-xs">
            {/* Header info */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#090d18] border border-amber-500/30 space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                  <span className="font-bold text-slate-900 dark:text-white text-xs">AI Autonomous Fix Synthesizer</span>
                </div>
                <SeverityBadge severity={vulnerability.severity} size="sm" />
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-sans">
                Target: <strong className="text-cyan-600 dark:text-cyan-400 font-mono">{vulnerability.file}:{vulnerability.line}</strong>
              </p>
            </div>

            {/* Success Banner */}
            {fixAppliedSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-500/15 border-2 border-emerald-500/50 text-emerald-900 dark:text-emerald-200 text-xs space-y-2.5 animate-in zoom-in-95">
                <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>AI Secure Fix Successfully Applied & Verified!</span>
                </div>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300/80 font-sans">
                  The code in <strong className="font-mono">{vulnerability.file}</strong> has been updated. Project security score recalculated.
                </p>

                {/* Prominent View & Download PDF Report Button */}
                <div className="pt-1">
                  <button
                    onClick={() => setShowReportModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-mono font-black text-xs shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-slate-950" />
                    <span>📄 View & Download Before/After PDF Report</span>
                  </button>
                </div>
              </div>
            )}

            {/* Generating Loading State */}
            {isGeneratingFix && (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-[#090d18] border border-cyan-500/30 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-cyan-500 animate-spin mx-auto" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Synthesizing Secure Patch...</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto font-sans">
                  AI is analyzing AST nodes, taint sinks, and synthesizing drop-in replacement code.
                </p>
              </div>
            )}

            {/* Fix Content & Diff */}
            {generatedFix && !isGeneratingFix && (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Explanation Card */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#1f293d] space-y-2">
                  <span className="text-[10px] uppercase font-bold text-cyan-600 dark:text-cyan-400 block">
                    What Changed & Why:
                  </span>
                  <p className="text-slate-800 dark:text-slate-200 text-xs font-sans leading-relaxed">
                    {generatedFix.explanation}
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300 text-[11px] font-sans leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-800">
                    🛡️ <strong>Security Justification:</strong> {generatedFix.whyThisFix}
                  </p>
                </div>

                {/* Monaco Diff Viewer */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                    Before vs After (AI Secure Patch):
                  </span>
                  <DiffViewer
                    originalCode={generatedFix.originalCode || vulnerability.codeSnippet || ''}
                    modifiedCode={generatedFix.proposedCode}
                    height="200px"
                  />
                </div>

                {/* Apply Button */}
                <div className="pt-2 flex items-center gap-2">
                  <button
                    onClick={handleApplyFix}
                    disabled={isApplyingFix || fixAppliedSuccess}
                    className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-mono font-extrabold text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isApplyingFix ? 'Applying Fix to File...' : fixAppliedSuccess ? 'Fix Applied & Verified ✓' : 'Approve & Apply AI Fix to Code'}</span>
                  </button>

                  <button
                    onClick={() => setShowReportModal(true)}
                    className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-cyan-600 dark:text-cyan-400 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer flex items-center gap-1.5"
                    title="View Before vs After Report (PDF)"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span className="hidden sm:inline text-xs font-bold font-mono">Report</span>
                  </button>

                  <button
                    onClick={handleGenerateFix}
                    disabled={isGeneratingFix}
                    className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                    title="Regenerate alternative AI fix"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Empty state if not generated yet */}
            {!generatedFix && !isGeneratingFix && (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-[#090d18] border border-slate-200 dark:border-slate-800 text-center space-y-4">
                <Sparkles className="w-10 h-10 text-amber-500 mx-auto" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">AI Remediation Ready</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto font-sans">
                  Click below to generate a secure drop-in patch for <strong className="text-slate-900 dark:text-white">{vulnerability.type}</strong>.
                </p>
                <button
                  onClick={handleGenerateFix}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-mono font-bold text-xs shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] cursor-pointer"
                >
                  ⚡ Generate Secure Fix with AI
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Security Audit Report Modal */}
      <SecurityAuditReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        project={activeProject}
        vulnerabilities={vulnerabilities}
        targetVuln={vulnerability}
        appliedFix={generatedFix}
      />
    </div>
  );
};
