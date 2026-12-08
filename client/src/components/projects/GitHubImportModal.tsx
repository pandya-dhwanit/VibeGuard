import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Github,
  FolderArchive,
  FolderUp,
  UploadCloud,
  Link2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Lock,
  ArrowRight,
  ShieldCheck,
  FileCode,
  Flame,
  Check,
  Cpu,
  Layers,
  FileType
} from 'lucide-react';
import { api } from '../../lib/api';
import { useProject } from '../../context/ProjectContext';
import { useAuth } from '../../context/AuthContext';
import { importGitHubDirect } from '../../lib/githubClientService';
import { importFolderCodebase, extractFolderName } from '../../lib/folderImportService';
import { Project, Scan } from '../../types';

interface GitHubImportModalProps {
  isOpen: boolean;
  initialMode?: 'GITHUB' | 'ZIP' | 'FOLDER';
  onClose: () => void;
  onSuccess: (targetTab?: 'workspace' | 'findings') => void;
}

export const GitHubImportModal: React.FC<GitHubImportModalProps> = ({
  isOpen,
  initialMode = 'GITHUB',
  onClose,
  onSuccess
}) => {
  const { user } = useAuth();
  const { fetchProjects, addImportedProject, activeModelConfig } = useProject();

  const [activeTab, setActiveTab] = useState<'GITHUB' | 'ZIP' | 'FOLDER'>(initialMode);

  // GitHub State
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [token, setToken] = useState('');
  const [autoScanGitHub, setAutoScanGitHub] = useState(true);

  // ZIP State
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [zipProjectName, setZipProjectName] = useState('');
  const [zipLanguage, setZipLanguage] = useState('JavaScript/TypeScript');
  const [autoScanZip, setAutoScanZip] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Folder (3GB) State
  const [folderFiles, setFolderFiles] = useState<FileList | null>(null);
  const [folderProjectName, setFolderProjectName] = useState('');
  const [folderLanguage, setFolderLanguage] = useState('JavaScript/TypeScript');
  const [autoScanFolder, setAutoScanFolder] = useState(true);
  const [folderProgress, setFolderProgress] = useState<{ percent: number; message: string } | null>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Shared Progress & Result State
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'IDLE' | 'CONNECTING' | 'FETCHING' | 'SCANNING' | 'COMPLETE'>('IDLE');
  const [error, setError] = useState('');
  const [importedFileCount, setImportedFileCount] = useState(0);
  const [scannedResult, setScannedResult] = useState<{
    project: Project | null;
    scan?: Scan;
    vulnCount: number;
    criticalCount: number;
    highCount: number;
    score: number;
  }>({
    project: null,
    vulnCount: 0,
    criticalCount: 0,
    highCount: 0,
    score: 100
  });

  // Reset tab when modal opens or initialMode changes
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialMode);
      setError('');
      setStep('IDLE');
      setLoading(false);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  // Handle Drag & Drop for ZIP
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processSelectedZip(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processSelectedZip(files[0]);
    }
  };

  const processSelectedZip = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setError('Please select a valid .zip archive file.');
      return;
    }
    // Limit to 3GB
    if (file.size > 3 * 1024 * 1024 * 1024) {
      setError('Selected ZIP file exceeds the maximum 3GB limit.');
      return;
    }

    setError('');
    setZipFile(file);
    // Auto-derive project name if not set
    const cleanName = file.name.replace(/\.zip$/i, '').replace(/[-_]/g, ' ');
    if (!zipProjectName) {
      setZipProjectName(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
    }
  };

  // Folder Handler (Supports up to 3GB directory codebases)
  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setFolderFiles(files);
      setError('');
      const detectedName = extractFolderName(files);
      if (!folderProjectName) {
        setFolderProjectName(detectedName);
      }
    }
  };

  const handleFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderFiles || folderFiles.length === 0) {
      setError('Please select a directory folder first.');
      return;
    }

    setError('');
    setLoading(true);
    setStep('CONNECTING');
    setFolderProgress({ percent: 5, message: 'Analyzing directory structure...' });

    try {
      const res = await importFolderCodebase(folderFiles, {
        folderName: folderProjectName.trim() || extractFolderName(folderFiles),
        language: folderLanguage,
        autoScan: autoScanFolder,
        userId: user?.id || 'usr_guest',
        onProgress: (p) => {
          setFolderProgress({ percent: p.percent, message: p.message });
          if (p.phase === 'SCANNING') {
            setStep('SCANNING');
          } else if (p.phase === 'UPLOADING') {
            setStep('FETCHING');
          }
        }
      });

      setImportedFileCount(res.fileCount);
      const vulns = res.scan?.vulnerabilities || [];
      const crit = vulns.filter((v: any) => v.severity === 'CRITICAL').length;
      const high = vulns.filter((v: any) => v.severity === 'HIGH').length;

      setScannedResult({
        project: res.project,
        scan: res.scan,
        vulnCount: vulns.length,
        criticalCount: crit,
        highCount: high,
        score: res.scan?.securityScore ?? (res.project?.securityScore ?? 100)
      });

      setStep('COMPLETE');
      addImportedProject(res.project, res.files || [], res.scan);
      await fetchProjects();
      setLoading(false);
    } catch (err: any) {
      setStep('IDLE');
      setLoading(false);
      setError(err.message || 'Failed to upload and parse directory');
    }
  };

  // 1. Submit GitHub Import
  const handleGitHubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim()) {
      setError('Please enter a GitHub repository URL or "owner/repo"');
      return;
    }

    setError('');
    setLoading(true);
    setStep('CONNECTING');

    setTimeout(() => setStep('FETCHING'), 400);

    try {
      if (autoScanGitHub) {
        setTimeout(() => setStep('SCANNING'), 1100);
      }

      try {
        const res = await api.importGitHubRepo({
          repoUrl,
          branch: branch || 'main',
          token: token ? token : undefined,
          autoScan: autoScanGitHub
        });

        if (res.project) {
          res.project.userId = user?.id || 'usr_guest';
        }

        const files = res.files || (await api.getProjectFiles(res.project.id).catch(() => ({ files: [] }))).files || [];
        setImportedFileCount(res.fileCount || files.length);

        const vulns = res.scan?.vulnerabilities || [];
        const crit = vulns.filter(v => v.severity === 'CRITICAL').length;
        const high = vulns.filter(v => v.severity === 'HIGH').length;

        setScannedResult({
          project: res.project,
          scan: res.scan,
          vulnCount: vulns.length,
          criticalCount: crit,
          highCount: high,
          score: res.scan?.securityScore ?? (res.project.securityScore ?? 100)
        });

        setStep('COMPLETE');
        addImportedProject(res.project, files, res.scan);
        await fetchProjects();
      } catch (backendErr: any) {
        // Fallback: Direct Client-Side GitHub Ingestion
        console.log('[GitHub Modal] Running client-side GitHub direct ingestion...');
        const directRes = await importGitHubDirect({
          repoUrl,
          branch: branch || 'main',
          token: token ? token : undefined,
          autoScan: autoScanGitHub,
          userId: user?.id || 'usr_guest'
        });

        const vulns = directRes.scan?.vulnerabilities || [];
        const crit = vulns.filter(v => v.severity === 'CRITICAL').length;
        const high = vulns.filter(v => v.severity === 'HIGH').length;

        setImportedFileCount(directRes.fileCount);
        setScannedResult({
          project: directRes.project,
          scan: directRes.scan,
          vulnCount: vulns.length,
          criticalCount: crit,
          highCount: high,
          score: directRes.scan?.securityScore ?? (directRes.project.securityScore ?? 100)
        });

        setStep('COMPLETE');
        addImportedProject(directRes.project, directRes.files, directRes.scan);
      }

      setLoading(false);
    } catch (err: any) {
      setStep('IDLE');
      setLoading(false);
      setError(err.message || 'Failed to import repository from GitHub');
    }
  };

  // 2. Submit ZIP Import
  const handleZipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zipFile) {
      setError('Please select or drop a .zip archive first.');
      return;
    }

    setError('');
    setLoading(true);
    setStep('CONNECTING');

    setTimeout(() => setStep('FETCHING'), 400);

    try {
      if (autoScanZip) {
        setTimeout(() => setStep('SCANNING'), 1100);
      }

      const res = await api.importZipProject(zipFile, {
        projectName: zipProjectName.trim() || zipFile.name.replace(/\.zip$/i, ''),
        language: zipLanguage,
        autoScan: autoScanZip,
        userId: user?.id || 'usr_guest'
      });

      if (res.project) {
        res.project.userId = user?.id || 'usr_guest';
      }

      setImportedFileCount(res.fileCount);

      const vulns = res.scan?.vulnerabilities || [];
      const crit = vulns.filter(v => v.severity === 'CRITICAL').length;
      const high = vulns.filter(v => v.severity === 'HIGH').length;

      setScannedResult({
        project: res.project,
        scan: res.scan,
        vulnCount: vulns.length,
        criticalCount: crit,
        highCount: high,
        score: res.scan?.securityScore ?? (res.project.securityScore ?? 100)
      });

      setStep('COMPLETE');
      addImportedProject(res.project, res.files || [], res.scan);
      await fetchProjects();
      setLoading(false);
    } catch (err: any) {
      setStep('IDLE');
      setLoading(false);
      setError(err.message || 'Failed to upload and scan ZIP project');
    }
  };

  const setSampleRepo = (url: string, br: string = 'main') => {
    setRepoUrl(url);
    setBranch(br);
    setError('');
  };

  const handleFinish = (targetTab: 'workspace' | 'findings' = 'workspace') => {
    setStep('IDLE');
    setRepoUrl('');
    setZipFile(null);
    setZipProjectName('');
    setError('');
    onClose();
    onSuccess(targetTab);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#111726] border-2 border-cyan-500/30 rounded-2xl w-full max-w-xl p-6 shadow-2xl shadow-cyan-500/10 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white font-black flex items-center justify-center shadow-lg shadow-cyan-500/20">
            {activeTab === 'GITHUB' ? (
              <Github className="w-6 h-6 fill-current" />
            ) : activeTab === 'ZIP' ? (
              <FolderArchive className="w-6 h-6" />
            ) : (
              <FolderUp className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                UNIVERSAL PROJECT INGEST
              </span>
              <span className="text-xs text-slate-400 font-mono">AST + GEMINI AI SCANNER</span>
            </div>
            <h3 className="text-base font-extrabold text-white font-mono tracking-tight">
              Import & Scan Project Codebase
            </h3>
          </div>
        </div>

        {/* Tabs: GitHub vs ZIP vs Folder (3GB) */}
        {step === 'IDLE' && (
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#090d18] rounded-xl border border-[#1f293d] mb-5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('GITHUB');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-mono font-bold transition-all ${
                activeTab === 'GITHUB'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-black shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Github className="w-3.5 h-3.5 fill-current" />
              <span>GitHub</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('ZIP');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-mono font-bold transition-all ${
                activeTab === 'ZIP'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-black shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>ZIP (3GB)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('FOLDER');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-mono font-bold transition-all ${
                activeTab === 'FOLDER'
                  ? 'bg-gradient-to-r from-purple-500 to-cyan-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <FolderUp className="w-3.5 h-3.5" />
              <span>Folder (3GB)</span>
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Dynamic State View: IDLE vs IN-PROGRESS vs COMPLETE */}
        {step !== 'IDLE' ? (
          <div className="p-6 rounded-xl bg-[#0d1322] border border-[#1f293d] text-center space-y-4 font-mono">
            {step === 'COMPLETE' ? (
              <>
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto animate-bounce shadow-lg shadow-emerald-500/20">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Project Imported & Scanned Successfully! ✓</h4>
                  <p className="text-xs text-slate-300 mt-1">
                    Extracted <span className="text-cyan-400 font-bold">{importedFileCount}</span> code files into project{' '}
                    <span className="text-white font-bold">"{scannedResult.project?.name}"</span>.
                  </p>
                </div>

                {/* Scanned Findings Summary Card */}
                <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-[#111728] border border-[#1e2a44] text-center my-3">
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <span className="text-[10px] text-slate-400 uppercase block font-semibold">Security Score</span>
                    <span className={`text-base font-black ${
                      scannedResult.score >= 80 ? 'text-emerald-400' : scannedResult.score >= 50 ? 'text-amber-400' : 'text-rose-400'
                    }`}>
                      {scannedResult.score}/100
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <span className="text-[10px] text-slate-400 uppercase block font-semibold">Total Errors</span>
                    <span className="text-base font-black text-rose-400">
                      {scannedResult.vulnCount}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <span className="text-[10px] text-slate-400 uppercase block font-semibold">Critical / High</span>
                    <span className="text-base font-black text-amber-400">
                      {scannedResult.criticalCount} / {scannedResult.highCount}
                    </span>
                  </div>
                </div>

                {scannedResult.vulnCount > 0 ? (
                  <p className="text-xs text-amber-300/90 flex items-center justify-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                    Security vulnerabilities detected. View line-by-line errors and apply 1-click AI fixes below.
                  </p>
                ) : (
                  <p className="text-xs text-emerald-400/90 flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    Clean scan! No high-risk vulnerabilities detected.
                  </p>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => handleFinish('workspace')}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-extrabold text-xs shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.02]"
                  >
                    <FileCode className="w-4 h-4" />
                    Open Monaco Workspace & View Errors
                  </button>
                  <button
                    onClick={() => handleFinish('findings')}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-600 transition-all flex items-center justify-center gap-2"
                  >
                    <Flame className="w-4 h-4 text-rose-400" />
                    View Findings Table
                  </button>
                </div>
              </>
            ) : (
              <>
                <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mx-auto" />
                <div className="space-y-2 text-xs">
                  <p className="text-cyan-300 font-bold text-sm">
                    {folderProgress?.message || (
                      step === 'CONNECTING' ? 'Connecting to repository & verifying archive...' :
                      step === 'FETCHING' ? 'Extracting code files & filtering dependency bloat...' :
                      `Running AST Taint Analysis & ${activeModelConfig.name} Security Engine...`
                    )}
                  </p>
                  <p className="text-slate-400 text-[11px]">
                    Analyzing code paths, SQL injections, secrets, XSS vectors, and permission boundaries...
                  </p>
                  <div className="w-56 mx-auto bg-slate-800 rounded-full h-2 overflow-hidden mt-3">
                    <div
                      className="bg-gradient-to-r from-cyan-400 via-purple-500 to-emerald-400 h-full transition-all duration-300"
                      style={{ width: `${folderProgress?.percent || 80}%` }}
                    />
                  </div>
                  {folderProgress && (
                    <span className="text-[10px] text-cyan-400/90 font-mono font-bold block mt-1">
                      {folderProgress.percent}% completed
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        ) : activeTab === 'GITHUB' ? (
          /* ================= GITHUB FORM ================= */
          <form onSubmit={handleGitHubSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase font-mono text-slate-300 mb-1.5">
                GitHub Repository URL or Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="https://github.com/owner/repository or owner/repo"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="w-full bg-[#0d1322] border border-[#1f293d] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none transition-colors font-mono"
                  required
                />
                <Link2 className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Quick Demo Repositories */}
            <div>
              <span className="text-[11px] text-slate-400 font-mono block mb-1.5">
                Quick sample repositories:
              </span>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setSampleRepo('https://github.com/expressjs/express', 'master')}
                  className="px-2.5 py-1 rounded bg-[#0d1322] hover:bg-[#151f33] text-cyan-300 border border-[#1f293d] hover:border-cyan-500/40 transition-colors"
                >
                  expressjs/express
                </button>
                <button
                  type="button"
                  onClick={() => setSampleRepo('https://github.com/axios/axios', 'main')}
                  className="px-2.5 py-1 rounded bg-[#0d1322] hover:bg-[#151f33] text-cyan-300 border border-[#1f293d] hover:border-cyan-500/40 transition-colors"
                >
                  axios/axios
                </button>
                <button
                  type="button"
                  onClick={() => setSampleRepo('https://github.com/facebook/react', 'main')}
                  className="px-2.5 py-1 rounded bg-[#0d1322] hover:bg-[#151f33] text-cyan-300 border border-[#1f293d] hover:border-cyan-500/40 transition-colors"
                >
                  facebook/react
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Branch (Optional)
                </label>
                <input
                  type="text"
                  placeholder="main"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full bg-[#0d1322] border border-[#1f293d] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Private Token (Optional)
                </label>
                <input
                  type="password"
                  placeholder="ghp_... for private repos"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full bg-[#0d1322] border border-[#1f293d] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0d1322] border border-[#1f293d] cursor-pointer hover:border-cyan-500/30 transition-colors select-none">
              <input
                type="checkbox"
                checked={autoScanGitHub}
                onChange={(e) => setAutoScanGitHub(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-xs text-slate-200 font-mono font-medium">
                Auto-scan all code with AST & Gemini AI security scanner upon import
              </span>
            </label>

            <div className="pt-3 border-t border-[#1f293d] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors font-mono"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-extrabold text-xs shadow-lg shadow-cyan-500/25 flex items-center gap-2 transition-all font-mono"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Importing from GitHub...' : 'Import & Scan Repository'}
              </button>
            </div>
          </form>
        ) : activeTab === 'ZIP' ? (
          /* ================= ZIP FORM ================= */
          <form onSubmit={handleZipSubmit} className="space-y-4">
            {/* Drag & Drop Area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10 scale-[1.01]'
                  : zipFile
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-[#1f293d] hover:border-cyan-500/40 bg-[#0d1322]/80 hover:bg-[#0f172a]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                onChange={handleFileChange}
                className="hidden"
              />

              {zipFile ? (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white font-mono truncate max-w-sm mx-auto">
                      {zipFile.name}
                    </p>
                    <p className="text-xs text-emerald-400 font-mono mt-0.5">
                      Ready to import ({zipFile.size > 1024 * 1024 * 100 ? (zipFile.size / (1024 * 1024 * 1024)).toFixed(2) + ' GB' : (zipFile.size / (1024 * 1024)).toFixed(2) + ' MB'})
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono underline hover:text-white">
                    Click to choose a different ZIP file
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center mx-auto">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-200 font-mono">
                      Drag & drop your project <span className="text-cyan-400 font-bold">.ZIP</span> archive here
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      or click to browse from your computer (supports up to <strong className="text-cyan-300">3GB</strong>)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Project Name & Language Inputs */}
            <div className="grid grid-cols-2 gap-3 font-mono">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. My Express API"
                  value={zipProjectName}
                  onChange={(e) => setZipProjectName(e.target.value)}
                  className="w-full bg-[#0d1322] border border-[#1f293d] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Primary Language
                </label>
                <select
                  value={zipLanguage}
                  onChange={(e) => setZipLanguage(e.target.value)}
                  className="w-full bg-[#0d1322] border border-[#1f293d] rounded-lg px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none cursor-pointer"
                >
                  <option value="JavaScript/TypeScript">JavaScript / TypeScript</option>
                  <option value="Python">Python</option>
                  <option value="Java">Java</option>
                  <option value="Go">Go</option>
                  <option value="Rust">Rust</option>
                  <option value="PHP">PHP</option>
                  <option value="C/C++">C / C++</option>
                </select>
              </div>
            </div>

            {/* Smart Large Project Filter Notice */}
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/25 text-[11px] font-mono text-cyan-300/90 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-cyan-300 font-bold">Enterprise 3GB Large Project Engine Active:</strong>
                <p className="text-slate-400 text-[10px] mt-0.5">
                  Automatically ignores <code className="text-cyan-200">node_modules/</code>, <code className="text-cyan-200">.git/</code>, binary media, and cache artifacts to ensure fast, memory-safe scanning of massive codebases up to 3GB.
                </p>
              </div>
            </div>

            {/* Auto-scan checkbox */}
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0d1322] border border-[#1f293d] cursor-pointer hover:border-cyan-500/30 transition-colors select-none font-mono">
              <input
                type="checkbox"
                checked={autoScanZip}
                onChange={(e) => setAutoScanZip(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-xs text-slate-200 font-medium">
                Auto-scan all code with AST & Gemini AI security scanner upon import
              </span>
            </label>

            <div className="pt-3 border-t border-[#1f293d] flex items-center justify-end gap-3 font-mono">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading || !zipFile}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-extrabold text-xs shadow-lg shadow-cyan-500/25 flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Uploading & Scanning ZIP...' : 'Import & Scan ZIP Code (3GB)'}
              </button>
            </div>
          </form>
        ) : (
          /* ================= FOLDER (3GB) FORM ================= */
          <form onSubmit={handleFolderSubmit} className="space-y-4">
            <input
              ref={folderInputRef}
              type="file"
              {...({ webkitdirectory: '', directory: '', multiple: true } as any)}
              onChange={handleFolderChange}
              className="hidden"
            />

            <div
              onClick={() => folderInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                folderFiles && folderFiles.length > 0
                  ? 'border-purple-500/60 bg-purple-500/10'
                  : 'border-[#1f293d] hover:border-purple-500/40 bg-[#0d1322]/80 hover:bg-[#0f172a]'
              }`}
            >
              {folderFiles && folderFiles.length > 0 ? (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-400 flex items-center justify-center mx-auto">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white font-mono truncate max-w-sm mx-auto">
                      Folder: {folderProjectName || 'Selected Directory'}
                    </p>
                    <p className="text-xs text-purple-300 font-mono mt-0.5">
                      Ready to import ({folderFiles.length.toLocaleString()} items detected)
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono underline hover:text-white">
                    Click to choose a different folder
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center mx-auto">
                    <FolderUp className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-200 font-mono">
                      Click to choose or browse an entire <span className="text-purple-400 font-bold">Directory / Folder</span>
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      Supports full project trees up to <strong className="text-purple-300">3GB</strong> with smart bloat filtering
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Project Name & Language Inputs */}
            <div className="grid grid-cols-2 gap-3 font-mono">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. My Massive Project"
                  value={folderProjectName}
                  onChange={(e) => setFolderProjectName(e.target.value)}
                  className="w-full bg-[#0d1322] border border-[#1f293d] rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                  Primary Language
                </label>
                <select
                  value={folderLanguage}
                  onChange={(e) => setFolderLanguage(e.target.value)}
                  className="w-full bg-[#0d1322] border border-[#1f293d] rounded-lg px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none cursor-pointer"
                >
                  <option value="JavaScript/TypeScript">JavaScript / TypeScript</option>
                  <option value="Python">Python</option>
                  <option value="Java">Java</option>
                  <option value="Go">Go</option>
                  <option value="Rust">Rust</option>
                  <option value="PHP">PHP</option>
                  <option value="C/C++">C / C++</option>
                </select>
              </div>
            </div>

            {/* Smart 3GB Folder Filter Notice */}
            <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-500/25 text-[11px] font-mono text-purple-300/90 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-purple-300 font-bold">Enterprise 3GB High-Speed Folder Ingest:</strong>
                <p className="text-slate-400 text-[10px] mt-0.5">
                  Automatically filters <code className="text-purple-200">node_modules/</code>, <code className="text-purple-200">.git/</code>, binaries, and build artifacts. Transmits code in safe asynchronous chunks with zero memory crashes.
                </p>
              </div>
            </div>

            {/* Auto-scan checkbox */}
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#0d1322] border border-[#1f293d] cursor-pointer hover:border-purple-500/30 transition-colors select-none font-mono">
              <input
                type="checkbox"
                checked={autoScanFolder}
                onChange={(e) => setAutoScanFolder(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-purple-500 focus:ring-purple-500"
              />
              <span className="text-xs text-slate-200 font-medium">
                Auto-scan all code with AST & Gemini AI security scanner upon import
              </span>
            </label>

            <div className="pt-3 border-t border-[#1f293d] flex items-center justify-end gap-3 font-mono">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading || !folderFiles || folderFiles.length === 0}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 hover:from-purple-400 hover:to-cyan-300 text-black font-extrabold text-xs shadow-lg shadow-purple-500/25 flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Processing & Scanning Folder...' : 'Import & Scan Folder (3GB)'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
