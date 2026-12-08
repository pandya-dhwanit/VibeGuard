import React, { useState, useEffect } from 'react';
import { Shield, Sparkles, Play, ArrowUpRight, Lock, Calculator, CheckCircle, Activity, RefreshCw, Orbit } from 'lucide-react';
import { ScoreGauge } from '../common/ScoreGauge';
import { useProject } from '../../context/ProjectContext';
import { CyberShield3D } from '../3d/CyberShield3D';
import { Card3DTilt } from '../common/Card3DTilt';
import confetti from 'canvas-confetti';

interface InteractiveHeroBannerProps {
  setCurrentTab: (tab: string) => void;
  onOpenScoreModal: () => void;
}

export const InteractiveHeroBanner: React.FC<InteractiveHeroBannerProps> = ({
  setCurrentTab,
  onOpenScoreModal
}) => {
  const { activeProject, scanActiveProject, scanProgress, loadSampleProject, vulnerabilities } = useProject();
  const [isDemoRunning, setIsDemoRunning] = useState<boolean>(false);
  const [heroWidgetMode, setHeroWidgetMode] = useState<'3d-shield' | 'gauge'>('3d-shield');
  const [, setLivePulseTick] = useState<number>(0);

  // Live heart-beat ticker for simulated telemetry radar
  useEffect(() => {
    const timer = setInterval(() => {
      setLivePulseTick(prev => (prev + 1) % 100);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const handleLaunchScan = async () => {
    await scanActiveProject();
  };

  const handleTriggerConfettiCelebration = () => {
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#06b6d4', '#3b82f6', '#10b981', '#a855f7']
    });
  };

  const handleQuickLoadWithConfetti = async () => {
    setIsDemoRunning(true);
    await loadSampleProject();
    setIsDemoRunning(false);
    handleTriggerConfettiCelebration();
  };

  const criticalCount = vulnerabilities.filter(v => v.status !== 'FIXED' && v.severity === 'CRITICAL').length;

  return (
    <div className="relative rounded-3xl bg-gradient-to-br from-white via-cyan-50/70 to-blue-50/50 dark:from-[#0d1322] dark:via-[#11192e] dark:to-[#0a0f1d] border border-cyan-500/30 dark:border-cyan-500/20 shadow-2xl p-6 sm:p-8 overflow-hidden transition-all cyber-grid-bg">
      {/* Dynamic Ambient Background Glows */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-gradient-to-bl from-cyan-500/20 via-blue-500/10 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse-ring" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-gradient-to-tr from-purple-500/15 via-cyan-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
        {/* Left Column: Headlines & Controls */}
        <div className="space-y-4 max-w-2xl text-center lg:text-left">
          {/* Status Badge Stream */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
            <span className="px-3 py-1 rounded-full bg-cyan-100 dark:bg-cyan-500/15 border border-cyan-300 dark:border-cyan-500/30 text-cyan-800 dark:text-cyan-300 text-[11px] font-mono font-bold tracking-wider uppercase flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
              <Shield className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              Autonomous AI Security Gateway
            </span>

            <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-500 animate-pulse" />
              Live Radar: Active
            </span>

            <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline-block">
              Zero-Code Retention Engine
            </span>
          </div>

          {/* Main Title with Animated Gradient */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900 dark:text-white font-sans leading-tight">
            Code Fast. Scan Smart.{' '}
            <span className="bg-gradient-to-r from-cyan-600 via-teal-500 to-purple-600 dark:from-cyan-400 dark:via-teal-300 dark:to-purple-400 bg-clip-text text-transparent drop-shadow-sm">
              Approve Safely.
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
            Multi-model AI scanner protecting full-stack vibe-coded applications. Inspects AST data flows, secret credentials, and prompt injections before code merges.
          </p>

          {/* Action Buttons Bar */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
            <button
              onClick={handleLaunchScan}
              disabled={scanProgress.isScanning}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono font-bold text-xs tracking-wide shadow-lg shadow-cyan-500/25 flex items-center gap-2 transition-all hover:scale-[1.03] active:scale-[0.97] disabled:opacity-50 group"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${scanProgress.isScanning ? 'animate-spin' : 'group-hover:translate-x-0.5 transition-transform'}`} />
              {scanProgress.isScanning ? 'Scanning Codebase...' : 'Scan Active Project'}
            </button>

            <button
              onClick={() => setCurrentTab('workspace')}
              className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#162035] hover:bg-slate-100 dark:hover:bg-[#1f2d4a] text-slate-800 dark:text-slate-200 font-mono font-bold text-xs border border-slate-300 dark:border-[#2b3b5c] transition-all flex items-center gap-1.5 shadow-sm hover:scale-[1.02]"
            >
              <Shield className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              Code Explorer <ArrowUpRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleQuickLoadWithConfetti}
              disabled={isDemoRunning}
              className="px-4 py-2.5 rounded-xl bg-amber-100 dark:bg-amber-500/10 hover:bg-amber-200 dark:hover:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02]"
              title="Loads College E-Commerce with SQL Injection, XSS, Weak Auth"
            >
              <Sparkles className={`w-3.5 h-3.5 text-amber-600 dark:text-amber-400 ${isDemoRunning ? 'animate-spin' : ''}`} />
              Load Sample Demo
            </button>
          </div>

          {/* Active Scan Progress Stream */}
          {scanProgress.isScanning && (
            <div className="mt-4 p-3.5 rounded-2xl bg-white/90 dark:bg-[#070b14]/90 border border-cyan-500/40 shadow-lg animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                <span className="text-cyan-700 dark:text-cyan-300 font-bold flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-500" />
                  {scanProgress.stage || 'Analyzing AST & Invariant Data Flows...'}
                </span>
                <span className="font-bold text-slate-700 dark:text-slate-300">{scanProgress.progressPercent}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 dark:bg-[#1a243a] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-500 rounded-full transition-all duration-300 relative"
                  style={{ width: `${scanProgress.progressPercent}%` }}
                >
                  <div className="absolute inset-0 bg-white/30 animate-pulse" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Interactive 3D Cyber Shield & Holographic Gauge Widget */}
        <div className="shrink-0 flex flex-col items-center gap-3">
          {/* 3D vs Gauge Mode Switcher Pill */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/80 dark:bg-[#0c1322]/80 backdrop-blur-md border border-cyan-500/30 shadow-md">
            <button
              onClick={() => setHeroWidgetMode('3d-shield')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all flex items-center gap-1.5 ${
                heroWidgetMode === '3d-shield'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-cyan-500'
              }`}
            >
              <Orbit className="w-3 h-3" />
              <span>3D Shield</span>
            </button>
            <button
              onClick={() => setHeroWidgetMode('gauge')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all flex items-center gap-1.5 ${
                heroWidgetMode === 'gauge'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-cyan-500'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>Gauge</span>
            </button>
          </div>

          <Card3DTilt maxTilt={8} scale={1.03} glare={true} className="w-[280px]">
            <div
              className="p-4 rounded-3xl bg-white/95 dark:bg-[#080d1a]/95 border border-slate-200/90 dark:border-cyan-500/30 shadow-2xl transition-all group relative overflow-hidden"
            >
              {heroWidgetMode === '3d-shield' ? (
                <div className="relative">
                  <div className="w-full h-44 rounded-2xl overflow-hidden bg-[#050811]/90 relative border border-cyan-500/20 shadow-inner">
                    <CyberShield3D
                      score={activeProject?.securityScore || 87}
                      threatCount={criticalCount}
                      className="w-full h-full min-h-[170px]"
                    />
                  </div>

                  <div className="pt-2.5 border-t border-slate-200 dark:border-[#192338] mt-2.5 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      {criticalCount > 0 ? (
                        <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                          {criticalCount} Critical
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> All Clear
                        </span>
                      )}
                    </span>

                    <button
                      onClick={onOpenScoreModal}
                      className="text-cyan-600 dark:text-cyan-400 hover:underline font-bold flex items-center gap-1"
                    >
                      <Calculator className="w-3 h-3" /> Score Breakdown ➔
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={onOpenScoreModal}
                  className="cursor-pointer"
                  title="Click to view Waterfall Deductions Breakdown"
                >
                  {/* Interactive Radar Visual Grid in Background */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-25 dark:opacity-35 pointer-events-none">
                    <div className="w-48 h-48 rounded-full border border-cyan-500/40 animate-spin-slow" />
                    <div className="w-36 h-36 rounded-full border border-dashed border-cyan-400/30 animate-reverse-spin-slow absolute" />
                    <div className="w-24 h-24 rounded-full border border-blue-500/20 absolute" />
                    {/* Radar Sweeping Beam */}
                    <div className="w-48 h-48 rounded-full absolute bg-gradient-to-tr from-cyan-500/20 via-transparent to-transparent animate-radar-beam" />
                  </div>

                  {/* Content Container */}
                  <div className="relative z-10 flex items-center justify-center gap-4 py-1">
                    <div className="relative">
                      <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-xl shadow-cyan-500/30 group-hover:scale-105 transition-transform p-3">
                        <Lock className="w-6 h-6" />
                      </div>
                      <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#080d1a] absolute -top-1 -right-1 animate-ping" />
                    </div>

                    <ScoreGauge score={activeProject?.securityScore || 87} size={110} strokeWidth={9} />
                  </div>

                  {/* Micro Tags Below Score */}
                  <div className="relative z-10 pt-3 border-t border-slate-200 dark:border-[#192338] mt-3 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      {criticalCount > 0 ? (
                        <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                          {criticalCount} Critical
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> All Clear
                        </span>
                      )}
                    </span>

                    <span className="text-cyan-600 dark:text-cyan-400 group-hover:underline font-bold flex items-center gap-1">
                      <Calculator className="w-3 h-3" /> Breakdown ➔
                    </span>
                  </div>
                </div>
              )}
            </div>
          </Card3DTilt>

          {/* Quick Trigger Confetti / Booster */}
          <button
            onClick={handleTriggerConfettiCelebration}
            className="text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 flex items-center gap-1 transition-colors group"
          >
            <Sparkles className="w-3 h-3 text-amber-500 group-hover:rotate-12 transition-transform" />
            Simulate Security Boost Celebration 🎉
          </button>
        </div>
      </div>
    </div>
  );
};
