import { api } from './api';
import { Project, ProjectFile, Scan } from '../types';

export interface FolderProgressCallback {
  phase: 'READING' | 'CHUNKING' | 'UPLOADING' | 'SCANNING' | 'COMPLETE';
  current: number;
  total: number;
  percent: number;
  message: string;
}

// Bloat and binary directories that should never be analyzed as source code
const IGNORED_DIRECTORY_PATTERNS = [
  'node_modules/',
  '.git/',
  'dist/',
  'build/',
  '.next/',
  'coverage/',
  'vendor/',
  'target/',
  '.cache/',
  '__pycache__/',
  '.venv/',
  'venv/',
  '.turbo/',
  '.idea/',
  '.vscode/',
  '.gradle/',
  '.svn/',
  '.ds_store'
];

// Binary file extensions to exclude from source code analysis
const BINARY_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'svg',
  'mp4', 'webm', 'mov', 'avi', 'mp3', 'wav', 'ogg',
  'pdf', 'zip', 'tar', 'gz', 'bz2', '7z', 'rar', 'iso',
  'exe', 'dll', 'so', 'dylib', 'bin', 'wasm',
  'woff', 'woff2', 'ttf', 'eot', 'otf',
  'pyc', 'class', 'jar', 'o', 'obj', 'a'
]);

export function isCodeFile(path: string, size: number): boolean {
  const normalized = path.replace(/\\/g, '/').toLowerCase();

  // Check ignored directories
  for (const pattern of IGNORED_DIRECTORY_PATTERNS) {
    if (normalized.includes(pattern)) return false;
  }

  // Check file size limit (max 10MB per source file to prevent memory exhaustion)
  if (size > 10 * 1024 * 1024) return false;

  // Check extension
  const ext = normalized.split('.').pop() || '';
  if (BINARY_EXTENSIONS.has(ext)) return false;

  return true;
}

export function extractFolderName(files: FileList): string {
  if (!files || files.length === 0) return 'Imported Project';
  const firstPath = (files[0] as any).webkitRelativePath || files[0].name;
  const parts = firstPath.replace(/\\/g, '/').split('/');
  if (parts.length > 1 && parts[0]) {
    return parts[0].replace(/[-_]/g, ' ');
  }
  return 'Imported Folder Project';
}

/**
 * High-performance folder importer capable of handling massive 3GB+ repositories.
 * Filters bloat folders, reads files in controlled async batches, and uploads in chunks.
 */
export async function importFolderCodebase(
  fileList: FileList,
  options?: {
    projectId?: string;
    folderName?: string;
    language?: string;
    autoScan?: boolean;
    userId?: string;
    onProgress?: (progress: FolderProgressCallback) => void;
  }
): Promise<{
  success: boolean;
  project: Project;
  files: ProjectFile[];
  fileCount: number;
  scan?: Scan;
}> {
  const totalRawFiles = fileList.length;
  const onProgress = options?.onProgress || (() => {});

  // 1. Filter out ignored directories and binaries
  const validFiles: { file: File; relativePath: string }[] = [];
  for (let i = 0; i < totalRawFiles; i++) {
    const f = fileList[i];
    const relPath = (f as any).webkitRelativePath || f.name;
    if (isCodeFile(relPath, f.size)) {
      validFiles.push({ file: f, relativePath: relPath });
    }
  }

  if (validFiles.length === 0) {
    throw new Error('No valid source code files found in selected directory (all were ignored or binaries).');
  }

  onProgress({
    phase: 'READING',
    current: 0,
    total: validFiles.length,
    percent: 5,
    message: `Found ${validFiles.length} source code files (filtered from ${totalRawFiles} total items)...`
  });

  // 2. Read file contents in micro-batches to prevent UI lockup
  const parsedFiles: { path: string; content: string }[] = [];
  const READ_BATCH_SIZE = 50;

  for (let i = 0; i < validFiles.length; i += READ_BATCH_SIZE) {
    const batch = validFiles.slice(i, i + READ_BATCH_SIZE);
    await Promise.all(
      batch.map(async ({ file, relativePath }) => {
        try {
          const text = await file.text();
          parsedFiles.push({ path: relativePath, content: text });
        } catch (e) {
          console.warn(`[Folder Import] Skipping unreadable file: ${relativePath}`);
        }
      })
    );

    const readPercent = Math.min(60, Math.round(5 + ((i + batch.length) / validFiles.length) * 55));
    onProgress({
      phase: 'READING',
      current: Math.min(i + batch.length, validFiles.length),
      total: validFiles.length,
      percent: readPercent,
      message: `Reading and parsing code files (${Math.min(i + batch.length, validFiles.length)} / ${validFiles.length})...`
    });
  }

  // 3. Chunk upload to backend (150 files per chunk) to avoid large payload timeouts
  const UPLOAD_CHUNK_SIZE = 150;
  const chunks: { path: string; content: string }[][] = [];
  for (let i = 0; i < parsedFiles.length; i += UPLOAD_CHUNK_SIZE) {
    chunks.push(parsedFiles.slice(i, i + UPLOAD_CHUNK_SIZE));
  }

  let project: Project | null = null;
  let allProjectFiles: ProjectFile[] = [];
  const derivedFolderName = options?.folderName || extractFolderName(fileList);

  for (let c = 0; c < chunks.length; c++) {
    const currentChunk = chunks[c];
    const isFirstChunk = c === 0;

    const chunkPercent = Math.min(85, Math.round(60 + ((c + 1) / chunks.length) * 25));
    onProgress({
      phase: 'UPLOADING',
      current: c + 1,
      total: chunks.length,
      percent: chunkPercent,
      message: `Uploading chunk ${c + 1} of ${chunks.length} (${currentChunk.length} files)...`
    });

    if (options?.projectId) {
      // Existing project
      const res = await api.importFolder(options.projectId, currentChunk, !isFirstChunk);
      allProjectFiles = res.files || [];
    } else {
      // Create new project
      if (isFirstChunk) {
        const res = await api.importFolderProject(derivedFolderName, currentChunk, {
          language: options?.language || 'JavaScript/TypeScript',
          autoScan: false, // We scan once at the end after all chunks are uploaded
          userId: options?.userId
        });
        project = res.project;
        allProjectFiles = res.files || [];
      } else if (project) {
        const res = await api.importFolder(project.id, currentChunk, true);
        allProjectFiles = res.files || [];
      }
    }
  }

  // 4. Trigger auto-scan once all files are uploaded if requested
  const targetProjectId = options?.projectId || project?.id;
  let scan: Scan | undefined = undefined;

  if (targetProjectId && options?.autoScan !== false) {
    onProgress({
      phase: 'SCANNING',
      current: parsedFiles.length,
      total: parsedFiles.length,
      percent: 90,
      message: 'Multi-AI Router scanning codebase for security vulnerabilities...'
    });

    try {
      const scanRes = await api.scanProject(targetProjectId);
      scan = scanRes.scan;
    } catch (e) {
      console.warn('[Folder Import] Scan notice:', e);
    }
  }

  onProgress({
    phase: 'COMPLETE',
    current: parsedFiles.length,
    total: parsedFiles.length,
    percent: 100,
    message: 'Directory successfully imported and analyzed!'
  });

  return {
    success: true,
    project: (project || { id: targetProjectId, name: derivedFolderName } as Project),
    files: allProjectFiles,
    fileCount: allProjectFiles.length || parsedFiles.length,
    scan
  };
}
