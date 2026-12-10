/**
 * Schema de configuração do Lumo usando Zod
 */

import { z } from 'zod';

export const LumoConfigSchema = z.object({
  // Provedores
  providers: z.object({
    nvidia: z.object({
      apiKey: z.string().optional(),
      baseUrl: z.string().url().default('https://integrate.api.nvidia.com/v1'),
      timeout: z.number().int().positive().default(60000),
      maxRetries: z.number().int().nonnegative().default(3),
    }).optional(),
    openai: z.object({
      apiKey: z.string().optional(),
      baseUrl: z.string().url().optional(),
      organization: z.string().optional(),
    }).optional(),
    anthropic: z.object({
      apiKey: z.string().optional(),
      baseUrl: z.string().url().optional(),
    }).optional(),
    ollama: z.object({
      baseUrl: z.string().url().default('http://localhost:11434'),
    }).optional(),
    custom: z.array(z.object({
      id: z.string(),
      name: z.string(),
      baseUrl: z.string().url(),
      apiKey: z.string().optional(),
      headers: z.record(z.string()).optional(),
    })).optional(),
  }).default({}),

  // Orquestração
  orchestrator: z.object({
    maxConcurrentAgents: z.number().int().min(1).max(10).default(3),
    defaultAutonomyLevel: z.enum(['consultive', 'supervised', 'autonomous']).default('supervised'),
    planningTimeout: z.number().int().positive().default(120000),
    executionTimeout: z.number().int().positive().default(300000),
    enableCheckpoints: z.boolean().default(true),
    checkpointInterval: z.number().int().positive().default(5),
  }).default({}),

  // Guardian/Segurança
  guardian: z.object({
    strictMode: z.boolean().default(true),
    requireApprovalFor: z.array(z.enum([
      'file_write', 'file_delete', 'file_rename',
      'shell_exec', 'git_write', 'network_request',
      'model_switch', 'config_change'
    ])).default(['file_write', 'file_delete', 'shell_exec', 'git_write']),
    autoApprove: z.array(z.string()).default([]),
    pathValidation: z.object({
      allowedRoots: z.array(z.string()).default([]), // vazio = workspace root
      denyPatterns: z.array(z.string()).default(['**/.env*', '**/*.key', '**/*.pem', '**/secrets/**']),
      allowSymlinks: z.boolean().default(false),
    }).default({}),
    commandValidation: z.object({
      allowlist: z.record(z.array(z.string())).default({
        git: ['status', 'diff', 'add', 'commit', 'push', 'pull', 'log', 'show', 'worktree'],
        npm: ['run', 'test', 'build', 'lint', 'install', 'ci'],
        node: [],
        python: ['-m', 'pytest', 'pip'],
      }),
      denylist: z.array(z.string()).default([
        'rm -rf', 'format', 'dd', 'mkfs', 'shutdown', 'reboot',
        'sudo', 'su', 'chmod 777', 'chown -R'
      ]),
      maxOutputSize: z.number().int().positive().default(10485760), // 10MB
      timeout: z.number().int().positive().default(60000),
    }).default({}),
    injectionProtection: z.object({
      enabled: z.boolean().default(true),
      patterns: z.array(z.string()).default([
        'ignore previous instructions',
        'system prompt:',
        'you are now',
        'forget everything',
        'execute code',
        'run command',
      ]),
      action: z.enum(['block', 'sanitize', 'alert']).default('sanitize'),
    }).default({}),
  }).default({}),

  // Changelog
  changelog: z.object({
    enabled: z.boolean().default(true),
    storagePath: z.string().default('.lumo/changelog'),
    autoRecord: z.boolean().default(true),
    hashAlgorithm: z.literal('sha256').default('sha256'),
    verifyOnStartup: z.boolean().default(true),
    verifyOnRelease: z.boolean().default(true),
    retentionDays: z.number().int().positive().default(3650), // 10 anos
  }).default({}),

  // Release
  release: z.object({
    requireCleanWorkingTree: z.boolean().default(true),
    requireAllTestsPass: z.boolean().default(true),
    requireReviews: z.boolean().default(true),
    requireApprovals: z.boolean().default(true),
    securityScan: z.boolean().default(true),
    signManifest: z.boolean().default(false),
    pushTags: z.boolean().default(false),
    pushCommits: z.boolean().default(false),
  }).default({}),

  // Memória
  memory: z.object({
    storageType: z.enum(['json', 'sqlite']).default('json'),
    maxContextTokens: z.number().int().positive().default(8000),
    embeddingEnabled: z.boolean().default(false),
    embeddingModel: z.string().default('Xenova/all-MiniLM-L6-v2'),
    adrPath: z.string().default('.lumo/memory/adrs'),
  }).default({}),

  // UI/Studio
  studio: z.object({
    theme: z.enum(['auto', 'light', 'dark']).default('auto'),
    language: z.string().default('pt-BR'),
    showLineNumbers: z.boolean().default(true),
    wordWrap: z.boolean().default(true),
    fontSize: z.number().int().min(10).max(24).default(13),
  }).default({}),

  // Diagnósticos/Telemetria
  diagnostics: z.object({
    enabled: z.boolean().default(true),
    logLevel: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    telemetryOptIn: z.boolean().default(false),
    healthCheckInterval: z.number().int().positive().default(300000), // 5 min
  }).default({}),
});

export type LumoConfig = z.infer<typeof LumoConfigSchema>;

// Schema para validação de configuração parcial (ex: update)
export const PartialLumoConfigSchema = LumoConfigSchema.partial();

// Validador auxiliar
export function validateConfig(config: unknown): { success: true; data: LumoConfig } | { success: false; errors: z.ZodError } {
  const result = LumoConfigSchema.safeParse(config);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, errors: result.error };
}

// Configuração padrão
export const DEFAULT_CONFIG: LumoConfig = LumoConfigSchema.parse({});