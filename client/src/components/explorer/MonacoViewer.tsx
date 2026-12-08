import React, { useRef, useEffect, useState } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { ProjectFile, Vulnerability } from '../../types';
import {
  FileCode,
  AlertTriangle,
  ShieldCheck,
  Flame,
  Sparkles,
  Edit3,
  Lock,
  Save,
  Check,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useProject } from '../../context/ProjectContext';
import { AIFixPlanModal } from '../fixes/AIFixPlanModal';
import { CategoryBadge } from '../common/SeverityBadge';

interface MonacoViewerProps {
  file: ProjectFile | null;
  activeVulnerability: Vulnerability | null;
  onCodeChange?: (newCode: string) => void;
}

export const MonacoViewer: React.FC<MonacoViewerProps> = ({
  file,
  activeVulnerability,
  onCodeChange
}) => {
  const { theme } = useTheme();
  const { applyAIFix, updateFileContent, vulnerabilities } = useProject();

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);

  // Editing & AI Fix States
  const [isEditable, setIsEditable] = useState<boolean>(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState<boolean>(false);
  const [codeValue, setCodeValue] = useState<string>(file?.content || '');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [isFixing, setIsFixing] = useState<boolean>(false);
  const [justSaved, setJustSaved] = useState<boolean>(false);
  const [justFixed, setJustFixed] = useState<boolean>(false);

  // Sync internal editor buffer when file prop changes
  useEffect(() => {
    if (file) {
      setCodeValue(file.content);
      setHasUnsavedChanges(false);
    }
  }, [file?.path, file?.content]);

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Define custom dark cyber theme
    monaco.editor.defineTheme('vibeguard-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
        { token: 'keyword', foreground: '00f2fe', fontStyle: 'bold' },
        { token: 'string', foreground: '50fa7b' },
        { token: 'number', foreground: 'bd93f9' },
        { token: 'identifier', foreground: 'f8f8f2' },
      ],
      colors: {
        'editor.background': '#0c111d',
        'editor.foreground': '#f8f8f2',
        'editor.lineHighlightBackground': '#141d30',
        'editorLineNumber.foreground': '#3e4c6d',
        'editorLineNumber.activeForeground': '#00f2fe',
        'editorCursor.foreground': '#00f2fe',
        'editor.selectionBackground': '#00f2fe33',
        'editorGutter.background': '#0a0e18'
      }
    });

    monaco.editor.setTheme(theme === 'dark' ? 'vibeguard-dark' : 'vs');

    // Register Ctrl+S / Cmd+S save command
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      handleSave();
    });

    // If active vulnerability exists on mount, highlight and reveal line immediately
    highlightAndScrollToVuln();
    updateMarkers();
  };

  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(theme === 'dark' ? 'vibeguard-dark' : 'vs');
    }
  }, [theme]);

  const updateMarkers = () => {
    if (!editorRef.current || !monacoRef.current || !file) return;

    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const model = editor.getModel();

    if (model) {
      const fileVulns = (vulnerabilities || []).filter(
        (v: Vulnerability) => v.file === file.path && v.status !== 'FIXED' && v.line > 0
      );

      const markers = fileVulns.map((v: Vulnerability) => {
        let monacoSeverity = monaco.MarkerSeverity.Warning;
        if (
          v.severity === 'CRITICAL' ||
          v.severity === 'HIGH' ||
          v.category === 'SYNTAX_COMPILE' ||
          v.category === 'RUNTIME_CRASH'
        ) {
          monacoSeverity = monaco.MarkerSeverity.Error;
        } else if (v.severity === 'MEDIUM' || v.category === 'LOGIC_BUG') {
          monacoSeverity = monaco.MarkerSeverity.Warning;
        } else {
          monacoSeverity = monaco.MarkerSeverity.Info;
        }

        const catEmoji =
          v.category === 'SECURITY' ? '🛡️' :
          v.category === 'SYNTAX_COMPILE' ? '⚙️' :
          v.category === 'RUNTIME_CRASH' ? '💥' :
          v.category === 'LOGIC_BUG' ? '🧩' :
          v.category === 'PERFORMANCE' ? '⚡' :
          v.category === 'CODE_QUALITY' ? '🧹' : '⚠️';

        const categoryTitle = v.category ? v.category.replace('_', ' ') : 'SECURITY';

        return {
          severity: monacoSeverity,
          startLineNumber: v.line,
          startColumn: 1,
          endLineNumber: v.line,
          endColumn: 120,
          message: `[${catEmoji} ${categoryTitle} • ${v.severity}] ${v.title}: ${v.description}`,
          source: 'VibeGuard AI'
        };
      });

      monaco.editor.setModelMarkers(model, 'vibeguard-scanner', markers);
    }
  };

  const highlightAndScrollToVuln = () => {
    if (!editorRef.current || !monacoRef.current || !activeVulnerability || !file) return;

    if (activeVulnerability.file === file.path && activeVulnerability.line > 0) {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      const line = activeVulnerability.line;

      // Scroll and focus line
      editor.revealLineInCenter(line);
      editor.setPosition({ lineNumber: line, column: 1 });
      editor.focus();

      const isCritical = activeVulnerability.severity === 'CRITICAL';

      const newDecorations = [
        {
          range: new monaco.Range(line, 1, line, 1),
          options: {
            isWholeLine: true,
            className: isCritical ? 'monaco-vuln-line-critical' : 'monaco-vuln-line-high',
            glyphMarginClassName: isCritical ? 'monaco-vuln-glyph-critical' : 'monaco-vuln-glyph-high',
            linesDecorationsClassName: isCritical ? 'monaco-vuln-line-num-critical' : '',
            overviewRuler: {
              color: isCritical ? '#f43f5e' : '#f59e0b',
              position: monaco.editor.OverviewRulerLane.Full
            }
          }
        }
      ];

      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations);
    } else {
      if (editorRef.current) {
        decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
      }
    }
  };

  // Line highlighting when active vulnerability or file changes
  useEffect(() => {
    highlightAndScrollToVuln();
  }, [activeVulnerability, file?.path]);

  // Synchronize Monaco squiggly error markers when file or findings change
  useEffect(() => {
    updateMarkers();
  }, [file?.path, vulnerabilities]);

  // Handle manual code edits in Monaco
  const handleEditorChange = (newVal: string | undefined) => {
    const val = newVal || '';
    setCodeValue(val);
    setHasUnsavedChanges(val !== file?.content);
    if (onCodeChange) {
      onCodeChange(val);
    }
  };

  // Manual save handler
  const handleSave = async () => {
    if (!file) return;
    await updateFileContent(file.path, codeValue);
    setHasUnsavedChanges(false);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  // AI Fix Handler
  const handleTriggerAIFix = async () => {
    if (!activeVulnerability || !file) return;
    setIsFixing(true);
    try {
      const res = await applyAIFix(activeVulnerability);
      if (res.success) {
        setJustFixed(true);
        setTimeout(() => setJustFixed(false), 3500);
      }
    } catch (err) {
      console.error('Failed to apply AI fix:', err);
    } finally {
      setIsFixing(false);
    }
  };

  if (!file) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#0c111d] dark:bg-[#0c111d] bg-white text-slate-500 p-8 text-center font-mono transition-colors">
        <FileCode className="w-12 h-12 mb-3 text-slate-400" />
        <h4 className="text-sm font-semibold text-slate-300 dark:text-slate-300 text-slate-700">No File Selected</h4>
        <p className="text-xs text-slate-500 mt-1">Select a file or finding from the explorer tree to inspect source code and vulnerabilities.</p>
      </div>
    );
  }

  const isVulnOnFile = activeVulnerability && activeVulnerability.file === file.path;

  return (
    <div className="h-full flex flex-col bg-[#0c111d] dark:bg-[#0c111d] bg-white overflow-hidden transition-colors">
      {/* File Header Toolbar */}
      <div className="h-11 bg-[#090d18] dark:bg-[#090d18] bg-slate-100 border-b border-[#1f293d] dark:border-[#1f293d] border-slate-200 px-4 flex items-center justify-between shrink-0 gap-3">
        {/* Left: File details */}
        <div className="flex items-center gap-2 truncate min-w-0">
          <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-mono font-bold text-white dark:text-white text-slate-900 tracking-wide truncate">
            {file.path}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 dark:bg-slate-800 bg-slate-200 text-slate-300 dark:text-slate-300 text-slate-700 shrink-0">
            {file.language}
          </span>
          {file.isSensitive && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
              SENSITIVE (MASKED)
            </span>
          )}
        </div>

        {/* Right: AI Fix & Edit Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* AI Fix button (active when vulnerability detected on file) */}
          {isVulnOnFile && activeVulnerability.status !== 'FIXED' && (
            <button
              onClick={() => setIsPlanModalOpen(true)}
              className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-mono font-bold text-xs shadow-lg shadow-amber-500/25 flex items-center gap-1.5 transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
              title="Open AI Remediation Plan & Diff Blueprint (Gemini 3.8 Flash)"
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-yellow-200" />
              <span>Fix with AI</span>
            </button>
          )}

          {/* Just Fixed Feedback Pill */}
          {justFixed && (
            <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold flex items-center gap-1.5 animate-bounce shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Fix Applied!
            </span>
          )}

          {/* Edit Mode Toggle */}
          <button
            onClick={() => setIsEditable(prev => !prev)}
            className={`px-3 py-1 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
              isEditable
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
            title={isEditable ? 'Click to lock editor in View Mode' : 'Click to enable manual editing in Monaco'}
          >
            {isEditable ? (
              <>
                <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Editing ON</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>View Mode</span>
              </>
            )}
          </button>

          {/* Save Button (when in edit mode) */}
          {isEditable && (
            <button
              onClick={handleSave}
              disabled={!hasUnsavedChanges && !justSaved}
              className={`px-3 py-1 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-cyan-400 shadow-md shadow-cyan-500/30 animate-pulse'
                  : justSaved
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-500 border-slate-700 opacity-60'
              }`}
              title="Save changes to project (Ctrl+S)"
            >
              {justSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
              <span>{justSaved ? 'Saved!' : 'Save'}</span>
            </button>
          )}

          {/* Vulnerability Line Badge */}
          {isVulnOnFile && (
            <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-mono shrink-0">
              <CategoryBadge category={activeVulnerability.category} size="sm" />
              <Flame className="w-3 h-3 text-rose-400 shrink-0" />
              <span>
                Line <strong className="text-white font-black">{activeVulnerability.line}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Helpful Mode Banner */}
      {!isEditable && (
        <div className="h-7 bg-slate-900/90 dark:bg-[#070b14]/90 border-b border-[#1a2338] px-4 flex items-center justify-between text-[11px] font-mono text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">🔒 Inspection Mode (Read-Only).</span>
            <button
              onClick={() => setIsEditable(true)}
              className="text-cyan-400 hover:text-cyan-300 underline font-bold cursor-pointer transition-colors"
            >
              Click here to enable Edit Mode ✏️
            </button>
          </div>
          {isVulnOnFile && activeVulnerability.status !== 'FIXED' && (
            <span className="hidden md:inline-block text-amber-400 font-bold">
              ⚡ Click "Fix with AI" above to let AI patch this file automatically
            </span>
          )}
        </div>
      )}

      {/* Editor Container */}
      <div className="flex-1 min-h-0 relative">
        <Editor
          height="100%"
          language={
            file.language === 'javascript' || file.name.endsWith('.js')
              ? 'javascript'
              : file.language === 'typescript' || file.name.endsWith('.ts') || file.name.endsWith('.tsx')
              ? 'typescript'
              : file.language === 'json' || file.name.endsWith('.json')
              ? 'json'
              : file.name.endsWith('.html')
              ? 'html'
              : file.name.endsWith('.css')
              ? 'css'
              : 'plaintext'
          }
          value={codeValue}
          theme={theme === 'dark' ? 'vibeguard-dark' : 'vs'}
          onMount={handleEditorDidMount}
          onChange={handleEditorChange}
          options={{
            readOnly: !isEditable, // 👈 Toggles editability!
            minimap: { enabled: true },
            fontSize: 13,
            lineNumbers: 'on',
            lineNumbersMinChars: 3,
            glyphMargin: true,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            renderLineHighlight: 'all',
            fontFamily: 'Fira Code, JetBrains Mono, monospace'
          }}
        />
      </div>

      {/* AI Remediation Blueprint & Plan Modal (Explain & Plan First) */}
      <AIFixPlanModal
        isOpen={isPlanModalOpen}
        vulnerability={activeVulnerability}
        onClose={() => setIsPlanModalOpen(false)}
        onApplied={() => {
          setJustFixed(true);
          setTimeout(() => setJustFixed(false), 3500);
        }}
      />
    </div>
  );
};
