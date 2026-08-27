import React, { useState, useEffect, useRef } from 'react';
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
  ArrowUpRight
} from 'lucide-react';
import { Vulnerability } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { getSecurityKnowledge, SecurityKnowledgeEntry } from '../../lib/securityKnowledgeHub';
import {
  sendChatMessage,
  generateDynamicSuggestions,
  ChatMessage
} from '../../lib/vibeGuardChatService';
import { StructuredMessageRenderer } from '../chat/StructuredMessageRenderer';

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
  const [activeTab, setActiveTab] = useState<'CHAT' | 'DIAGNOSTIC'>('CHAT');

  // Chatbot State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<string>('antigravity-claude-3-7-sonnet');
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [suggestionSeed, setSuggestionSeed] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize or reset chat whenever vulnerability changes
  useEffect(() => {
    if (vulnerability) {
      const initialSuggestions = generateDynamicSuggestions(vulnerability, 0);
      setSuggestedQuestions(initialSuggestions);

      const knowledge = getSecurityKnowledge(vulnerability.type);

      // Default welcome message showing detected error and suggested fixes
      setMessages([
        {
          id: 'welcome-msg',
          role: 'assistant',
          content: `### 🎯 Diagnostic & Remediation Summary
Loaded Finding: **${vulnerability.title}** in \`${vulnerability.file}\` (Line **${vulnerability.line}**).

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
          modelUsed: 'Antigravity Claude 3.7 (Thinking)'
        }
      ]);
    }
  }, [vulnerability?.id]);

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
        selectedModel
      );

      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: response.modelUsed,
        isOffTopic: response.isOffTopic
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

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#0d1322] border-l border-slate-200 dark:border-[#1f293d] w-[420px] md:w-[460px] shrink-0 shadow-2xl transition-colors">
      {/* Top Header */}
      <div className="p-3.5 border-b border-slate-200 dark:border-[#1f293d] flex items-center justify-between bg-slate-50 dark:bg-[#0b101c]">
        <div className="flex items-center gap-2 truncate">
          <SeverityBadge severity={vulnerability.severity} size="sm" />
          <span className="text-xs font-mono font-bold text-slate-900 dark:text-white uppercase tracking-wider truncate">
            {vulnerability.type}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/20 font-mono font-bold shrink-0">
            {knowledge.cwe}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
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
          💬 Ask AI Chatbot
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
                  className="bg-white dark:bg-[#121829] border border-slate-300 dark:border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="antigravity-claude-3-7-sonnet">Antigravity Claude 3.7 (Thinking)</option>
                  <option value="antigravity-claude-3-6-sonnet">Antigravity Claude 3.6 (IaC & AST)</option>
                  <option value="antigravity-claude-3-5-sonnet">Antigravity Claude 3.5 (Security Logic)</option>
                  <option value="antigravity-pro">Antigravity AI Pro</option>
                  <option value="antigravity-flash">Antigravity AI Flash (Fast)</option>
                  <option value="gemini-1.5-pro">Google Gemini 1.5 Pro</option>
                </select>
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Online
              </span>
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
      </div>
    </div>
  );
};
