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
  Sparkles,
  ChevronRight,
  Wand2
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import { useTheme } from '../../context/ThemeContext';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab }) => {
  const { activeProject, vulnerabilities } = useProject();
  const { theme } = useTheme();

  const criticalCount = vulnerabilities.filter(v => v.severity === 'CRITICAL').length;
  const highCount = vulnerabilities.filter(v => v.severity === 'HIGH').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects & Repos', icon: FolderGit2 },
    { id: 'workspace', label: 'Scanner & Monaco', icon: ShieldCheck },
    {
      id: 'full-project-fix',
      label: 'Fix with AI (Full Project)',
      icon: Wand2,
      badge: 'AUTO',
      highlight: true
    },
    {
      id: 'findings',
      label: 'Security Findings',
      icon: Flame,
      badge: vulnerabilities.length > 0 ? `${vulnerabilities.length}` : undefined,
      badgeType: criticalCount > 0 ? 'critical' : 'normal'
    },
    {
      id: 'prompt-studio',
      label: 'AI Prompt Studio',
      icon: Sparkles,
      badge: 'NEW'
    },
    { id: 'precode', label: 'Prompt Security Lab', icon: Zap },
    { id: 'ai-chatbot', label: 'AI Security Copilot', icon: Bot, badge: 'AI' },
    { id: 'reports', label: 'Executive Reports', icon: FileSpreadsheet },
    { id: 'learning-hub', label: 'Learning & Video Hub', icon: Video },
    { id: 'providers', label: 'AI Router & Hub', icon: Cpu },
    { id: 'audit', label: 'Audit Logs', icon: ScrollText },
    { id: 'terms', label: 'Security Standards', icon: Scale },
  ];

  return (
    <aside className="w-64 bg-white dark:bg-[#070b14] border-r border-slate-200 dark:border-[#192236] flex flex-col h-screen shrink-0 select-none transition-colors">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-200 dark:border-[#192236] flex items-center justify-between">
        <div
          onClick={() => setCurrentTab('dashboard')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform">
            <Lock className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white font-mono">
                Vibe<span className="text-cyan-500 dark:text-cyan-400">Guard</span>
              </h1>
              <span className="text-[8px] uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-mono font-bold">
                GATEWAY
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Code Fast. Scan Smart.</p>
          </div>
        </div>
      </div>

      {/* Active Project Pill */}
      {activeProject && (
        <div
          onClick={() => setCurrentTab('workspace')}
          className="mx-3 mt-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0f1626] border border-slate-200 dark:border-cyan-500/20 flex items-center justify-between shadow-sm cursor-pointer hover:border-cyan-500/40 transition-colors group"
        >
          <div className="truncate">
            <span className="text-[9px] uppercase font-mono text-cyan-600 dark:text-cyan-400 block font-bold">Target Repo</span>
            <span className="text-xs text-slate-800 dark:text-white font-bold truncate block group-hover:text-cyan-400 transition-colors">
              {activeProject.name}
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
            {activeProject.securityScore}/100
          </span>
        </div>
      )}

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 shadow-sm shadow-cyan-500/10 font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#121a2c]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive
                      ? 'text-cyan-500 dark:text-cyan-400'
                      : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                  }`}
                />
                <span className="tracking-wide truncate">{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.badge && (
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-md border ${
                      item.badge === 'NEW'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-amber-400/50 shadow-sm animate-pulse font-black uppercase'
                        : item.badgeType === 'critical'
                        ? 'bg-rose-500/20 text-rose-500 border-rose-500/30 animate-pulse'
                        : item.badge === 'AI'
                        ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                        : 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                <ChevronRight
                  className={`w-3.5 h-3.5 transition-transform ${
                    isActive
                      ? 'text-cyan-500 dark:text-cyan-400 translate-x-0.5'
                      : 'text-slate-400 dark:text-slate-600 opacity-0 group-hover:opacity-100'
                  }`}
                />
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-3.5 border-t border-slate-200 dark:border-[#192236] bg-slate-50 dark:bg-[#050810] flex items-center justify-between font-mono text-[10px]">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-slate-600 dark:text-slate-400 truncate max-w-[110px]">
            Zero-Code Retention
          </span>
        </div>
        <span className="text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20 font-bold">
          v1.5 PRO
        </span>
      </div>
    </aside>
  );
};
