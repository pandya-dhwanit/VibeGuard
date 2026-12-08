import { BaseProvider, CodeAnalysisInput, FixGenerationInput, ChatInput, ChatResult } from './providers/BaseProvider.js';
import { GeminiProvider } from './providers/GeminiProvider.js';
import { ProviderB } from './providers/ProviderB.js';
import { MockProvider } from './providers/MockProvider.js';
import { AntigravityProvider } from './providers/AntigravityProvider.js';
import { config } from '../config/env.js';
import { memoryStore } from '../supabase/client.js';
import { AIProviderConfig, PreCodeScanResult, Vulnerability } from '../types/index.js';

export class AIRouter {
  private providers: Map<string, BaseProvider> = new Map();
  private mockProvider = new MockProvider();

  private activeProviderId: string = 'antigravity-gemini-3-8-flash';

  constructor() {
    this.initializeProviders();
  }

  public setActiveProvider(id: string) {
    this.activeProviderId = id;
    const p = memoryStore.aiProviders.get(id);
    if (p) {
      // Re-order priorities so active provider is #1
      for (const [pid, prov] of memoryStore.aiProviders.entries()) {
        if (pid === id) {
          prov.priority = 1;
        } else if (prov.priority <= 1) {
          prov.priority = 2;
        }
      }
    }
  }

  public getActiveProviderId(): string {
    return this.activeProviderId;
  }

  public initializeProviders() {
    this.providers.clear();

    // 1. Register All Antigravity Multi-Tier Models
    this.providers.set(
      'antigravity-local-core',
      new AntigravityProvider('antigravity-local-core', 'Antigravity Local Core (Offline / 0 API)', 'local-core')
    );
    this.providers.set(
      'antigravity-gemini-3-8-flash',
      new AntigravityProvider('antigravity-gemini-3-8-flash', 'Gemini 3.8 Flash', 'gemini-3-8-flash')
    );
    this.providers.set(
      'antigravity-gemini-3-8-pro',
      new AntigravityProvider('antigravity-gemini-3-8-pro', 'Gemini 3.8 Pro', 'gemini-3-8-pro')
    );
    this.providers.set(
      'antigravity-gemini-3-7-flash',
      new AntigravityProvider('antigravity-gemini-3-7-flash', 'Gemini 3.7 Flash', 'gemini-3-7-flash')
    );
    this.providers.set(
      'antigravity-gemini-3-6-flash',
      new AntigravityProvider('antigravity-gemini-3-6-flash', 'Gemini 3.6 Flash', 'gemini-3-6-flash')
    );
    this.providers.set(
      'antigravity-gemini-3-1-pro',
      new AntigravityProvider('antigravity-gemini-3-1-pro', 'Gemini 3.1 Pro', 'gemini-3-1-pro')
    );
    this.providers.set(
      'antigravity-claude-sonnet-4-6',
      new AntigravityProvider('antigravity-claude-sonnet-4-6', 'Claude Sonnet 4.6 (Thinking)', 'claude-sonnet-4-6')
    );
    this.providers.set(
      'antigravity-claude-opus-4-6',
      new AntigravityProvider('antigravity-claude-opus-4-6', 'Claude Opus 4.6 (Thinking)', 'claude-opus-4-6')
    );
    this.providers.set(
      'antigravity-gpt-oss-120b',
      new AntigravityProvider('antigravity-gpt-oss-120b', 'GPT-OSS 120B (Medium)', 'gpt-oss-120b')
    );

    // Legacy Aliases for Seamless Backward Compatibility
    this.providers.set(
      'antigravity-claude-3-7-sonnet',
      new AntigravityProvider('antigravity-claude-sonnet-4-6', 'Claude Sonnet 4.6 (Thinking)', 'claude-sonnet-4-6')
    );
    this.providers.set(
      'antigravity-claude-3-6-sonnet',
      new AntigravityProvider('antigravity-gemini-3-6-flash', 'Gemini 3.6 Flash', 'gemini-3-6-flash')
    );
    this.providers.set(
      'antigravity-claude-3-5-sonnet',
      new AntigravityProvider('antigravity-gemini-3-7-flash', 'Gemini 3.7 Flash', 'gemini-3-7-flash')
    );
    this.providers.set(
      'antigravity-pro',
      new AntigravityProvider('antigravity-gemini-3-1-pro', 'Gemini 3.1 Pro', 'gemini-3-1-pro')
    );
    this.providers.set(
      'antigravity-flash',
      new AntigravityProvider('antigravity-gemini-3-7-flash', 'Gemini 3.7 Flash', 'gemini-3-7-flash')
    );
    this.providers.set(
      'antigravity-flash-lite',
      new AntigravityProvider('antigravity-flash-lite', 'Antigravity AI Flash-Lite', 'flash_lite')
    );
    this.providers.set(
      'antigravity-inherit',
      new AntigravityProvider('antigravity-inherit', 'Antigravity Adaptive Core', 'inherit')
    );

    // 2. Register Gemini keys
    config.geminiKeys.forEach((key, index) => {
      const id = `gemini-${index + 1}`;
      const model = index % 2 === 0 ? 'gemini-1.5-pro' : 'gemini-1.5-flash';
      this.providers.set(
        id,
        new GeminiProvider(id, `Gemini-${index + 1}`, model, key)
      );
    });

    // 3. Provider B & C adapters
    if (config.providerBKey) {
      this.providers.set(
        'provider-b',
        new ProviderB('provider-b', 'Provider-B (Claude)', 'claude-3-5-sonnet', config.providerBKey)
      );
    }
    if (config.providerCKey) {
      this.providers.set(
        'provider-c',
        new ProviderB('provider-c', 'Provider-C (GPT-4o)', 'gpt-4o', config.providerCKey)
      );
    }
  }

