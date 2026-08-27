import React from 'react';
import {
  LayoutDashboard,
  FolderGit2,
  ShieldCheck,
  Shield,
  Zap,
  Flame,
  FileSpreadsheet,
  Cpu,
  ScrollText,
  Lock,
  Scale,
  Video,
  Bot,
  ChevronRight
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import { useTheme } from '../../context/ThemeContext';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab }) => {
  const { activeProject } = useProject();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderGit2 },
    { id: 'workspace', label: 'Scanner & Explorer', icon: ShieldCheck, highlight: true },
    { id: 'ai-chatbot', label: 'AI Security Chatbot', icon: Bot, badge: 'AI' },
    { id: 'learning-hub', label: 'Video & Docs Hub', icon: Video, badge: 'NEW' },
    { id: 'precode', label: 'AI Prompt Security Lab', icon: Zap },
    { id: 'findings', label: 'Findings & Analysis', icon: Flame },
    { id: 'providers', label: 'AI Providers Router', icon: Cpu },
    { id: 'audit', label: 'Audit Logs', icon: ScrollText },
    { id: 'terms', label: 'Terms & Security Guide', icon: Scale },
  ];

  return (
    <aside className="w-64 bg-white dark:bg-[#0d1322] border-r border-slate-200 dark:border-[#1f293d] flex flex-col h-screen shrink-0 select-none transition-colors">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-200 dark:border-[#1f293d] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Lock className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white font-mono">
                Vibe<span className="text-cyan-500 dark:text-cyan-400">Guard</span>
              </h1>
              <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-mono font-bold">
                AI GATEWAY
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Code Fast. Scan Smart.</p>
          </div>
        </div>
      </div>

      {/* Active Project Pill */}
      {activeProject && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#141c2e] border border-slate-200 dark:border-cyan-500/20 flex items-center justify-between shadow-sm">
          <div className="truncate">
            <span className="text-[10px] uppercase font-mono text-cyan-600 dark:text-cyan-400 block font-semibold">Active Project</span>
            <span className="text-xs text-slate-800 dark:text-white font-medium truncate block">{activeProject.name}</span>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            {activeProject.securityScore}/100
          </span>
        </div>
      )}

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 shadow-sm shadow-cyan-500/10 font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#151c2d]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-cyan-500 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                  }`}
                />
                <span className="tracking-wide">{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.badge && (
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                    item.badge === 'AI'
                      ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                      : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                  }`}>
                    {item.badge}
                  </span>
                )}
                <ChevronRight
                  className={`w-3.5 h-3.5 transition-transform ${
                    isActive ? 'text-cyan-500 dark:text-cyan-400 translate-x-0.5' : 'text-slate-400 dark:text-slate-600 opacity-0 group-hover:opacity-100'
                  }`}
                />
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-200 dark:border-[#1f293d] bg-slate-50 dark:bg-[#0a0e1a] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
            Antigravity Claude 3.7
          </span>
        </div>
        <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20 font-bold">
          v1.5 PRO
        </span>
      </div>
    </aside>
  );
};
