import React, { useState } from 'react';
import { CyberShield3D } from './CyberShield3D';
import { ThreatTopology3D } from './ThreatTopology3D';
import { Shield, Globe, Sparkles, Activity, Zap, Cpu, Terminal, ArrowRight, CheckCircle2, AlertOctagon } from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import confetti from 'canvas-confetti';

interface CyberCommandCenter3DProps {
  onNavigateFindings?: () => void;
  onNavigateWorkspace?: () => void;
}

export const CyberCommandCenter3D: React.FC<CyberCommandCenter3DProps> = ({
  onNavigateFindings,
  onNavigateWorkspace
}) => {
  const { vulnerabilities, activeProject, activeModelConfig } = useProject();
  const [active3DTab, setActive3DTab] = useState<'shield' | 'topology'>('shield');
  const [isPulsing, setIsPulsing] = useState<boolean>(false);

  const criticals = vulnerabilities.filter(v => v.severity === 'CRITICAL');
  const highs = vulnerabilities.filter(v => v.severity === 'HIGH');
  const score = activeProject ? activeProject.securityScore : 87;

  const handlePulseDefense = () => {
    setIsPulsing(true);
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#06b6d4', '#a855f7', '#3b82f6']
    });
    setTimeout(() => setIsPulsing(false), 1200);
  };

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#080d1a] via-[#0d1527] to-[#070b16] border border-cyan-500/30 p-5 sm:p-7 shadow-2xl relative overflow-hidden">
      {/* Dynamic Cyber Glow Lines */}
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar Header */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-cyan-500/20">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 p-0.5 shadow-lg shadow-cyan-500/20 flex items-center justify-center">
            <div className="w-full h-full rounded-[14px] bg-[#090e1b] flex items-center justify-center text-cyan-400">
              <Shield className="w-6 h-6 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-white font-sans tracking-tight">
                3D Holographic Security Matrix
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono font-bold animate-pulse">
                THREE.JS WebGL
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">
              Real-time spatial visualization of AST invariant boundaries & attack topology
            </p>
          </div>
        </div>

        {/* 3D View Switcher Tabs */}
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-inner">
          <button
            onClick={() => setActive3DTab('shield')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 ${
              active3DTab === 'shield'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>3D Shield Core</span>
          </button>

          <button
            onClick={() => setActive3DTab('topology')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 ${
              active3DTab === 'topology'
                ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-md shadow-purple-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>3D Threat Topology</span>
          </button>
        </div>
      </div>

      {/* Main 3D Viewport & HUD Grid */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-center">
        {/* Left: 3D Interactive WebGL Canvas */}
        <div className="lg:col-span-8 relative">
          <div className="w-full h-[380px] rounded-2xl overflow-hidden border border-cyan-500/25 bg-[#050811]/90 shadow-2xl relative">
            {active3DTab === 'shield' ? (
              <CyberShield3D
                score={score}
                threatCount={criticals.length + highs.length}
                className="w-full h-full"
              />
            ) : (
              <ThreatTopology3D
                vulnerabilities={vulnerabilities}
                className="w-full h-full"
              />
            )}

            {/* Pulsing Flash Effect */}
            {isPulsing && (
              <div className="absolute inset-0 bg-cyan-400/20 backdrop-blur-[1px] pointer-events-none animate-ping" />
            )}
          </div>
        </div>

        {/* Right: Holographic Telemetry HUD */}
        <div className="lg:col-span-4 space-y-4">
          {/* Active Model & Engine Status */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                Active Model Engine:
              </span>
              <span className="text-cyan-300 font-bold">
                {activeModelConfig?.name || 'Gemini 3.7 Flash'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                Stream Latency:
              </span>
              <span className="text-emerald-400 font-bold font-mono">
                {activeModelConfig?.latencyMs || 120}ms
              </span>
            </div>

            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Spatial Core Vertices:
              </span>
              <span className="text-slate-200 font-bold font-mono">
                1,840 Polygons
              </span>
            </div>
          </div>

          {/* Real-time Threat Counter Summary */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg space-y-3">
            <div className="text-xs font-mono font-bold text-slate-300 flex items-center justify-between">
              <span>Threat Spectrum</span>
              <span className="text-cyan-400">{vulnerabilities.length} Total</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono p-2 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <span className="text-rose-300 flex items-center gap-1.5">
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                  Critical Blockers
                </span>
                <span className="font-bold text-rose-400">{criticals.length}</span>
              </div>

              <div className="flex items-center justify-between text-xs font-mono p-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-amber-400" />
                  High Severity
                </span>
                <span className="font-bold text-amber-400">{highs.length}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              onClick={handlePulseDefense}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-mono font-black text-xs tracking-wider uppercase shadow-lg shadow-cyan-500/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Zap className="w-4 h-4 fill-current" />
              Pulse 3D Defense Wave
            </button>

            {onNavigateFindings && (
              <button
                onClick={onNavigateFindings}
                className="w-full py-2 px-4 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-mono font-semibold text-xs border border-slate-700 flex items-center justify-center gap-1.5 transition-all hover:text-white"
              >
                Inspect All Vulnerabilities <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
