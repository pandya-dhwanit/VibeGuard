import React, { useState } from 'react';
import { DiffEditor } from '@monaco-editor/react';
import { Columns, AlignJustify, Copy, Check } from 'lucide-react';

interface DiffViewerProps {
  originalCode: string;
  modifiedCode: string;
  language?: string;
  height?: string;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  originalCode,
  modifiedCode,
  language = 'javascript',
  height = '320px'
}) => {
  const [sideBySide, setSideBySide] = useState<boolean>(true);
  const [copiedOriginal, setCopiedOriginal] = useState<boolean>(false);
  const [copiedModified, setCopiedModified] = useState<boolean>(false);

  const handleCopy = (text: string, type: 'original' | 'modified') => {
    navigator.clipboard.writeText(text);
    if (type === 'original') {
      setCopiedOriginal(true);
      setTimeout(() => setCopiedOriginal(false), 2000);
    } else {
      setCopiedModified(true);
      setTimeout(() => setCopiedModified(false), 2000);
    }
  };

  return (
    <div className="border border-slate-700/80 rounded-2xl overflow-hidden bg-[#0c1220] shadow-xl shadow-black/40">
      {/* Diff Toolbar Header */}
      <div className="bg-[#090e1a] px-4 py-2.5 border-b border-slate-700/70 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        {/* Left: Indicator Badges */}
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-500/40 text-rose-300 font-bold">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span>BEFORE (Vulnerable)</span>
            <button
              onClick={() => handleCopy(originalCode, 'original')}
              title="Copy original code"
              className="ml-1 text-rose-400/70 hover:text-rose-200 transition-colors"
            >
              {copiedOriginal ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>

          <span className="text-slate-500 font-bold">➔</span>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>AFTER (AI Secure Fix)</span>
            <button
              onClick={() => handleCopy(modifiedCode, 'modified')}
              title="Copy modified code"
              className="ml-1 text-emerald-400/70 hover:text-emerald-200 transition-colors"
            >
              {copiedModified ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Right: Layout Switcher */}
        <div className="flex items-center gap-1 bg-[#141d2e] p-1 rounded-lg border border-slate-700">
          <button
            onClick={() => setSideBySide(true)}
            className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 transition-all ${
              sideBySide
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Side-by-Side Split View"
          >
            <Columns className="w-3 h-3" />
            <span>Split</span>
          </button>
          <button
            onClick={() => setSideBySide(false)}
            className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 transition-all ${
              !sideBySide
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Unified Inline View"
          >
            <AlignJustify className="w-3 h-3" />
            <span>Inline</span>
          </button>
        </div>
      </div>

      {/* Monaco Diff Editor with fallbacks */}
      <div style={{ height }} className="relative bg-[#0c1220]">
        <DiffEditor
          height="100%"
          language={language}
          original={originalCode}
          modified={modifiedCode}
          theme="vs-dark"
          loading={
            <div className="flex items-center justify-center h-full text-slate-400 text-xs font-mono">
              Loading Diff Engine...
            </div>
          }
          options={{
            readOnly: true,
            renderSideBySide: sideBySide,
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 20,
            fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, monospace",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            lineNumbers: 'on',
            diffWordWrap: 'on',
            originalEditable: false,
            glyphMargin: false,
            folding: false
          }}
        />
      </div>
    </div>
  );
};
