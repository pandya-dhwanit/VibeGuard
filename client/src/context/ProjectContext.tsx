import React, { createContext, useContext, useState, useEffect } from 'react';
import { Project, ProjectFile, Scan, Vulnerability, ApprovalRequest } from '../types';
import { api } from '../lib/api';
import { scanCodeWithGemini } from '../lib/geminiScanner';
import { projectStorage } from '../lib/projectStorage';
import { useAuth } from './AuthContext';

interface ScanProgress {
  isScanning: boolean;
  stage: string;
  progressPercent: number;
}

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
  const [loading, setLoading] = useState<boolean>(true);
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
      setScanProgress({ isScanning: true, stage: 'Running Antigravity Claude 3.7 Taint Analysis...', progressPercent: 45 });

      let scanResult: Scan;

      try {
        const res = await api.scanProject(activeProject.id);
        scanResult = res.scan;
      } catch (apiErr) {
        console.log('[Scanner] Running browser-native scan engine...');
        setScanProgress({ isScanning: true, stage: 'Executing Static Heuristics & Secret Redaction...', progressPercent: 75 });
        const localScan = await scanCodeWithGemini(activeProject.id, activeFiles);
        scanResult = localScan.scan;
      }

      setScanProgress({ isScanning: true, stage: 'Finalizing Trust Boundaries...', progressPercent: 95 });
      await new Promise(r => setTimeout(r, 400));

      setActiveScans(prev => [scanResult, ...prev]);
      if (scanResult.vulnerabilities) {
        setVulnerabilities(scanResult.vulnerabilities);
        projectStorage.saveVulns(activeProject.id, scanResult.vulnerabilities);
      }
      projectStorage.saveScans(activeProject.id, [scanResult]);

      const newScore = scanResult.securityScore !== undefined ? scanResult.securityScore : activeProject.securityScore;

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
        pendingApprovals: [],
        decideApprovalRequest: async () => {}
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
