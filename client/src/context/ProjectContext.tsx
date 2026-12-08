import React, { createContext, useContext, useState, useEffect } from 'react';
import { Project, ProjectFile, Scan, Vulnerability, ApprovalRequest, AIFix } from '../types';
import { AntigravityModel, ANTIGRAVITY_MODELS, DEFAULT_ANTIGRAVITY_MODEL_ID, getAntigravityModelById } from '../types/models';
import { api } from '../lib/api';
import { scanCodeWithGemini } from '../lib/geminiScanner';
import { projectStorage } from '../lib/projectStorage';
import { generateAIFix, applyFixToFileContent } from '../lib/clientFixService';
import { useAuth } from './AuthContext';
import confetti from 'canvas-confetti';

interface ScanProgress {
  isScanning: boolean;
  stage: string;
  progressPercent: number;
}

export const computeSecurityScore = (vulns: Vulnerability[]): number => {
  if (!vulns || vulns.length === 0) return 100;
  const openVulns = vulns.filter(v => v.status !== 'FIXED');
  if (openVulns.length === 0) return 100;

  const critical = openVulns.filter(v => v.severity === 'CRITICAL').length;
  const high = openVulns.filter(v => v.severity === 'HIGH').length;
  const medium = openVulns.filter(v => v.severity === 'MEDIUM').length;
  const low = openVulns.filter(v => v.severity === 'LOW').length;

  const fixedCount = vulns.filter(v => v.status === 'FIXED').length;

  const deduction = (critical * 25) + (high * 15) + (medium * 8) + (low * 3);
  const fixedBonus = fixedCount * 5;

  return Math.max(10, Math.min(100, 100 - deduction + fixedBonus));
};

