import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { useProject } from '../../context/ProjectContext';
import { useTheme } from '../../context/ThemeContext';
import { ShieldCheck, BarChart3, PieChart as PieIcon, Radio, Activity, Pause, Play, ShieldAlert, Cpu, CheckCircle } from 'lucide-react';

interface InteractiveThreatAnalyticsProps {
  selectedSeverityFilter?: string | null;
  onSelectSeverity?: (severity: string | null) => void;
  onNavigateFindings?: () => void;
}

export const InteractiveThreatAnalytics: React.FC<InteractiveThreatAnalyticsProps> = ({
  selectedSeverityFilter,
  onSelectSeverity,
  onNavigateFindings
}) => {
  const { vulnerabilities, activeProject, activeModelConfig } = useProject();
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<'bar' | 'donut' | 'matrix' | 'feed'>('bar');
  const [isFeedPaused, setIsFeedPaused] = useState<boolean>(false);

  // Dynamic live stream events
  const [liveEvents, setLiveEvents] = useState<Array<{ id: string; time: string; tag: string; message: string; type: 'critical' | 'high' | 'info' | 'success' }>>([
    { id: '1', time: 'Just now', tag: 'AST-SCAN', message: 'Direct user concatenation detected in src/database.js:14', type: 'critical' },
    { id: '2', time: '12s ago', tag: 'SECRET-FILTER', message: 'Hardcoded JWT signing secret discovered in src/auth.js:8', type: 'critical' },
    { id: '3', time: '45s ago', tag: 'ROUTER-HEALTH', message: `${activeModelConfig.name} Primary AI Provider selected (Latency: ${activeModelConfig.latencyDisplay})`, type: 'info' },
    { id: '4', time: '1m ago', tag: 'INSPECTOR', message: 'Weak MD5 password hashing detected in src/auth.js:19', type: 'high' },
    { id: '5', time: '2m ago', tag: 'GATEWAY', message: 'Zero-Code Retention policy active — payloads masked', type: 'success' },
  ]);

  // Real-time telemetry ticker
  useEffect(() => {
    if (isFeedPaused) return;

    const interval = setInterval(() => {
      const messages = [
        { tag: 'ROUTER', message: `Heartbeat check: ${activeModelConfig.name} 100% quota available (${activeModelConfig.latencyDisplay})`, type: 'info' as const },
        { tag: 'AST-TAINT', message: 'CallExpression req.query.id routed to db.query() sink', type: 'critical' as const },
        { tag: 'GUARDRAIL', message: 'Masking API credentials in .env before AI payload synthesis', type: 'success' as const },
        { tag: 'POLICY', message: 'Approval Gateway rule: Production DB mutations require explicit review', type: 'info' as const },
        { tag: 'MONACO', message: 'AST Line Marker anchored to src/routes/api.js line 12', type: 'high' as const },
      ];

      const chosen = messages[Math.floor(Math.random() * messages.length)];
      const newEvent = {
        id: Date.now().toString(),
        time: 'Just now',
        tag: chosen.tag,
        message: chosen.message,
        type: chosen.type
      };

      setLiveEvents(prev => [newEvent, ...prev.slice(0, 7)]);
    }, 4000);

    return () => clearInterval(interval);
  }, [isFeedPaused, activeModelConfig.name, activeModelConfig.latencyDisplay]);

  // Severity Counts
  const critical = vulnerabilities.filter(v => v.status !== 'FIXED' && v.severity === 'CRITICAL').length;
  const high = vulnerabilities.filter(v => v.status !== 'FIXED' && v.severity === 'HIGH').length;
  const medium = vulnerabilities.filter(v => v.status !== 'FIXED' && v.severity === 'MEDIUM').length;
  const low = vulnerabilities.filter(v => v.status !== 'FIXED' && v.severity === 'LOW').length;
  const total = critical + high + medium + low;

  const barData = [
    { category: 'Critical', count: critical, fill: '#f43f5e', severityKey: 'CRITICAL' },
    { category: 'High', count: high, fill: '#f59e0b', severityKey: 'HIGH' },
    { category: 'Medium', count: medium, fill: '#eab308', severityKey: 'MEDIUM' },
    { category: 'Low', count: low, fill: '#06b6d4', severityKey: 'LOW' },
  ];

  const pieData = [
    { name: 'Critical Threats', value: critical, color: '#f43f5e' },
    { name: 'High Risks', value: high, color: '#f59e0b' },
    { name: 'Medium Vulnerabilities', value: medium, color: '#eab308' },
    { name: 'Low / Code Quality', value: low, color: '#06b6d4' },
  ].filter(d => d.value > 0);

  // Attack Surface Matrix Categories
  const attackVectors = [
    { name: 'Authentication & Session', riskScore: critical > 0 || high > 0 ? 85 : 15, status: 'HIGH RISK', color: 'text-rose-500 bg-rose-500/10 border-rose-500/30' },
    { name: 'SQL & Query Injections', riskScore: critical > 0 ? 95 : 10, status: 'CRITICAL', color: 'text-rose-500 bg-rose-500/10 border-rose-500/30' },
    { name: 'Secret & Key Masking', riskScore: 20, status: 'PROTECTED', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30' },
    { name: 'Cross-Site Scripting (XSS)', riskScore: high > 0 ? 70 : 10, status: 'ELEVATED', color: 'text-amber-500 bg-amber-500/10 border-amber-500/30' },
    { name: 'AI Prompt / Jailbreak Guard', riskScore: 10, status: 'DEFENDED', color: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/30' },
  ];

  const tooltipStyle = {
    backgroundColor: theme === 'light' ? '#ffffff' : '#0a0f1d',
    borderColor: theme === 'light' ? '#cbd5e1' : '#1e293b',
    borderRadius: '12px',
    color: theme === 'light' ? '#0f172a' : '#ffffff',
    fontSize: '12px',
    fontFamily: 'monospace',
    boxShadow: theme === 'light' ? '0 10px 25px -5px rgba(0,0,0,0.1)' : '0 10px 25px -5px rgba(0,0,0,0.6)'
  };

  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-[#0c1222]/95 border border-slate-200 dark:border-[#1a2338] shadow-xl card-3d transform-3d transition-all">
      {/* Header with Interactive Tab Switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 border-b border-slate-100 dark:border-[#162035] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-600 dark:text-cyan-400 animate-pulse" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-sans tracking-wide">
              Security Analytics & Attack Surface Matrix
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-0.5">
            Real-time multi-dimensional risk distribution for <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">{activeProject?.name || 'Active Project'}</span>
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="p-1 rounded-2xl bg-slate-100 dark:bg-[#080d1a] border border-slate-200 dark:border-[#1e2a40] flex items-center gap-1 shadow-inner">
          <button
            onClick={() => setActiveTab('bar')}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'bar'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Distribution
          </button>

          <button
            onClick={() => setActiveTab('donut')}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'donut'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5" />
            Density
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'matrix'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Surface Matrix
          </button>

          <button
            onClick={() => setActiveTab('feed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'feed'
                ? 'bg-cyan-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Live Feed
          </button>
        </div>
      </div>

      {/* Main Tab Content Display */}
      <div className="min-h-[290px] flex items-center justify-center">
        {/* View 1: Bar Distribution */}
        {activeTab === 'bar' && (
          <div className="w-full">
            {total === 0 ? (
              <div className="text-center font-mono text-xs text-slate-600 dark:text-slate-400 py-12">
                <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-3 animate-bounce" />
                <p className="font-bold text-slate-900 dark:text-white text-sm">Codebase 100% Defended</p>
                <p className="text-slate-500 text-xs mt-1">No security violations detected in current AST traversal.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 10, right: 20, left: -15, bottom: 0 }}>
                      <XAxis dataKey="category" stroke={theme === 'light' ? '#475569' : '#94a3b8'} fontSize={12} tickLine={false} />
                      <YAxis stroke={theme === 'light' ? '#475569' : '#94a3b8'} fontSize={12} tickLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar
                        dataKey="count"
                        radius={[8, 8, 0, 0]}
                        onClick={(data) => {
                          if (onSelectSeverity && data && data.severityKey) {
                            onSelectSeverity(selectedSeverityFilter === data.severityKey ? null : data.severityKey);
                          }
                        }}
                        className="cursor-pointer transition-all hover:opacity-90"
                      >
                        {barData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.fill}
                            stroke={selectedSeverityFilter === entry.severityKey ? '#38bdf8' : 'none'}
                            strokeWidth={2}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-[#162035]">
                  <span>💡 Tip: Click on any bar to filter and focus findings.</span>
                  {onNavigateFindings && (
                    <button
                      onClick={onNavigateFindings}
                      className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                    >
                      View All {total} Findings in Detail ➔
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* View 2: Density Donut Chart */}
        {activeTab === 'donut' && (
          <div className="w-full">
            {total === 0 ? (
              <div className="text-center font-mono text-xs text-slate-600 dark:text-slate-400 py-12">
                <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-3 animate-bounce" />
                <p className="font-bold text-slate-900 dark:text-white text-sm">Perfect Security Score: 100/100</p>
                <p className="text-slate-500 text-xs mt-1">Zero active threat density found.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-6">
                <div className="h-64 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`pie-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(value) => (
                          <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">{value}</span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Center Score Indicator */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                    <span className="text-xs font-mono text-slate-400 uppercase font-bold">Density</span>
                    <span className="text-xl font-black font-mono text-cyan-600 dark:text-cyan-400">{total} Threats</span>
                  </div>
                </div>

                {/* Threat Density Breakdown Pills */}
                <div className="space-y-3 font-mono text-xs">
                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 flex items-center justify-between">
                    <span className="text-rose-900 dark:text-rose-300 font-bold flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-rose-500" /> Critical Vectors
                    </span>
                    <span className="font-black text-rose-600 dark:text-rose-400">{critical} items ({total ? Math.round((critical / total) * 100) : 0}%)</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 flex items-center justify-between">
                    <span className="text-amber-900 dark:text-amber-300 font-bold flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-500" /> High Vulnerabilities
                    </span>
                    <span className="font-black text-amber-600 dark:text-amber-400">{high} items ({total ? Math.round((high / total) * 100) : 0}%)</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 flex items-center justify-between">
                    <span className="text-cyan-900 dark:text-cyan-300 font-bold flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-cyan-500" /> Medium & Low Hygiene
                    </span>
                    <span className="font-black text-cyan-600 dark:text-cyan-400">{medium + low} items</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* View 3: Attack Surface Matrix */}
        {activeTab === 'matrix' && (
          <div className="w-full space-y-3">
            {attackVectors.map((v, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-[#192338] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-cyan-500/40 transition-all card-3d"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-cyan-100 dark:bg-cyan-500/15 border border-cyan-300 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 font-mono font-bold text-xs">
                    0{idx + 1}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white font-sans">{v.name}</h4>
                    <p className="text-[11px] text-slate-500 font-mono">AST Invariant Rule Matrix</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  {/* Visual Risk Bar */}
                  <div className="w-32 h-2 rounded-full bg-slate-200 dark:bg-[#1a2338] overflow-hidden hidden sm:block">
                    <div
                      className={`h-full rounded-full ${
                        v.riskScore > 75 ? 'bg-rose-500' : v.riskScore > 40 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${v.riskScore}%` }}
                    />
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${v.color}`}>
                    {v.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* View 4: Live Telemetry Feed */}
        {activeTab === 'feed' && (
          <div className="w-full space-y-3 font-mono">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Agentic Scanner Stream
              </span>

              <button
                onClick={() => setIsFeedPaused(!isFeedPaused)}
                className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-[#151f33] text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1 hover:bg-slate-300 dark:hover:bg-[#1e2a44] transition-colors"
              >
                {isFeedPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                {isFeedPaused ? 'Resume Stream' : 'Pause Stream'}
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {liveEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#192338] flex items-center justify-between text-xs gap-3 hover:border-cyan-500/30 transition-colors animate-in fade-in slide-in-from-top-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                        evt.type === 'critical'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border border-rose-500/30'
                          : evt.type === 'high'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/30'
                          : evt.type === 'success'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/30'
                          : 'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300 border border-cyan-500/30'
                      }`}
                    >
                      {evt.tag}
                    </span>
                    <span className="text-slate-800 dark:text-slate-200 truncate">{evt.message}</span>
                  </div>

                  <span className="text-[10px] text-slate-500 shrink-0">{evt.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
