import { Router } from 'express';
import { promptScanService } from '../services/promptScanService.js';
import { config } from '../config/env.js';

const router = Router();

// Scan prompt before code generation
router.post('/scan', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ success: false, error: 'Prompt text is required' });
  }

  try {
    const result = await promptScanService.scanPrompt(prompt);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Dynamic AI Security Chatbot with Live Gemini AI Integration
router.post('/chat', async (req, res) => {
  const { message, vulnerability, history, modelTier, apiKey: clientApiKey } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ success: false, error: 'Message is required' });
  }

  const effectiveApiKey = clientApiKey || config.geminiApiKey;
  const modelName = modelTier || 'antigravity-claude-3-7-sonnet';

  // Build the system prompt
  const systemInstruction = `You are VibeGuard AI Security Expert & Autonomous Pair Programmer.
You are running as model "${modelName}" in the VibeGuard security platform.

BEHAVIOR RULES:
1. If the user greets you (e.g. "hi", "hello", "hey"), greet them back warmly as VibeGuard AI and ask how you can help with their code security or project findings.
2. If the user asks a specific question (e.g. pros & cons, code in Python/Java/Go, unit tests, deep explanation), directly answer their EXACT question in detail with clean Markdown headers (### 🎯 ...), bullet points, and code blocks with language tags (\`\`\`javascript, \`\`\`python, etc.).
3. Contextually reference the loaded project vulnerability: ${vulnerability?.type || 'Security Finding'} in ${vulnerability?.file || 'code'}.`;

  const userContextPrompt = `CONTEXT:
- Vulnerability: ${vulnerability?.type || 'Security Flaw'} (${vulnerability?.title || 'Finding'})
- File: ${vulnerability?.file || 'src/routes/auth.js'} (Line ${vulnerability?.line || 1})
- Code Snippet: ${vulnerability?.codeSnippet || 'N/A'}
- Root Cause: ${vulnerability?.why || 'N/A'}

USER QUESTION:
"${message}"`;

  // If Gemini API key is configured, call Google Gemini Cloud API
  if (effectiveApiKey && effectiveApiKey.length > 20 && !effectiveApiKey.includes('mock') && !effectiveApiKey.includes('YOUR_GEMINI')) {
    try {
      const endpointModel = modelName.includes('flash') ? 'gemini-1.5-flash' : 'gemini-1.5-pro';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${endpointModel}:generateContent?key=${effectiveApiKey}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: `${systemInstruction}\n\n${userContextPrompt}` }]
          }],
          generationConfig: {
            temperature: 0.3
          }
        })
      });

      if (response.ok) {
        const data = (await response.json()) as any;
        const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (replyText) {
          return res.json({
            success: true,
            isOffTopic: false,
            reply: replyText,
            modelUsed: modelName
          });
        }
      }
    } catch (err) {
      console.warn('[AI Chat Route] Cloud API call error:', err);
    }
  }

  // Local Resilient Engine
  res.json({
    success: false,
    fallback: true,
    message: 'Local conversational fallback active'
  });
});

export default router;