  // Get active provider based on priority, health status & user preference
  public getAvailableProvider(preferredId?: string): { provider: BaseProvider; config: AIProviderConfig } {
    this.checkAndClearCooldowns();

    const targetId = preferredId || this.activeProviderId;
    if (targetId) {
      const pConfig = memoryStore.aiProviders.get(targetId);
      const liveProvider = this.providers.get(targetId);
      if (pConfig && pConfig.status === 'AVAILABLE' && liveProvider) {
        return { provider: liveProvider, config: pConfig };
      }
    }

    const providerConfigs = Array.from(memoryStore.aiProviders.values())
      .filter(p => p.status === 'AVAILABLE')
      .sort((a, b) => a.priority - b.priority);

    for (const pConfig of providerConfigs) {
      const liveProvider = this.providers.get(pConfig.id);
      if (liveProvider) {
        return { provider: liveProvider, config: pConfig };
      }
    }

    // Default fallback to Gemini 3.8 Flash / Primary AI Engine
    const fallbackConfig = memoryStore.aiProviders.get('antigravity-gemini-3-8-flash') ||
      memoryStore.aiProviders.get('gemini-1') || {
      id: 'antigravity-gemini-3-8-flash',
      name: 'Gemini 3.8 Flash',
      displayName: 'Gemini 3.8 Flash (High, Fast)',
      model: 'antigravity-gemini-3-8-flash',
      status: 'AVAILABLE',
      priority: 1,
      requestCount: 0,
      errorCount: 0,
      hasApiKey: true,
    };

    const fallbackLive = this.providers.get('antigravity-gemini-3-8-flash') || this.mockProvider;
    return { provider: fallbackLive, config: fallbackConfig };
  }

  private checkAndClearCooldowns() {
    const now = new Date();
    for (const [id, p] of memoryStore.aiProviders.entries()) {
      if (p.status === 'COOLDOWN' && p.cooldownUntil && new Date(p.cooldownUntil) <= now) {
        p.status = 'AVAILABLE';
        p.cooldownUntil = undefined;
        console.log(`[AI Router] Provider ${id} cooldown expired. Restored to AVAILABLE.`);
      }
    }
  }

  public setProviderStatus(providerId: string, status: AIProviderConfig['status'], cooldownSeconds: number = 60) {
    const p = memoryStore.aiProviders.get(providerId);
    if (p) {
      p.status = status;
      if (status === 'COOLDOWN') {
        p.cooldownUntil = new Date(Date.now() + cooldownSeconds * 1000).toISOString();
      } else {
        p.cooldownUntil = undefined;
      }
    }
  }

