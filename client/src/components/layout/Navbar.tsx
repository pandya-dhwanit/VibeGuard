import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldAlert,
  Play,
  RotateCcw,
  Sparkles,
  User,
  Activity,
  Layers,
  ChevronDown,
  ChevronRight,
  Check,
  Github,
  FolderArchive,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  Search,
  Bell,
  Command,
  Zap,
  Cpu,
  Gauge,
  Info
} from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ANTIGRAVITY_MODELS, AntigravityModel } from '../../types/models';
import confetti from 'canvas-confetti';

interface NavbarProps {
  onScanClick: () => void;
  onOpenProjectModal: () => void;
  onOpenGitHubModal: () => void;
  onNavigateToGuide?: () => void;
  onNavigateToProviders?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onScanClick,
  onOpenProjectModal,
  onOpenGitHubModal,
  onNavigateToGuide,
  onNavigateToProviders
}) => {
  const {
    activeProject,
    projects,
    selectProjectById,
    scanProgress,
    loadSampleProject,
    vulnerabilities,
    selectedModel,
    activeModelConfig,
    setSelectedModel
  } = useProject();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showModelDropdown, setShowModelDropdown] = useState<boolean>(false);
  const [modelSwitchToast, setModelSwitchToast] = useState<string | null>(null);

  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const notificationDropdownRef = useRef<HTMLDivElement>(null);

  const criticalCount = vulnerabilities.filter(v => v.severity === 'CRITICAL').length;

  // Handle outside clicks to close dropdowns
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(event.target as Node)) {
        setShowModelDropdown(false);
      }
      if (notificationDropdownRef.current && !notificationDropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModelDropdown(false);
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectModel = (model: AntigravityModel) => {
    setSelectedModel(model.id);
    setShowModelDropdown(false);
    setModelSwitchToast(`Switched active router to ${model.name}`);
    setTimeout(() => setModelSwitchToast(null), 3000);
  };

  const handleTriggerConfetti = () => {
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.2 },
      colors: ['#06b6d4', '#3b82f6', '#10b981']
    });
  };

  const handleDemoLoad = async () => {
    await loadSampleProject();
    handleTriggerConfetti();
  };

  return (
    <header className="h-16 bg-white/95 dark:bg-[#090d18]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#1a2338] px-4 sm:px-6 flex items-center justify-between shrink-0 z-30 transition-colors shadow-sm relative">
      {/* Toast Notification when Model is selected */}
      {modelSwitchToast && (
        <div className="absolute top-16 right-6 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-3.5 py-2 rounded-xl bg-cyan-900/90 text-cyan-200 border border-cyan-500/30 text-xs font-mono shadow-2xl flex items-center gap-2 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>{modelSwitchToast}</span>
          </div>
        </div>
      )}

      {/* Left: Project Selector & Switcher */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1.5 hidden sm:flex">
          <Layers className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <span className="text-xs uppercase font-mono font-bold text-slate-700 dark:text-slate-400">Target:</span>
        </div>

        <div className="relative group">
          <select
            value={activeProject?.id || ''}
            onChange={(e) => selectProjectById(e.target.value)}
            className="bg-slate-100 dark:bg-[#12192b] text-slate-900 dark:text-slate-100 text-xs font-bold rounded-xl px-3 py-1.5 pr-8 border border-slate-300 dark:border-[#212c44] focus:border-cyan-500 focus:outline-none appearance-none cursor-pointer transition-all hover:bg-slate-200 dark:hover:bg-[#18233a] shadow-sm max-w-[150px] sm:max-w-[200px] truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.securityScore}/100)
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <button
          onClick={onOpenGitHubModal}
          className="text-xs text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white font-mono font-bold px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#151d30] hover:bg-slate-200 dark:hover:bg-[#1e2a44] border border-slate-300 dark:border-[#232f48] transition-all flex items-center gap-1.5 shadow-sm hover:scale-[1.02]"
          title="Import project from GitHub, ZIP archive, or local Folder (up to 3GB) with automated security scan"
        >
          <FolderArchive className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span className="hidden md:inline">Import (GitHub / ZIP / Folder 3GB)</span>
          <span className="md:hidden">Import</span>
        </button>

        <button
          onClick={onOpenProjectModal}
          className="text-xs text-cyan-700 dark:text-cyan-400 hover:text-cyan-600 dark:hover:text-cyan-300 font-bold px-2 py-1 rounded-lg hover:bg-cyan-500/10 transition-colors font-mono"
        >
          + New
        </button>

        <button
          onClick={handleDemoLoad}
          className="text-xs text-amber-800 dark:text-amber-300 hover:text-amber-900 font-bold px-2.5 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/20 transition-all flex items-center gap-1.5 shadow-sm hidden lg:flex font-mono"
          title="Instantly loads College E-Commerce demo project"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Load Demo
        </button>
      </div>

      {/* Right: Interactive Model Selector Dropdown, Theme Toggle, Notifications, Scan Action, Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        
        {/* ================= ANTIGRAVITY AI MODEL SELECTOR DROPDOWN ================= */}
        <div className="relative" ref={modelDropdownRef}>
          <button
            onClick={() => setShowModelDropdown(!showModelDropdown)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#12192b] dark:hover:bg-[#18233a] border border-slate-300 hover:border-cyan-500/50 dark:border-[#212c44] text-slate-800 dark:text-slate-200 text-xs font-mono transition-all shadow-sm group hover:scale-[1.02]"
            title="Select Antigravity AI Model & Router"
          >
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <Cpu className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 group-hover:rotate-12 transition-transform" />
            </div>

            <span className="font-bold text-slate-900 dark:text-white max-w-[130px] sm:max-w-[170px] truncate">
              {activeModelConfig.name}
            </span>

            <span className="hidden sm:inline-block text-[11px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 font-bold border border-emerald-300 dark:border-emerald-500/30">
              {activeModelConfig.latencyDisplay}
            </span>

            <ChevronDown className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${showModelDropdown ? 'rotate-180 text-cyan-500' : ''}`} />
          </button>

          {/* Antigravity Model Selector Menu (Styled like Antigravity IDE) */}
          {showModelDropdown && (
            <div className="absolute right-0 top-12 w-80 sm:w-88 rounded-2xl bg-white dark:bg-[#0c1222] border border-slate-200 dark:border-[#1e293b] shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 font-mono text-xs overflow-hidden backdrop-blur-xl">
              
              {/* Menu Header */}
              <div className="px-4 py-3 border-b border-slate-100 dark:border-[#172033] bg-slate-50/70 dark:bg-[#090d18]/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-500" />
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">Model</span>
                </div>
                <span className="text-[10px] text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-500/15 px-2 py-0.5 rounded-full font-bold border border-cyan-300 dark:border-cyan-500/30">
                  Antigravity Hub
                </span>
              </div>

              {/* Models List */}
              <div className="p-2 space-y-1 max-h-[380px] overflow-y-auto">
                {ANTIGRAVITY_MODELS.map((m) => {
                  const isSelected = selectedModel === m.id || activeModelConfig.id === m.id;
                  
                  return (
                    <button
                      key={m.id}
                      onClick={() => handleSelectModel(m)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                        isSelected
                          ? 'bg-cyan-50 dark:bg-[#142038] border border-cyan-300 dark:border-cyan-500/40 text-slate-900 dark:text-white shadow-sm'
                          : 'hover:bg-slate-100 dark:hover:bg-[#12192c] border border-transparent text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex flex-col gap-0.5 min-w-0 pr-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-xs font-bold ${isSelected ? 'text-cyan-700 dark:text-cyan-300' : 'text-slate-900 dark:text-slate-100'}`}>
                            {m.name}
                          </span>

                          {/* Level Badge (High, Medium, Low, Thinking) */}
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${m.badgeColor}`}>
                            {m.badge}
                          </span>

                          {/* Fast indicator */}
                          {m.isFast && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 flex items-center gap-0.5">
                              Fast <Info className="w-2.5 h-2.5 opacity-70" />
                            </span>
                          )}
                        </div>

                        <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {m.bestFor}
                        </span>
                      </div>

                      {/* Right: Checkmark & Chevron */}
                      <div className="flex items-center gap-1.5 shrink-0 pl-1">
                        <span className="text-[10px] text-slate-400 font-mono">
                          {m.latencyDisplay}
                        </span>
                        {isSelected ? (
                          <div className="w-5 h-5 rounded-full bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 flex items-center justify-center font-bold">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 group-hover:text-cyan-500 transition-all opacity-60 group-hover:opacity-100" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Menu Footer: View Usage / Configure Router */}
              <div className="p-2 border-t border-slate-100 dark:border-[#172033] bg-slate-50/50 dark:bg-[#090d18]/50">
                <button
                  onClick={() => {
                    setShowModelDropdown(false);
                    if (onNavigateToProviders) {
                      onNavigateToProviders();
                    } else if (onNavigateToGuide) {
                      onNavigateToGuide();
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-[#141d33] transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-2">
                    <Gauge className="w-3.5 h-3.5 text-cyan-500" />
                    <span>View Usage & AI Router Hub</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-1 group-hover:text-cyan-500 transition-transform" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Notification Bell with Badge */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-[#12192b] border border-slate-300 dark:border-[#212c44] text-slate-700 dark:text-slate-300 hover:text-cyan-500 transition-all shadow-sm relative"
            title="Live Security Notifications"
          >
            <Bell className="w-4 h-4" />
            {criticalCount > 0 && (
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 absolute -top-0.5 -right-0.5 animate-ping" />
            )}
            {criticalCount > 0 && (
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 absolute -top-0.5 -right-0.5" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-12 w-80 p-4 rounded-2xl bg-white dark:bg-[#0c1222] border border-slate-200 dark:border-[#1e293b] shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 font-mono text-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#172033] pb-2">
                <span className="font-bold text-slate-900 dark:text-white">Security Alerts ({vulnerabilities.length})</span>
                <span className="text-[10px] text-cyan-500 font-bold">Real-time</span>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {vulnerabilities.slice(0, 3).map((v) => (
                  <div key={v.id} className="p-2 rounded-xl bg-slate-50 dark:bg-[#121829] border border-slate-200 dark:border-[#1f293d] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-500 truncate max-w-[180px]">{v.title}</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 font-bold">{v.severity}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate">{v.file}:{v.line}</p>
                  </div>
                ))}
                {vulnerabilities.length === 0 && (
                  <p className="text-emerald-500 text-center py-3">All clear! No pending alerts.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-slate-100 dark:bg-[#12192b] border border-slate-300 dark:border-[#212c44] text-slate-800 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-cyan-500/50 transition-all shadow-sm flex items-center gap-1.5 hover:scale-105"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600" />
          )}
        </button>

        {/* Multi-stage Scan Button */}
        <button
          onClick={onScanClick}
          disabled={scanProgress.isScanning || !activeProject}
          className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wide transition-all shadow-lg hover:scale-[1.02] active:scale-[0.98] ${
            scanProgress.isScanning
              ? 'bg-cyan-900/50 text-cyan-300 border border-cyan-500/40 cursor-not-allowed'
              : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-extrabold shadow-cyan-500/25 hover:shadow-cyan-500/35'
          }`}
        >
          {scanProgress.isScanning ? (
            <>
              <Activity className="w-4 h-4 animate-spin text-cyan-400" />
              <span className="hidden sm:inline">Scanning...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Scan Project</span>
              <span className="sm:hidden">Scan</span>
            </>
          )}
        </button>

        {/* User profile & Logout */}
        <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200 dark:border-[#1a2338]">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-md">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : 'VG'}
          </div>

          <button
            onClick={() => logout()}
            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Log Out of VibeGuard"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
