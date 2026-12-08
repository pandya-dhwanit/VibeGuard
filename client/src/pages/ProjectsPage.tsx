import React, { useState } from 'react';
import {
  FolderGit2,
  FolderArchive,
  FolderUp,
  Plus,
  Upload,
  Sparkles,
  ShieldCheck,
  Calendar,
  FileCode2,
  ArrowRight,
  ExternalLink,
  Github,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Play,
  Search,
  Layers,
  Activity
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { ScoreGauge } from '../components/common/ScoreGauge';
import { CreateProjectModal } from '../components/projects/CreateProjectModal';
import { UploadProjectModal } from '../components/projects/UploadProjectModal';
import { GitHubImportModal } from '../components/projects/GitHubImportModal';
import confetti from 'canvas-confetti';

interface ProjectsPageProps {
  setCurrentTab: (tab: string) => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({ setCurrentTab }) => {
  const {
    projects,
    activeProject,
    setActiveProject,
    selectProjectById,
    deleteProject,
    loadSampleProject,
    scanActiveProject,
    scanProgress
  } = useProject();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isGitHubOpen, setIsGitHubOpen] = useState(false);
  const [importMode, setImportMode] = useState<'GITHUB' | 'ZIP' | 'FOLDER'>('GITHUB');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchProjectQuery, setSearchProjectQuery] = useState('');

  const handleDelete = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    if (confirmDeleteId === projectId) {
      await deleteProject(projectId);
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(projectId);
      setTimeout(() => setConfirmDeleteId(null), 4000);
    }
  };

  const handleDemoLoad = async () => {
    await loadSampleProject();
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.6 }
    });
  };

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(searchProjectQuery.toLowerCase()) ||
    p.description?.toLowerCase().includes(searchProjectQuery.toLowerCase()) ||
    p.language?.toLowerCase().includes(searchProjectQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-300">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-400 text-xs font-mono font-bold border border-cyan-300 dark:border-cyan-500/20">
              CODEBASE REPOSITORIES
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-400 font-mono font-semibold">MULTI-PROJECT MANAGEMENT</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight flex items-center gap-2">
            <FolderGit2 className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            Project Repositories ({projects.length})
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium font-mono">
            Import from GitHub, ZIP archive, or local folder (up to 3GB), scan all code with Gemini AI, and inspect security errors
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setImportMode('GITHUB');
              setIsGitHubOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-[#151f33] hover:bg-slate-800 dark:hover:bg-[#1e2a44] text-white text-xs font-bold font-mono border border-slate-700 hover:border-slate-500 flex items-center gap-2 transition-all shadow-md hover:scale-[1.02]"
            title="Import public/private GitHub repository and auto-scan all code"
          >
            <Github className="w-4 h-4 fill-current" />
            Link GitHub Repo
          </button>

          <button
            onClick={() => {
              setImportMode('ZIP');
              setIsGitHubOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#141d30] hover:bg-slate-200 dark:hover:bg-[#1d2942] text-cyan-800 dark:text-cyan-300 text-xs font-bold font-mono border border-cyan-300 dark:border-cyan-500/30 flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02]"
            title="Upload project ZIP archive up to 3GB with automated code security scan"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            Import ZIP (3GB)
          </button>

          <button
            onClick={() => {
              setImportMode('FOLDER');
              setIsGitHubOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-800 dark:text-purple-300 text-xs font-bold font-mono border border-purple-300 dark:border-purple-500/30 flex items-center gap-1.5 transition-all shadow-sm hover:scale-[1.02]"
            title="Upload entire project directory folder up to 3GB with automated code security scan"
          >
            <FolderUp className="w-3.5 h-3.5 text-purple-500" />
            Import Folder (3GB)
          </button>

          <button
            onClick={handleDemoLoad}
            className="px-3.5 py-2 rounded-xl bg-amber-100 dark:bg-amber-500/10 hover:bg-amber-200 dark:hover:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 text-xs font-bold font-mono flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Load Sample Demo
          </button>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono font-bold text-xs shadow-lg shadow-cyan-500/20 flex items-center gap-1.5 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4" />
            Create Project
          </button>
        </div>
      </div>

      {/* Search Projects Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchProjectQuery}
          onChange={(e) => setSearchProjectQuery(e.target.value)}
          placeholder="Filter repositories by name or tech stack..."
          className="w-full bg-white dark:bg-[#0c1222] border border-slate-200 dark:border-[#1a2338] rounded-2xl pl-10 pr-4 py-2.5 text-xs font-mono text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition-colors shadow-sm"
        />
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map((proj) => {
          const isActive = activeProject?.id === proj.id;
          const isConfirmingDelete = confirmDeleteId === proj.id;

          return (
            <div
              key={proj.id}
              onClick={() => {
                selectProjectById(proj.id);
              }}
              className={`p-6 rounded-3xl border transition-all duration-300 flex flex-col justify-between relative group cursor-pointer card-3d transform-3d ${
                isActive
                  ? 'bg-gradient-to-br from-white via-cyan-50/50 to-blue-50/40 dark:from-[#0d162b] dark:via-[#0e172e] dark:to-[#080d1a] border-cyan-500 shadow-2xl shadow-cyan-500/15 ring-1 ring-cyan-500/50'
                  : 'bg-white dark:bg-[#0c1222]/95 border-slate-200 dark:border-[#1a2338] hover:border-cyan-500/40 shadow-xl'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="truncate flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white font-mono truncate">{proj.name}</h3>
                      {isActive && (
                        <span className="text-[9px] uppercase px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-mono font-extrabold border border-cyan-500/30 animate-pulse">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono block mt-0.5">
                      {proj.language || 'JavaScript / TypeScript'}
                    </span>
                  </div>

                  <div className="shrink-0">
                    <ScoreGauge score={proj.securityScore} size={58} strokeWidth={6} showLabel={false} />
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 mb-4 leading-relaxed font-normal">
                  {proj.description || 'Enterprise repository protected by VibeGuard multi-model security router.'}
                </p>

                {/* Metrics Meta */}
                <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-[#070b14] border border-slate-200 dark:border-[#182238] text-[11px] text-slate-700 dark:text-slate-400 font-mono mb-4">
                  <div className="flex items-center gap-1.5 truncate">
                    <FileCode2 className="w-3.5 h-3.5 text-cyan-500" />
                    <span>{proj.fileCount || 5} files</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{new Date(proj.created_at || Date.now()).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-[#162035] font-mono text-xs">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    selectProjectById(proj.id);
                    setCurrentTab('workspace');
                  }}
                  className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline flex items-center gap-1"
                >
                  Open Explorer <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => handleDelete(e, proj.id)}
                    className={`p-2 rounded-xl transition-colors ${
                      isConfirmingDelete
                        ? 'bg-rose-500 text-white font-bold text-[10px] px-2.5'
                        : 'text-slate-400 hover:text-rose-500 hover:bg-rose-500/10'
                    }`}
                    title="Delete Project"
                  >
                    {isConfirmingDelete ? 'Confirm?' : <Trash2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modals */}
      <CreateProjectModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      <UploadProjectModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={() => setCurrentTab('workspace')}
      />
      <GitHubImportModal
        isOpen={isGitHubOpen}
        initialMode={importMode}
        onClose={() => setIsGitHubOpen(false)}
        onSuccess={(targetTab) => setCurrentTab(targetTab || 'workspace')}
      />
    </div>
  );
};
