import { Router } from 'express';
import { promptScanService } from '../services/promptScanService.js';
import { config } from '../config/env.js';
import { aiRouter } from '../router/AIRouter.js';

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
  const { message, vulnerability, history, modelTier, apiKey: clientApiKey, projectContext } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ success: false, error: 'Message is required' });
  }

  const effectiveApiKey = clientApiKey || config.geminiKeys[0] || '';
  const modelName = modelTier || 'antigravity-claude-3-7-sonnet';

  let codebaseContextBlock = '';
  if (projectContext) {
    codebaseContextBlock = `
PROJECT CONTEXT & INSTALLED DEPENDENCIES (STRICT CODING ENFORCEMENT):
- Runtime & Framework: ${projectContext.framework || 'Node.js'} (${projectContext.language || 'JavaScript'}, ${projectContext.moduleSystem || 'CommonJS'})
- Database & ORM: ${projectContext.orm || 'Standard Driver'} ${projectContext.database ? `(${projectContext.database})` : ''}
- Validation Engine: ${projectContext.validation || 'None explicitly installed'}
- Auth / Crypto Libraries: ${projectContext.authCrypto || 'None explicitly installed'}
- Security Middleware: ${projectContext.securityMiddleware?.join(', ') || 'None'}
- Key Installed Packages: ${projectContext.allDependencies?.slice(0, 30).join(', ') || 'None'}
- Discovered DB Models: ${projectContext.databaseModels?.map((m: any) => `${m.name} (${m.fields.join(', ')})`).join('; ') || 'None'}

STRICT CODE GENERATION RULES:
1. ALWAYS write solution code using the EXACT libraries and ORM installed above (e.g. if project uses Prisma, write Prisma queries; if Mongoose, write Mongoose; if Zod, write Zod schemas).
2. DO NOT tell the user to install redundant new packages if an equivalent library is already in the project dependencies.
3. Match the exact model and field names from the discovered database models above.
4. Format code using ${projectContext.language || 'TypeScript'} and ${projectContext.moduleSystem || 'ESM'} import/export syntax.`;
  }

  // Build the system prompt
  const systemInstruction = `You are VibeGuard AI Security Expert & Autonomous Pair Programmer.
You are running as model "${modelName}" in the VibeGuard security platform.
${codebaseContextBlock}

BEHAVIOR RULES:
1. If the user greets you (e.g. "hi", "hello", "hey"), greet them back warmly as VibeGuard AI and ask how you can help with their code security or project findings.
2. If the user asks a specific question (e.g. pros & cons, code in Python/Java/Go, unit tests, deep explanation), directly answer their EXACT question in detail with clean Markdown headers (### 🎯 ...), bullet points, and code blocks with language tags (\`\`\`typescript, \`\`\`javascript, \`\`\`python, etc.).
3. Contextually reference the loaded project vulnerability: ${vulnerability?.type || 'Security Finding'} in ${vulnerability?.file || 'code'}.
4. Prioritize using the project's actual installed dependencies (${projectContext?.orm || 'ORM'}, ${projectContext?.validation || 'validation'}, ${projectContext?.authCrypto || 'auth'}).`;

  const userContextPrompt = `CONTEXT:
- Vulnerability: ${vulnerability?.type || 'Security Flaw'} (${vulnerability?.title || 'Finding'})
- File: ${vulnerability?.file || 'src/routes/auth.js'} (Line ${vulnerability?.line || 1})
- Code Snippet: ${vulnerability?.codeSnippet || 'N/A'}
- Root Cause: ${vulnerability?.why || 'N/A'}
${projectContext ? `- Active Stack: ${projectContext.summaryString}` : ''}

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

  // Antigravity Localhost Route (Zero Paid API)
  try {
    const localResult = await aiRouter.routeChat({
      message,
      history,
      vulnerability,
      projectContext,
      modelTier: modelName,
      apiKey: effectiveApiKey
    });

    return res.json({
      success: true,
      isOffTopic: false,
      reply: localResult.reply,
      suggestedQuestions: localResult.suggestedQuestions,
      modelUsed: localResult.modelUsed
    });
  } catch (err: any) {
    console.error('[AI Chat Route Local Fallback]', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
