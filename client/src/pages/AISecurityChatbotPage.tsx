import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  User,
  Send,
  Sparkles,
  Flame,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  Search,
  Code2,
  Copy,
  Check,
  Trash2,
  Filter,
  ArrowRight,
  ExternalLink,
  Cpu
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { Vulnerability } from '../types';
import { SeverityBadge } from '../components/common/SeverityBadge';
import { getSecurityKnowledge, SecurityKnowledgeEntry } from '../lib/securityKnowledgeHub';
import {
  sendChatMessage,
  generateDynamicSuggestions,
  ChatMessage
} from '../lib/vibeGuardChatService';
import { StructuredMessageRenderer } from '../components/chat/StructuredMessageRenderer';

export const AISecurityChatbotPage: React.FC = () => {
  const { activeProject, vulnerabilities } = useProject();
  const [selectedVuln, setSelectedVuln] = useState<Vulnerability | null>(null);
  const [searchErrorQuery, setSearchErrorQuery] = useState<string>('');
  
  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<string>('antigravity-claude-3-7-sonnet');
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [suggestionSeed, setSuggestionSeed] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Filter vulnerabilities by search query
  const filteredVulnerabilities = vulnerabilities.filter(v =>
    v.title.toLowerCase().includes(searchErrorQuery.toLowerCase()) ||
    v.type.toLowerCase().includes(searchErrorQuery.toLowerCase()) ||
    v.file.toLowerCase().includes(searchErrorQuery.toLowerCase())
  );

  // Initialize selected vulnerability on page load
  useEffect(() => {
    if (vulnerabilities.length > 0 && !selectedVuln) {
      handleSelectError(vulnerabilities[0]);
    } else if (vulnerabilities.length === 0 && !selectedVuln) {
      // Default demo finding if no scan yet
      const fallbackVuln: Vulnerability = {
        id: 'demo-sqli',
        scanId: 'demo-scan',
        projectId: activeProject?.id || 'demo',
        file: 'src/routes/auth.js',
        line: 24,
        severity: 'CRITICAL',
        type: 'SQL_INJECTION',
        title: 'SQL Injection via String Concatenation',
        description: 'Unescaped user input interpolated directly into a SQL query string.',
        why: 'Allows malicious users to manipulate database query logic, bypass authentication, or extract entire database tables.',
        risk: 'Full database compromise and data breach.',
        recommendation: 'Use parameterized queries, prepared statements, or an ORM like Prisma/TypeORM.',
        codeSnippet: `const sql = "SELECT * FROM users WHERE user = '" + req.body.u + "'";`,
        detectedBy: 'Antigravity Claude 3.7 (Thinking)',
        status: 'OPEN',
        created_at: new Date().toISOString()
      };
      handleSelectError(fallbackVuln);
    }
  }, [vulnerabilities.length]);

  // When user clicks an error on the left list, auto-populate chatbot with structured greeting and remediation suggestion
  const handleSelectError = (vuln: Vulnerability) => {
    setSelectedVuln(vuln);
    const knowledge: SecurityKnowledgeEntry = getSecurityKnowledge(vuln.type);
    const initialSuggestions = generateDynamicSuggestions(vuln, 0);
    setSuggestedQuestions(initialSuggestions);

    setMessages([
      {
        id: `intro-${Date.now()}`,
        role: 'assistant',
        content: `### 🎯 Diagnostic & Remediation Summary
Loaded Context: **${vuln.title}** in \`${vuln.file}\` (Line **${vuln.line}**).

### 🔍 Root Cause Analysis
${vuln.why}

### 💻 Production Secure Solution
\`\`\`javascript
// ✅ Parameterized Query: Eliminates syntax interpolation
${knowledge.sampleFix.fixed}
\`\`\`

### 📚 Official Standard Compliance
- **Standard:** ${knowledge.standardCode}
- **CWE Identifier:** ${knowledge.cwe}

💬 **You can ask me any question!** Feel free to ask how to rewrite this in Python/Java/Go, how to write test cases, or general security architecture questions.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'Antigravity Claude 3.7 (Thinking)'
      }
    ]);
  };

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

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
      const activeContextVuln = selectedVuln || vulnerabilities[0] || {
        id: 'general',
        scanId: 'general',
        projectId: 'general',
        file: 'application',
        line: 1,
        severity: 'HIGH',
        type: 'SECURITY_QUERY',
        title: 'Security Analysis',
        description: 'General security and code query',
        why: 'Insecure implementation analysis',
        risk: 'Security risk',
        recommendation: 'Follow OWASP best practices',
        detectedBy: 'VibeGuard AI',
        status: 'OPEN',
        created_at: new Date().toISOString()
      };

      const response = await sendChatMessage(
        textToSend,
        activeContextVuln,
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
          content: '⚠️ Unable to complete AI request. Local rule engine response is active.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSuggestMore = () => {
    if (!selectedVuln) return;
    const nextSeed = suggestionSeed + 1;
    setSuggestionSeed(nextSeed);
    const fresh = generateDynamicSuggestions(selectedVuln, nextSeed);
    setSuggestedQuestions(fresh);
  };

  const handleClearChat = () => {
    if (selectedVuln) {
      handleSelectError(selectedVuln);
    } else {
      setMessages([]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner - High Contrast in both Dark & Light Themes */}
      <div className="rounded-2xl bg-slate-900 dark:bg-[#0d1527] border border-cyan-500/30 p-6 shadow-xl relative overflow-hidden text-white">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-400">
                <Bot className="w-5 h-5" />
              </div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                Autonomous Security Pair Programmer
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight font-mono">
              AI Security Chatbot & Remediation Assistant
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl font-sans">
              Click any detected error on the left to automatically inspect the fix and chat freely with Antigravity AI models (Claude 3.7 Thinking, Pro, Flash, Gemini).
            </p>
          </div>

          {/* Model Switcher & Status */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 font-mono text-xs text-slate-200 shadow-sm">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="font-bold">Model:</span>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value="antigravity-claude-3-7-sonnet">Antigravity Claude 3.7 (Thinking)</option>
                <option value="antigravity-claude-3-6-sonnet">Antigravity Claude 3.6 (IaC & AST)</option>
                <option value="antigravity-claude-3-5-sonnet">Antigravity Claude 3.5 (Security Logic)</option>
                <option value="antigravity-pro">Antigravity AI Pro</option>
                <option value="antigravity-flash">Antigravity AI Flash (Fast)</option>
                <option value="gemini-1.5-pro">Google Gemini 1.5 Pro</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Interface: Left Errors List + Right Chatbot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[720px]">
        
        {/* Left Column: All Detected Errors in Project */}
        <div className="lg:col-span-4 flex flex-col h-full rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] shadow-sm overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-[#1f293d] bg-slate-50 dark:bg-[#090d18] flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-slate-800 dark:text-white">
              <Flame className="w-4 h-4 text-rose-400" />
              <span>Project Errors ({vulnerabilities.length})</span>
            </div>
            {activeProject && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 font-bold">
                Score: {activeProject.securityScore}/100
              </span>
            )}
          </div>

          {/* Search Box */}
          <div className="p-3 border-b border-slate-200 dark:border-[#1f293d] bg-white dark:bg-[#0d1322]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchErrorQuery}
                onChange={(e) => setSearchErrorQuery(e.target.value)}
                placeholder="Filter errors by title, file, or type..."
                className="w-full bg-slate-100 dark:bg-[#121829] border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Error List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {filteredVulnerabilities.length > 0 ? (
              filteredVulnerabilities.map((vuln) => {
                const isSelected = selectedVuln?.id === vuln.id;
                return (
                  <div
                    key={vuln.id}
                    onClick={() => handleSelectError(vuln)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-950 dark:text-white shadow-md shadow-cyan-500/10 font-bold'
                        : 'bg-slate-50 dark:bg-[#111728] border-slate-200 dark:border-[#1f293d] hover:border-slate-400 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <SeverityBadge severity={vuln.severity} size="sm" />
                      <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 font-bold truncate ml-2">
                        {vuln.file}:{vuln.line}
                      </span>
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate mt-1">
                      {vuln.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-sans">
                      {vuln.description}
                    </p>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200 dark:border-slate-800/60 text-[10px] font-mono">
                      <span className="text-slate-400 uppercase">{vuln.type}</span>
                      <span className="text-cyan-600 dark:text-cyan-400 flex items-center gap-1 font-bold">
                        Ask AI ➔
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-slate-400 font-mono text-xs">
                <ShieldCheck className="w-8 h-8 mx-auto text-emerald-400 mb-2" />
                No errors found matching search.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Full Interactive AI Chat Interface */}
        <div className="lg:col-span-8 flex flex-col h-full rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] shadow-sm overflow-hidden">
          
          {/* Chat Header */}
          <div className="p-4 border-b border-slate-200 dark:border-[#1f293d] bg-slate-50 dark:bg-[#090d18] flex items-center justify-between">
            <div className="flex items-center gap-2.5 truncate">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Bot className="w-4 h-4" />
              </div>
              <div className="truncate">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white font-mono flex items-center gap-2">
                  Active Context: {selectedVuln ? selectedVuln.title : 'General Security Assistant'}
                  {selectedVuln && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-normal">
                      {selectedVuln.file}:{selectedVuln.line}
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans">
                  Powered by {selectedModel} • Structured Security & Code Remediation
                </p>
              </div>
            </div>

            <button
              onClick={handleClearChat}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-rose-500 bg-white dark:bg-[#121829] hover:text-rose-400 text-slate-600 dark:text-slate-400 font-mono text-xs flex items-center gap-1.5 transition-all"
              title="Reset Conversation"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Chat
            </button>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-[#0a0e18]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.isOffTopic
                        ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                        : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                    }`}>
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-[85%] rounded-2xl p-4 text-xs ${
                    isUser
                      ? 'bg-cyan-600 text-white rounded-br-none shadow-md'
                      : msg.isOffTopic
                      ? 'bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-500/30 text-amber-950 dark:text-amber-200 rounded-bl-none shadow-sm'
                      : 'bg-white dark:bg-[#111728] border border-slate-200 dark:border-[#1f293d] text-slate-900 dark:text-slate-200 rounded-bl-none shadow-sm'
                  }`}>
                    {/* Rich Structured Message Body */}
                    <StructuredMessageRenderer content={msg.content} />

                    {/* Footer Info */}
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-[10px] font-mono opacity-75">
                      <span className="text-slate-500 dark:text-slate-400">{msg.timestamp}</span>
                      {!isUser && msg.modelUsed && (
                        <span className="text-cyan-700 dark:text-cyan-400 font-bold">
                          via {msg.modelUsed}
                        </span>
                      )}
                    </div>
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-xl bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-3 items-center text-xs text-slate-400 font-mono">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white dark:bg-[#111728] border border-slate-200 dark:border-[#1f293d] px-4 py-2.5 rounded-2xl rounded-bl-none flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.4s]" />
                  <span className="ml-2 text-xs text-cyan-400 font-bold">Antigravity AI is reasoning solution...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Dynamic Suggested Question Chips */}
          <div className="p-3 bg-slate-100 dark:bg-[#070a12] border-t border-slate-200 dark:border-[#1f293d] space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-600 dark:text-slate-400 font-bold flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                Suggested Questions for {selectedVuln?.type || 'Current Error'}:
              </span>
              <button
                onClick={handleSuggestMore}
                className="px-2.5 py-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-bold flex items-center gap-1 transition-all"
              >
                <RefreshCw className="w-3 h-3" />
                ✨ Suggest More
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  className="text-xs px-3 py-1.5 rounded-xl bg-white dark:bg-[#121829] hover:bg-cyan-50 dark:hover:bg-cyan-950/40 border border-slate-200 dark:border-slate-800 hover:border-cyan-500 text-slate-800 dark:text-slate-300 font-sans text-left transition-all truncate max-w-full shadow-sm"
                >
                  💬 {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input Box */}
          <div className="p-4 bg-white dark:bg-[#0d1322] border-t border-slate-200 dark:border-[#1f293d]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-3"
            >
              <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                placeholder="Ask any question to VibeGuard AI (e.g. how to fix, explain in Python, test cases)..."
                className="flex-1 bg-slate-100 dark:bg-[#121829] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition-colors"
              />
              <button
                type="submit"
                disabled={!inputPrompt.trim() || isTyping}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-40 text-white font-mono text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-cyan-500/20"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
};