interface ProjectContextType {
  projects: Project[];
  activeProject: Project | null;
  activeFiles: ProjectFile[];
  activeScans: Scan[];
  vulnerabilities: Vulnerability[];
  selectedVuln: Vulnerability | null;
  selectedFile: ProjectFile | null;
  pendingApprovals: ApprovalRequest[];
  scanProgress: ScanProgress;
  loading: boolean;
  selectedModel: string;
  activeModelConfig: AntigravityModel;
  setSelectedModel: (modelId: string) => void;
  setActiveProject: (project: Project | null) => void;
  setSelectedVuln: (v: Vulnerability | null) => void;
  setSelectedFile: (f: ProjectFile | null) => void;
  fetchProjects: () => Promise<void>;
  selectProjectById: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  scanActiveProject: () => Promise<Scan | null>;
  loadSampleProject: () => Promise<Project>;
  refreshFiles: () => Promise<void>;
  inspectVulnerability: (v: Vulnerability) => void;
  addImportedProject: (project: Project, files: ProjectFile[], scan?: Scan) => void;
  decideApprovalRequest: (approvalId: string, decision: 'APPROVED' | 'REJECTED') => Promise<void>;
  updateFileContent: (filePath: string, newContent: string) => Promise<void>;
  applyAIFix: (vuln: Vulnerability, customFix?: any) => Promise<{ success: boolean; fix?: AIFix; newScore?: number }>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id || '';

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProjectState] = useState<Project | null>(null);
  const [activeFiles, setActiveFiles] = useState<ProjectFile[]>([]);
  const [activeScans, setActiveScans] = useState<Scan[]>([]);
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [selectedVuln, setSelectedVuln] = useState<Vulnerability | null>(null);
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Active Antigravity Model State
  const [selectedModel, setSelectedModelState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('vg_selected_model');
      if (saved) return saved;
    }
    return DEFAULT_ANTIGRAVITY_MODEL_ID;
  });

  const activeModelConfig = getAntigravityModelById(selectedModel);

  const setSelectedModel = (modelId: string) => {
    setSelectedModelState(modelId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vg_selected_model', modelId);
    }
    api.selectActiveProvider(modelId).catch(() => {});
  };

  const [scanProgress, setScanProgress] = useState<ScanProgress>({
    isScanning: false,
    stage: '',
    progressPercent: 0
  });

  const setActiveProject = (p: Project | null) => {
    setActiveProjectState(p);
    if (p && userId) {
      projectStorage.saveActiveProjectId(userId, p.id);
      
      // Instantly hydrate from local storage for 0ms delay
      const storedFiles = projectStorage.loadFiles(p.id);
      const storedVulns = projectStorage.loadVulns(p.id);
      const storedScans = projectStorage.loadScans(p.id);

      setActiveFiles(storedFiles);
      setVulnerabilities(storedVulns);
      setActiveScans(storedScans);

      setSelectedFile(storedFiles.length > 0 ? storedFiles[0] : null);
      setSelectedVuln(storedVulns.length > 0 ? storedVulns[0] : null);
    } else if (!p) {
      setActiveFiles([]);
      setVulnerabilities([]);
      setActiveScans([]);
      setSelectedFile(null);
      setSelectedVuln(null);
    }
  };

  const fetchProjects = async () => {
    if (!userId) {
      setProjects([]);
      setActiveProjectState(null);
      setActiveFiles([]);
      setVulnerabilities([]);
      setLoading(false);
      return;
    }

    try {
      // 1. Load strictly for THIS user from Persistent Storage (LocalStorage + Supabase)
      const stored = await projectStorage.loadProjects(userId);
      
      // 2. Also try API backend if online (filtered strictly by userId)
      let mergedProjects = [...stored];
      try {
        const res = await api.getProjects();
        if (res.projects && res.projects.length > 0) {
          const userProjects = res.projects.filter((ap: Project) => ap.userId === userId);
          for (const ap of userProjects) {
            if (!mergedProjects.some(mp => mp.id === ap.id)) {
              mergedProjects.push(ap);
            }
          }
        }
      } catch (e) {
        // Offline / static host
      }

      setProjects(mergedProjects);

      // Restore active project strictly for THIS user
      const savedActiveId = projectStorage.loadActiveProjectId(userId);
      const restored = mergedProjects.find(p => p.id === savedActiveId) || (mergedProjects.length > 0 ? mergedProjects[0] : null);
      if (restored) {
        setActiveProject(restored);
      }
    } catch (err) {
      console.error('[ProjectContext] Failed to fetch projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectProjectById = async (id: string) => {
    const found = projects.find(p => p.id === id);
    if (found) {
      setActiveProject(found);
      return;
    }
    try {
      const res = await api.getProject(id);
      if (res.project && res.project.userId === userId) {
        setActiveProject(res.project);
      }
    } catch (err) {
      console.error('[ProjectContext] Error selecting project:', err);
    }
  };

  const deleteProject = async (projectId: string): Promise<void> => {
    if (!projectId || !userId) return;
    try {
      await projectStorage.deleteProject(userId, projectId);

      try {
        await api.deleteProject(projectId);
      } catch (e) {}

      const updatedProjects = projects.filter(p => p.id !== projectId);
      setProjects(updatedProjects);

      if (activeProject?.id === projectId) {
        const nextActive = updatedProjects.length > 0 ? updatedProjects[0] : null;
        setActiveProject(nextActive);
      }
    } catch (err) {
      console.error('[ProjectContext] Failed to delete project:', err);
    }
  };

  const refreshFiles = async () => {
    if (!activeProject) return;
    try {
      const res = await api.getProjectFiles(activeProject.id);
      if (res.files && res.files.length > 0) {
        setActiveFiles(res.files);
        projectStorage.saveFiles(activeProject.id, res.files);
        return;
      }
    } catch (err) {}

    // Persistent storage fallback
    const localFiles = projectStorage.loadFiles(activeProject.id);
    if (localFiles.length > 0) {
      setActiveFiles(localFiles);
    }
  };

  const refreshDataForActiveProject = async () => {
    if (!activeProject) {
      setActiveFiles([]);
      setVulnerabilities([]);
      setActiveScans([]);
      setSelectedFile(null);
      setSelectedVuln(null);
      return;
    }

    // 1. Immediately hydrate from local persistent storage for instant zero-latency render
    const storedFiles = projectStorage.loadFiles(activeProject.id);
    const storedVulns = projectStorage.loadVulns(activeProject.id);
    const storedScans = projectStorage.loadScans(activeProject.id);

    if (storedFiles.length > 0) {
      setActiveFiles(storedFiles);
      setSelectedFile(storedFiles[0]);
    }
    if (storedVulns.length > 0) {
      setVulnerabilities(storedVulns);
      setSelectedVuln(storedVulns[0]);
    }
    if (storedScans.length > 0) {
      setActiveScans(storedScans);
    }

    // 2. Try fetching updated data from API if online
    try {
      const [filesRes, scansRes, vulnsRes] = await Promise.all([
        api.getProjectFiles(activeProject.id).catch(() => ({ files: [] })),
        api.getProjectScans(activeProject.id).catch(() => ({ scans: [] })),
        api.getVulnerabilities(activeProject.id).catch(() => ({ vulnerabilities: [] }))
      ]);

      const files = filesRes.files || [];
      const scans = scansRes.scans || [];
      const vulns = vulnsRes.vulnerabilities || [];

      if (files.length > 0) {
        setActiveFiles(files);
        setSelectedFile(files[0]);
        projectStorage.saveFiles(activeProject.id, files);
      }
      if (scans.length > 0) {
        setActiveScans(scans);
        projectStorage.saveScans(activeProject.id, scans);
      }
      if (vulns.length > 0) {
        setVulnerabilities(vulns);
        setSelectedVuln(vulns[0]);
        projectStorage.saveVulns(activeProject.id, vulns);
      }
    } catch (err) {
      console.warn('[ProjectContext] Network sync notice, using persistent local storage:', err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [userId]);

  useEffect(() => {
    refreshDataForActiveProject();
  }, [activeProject?.id]);

  const inspectVulnerability = (v: Vulnerability) => {
    setSelectedVuln(v);
    if (v.file) {
      const target = activeFiles.find((f) => f.path === v.file || f.path.endsWith(v.file));
      if (target) {
        setSelectedFile(target);
      }
    }
  };

  // Full Multi-Stage Deep Scan
  const scanActiveProject = async (): Promise<Scan | null> => {
    if (!activeProject) return null;

    setScanProgress({ isScanning: true, stage: 'Building AST & Token Streams...', progressPercent: 15 });

    try {
      await new Promise(r => setTimeout(r, 600));
      setScanProgress({ isScanning: true, stage: `Running ${activeModelConfig.name} Taint Analysis...`, progressPercent: 45 });

      let scanResult: Scan;

      try {
        const res = await api.scanProject(activeProject.id, selectedModel);
        scanResult = res.scan;
      } catch (apiErr) {
        console.log(`[Scanner] Running browser-native scan engine with ${activeModelConfig.name}...`);
        setScanProgress({ isScanning: true, stage: `Executing ${activeModelConfig.name} Heuristics & Secret Redaction...`, progressPercent: 75 });
        const localScan = await scanCodeWithGemini(activeProject.id, activeFiles, selectedModel);
        scanResult = localScan.scan;
      }

      setScanProgress({ isScanning: true, stage: 'Finalizing Trust Boundaries...', progressPercent: 95 });
      await new Promise(r => setTimeout(r, 400));

      // Preserve fixed status from already resolved vulnerabilities
      const fixedKeys = new Set(
        vulnerabilities.filter(v => v.status === 'FIXED').map(v => `${v.file}:${v.line}`)
      );
      const mergedVulns = (scanResult.vulnerabilities || []).map(v => {
        if (fixedKeys.has(`${v.file}:${v.line}`)) {
          return { ...v, status: 'FIXED' as const };
        }
        return v;
      });

      scanResult.vulnerabilities = mergedVulns;
      const newScore = computeSecurityScore(mergedVulns);
      scanResult.securityScore = newScore;

      setActiveScans(prev => [scanResult, ...prev]);
      if (mergedVulns.length > 0) {
        setVulnerabilities(mergedVulns);
        projectStorage.saveVulns(activeProject.id, mergedVulns);
      }
      projectStorage.saveScans(activeProject.id, [scanResult]);

      const updatedProjects = projects.map(p =>
        p.id === activeProject.id
          ? {
              ...p,
              securityScore: newScore,
              lastScannedAt: new Date().toISOString()
            }
          : p
      );
      setProjects(updatedProjects);
      projectStorage.saveProjects(userId, updatedProjects);

      setActiveProjectState(prev => prev ? {
        ...prev,
        securityScore: newScore,
        lastScannedAt: new Date().toISOString()
      } : null);

      setScanProgress({ isScanning: false, stage: 'Complete', progressPercent: 100 });
      return scanResult;
    } catch (err: any) {
      console.error('[Scanner] Scan execution error:', err);
      setScanProgress({ isScanning: false, stage: 'Failed', progressPercent: 0 });
      return null;
    }
  };

  const loadSampleProject = async (): Promise<Project> => {
    try {
      const res = await api.loadSampleProject();
      if (res.project) {
        res.project.userId = userId;
      }
      addImportedProject(res.project, res.files || []);
      return res.project;
    } catch (err) {
      console.error('Error loading sample project:', err);
      throw err;
    }
  };

  const addImportedProject = (project: Project, files: ProjectFile[], scan?: Scan) => {
    project.userId = userId;
    const updatedProjects = [project, ...projects.filter(p => p.id !== project.id)];
    setProjects(updatedProjects);
    setActiveProject(project);
    setActiveFiles(files);
    
    if (files.length > 0) {
      setSelectedFile(files[0]);
    }
    if (scan) {
      setActiveScans(prev => [scan, ...prev]);
      if (scan.vulnerabilities) {
        setVulnerabilities(scan.vulnerabilities);
        projectStorage.saveVulns(project.id, scan.vulnerabilities);
      }
      projectStorage.saveScans(project.id, [scan]);
    }

    // Persist strictly under this userId
    projectStorage.saveProjects(userId, updatedProjects);
    projectStorage.saveFiles(project.id, files);
    projectStorage.saveActiveProjectId(userId, project.id);
  };

  const updateFileContent = async (filePath: string, newContent: string) => {
    if (!activeProject) return;

    const updatedFiles = activeFiles.map(f =>
      (f.path === filePath || f.path.endsWith(filePath))
        ? { ...f, content: newContent, updated_at: new Date().toISOString() }
        : f
    );

    setActiveFiles(updatedFiles);
    if (selectedFile && (selectedFile.path === filePath || selectedFile.path.endsWith(filePath))) {
      setSelectedFile(prev => prev ? { ...prev, content: newContent } : null);
    }

    projectStorage.saveFiles(activeProject.id, updatedFiles);

    try {
      await api.updateFileContent(activeProject.id, filePath, newContent);
    } catch (err) {
      console.warn('[ProjectContext] Backend file update sync notice:', err);
    }
  };

  const applyAIFix = async (
    vuln: Vulnerability,
    customFix?: any
  ): Promise<{ success: boolean; fix?: AIFix; newScore?: number }> => {
    if (!activeProject) return { success: false };

    try {
      // 1. Generate or use custom fix
      const fix: AIFix = customFix || await generateAIFix(vuln, activeFiles, selectedModel);

      // 2. Find target file and apply patch
      const targetFile = activeFiles.find(f => f.path === vuln.file || f.path.endsWith(vuln.file)) || activeFiles[0];
      if (targetFile) {
        const patchedCode = applyFixToFileContent(
          targetFile.content,
          fix.originalCode || vuln.codeSnippet || '',
          fix.proposedCode,
          fix.lineStart || vuln.line
        );

        await updateFileContent(targetFile.path, patchedCode);
      }

      // 3. Update vulnerability status to FIXED
      const updatedVulns = vulnerabilities.map(v =>
        v.id === vuln.id ? {
          ...v,
          status: 'FIXED' as const,
          appliedFix: fix,
          fixedAt: new Date().toISOString()
        } : v
      );
      setVulnerabilities(updatedVulns);
      projectStorage.saveVulns(activeProject.id, updatedVulns);

      // 4. Recalculate security score accurately
      const newScore = computeSecurityScore(updatedVulns);

      const updatedProjects = projects.map(p =>
        p.id === activeProject.id
          ? { ...p, securityScore: newScore, lastScannedAt: new Date().toISOString() }
          : p
      );
      setProjects(updatedProjects);
      projectStorage.saveProjects(userId, updatedProjects);

      setActiveProjectState(prev => prev ? {
        ...prev,
        securityScore: newScore,
        lastScannedAt: new Date().toISOString()
      } : null);

      // Update activeScans to reflect improved score and fixed vulnerability
      setActiveScans(prev => {
        if (prev.length === 0) {
          return [{
            id: `scan_${Date.now()}`,
            projectId: activeProject.id,
            status: 'COMPLETED',
            startedAt: new Date().toISOString(),
            completedAt: new Date().toISOString(),
            durationMs: 250,
            filesScanned: activeFiles.length,
            criticalCount: updatedVulns.filter(v => v.status !== 'FIXED' && v.severity === 'CRITICAL').length,
            highCount: updatedVulns.filter(v => v.status !== 'FIXED' && v.severity === 'HIGH').length,
            mediumCount: updatedVulns.filter(v => v.status !== 'FIXED' && v.severity === 'MEDIUM').length,
            lowCount: updatedVulns.filter(v => v.status !== 'FIXED' && v.severity === 'LOW').length,
            securityScore: newScore,
            providerUsed: selectedModel,
            modelUsed: activeModelConfig.name,
            vulnerabilities: updatedVulns
          }];
        }
        return prev.map((s, idx) => idx === 0 ? {
          ...s,
          securityScore: newScore,
          criticalCount: updatedVulns.filter(v => v.status !== 'FIXED' && v.severity === 'CRITICAL').length,
          highCount: updatedVulns.filter(v => v.status !== 'FIXED' && v.severity === 'HIGH').length,
          vulnerabilities: updatedVulns
        } : s);
      });

      // 5. Fire celebratory confetti
      try {
        confetti({
          particleCount: 120,
          spread: 85,
          origin: { y: 0.6 }
        });
      } catch (e) {}

      return { success: true, fix, newScore };
    } catch (err: any) {
      console.error('[ProjectContext] applyAIFix error:', err);
      return { success: false };
    }
  };

  const decideApprovalRequest = async (approvalId: string, decision: 'APPROVED' | 'REJECTED') => {
    const approval = pendingApprovals.find(a => a.id === approvalId);

    if (decision === 'APPROVED' && approval) {
      if (approval.afterCode && approval.targetFile) {
        await updateFileContent(approval.targetFile, approval.afterCode);
      }

      // Mark matching vulnerability as FIXED if exists
      const matchingVuln = vulnerabilities.find(v => v.file === approval.targetFile);
      if (matchingVuln) {
        const updatedVulns = vulnerabilities.map(v =>
          v.id === matchingVuln.id ? {
            ...v,
            status: 'FIXED' as const,
            fixedAt: new Date().toISOString(),
            appliedFix: {
              id: `fix_app_${Date.now()}`,
              vulnerabilityId: matchingVuln.id,
              projectId: activeProject?.id || '',
              file: approval.targetFile,
              lineStart: matchingVuln.line,
              lineEnd: matchingVuln.line + 2,
              originalCode: approval.beforeCode || matchingVuln.codeSnippet || '',
              proposedCode: approval.afterCode || matchingVuln.codeSnippet || '',
              diff: '',
              explanation: approval.reason,
              whyThisFix: 'Approved and applied via VibeGuard Security Gateway.',
              status: 'APPLIED' as const,
              provider: 'VibeGuard Gateway',
              created_at: new Date().toISOString()
            }
          } : v
        );
        setVulnerabilities(updatedVulns);
        if (activeProject) projectStorage.saveVulns(activeProject.id, updatedVulns);
        const newScore = computeSecurityScore(updatedVulns);
        setActiveProjectState(prev => prev ? { ...prev, securityScore: newScore } : null);
        setProjects(prev => prev.map(p => p.id === activeProject?.id ? { ...p, securityScore: newScore } : p));
      }

      try {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {}
    }

    setPendingApprovals(prev => prev.filter(a => a.id !== approvalId));

    try {
      await api.decideApproval(approvalId, decision);
    } catch (err) {
      console.warn('[ProjectContext] Gateway decision backend sync notice:', err);
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        activeProject,
        activeFiles,
        activeScans,
        vulnerabilities,
        selectedVuln,
        selectedFile,
        scanProgress,
        loading,
        selectedModel,
        activeModelConfig,
        setSelectedModel,
        setActiveProject,
        setSelectedVuln,
        setSelectedFile,
        fetchProjects,
        selectProjectById,
        deleteProject,
        scanActiveProject,
        loadSampleProject,
        refreshFiles,
        inspectVulnerability,
        addImportedProject,
        pendingApprovals,
        decideApprovalRequest,
        updateFileContent,
        applyAIFix
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (!context) throw new Error('useProject must be used within a ProjectProvider');
  return context;
};
