import React from 'react';
import { Severity } from '../../types';

interface SeverityBadgeProps {
  severity: Severity;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  size = 'md',
  showIcon = true
}) => {
  const getStyles = () => {
    switch (severity) {
      case 'CRITICAL':
        return {
          bg: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/15 dark:border-rose-500/40 dark:text-rose-300 shadow-sm shadow-rose-500/10',
          dot: 'bg-rose-600 dark:bg-rose-500 shadow-[0_0_8px_#f43f5e]'
        };
      case 'HIGH':
        return {
          bg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:border-amber-500/40 dark:text-amber-300 shadow-sm shadow-amber-500/10',
          dot: 'bg-amber-600 dark:bg-amber-500 shadow-[0_0_8px_#f59e0b]'
        };
      case 'MEDIUM':
        return {
          bg: 'bg-yellow-100 text-yellow-900 border-yellow-300 dark:bg-yellow-500/15 dark:border-yellow-500/40 dark:text-yellow-300 shadow-sm shadow-yellow-500/10',
          dot: 'bg-yellow-600 dark:bg-yellow-400'
        };
      case 'LOW':
      default:
        return {
          bg: 'bg-cyan-100 text-cyan-900 border-cyan-300 dark:bg-cyan-500/15 dark:border-cyan-500/40 dark:text-cyan-300 shadow-sm shadow-cyan-500/10',
          dot: 'bg-cyan-600 dark:bg-cyan-400'
        };
    }
  };

  const styles = getStyles();

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 font-bold',
    md: 'text-xs px-2.5 py-1 font-bold',
    lg: 'text-sm px-3.5 py-1.5 font-extrabold'
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${styles.bg} ${sizeClasses[size]} tracking-wider uppercase font-mono transition-colors`}
    >
      {showIcon && <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} />}
      {severity}
    </span>
  );
};

export const CategoryBadge: React.FC<{ category?: string; size?: 'sm' | 'md' }> = ({
  category,
  size = 'md'
}) => {
  const cat = category || 'SECURITY';
  const getCategoryConfig = () => {
    switch (cat) {
      case 'SYNTAX_COMPILE':
        return {
          label: 'SYNTAX / BUILD',
          icon: '⚙️',
          bg: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30'
        };
      case 'RUNTIME_CRASH':
        return {
          label: 'RUNTIME CRASH',
          icon: '💥',
          bg: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-300 dark:border-orange-500/30'
        };
      case 'LOGIC_BUG':
        return {
          label: 'LOGIC BUG',
          icon: '🧩',
          bg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30'
        };
      case 'PERFORMANCE':
        return {
          label: 'PERFORMANCE',
          icon: '⚡',
          bg: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/30'
        };
      case 'CODE_QUALITY':
        return {
          label: 'CODE QUALITY',
          icon: '🧹',
          bg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/30'
        };
      case 'SECURITY':
      default:
        return {
          label: 'SECURITY',
          icon: '🛡️',
          bg: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30'
        };
    }
  };

  const cfg = getCategoryConfig();
  const sizeClasses = size === 'sm' ? 'text-[9px] px-2 py-0.5' : 'text-[10px] px-2.5 py-0.5';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-mono font-bold uppercase tracking-wider ${cfg.bg} ${sizeClasses}`}
    >
      <span>{cfg.icon}</span>
      <span>{cfg.label}</span>
    </span>
  );
};

