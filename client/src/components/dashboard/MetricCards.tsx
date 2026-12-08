import React, { useState } from 'react';
import { FolderGit2, ShieldCheck, Flame, ShieldAlert, CheckCircle2, Award, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { useProject } from '../../context/ProjectContext';
import { Card3DTilt } from '../common/Card3DTilt';

interface MetricCardsProps {
  onFilterSeverity?: (severity: string | null) => void;
  selectedFilter?: string | null;
  onNavigateTab?: (tab: string) => void;
}

export const MetricCards: React.FC<MetricCardsProps> = ({
  onFilterSeverity,
  selectedFilter,
  onNavigateTab
}) => {
  const { projects, activeProject, vulnerabilities, activeScans } = useProject();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totalProjects = projects.length;
  const totalScans = activeScans.length;
  const criticalCount = vulnerabilities.filter(v => v.status !== 'FIXED' && v.severity === 'CRITICAL').length;
  const highCount = vulnerabilities.filter(v => v.status !== 'FIXED' && v.severity === 'HIGH').length;
  const mediumCount = vulnerabilities.filter(v => v.status !== 'FIXED' && (v.severity === 'MEDIUM' || v.severity === 'LOW')).length;
  const fixedCount = vulnerabilities.filter(v => v.status === 'FIXED').length;
  const currentScore = activeProject ? activeProject.securityScore : 100;

  const cards = [
    {
      id: 'projects',
      title: 'Active Projects',
      value: totalProjects,
      subtitle: `${totalProjects} repo synchronized`,
      icon: FolderGit2,
      badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/30',
      glowColor: 'hover:shadow-[0_0_20px_rgba(6,182,212,0.35)]',
      trend: '+1 active',
      trendPositive: true,
      onClick: () => onNavigateTab && onNavigateTab('projects')
    },
    {
      id: 'scans',
      title: 'Detection Scans',
      value: totalScans,
      subtitle: 'Multi-AI Analyzed',
      icon: ShieldCheck,
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30',
      glowColor: 'hover:shadow-[0_0_20px_rgba(168,85,247,0.35)]',
      trend: '100% Invariant',
      trendPositive: true,
      onClick: () => onNavigateTab && onNavigateTab('audit')
    },
    {
      id: 'CRITICAL',
      title: 'Critical Threats',
      value: criticalCount,
      subtitle: criticalCount > 0 ? 'Immediate action required' : 'Zero critical vectors',
      icon: Flame,
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30',
      glowColor: 'hover:shadow-[0_0_20px_rgba(244,63,94,0.35)]',
      trend: criticalCount > 0 ? `${criticalCount} blockers` : 'Clean',
      trendPositive: criticalCount === 0,
      filterKey: 'CRITICAL',
      onClick: () => {
        if (onFilterSeverity) onFilterSeverity(selectedFilter === 'CRITICAL' ? null : 'CRITICAL');
      }
    },
    {
      id: 'HIGH',
      title: 'High Threats',
      value: highCount,
      subtitle: highCount > 0 ? 'Remediation advised' : 'Clean',
      icon: ShieldAlert,
      badgeColor: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30',
      glowColor: 'hover:shadow-[0_0_20px_rgba(245,158,11,0.35)]',
      trend: highCount > 0 ? `${highCount} findings` : 'Safe',
      trendPositive: highCount === 0,
      filterKey: 'HIGH',
      onClick: () => {
        if (onFilterSeverity) onFilterSeverity(selectedFilter === 'HIGH' ? null : 'HIGH');
      }
    },
    {
      id: 'MEDIUM',
      title: 'Medium & Low',
      value: mediumCount,
      subtitle: 'Hygiene & Best Practices',
      icon: CheckCircle2,
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30',
      glowColor: 'hover:shadow-[0_0_20px_rgba(59,130,246,0.35)]',
      trend: 'Lint & Ast',
      trendPositive: true,
      filterKey: 'MEDIUM',
      onClick: () => {
        if (onFilterSeverity) onFilterSeverity(selectedFilter === 'MEDIUM' ? null : 'MEDIUM');
      }
    },
    {
      id: 'posture',
      title: 'Posture Score',
      value: `${currentScore}/100`,
      subtitle: currentScore >= 80 ? 'Grade: A (Defended)' : currentScore >= 60 ? 'Grade: B (Moderate Risk)' : 'Grade: F (High Risk)',
      icon: Award,
      badgeColor: currentScore >= 80
        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30'
        : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30',
      glowColor: currentScore >= 80 ? 'hover:shadow-[0_0_20px_rgba(16,185,129,0.35)]' : 'hover:shadow-[0_0_20px_rgba(244,63,94,0.35)]',
      trend: currentScore >= 80 ? '+14% Posture' : '-45% Risk Penalty',
      trendPositive: currentScore >= 80,
      onClick: () => onNavigateTab && onNavigateTab('reports')
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        const isSelected = c.filterKey && selectedFilter === c.filterKey;

        return (
          <Card3DTilt
            key={c.id || i}
            maxTilt={9}
            scale={1.03}
            glare={true}
            className="h-full"
          >
            <div
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              onClick={c.onClick}
              className={`p-4 rounded-2xl bg-white dark:bg-[#0e1424]/90 border transition-all duration-300 flex flex-col justify-between space-y-3 cursor-pointer group relative overflow-hidden h-full shadow-lg ${
                isSelected
                  ? 'border-cyan-500 ring-2 ring-cyan-500/40 shadow-lg shadow-cyan-500/20'
                  : 'border-slate-200 dark:border-[#1a2338] hover:border-cyan-500/50 shadow-md dark:shadow-xl'
              } ${c.glowColor}`}
            >
              {/* Subtle animated scanline overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity animate-radar" />

              {/* Top row */}
              <div className="flex items-center justify-between z-10">
                <span className="text-[11px] uppercase font-mono font-bold text-slate-700 dark:text-slate-300 truncate">
                  {c.title}
                </span>
                <div
                  className={`p-2 rounded-xl border ${c.badgeColor} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 shadow-sm`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              {/* Value and subtitles */}
              <div className="z-10">
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono tracking-tight flex items-baseline gap-1.5">
                  <span>{c.value}</span>
                  {isSelected && (
                    <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-mono font-bold animate-pulse">
                      [Filtered]
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 font-mono truncate max-w-[110px]">
                    {c.subtitle}
                  </p>

                  {/* Trend Badge */}
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 ${
                      c.trendPositive
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300'
                    }`}
                  >
                    {c.trendPositive ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                    {c.trend}
                  </span>
                </div>
              </div>

              {/* Interactive hint on hover */}
              <div className="z-10 pt-1 border-t border-slate-100 dark:border-[#162035] flex items-center justify-between text-[9px] font-mono text-cyan-700 dark:text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>{c.filterKey ? (isSelected ? 'Click to clear filter' : 'Filter finding list') : 'View details'}</span>
                <ArrowRight className="w-2.5 h-2.5" />
              </div>
            </div>
          </Card3DTilt>
        );
      })}
    </div>
  );
};
