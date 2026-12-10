#!/usr/bin/env tsx
/**
 * Script oficial de release do Lumo Orchestrator
 * Executa ReleaseEngine com 20 validações obrigatórias
 */

import { Command } from 'commander';
import { ReleaseEngine } from '../src/release/ReleaseEngine.js';
import { Container } from '../src/core/container.js';
import { ConfigManager } from '../src/core/config/manager.js';
import { EventBus } from '../src/core/event-bus.js';
import { ModuleRegistry } from '../src/core/lifecycle/ModuleRegistry.js';
import { Logger } from '../src/core/diagnostics/Logger.js';
import * as vscode from 'vscode';

const program = new Command();

program
  .name('release')
  .description('Official Lumo Orchestrator release process')
  .version('0.0.1')
  .option('--dry-run', 'Run validations without packaging/tagging')
  .option('--version <ver>', 'Specific version to release (overrides auto-increment)')
  .option('--no-push', 'Do not push tags/commits to remote')
  .option('--verbose', 'Verbose logging')
  .action(async (options) => {
    await runRelease(options);
  });

program.parse();

async function runRelease(options: {
  dryRun?: boolean;
  version?: string;
  push?: boolean;
  verbose?: boolean;
}): Promise<void> {
  console.log('🚀 Starting Lumo Orchestrator Release Process');
  console.log('===============================================\n');

  if (options.dryRun) {
    console.log('🧪 DRY RUN MODE - No changes will be persisted\n');
  }

  try {
    // 1. Inicializar container mínimo para ReleaseEngine
    const container = new Container();
    const eventBus = new EventBus();
    const logger = new LoggerMock(options.verbose);
    
    container.registerSingleton('EventBus', () => eventBus);
    container.registerSingleton('Logger', () => logger);

    // 2. ConfigManager (mock para script standalone)
    const configManager = new ConfigManagerMock();
    await configManager.initialize();
    container.registerSingleton('ConfigManager', () => configManager);

    // 3. ModuleRegistry (vazio para release standalone)
    const moduleRegistry = new ModuleRegistry(container, logger);
    container.registerSingleton('ModuleRegistry', () => moduleRegistry);

    // 4. Criar ReleaseEngine
    const releaseEngine = new ReleaseEngine(container, logger, {
      dryRun: options.dryRun,
      targetVersion: options.version,
      pushToRemote: options.push,
    });

    // 5. Executar release
    const result = await releaseEngine.execute();

    if (result.success) {
      console.log('\n✅ Release completed successfully!');
      console.log(`   Version: ${result.version}`);
      console.log(`   VSIX: ${result.vsixPath}`);
      console.log(`   Manifest: ${result.manifestPath}`);
      console.log(`   Git Tag: ${result.gitTag}`);
      
      if (options.dryRun) {
        console.log('\n🧪 Dry run completed - no changes persisted');
      }
    } else {
      console.error('\n❌ Release failed:');
      for (const error of result.errors) {
        console.error(`   - ${error}`);
      }
      process.exit(1);
    }

  } catch (error) {
    console.error('\n💥 Release process crashed:', error);
    process.exit(1);
  }
}

// Mocks para execução standalone do script
class LoggerMock {
  private verbose: boolean;
  
  constructor(verbose = false) {
    this.verbose = verbose;
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    if (this.verbose) console.log(`[DEBUG] ${message}`, meta || '');
  }

  info(message: string, meta?: Record<string, unknown>): void {
    console.log(`[INFO] ${message}`, meta || '');
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    console.warn(`[WARN] ${message}`, meta || '');
  }

  error(message: string, error?: Error, meta?: Record<string, unknown>): void {
    console.error(`[ERROR] ${message}`, error?.message || '', meta || '');
  }
}

class ConfigManagerMock {
  async initialize(): Promise<void> {}
  get<T>(key: string): T | undefined { return undefined; }
  getAll(): Record<string, unknown> { return {}; }
  getSection<K extends keyof any>(section: K): any { return {}; }
  async set(key: string, value: unknown): Promise<void> {}
  async reset(key?: string): Promise<void> {}
}