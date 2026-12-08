import React, { useState } from 'react';
import {
  Video,
  BookOpen,
  RefreshCw,
  Search,
  ExternalLink,
  Play,
  ShieldCheck,
  Flame,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  Layers,
  Code2,
  Filter,
  Check,
  Copy,
  GraduationCap,
  Tv,
  Globe
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import {
  SECURITY_KNOWLEDGE_MAP,
  getSecurityKnowledge,
  SecurityKnowledgeEntry,
  VideoTutorial
} from '../lib/securityKnowledgeHub';
import { SeverityBadge } from '../components/common/SeverityBadge';

export const SecurityLearningHubPage: React.FC = () => {
  const { activeProject, vulnerabilities } = useProject();
  const [activeSubTab, setActiveSubTab] = useState<'VIDEOS' | 'DOCS'>('VIDEOS');
  const [selectedVulnType, setSelectedVulnType] = useState<string>('SQL_INJECTION');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeVideoIndex, setActiveVideoIndex] = useState<number>(0);
  const [refreshSeed, setRefreshSeed] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshFeedback, setRefreshFeedback] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Available vulnerability types from active findings or full library
  const activeTypes = Array.from(new Set(vulnerabilities.map(v => v.type)));
  const allLibraryTypes = Object.keys(SECURITY_KNOWLEDGE_MAP);
  const displayTypes = Array.from(new Set([...activeTypes, ...allLibraryTypes]));

  // Filter types by search
  const filteredTypes = displayTypes.filter(t =>
    t.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (SECURITY_KNOWLEDGE_MAP[t]?.standardName || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentKnowledge: SecurityKnowledgeEntry = getSecurityKnowledge(selectedVulnType, refreshSeed);
  const currentVideo: VideoTutorial | undefined =
    currentKnowledge.videoTutorials[activeVideoIndex % Math.max(1, currentKnowledge.videoTutorials.length)] ||
    currentKnowledge.videoTutorials[0];

  const handleRefresh = () => {
    setIsRefreshing(true);
    const nextSeed = refreshSeed + 1;
    setRefreshSeed(nextSeed);
    setActiveVideoIndex(prev => (prev + 1) % Math.max(1, currentKnowledge.videoTutorials.length));
    setRefreshFeedback(`✨ Fresh Pack #${(nextSeed % 5) + 1} Loaded!`);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 350);
    setTimeout(() => {
      setRefreshFeedback('');
    }, 2800);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner - High Contrast in both Dark & Light Themes */}
      <div className="rounded-2xl bg-slate-900 dark:bg-[#0d1527] border border-cyan-500/30 p-6 shadow-xl relative overflow-hidden text-white">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-400">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                Security Knowledge & Standards Portal
              </span>
              {refreshFeedback && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold animate-pulse">
                  {refreshFeedback}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight font-mono">
              Learning Hub: Video Tutorials & Official Docs
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl font-sans">
              Switch between curated YouTube video tutorials and verified company documentation (OWASP, MDN, AWS, NIST) for all detected security errors.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 font-mono text-xs font-bold flex items-center gap-2 transition-all shadow-md active:scale-95"
              title="Rotate and load fresh video tutorials, official docs, and community discussions"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
              {isRefreshing ? 'Loading Fresh Packs...' : `🔄 Refresh Suggestions (Pack #${(refreshSeed % 5) + 1})`}
            </button>
          </div>
        </div>

        {/* Big Sub-Tab Switcher: VIDEOS vs OFFICIAL DOCS */}
        <div className="mt-6 pt-4 border-t border-slate-700/80 flex items-center gap-3">
          <button
            onClick={() => setActiveSubTab('VIDEOS')}
            className={`px-5 py-2.5 rounded-xl font-mono text-xs font-bold flex items-center gap-2 transition-all shadow-sm ${
              activeSubTab === 'VIDEOS'
                ? 'bg-rose-600 text-white shadow-rose-600/40 border border-rose-400 ring-2 ring-rose-500/30'
                : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-600'
            }`}
          >
            <Tv className="w-4 h-4" />
            🎥 1. Video Tutorials & Code Fixes
          </button>

          <button
            onClick={() => setActiveSubTab('DOCS')}
            className={`px-5 py-2.5 rounded-xl font-mono text-xs font-bold flex items-center gap-2 transition-all shadow-sm ${
              activeSubTab === 'DOCS'
                ? 'bg-emerald-600 text-white shadow-emerald-600/40 border border-emerald-400 ring-2 ring-emerald-500/30'
                : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-600'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            📚 2. Verified Official Docs & Community
          </button>
        </div>
      </div>

      {/* Main 2-Column Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Vulnerability Topics Selector */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] shadow-sm">
            <div className="flex items-center justify-between mb-3 font-mono text-xs font-bold text-slate-800 dark:text-white">
              <span className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-cyan-500" />
                Select Security Flaw ({filteredTypes.length})
              </span>
              {activeProject && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/20">
                  {vulnerabilities.length} in Project
                </span>
              )}
            </div>

            {/* Search Input */}
            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter topics (e.g. SQLi, XSS, CORS)..."
                className="w-full bg-slate-100 dark:bg-[#121829] border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* List of Topic Buttons */}
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredTypes.map((type) => {
                const info = getSecurityKnowledge(type);
                const isSelected = selectedVulnType === type;
                const isDetectedInProject = vulnerabilities.some(v => v.type === type);

                return (
                  <button
                    key={type}
                    onClick={() => {
                      setSelectedVulnType(type);
                      setActiveVideoIndex(0);
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-950 dark:text-white shadow-sm shadow-cyan-500/10 font-bold'
                        : 'bg-slate-50 dark:bg-[#111728] border-slate-200 dark:border-[#1f293d] hover:border-slate-400 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="truncate">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-mono text-xs font-bold truncate">{type}</span>
                        {isDetectedInProject && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" title="Detected in active project" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {info.standardName}
                      </p>
                    </div>

                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0 ml-2">
                      {info.cwe}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Sub-Tab Views */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Active Topic Summary Pill */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/20 font-mono text-xs font-bold">
                  {currentKnowledge.cwe}
                </span>
                <span className="text-xs font-mono text-cyan-400 font-bold">
                  {currentKnowledge.standardCode}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white font-mono mt-1">
                {currentKnowledge.standardName}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Viewing: <strong className="text-slate-800 dark:text-white">{activeSubTab === 'VIDEOS' ? '🎥 Video Tutorials' : '📚 Official Docs'}</strong>
              </span>
            </div>
          </div>

          {/* ================= VIEW 1: VIDEO TUTORIALS & CODE REMEDIATION ================= */}
          {activeSubTab === 'VIDEOS' && (
            <div className="space-y-6">
              
              {/* Featured Video Player Card */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
                    <Tv className="w-4 h-4 text-rose-500" />
                    Auto-Suggested Video Tutorial
                  </h3>
                  <a
                    href={`https://www.youtube.com/results?search_query=how+to+fix+${encodeURIComponent(selectedVulnType)}+vulnerability`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono font-bold text-rose-500 hover:text-rose-400 flex items-center gap-1"
                  >
                    Search YouTube ↗
                  </a>
                </div>

                {/* Video Player Card / YouTube Launch */}
                <div className="rounded-2xl overflow-hidden border border-rose-500/30 bg-black shadow-2xl">
                  {currentVideo?.embedId ? (
                    <div className="relative aspect-video w-full">
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${currentVideo.embedId}?rel=0`}
                        title={currentVideo.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : null}

                  {/* High-def Video Launch Banner */}
                  <div className="p-5 bg-gradient-to-br from-[#120b18] via-[#0b101c] to-[#0a0f1d] border-t border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1 truncate">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-mono font-bold">
                          {currentVideo?.level || 'Tutorial'}
                        </span>
                        <span className="text-slate-400 text-xs font-mono">
                          Duration: {currentVideo?.duration} • By {currentVideo?.channel}
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-sm font-mono truncate">{currentVideo?.title}</h4>
                      <p className="text-xs text-slate-400 max-w-xl font-sans">{currentVideo?.description}</p>
                    </div>

                    <a
                      href={currentVideo?.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-rose-600/30 shrink-0"
                    >
                      <Play className="w-4 h-4 fill-current" /> Watch on YouTube Fullscreen ↗
                    </a>
                  </div>
                </div>

                {/* Playlist Selector Cards */}
                {currentKnowledge.videoTutorials.length > 1 && (
                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-mono font-bold uppercase text-slate-500 dark:text-slate-400">
                      More Video Explanations for {selectedVulnType}:
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {currentKnowledge.videoTutorials.map((vid, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveVideoIndex(idx)}
                          className={`p-3 rounded-xl border text-left flex items-center justify-between font-mono text-xs transition-all ${
                            activeVideoIndex === idx
                              ? 'bg-rose-500/15 border-rose-500 text-white shadow-sm'
                              : 'bg-slate-50 dark:bg-[#111728] border-slate-200 dark:border-slate-800 hover:border-slate-600 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Play className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate font-bold">{vid.title}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-2">{vid.duration}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Step-by-Step Fix Guide & Code Comparison */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] space-y-4 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Step-by-Step Fix Instructions
                </h3>

                <div className="space-y-2">
                  {currentKnowledge.stepByStepGuide.map((step, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-[#111728] border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-sans">{step}</p>
                    </div>
                  ))}
                </div>

                {/* Code Solution */}
                <div className="rounded-xl border border-slate-300 dark:border-[#1f293d] overflow-hidden bg-slate-50 dark:bg-[#0a0e18]">
                  <div className="p-3 bg-slate-100 dark:bg-[#070a12] border-b border-slate-300 dark:border-[#1f293d] flex items-center justify-between font-mono text-xs">
                    <span className="text-slate-800 dark:text-slate-200 font-bold">Code Solution (Before vs After)</span>
                    <button
                      onClick={() => handleCopyCode(currentKnowledge.sampleFix.fixed)}
                      className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-emerald-500/20 text-slate-700 dark:text-slate-300 hover:text-emerald-400 flex items-center gap-1.5 transition-all text-xs font-mono"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? 'Copied!' : 'Copy Fix Code'}
                    </button>
                  </div>

                  <div className="p-3 bg-rose-50/50 dark:bg-rose-950/15 border-b border-rose-200 dark:border-rose-900/30 font-mono text-xs">
                    <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400 block mb-1">
                      ❌ Vulnerable Implementation:
                    </span>
                    <pre className="text-rose-900 dark:text-rose-300 whitespace-pre-wrap overflow-x-auto">
                      {currentKnowledge.sampleFix.original}
                    </pre>
                  </div>

                  <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/15 font-mono text-xs">
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                      ✅ Secure Remediation:
                    </span>
                    <pre className="text-emerald-900 dark:text-emerald-300 whitespace-pre-wrap overflow-x-auto">
                      {currentKnowledge.sampleFix.fixed}
                    </pre>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ================= VIEW 2: VERIFIED OFFICIAL DOCS & COMMUNITY ================= */}
          {activeSubTab === 'DOCS' && (
            <div className="space-y-6">
              
              {/* Verified Official Documentation */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-500" />
                    Verified Official Company Documentation
                  </h3>
                  <a
                    href={`https://cheatsheetseries.owasp.org/search.html?q=${encodeURIComponent(selectedVulnType)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    Search OWASP ↗
                  </a>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 font-sans">
                  Official engineering guidelines and security standards published by **OWASP**, **Mozilla MDN**, **AWS**, and **NIST**.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentKnowledge.officialDocs.map((doc, idx) => (
                    <a
                      key={idx}
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-4 rounded-xl bg-slate-50 dark:bg-[#111728] hover:bg-slate-100 dark:hover:bg-[#151f36] border border-slate-200 dark:border-[#1f293d] hover:border-emerald-500/40 block transition-all group shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-emerald-400 flex items-center gap-1.5 transition-colors">
                          {doc.title}
                          <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono font-bold shrink-0">
                          {doc.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-sans">
                        {doc.description}
                      </p>
                      <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 mt-2 block font-bold">
                        Source: {doc.organization} ↗
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Verified Community Solutions: Reddit & StackOverflow */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] space-y-4 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-amber-500" />
                  Community Solved Threads (Reddit & StackOverflow)
                </h3>

                <p className="text-xs text-slate-600 dark:text-slate-400 font-sans">
                  Real-world discussions, code examples, and troubleshooting threads from developer communities.
                </p>

                <div className="space-y-2">
                  {currentKnowledge.communityThreads.map((thread, idx) => (
                    <a
                      key={idx}
                      href={thread.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#121624] hover:bg-slate-100 dark:hover:bg-[#191f33] border border-slate-200 dark:border-[#1f293d] hover:border-amber-500/40 block transition-all group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-amber-400 flex items-center gap-1.5 transition-colors">
                          {thread.platform === 'Reddit' ? '🟠 Reddit' : '🟢 StackOverflow'}: {thread.title}
                          <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 font-sans">
                        💡 {thread.highlight}
                      </p>
                      <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 mt-1.5 block font-bold">
                        Community: {thread.subredditOrTag} ↗
                      </span>
                    </a>
                  ))}
                </div>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
