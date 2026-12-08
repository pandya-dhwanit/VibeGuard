import { Router } from 'express';
import { aiRouter } from '../router/AIRouter.js';

const router = Router();

/**
 * POST /api/chat
 * Dynamic Free-Form Chat with Antigravity AI on localhost (0 Paid API)
 */
router.post('/', async (req, res) => {
  const { message, history, vulnerability, projectContext, modelTier, apiKey } = req.body;

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ success: false, error: 'Message text is required' });
  }

  try {
    const result = await aiRouter.routeChat({
      message,
      history,
      vulnerability,
      projectContext,
      modelTier,
      apiKey
    });

    res.json({
      success: true,
      reply: result.reply,
      suggestedQuestions: result.suggestedQuestions,
      modelUsed: result.modelUsed,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('[Chat API Error]', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Internal AI chat error'
    });
  }
});

export default router;
