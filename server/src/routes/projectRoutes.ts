import { Router } from 'express';
import multer from 'multer';
import { projectService } from '../services/projectService.js';
import { gitHubService } from '../services/githubService.js';
import { securityScanner } from '../scanner/SecurityScanner.js';

const router = Router();
const upload = multer({ limits: { fileSize: 4 * 1024 * 1024 * 1024 } }); // 4GB limit for massive 3GB+ projects

// List projects
router.get('/', (req, res) => {
  const userId = (req.headers['x-user-id'] as string) || (req.query.userId as string);
  const projects = projectService.listProjects(userId);
  res.json({ success: true, projects });
});

// Import Project from ZIP Archive (Supports Large Projects up to 100MB) & Auto-Scan
router.post('/import-zip', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'ZIP archive file is required' });
  }

  try {
    const originalName = req.file.originalname || 'project.zip';
    const cleanName = req.body?.projectName || originalName.replace(/\.zip$/i, '') || 'Imported Project';
    const language = req.body?.language || 'JavaScript/TypeScript';
    const userId = (req.headers['x-user-id'] as string) || req.body?.userId || 'usr_guest';
    const autoScan = req.body?.autoScan !== 'false' && req.body?.autoScan !== false;

    // 1. Create project
    const project = projectService.createProject(
      cleanName,
      `Imported from ZIP archive: ${originalName}`,
      language,
      userId
    );

    // 2. Extract files using AdmZip (efficient in-memory buffer processing)
    const { fileCount, files } = await projectService.importZip(project.id, req.file.buffer);

    // 3. Auto-scan all extracted project code if requested
    let scan: any = undefined;
    if (autoScan && files.length > 0) {
      console.log(`[ZIP Import] Auto-triggering AI Security Scan for imported project ${project.name} (${fileCount} files)...`);
      scan = await securityScanner.scanProject(project.id);
    }

    res.status(201).json({
      success: true,
      project,
      fileCount,
      files,
      scan
    });
  } catch (err: any) {
    console.error('[ZIP Import Route Error]', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to process and scan ZIP archive' });
  }
});

// Import GitHub Repository & Optional Auto-Scan
router.post('/import-github', async (req, res) => {
  const { repoUrl, token, projectName, branch, autoScan } = req.body;
  if (!repoUrl) {
    return res.status(400).json({ success: false, error: 'GitHub repository URL is required' });
  }

  try {
    const result = await gitHubService.importFromGitHub({
      repoUrl,
      token,
      projectName,
      branch,
      autoScan: autoScan !== false
    });
    res.status(201).json({ success: true, ...result });
  } catch (err: any) {
    console.error('[GitHub Import Route Error]', err);
    res.status(400).json({ success: false, error: err.message || 'Failed to import GitHub repository' });
  }
});

// Load / Seed College E-Commerce Sample Project
router.post('/load-sample', (req, res) => {
  const project = projectService.loadSampleCollegeEcommerce();
  const files = projectService.getFiles(project.id);
  res.json({ success: true, project, files });
});

// Create project
router.post('/', (req, res) => {
  const { name, description, language } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, error: 'Project name is required' });
  }

  const project = projectService.createProject(name, description || '', language || 'JavaScript');
  res.status(201).json({ success: true, project });
});

// Get project by ID
router.get('/:id', (req, res) => {
  const project = projectService.getProject(req.params.id);
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found' });
  }
  res.json({ success: true, project });
});

// Delete project by ID
router.delete('/:id', (req, res) => {
  const deleted = projectService.deleteProject(req.params.id);
  res.json({ success: true, deleted });
});

// Get project files
router.get('/:id/files', (req, res) => {
  const files = projectService.getFiles(req.params.id);
  res.json({ success: true, files });
});

// Get single file content
router.get('/:id/file', (req, res) => {
  const filePath = req.query.path as string;
  if (!filePath) {
    return res.status(400).json({ success: false, error: 'File path query is required' });
  }

  const file = projectService.getFileContent(req.params.id, filePath);
  if (!file) {
    return res.status(404).json({ success: false, error: 'File not found' });
  }

  res.json({ success: true, file });
});

// Update single file content
router.put('/:id/file', (req, res) => {
  const { path: filePath, content } = req.body;
  if (!filePath || content === undefined) {
    return res.status(400).json({ success: false, error: 'File path and content required' });
  }

  try {
    const updated = projectService.updateFileContent(req.params.id, filePath, content);
    res.json({ success: true, file: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Upload ZIP file
router.post('/:id/upload-zip', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No zip file provided' });
  }

  const projectId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  try {
    const result = await projectService.importZip(projectId, req.file.buffer);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create Project directly from Folder & Optional Auto-Scan (Supports large codebases up to 3GB)
router.post('/import-folder', async (req, res) => {
  const { folderName, files, language, autoScan } = req.body;
  if (!Array.isArray(files)) {
    return res.status(400).json({ success: false, error: 'Files array is required' });
  }

  try {
    const cleanName = folderName?.trim() || 'Imported Folder Project';
    const userId = (req.headers['x-user-id'] as string) || req.body?.userId || 'usr_guest';

    // 1. Create project
    const project = projectService.createProject(
      cleanName,
      `Imported from directory folder: ${cleanName}`,
      language || 'JavaScript/TypeScript',
      userId
    );

    // 2. Import folder files
    const { fileCount, files: parsedFiles } = projectService.importFolderFiles(project.id, files);

    // 3. Auto-scan if requested
    let scan: any = undefined;
    if (autoScan !== false && parsedFiles.length > 0) {
      console.log(`[Folder Import] Auto-triggering AI Security Scan for imported project ${project.name} (${fileCount} files)...`);
      scan = await securityScanner.scanProject(project.id);
    }

    res.status(201).json({
      success: true,
      project,
      fileCount,
      files: parsedFiles,
      scan
    });
  } catch (err: any) {
    console.error('[Folder Import Route Error]', err);
    res.status(500).json({ success: false, error: err.message || 'Failed to import folder codebase' });
  }
});

// Import folder files (with support for append / chunking)
router.post('/:id/import-folder', (req, res) => {
  const { files, append } = req.body;
  if (!Array.isArray(files)) {
    return res.status(400).json({ success: false, error: 'Files array required' });
  }

  const projectId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  try {
    const result = projectService.importFolderFiles(projectId, files, append === true);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