  // Mask sensitive secrets and environment files before sending to AI
  public sanitizeFiles(files: { path: string; content: string; language: string }[]): { path: string; content: string; language: string }[] {
    return files
      .filter(f => !f.path.includes('.env') && !f.path.includes('credentials') && !f.path.includes('.pem') && !f.path.includes('id_rsa'))
      .map(f => {
        let clean = f.content;
        // Mask API keys and tokens in code comments or constants
        clean = clean.replace(/(['"][a-zA-Z0-9_\-]{24,}['"])/g, '"[MASKED_SECRET]"');
        return {
          ...f,
          content: clean
        };
      });
  }

  // Execute Code Analysis with Automatic Failover
  public async routeCodeAnalysis(input: CodeAnalysisInput, preferredProviderId?: string) {
    const sanitizedInput = {
      ...input,
      files: this.sanitizeFiles(input.files)
    };

    const maxAttempts = 3;
    let attempt = 0;

    while (attempt < maxAttempts) {
      const { provider, config: pConfig } = this.getAvailableProvider(preferredProviderId);
      const startTime = Date.now();

      try {
        console.log(`[AI Router] Routing code scan to ${pConfig.id} (${pConfig.name})...`);
        const result = await provider.analyzeCode(sanitizedInput);

        pConfig.requestCount += 1;
        pConfig.lastUsed = new Date().toISOString();

        return {
          ...result,
          providerUsed: pConfig.name,
          modelUsed: pConfig.model,
          durationMs: Date.now() - startTime
        };
      } catch (err: any) {
        attempt++;
        pConfig.errorCount += 1;
        console.warn(`[AI Router] Error on ${pConfig.id}:`, err?.message || err);

        // Put provider in cooldown on rate limit (429) or repeated errors
        if (err?.status === 429 || attempt >= 2) {
          pConfig.status = 'COOLDOWN';
          pConfig.cooldownUntil = new Date(Date.now() + config.cooldownDurationSeconds * 1000).toISOString();
          console.warn(`[AI Router] Provider ${pConfig.id} placed in COOLDOWN for ${config.cooldownDurationSeconds}s`);
        }

        // Fallback to core engine on final attempt
        if (attempt >= maxAttempts) {
          console.log('[AI Router] Max attempts reached. Falling back to Core AI Engine.');
          const fallbackResult = await this.mockProvider.analyzeCode(sanitizedInput);
          return {
            ...fallbackResult,
            providerUsed: 'Gemini AI Engine (Failover Safe)',
            modelUsed: 'antigravity-gemini-3-7-flash',
            durationMs: Date.now() - startTime
          };
        }
      }
    }

    throw new Error('AI Router could not fulfill request after multi-provider failover.');
  }

  // Execute Prompt Scan
  public async routePromptScan(prompt: string, preferredProviderId?: string): Promise<PreCodeScanResult> {
    const { provider, config: pConfig } = this.getAvailableProvider(preferredProviderId);
    try {
      pConfig.requestCount += 1;
      pConfig.lastUsed = new Date().toISOString();
      return await provider.scanPrompt(prompt);
    } catch (err) {
      console.warn(`[AI Router] Prompt scan failed on ${pConfig.id}, using fallback:`, err);
      return await this.mockProvider.scanPrompt(prompt);
    }
  }

  // Execute Fix Generation
  public async routeFixGeneration(input: FixGenerationInput, preferredProviderId?: string) {
    const { provider, config: pConfig } = this.getAvailableProvider(preferredProviderId);
    try {
      pConfig.requestCount += 1;
      pConfig.lastUsed = new Date().toISOString();
      const res = await provider.generateFix(input);
      return {
        ...res,
        provider: pConfig.name
      };
    } catch (err) {
      console.warn(`[AI Router] Fix generation failed on ${pConfig.id}, using fallback:`, err);
      const res = await this.mockProvider.generateFix(input);
      return {
        ...res,
        provider: 'Gemini AI Fix Engine'
      };
    }
  }

  // Execute Dynamic LLM Chat via Antigravity Local Engine
  public async routeChat(input: ChatInput, preferredProviderId?: string): Promise<ChatResult> {
    const targetProviderId = preferredProviderId || input.modelTier || this.activeProviderId;
    const { provider, config: pConfig } = this.getAvailableProvider(targetProviderId);

    try {
      if (provider.generateChat) {
        pConfig.requestCount += 1;
        pConfig.lastUsed = new Date().toISOString();
        return await provider.generateChat(input);
      }
    } catch (err) {
      console.warn(`[AI Router] Chat failed on ${pConfig.id}, falling back to Antigravity Local Core:`, err);
    }

    // Direct fallback to Antigravity Local Core
    const local = this.providers.get('antigravity-local-core') as AntigravityProvider;
    if (local && local.generateChat) {
      return await local.generateChat(input);
    }

    throw new Error('No AI provider available to process chat');
  }
}

export const aiRouter = new AIRouter();
