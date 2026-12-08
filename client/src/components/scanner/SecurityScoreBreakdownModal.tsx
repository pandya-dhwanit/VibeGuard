import React, { useMemo } from 'react';
import {
  X,
  Flame,
  Calculator
} from 'lucide-react';
import { Vulnerability } from '../../types';
import { SeverityBadge } from '../common/SeverityBadge';
import { ScoreGauge } from '../common/ScoreGauge';
import { useProject } from '../../context/ProjectContext';

interface SecurityScoreBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToChat?: (vuln?: Vulnerability) => void;
}

export const SecurityScoreBreakdownModal: React.FC<SecurityScoreBreakdownModalProps> = ({
  isOpen,
  onClose
}) => {
  const { activeProject, vulnerabilities } = useProject();

  // Deductions calculation per finding
  const deductions = useMemo(() => {
    return vulnerabilities.map((v) => {
      let penalty = 10;
      if (v.severity === 'CRITICAL') penalty = 30;
      else if (v.severity === 'HIGH') penalty = 20;
      else if (v.severity === 'MEDIUM') penalty = 10;
      else if (v.severity === 'LOW') penalty = 5;

      return {
        vulnerability: v,
        penalty,
        reason:
          v.severity === 'CRITICAL'
            ? 'Immediate data breach or remote exploit risk'
            : v.severity === 'HIGH'
            ? 'Significant privilege escalation or configuration risk'
            : v.severity === 'MEDIUM'
            ? 'Defensive security gap or missing header/validation'
            : 'Informational or minor compliance standard gap'
      };
    });
  }, [vulnerabilities]);

  // Total deductions
  const totalDeduction = useMemo(() => {
    return deductions.reduce((sum, item) => sum + item.penalty, 0);
  }, [deductions]);

  const realScore = activeProject?.securityScore ?? Math.max(0, 100 - totalDeduction);

  // Tier classification
  const getTierInfo = (score: number) => {
    if (score >= 90) {
      return {
        label: 'Fortress Grade (SOC 2 / OWASP Hardened)',
        badgeColor: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
        summary: 'Your application is resilient against OWASP Top 10 exploits and safe for production deployments.'
      };
    }
    if (score >= 70) {
      return {
        label: 'Hardened Staging Grade',
        badgeColor: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/30',
        summary: 'Solid security posture. Address remaining medium/high issues before production launch.'
      };
    }
    if (score >= 40) {
      return {
        label: 'Moderate Risk Zone',
        badgeColor: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
        summary: 'Vulnerable endpoints detected. High chance of exploitation in public environments.'
      };
    }
    return {
      label: 'Critical Vulnerability Zone (Deployment Blocked)',
      badgeColor: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
      summary: 'Critical remote exploit or credential leaks detected. Immediate remediation required.'
    };
  };

  const currentTier = getTierInfo(realScore);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-[#1f293d] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-white">
        {/* Header Bar */}
        <div className="p-4 md:p-5 border-b border-slate-200 dark:border-[#1f293d] bg-slate-50 dark:bg-[#090d18] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-extrabold font-mono flex items-center gap-2">
                Security Score Diagnostic & Waterfall Math
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans">
                Explaining exact point deductions, risk mathematics, and the roadmap to 100/100.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6">
          {/* Top Score Comparison & Status Banner */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5 rounded-2xl bg-slate-100 dark:bg-[#111728] border border-slate-200 dark:border-[#1f293d]">
            {/* Left Score Gauge */}
            <div className="md:col-span-4 flex flex-col items-center justify-center p-2 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800">
              <ScoreGauge
                score={realScore}
                size={120}
                strokeWidth={10}
                label="Current Project Score"
              />
            </div>

            {/* Right Status Details */}
            <div className="md:col-span-8 flex flex-col justify-center space-y-3">
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${currentTier.badgeColor}`}>
                  {currentTier.label}
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  Project: <strong>{activeProject?.name || 'Active Workspace'}</strong>
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                {currentTier.summary}
              </p>

              {/* Math Summary Formula */}
              <div className="p-3 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800 font-mono text-xs flex flex-wrap items-center gap-2">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">100 (Baseline)</span>
                <span className="text-slate-400">-</span>
                <span className="text-rose-600 dark:text-rose-400 font-bold">
                  {totalDeduction} ({vulnerabilities.length} Vulnerability Penalties)
                </span>
                <span className="text-slate-400">=</span>
                <span className="font-extrabold text-cyan-600 dark:text-cyan-400 text-sm">
                  {realScore} / 100
                </span>
              </div>
            </div>
          </div>

          {/* Waterfall Deductions Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold font-mono text-slate-900 dark:text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-500" />
                Deduction Waterfall Breakdown ({vulnerabilities.length} Findings)
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Total Penalties: <strong className="text-rose-500">-{totalDeduction} pts</strong>
              </span>
            </div>

            <div className="space-y-2">
              {deductions.map((item) => {
                return (
                  <div
                    key={item.vulnerability.id}
                    className="p-3.5 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#111728] border-slate-200 dark:border-[#1f293d] hover:border-slate-400"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <SeverityBadge severity={item.vulnerability.severity} size="sm" />
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {item.vulnerability.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        📁 {item.vulnerability.file}:{item.vulnerability.line} • {item.reason}
                      </p>
                    </div>

                    {/* Penalty Badge */}
                    <div className="shrink-0 self-end md:self-center">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                        -{item.penalty} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-[#1f293d] bg-slate-50 dark:bg-[#090d18] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono text-center sm:text-left">
            💡 Fixing high & critical vulnerabilities first yields the highest score gain (+30 pts each).
          </span>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-mono text-xs font-bold transition-colors"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
};
