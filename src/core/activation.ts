/**
 * Entry point da extensão Lumo Orchestrator
 */

import * as vscode from 'vscode';
import { Container } from './container.js';
import { ConfigManager } from './config/manager.js';
import { EventBus } from './event-bus.js';
import { ModuleRegistry } from './lifecycle/ModuleRegistry.js';
import { HealthChecker } from './diagnostics/HealthChecker.js';
import { Logger } from './diagnostics/Logger.js';
import { Tokens } from './container.js';

// Importar módulos (serão implementados nas próximas etapas)
// import { ProvidersModule } from '../providers/ProvidersModule.js';
// import { OrchestratorModule } from '../orchestrator/OrchestratorModule.js';
// import { WorkersModule } from '../workers/WorkersModule.js';
// import { GuardianModule } from '../guardian/GuardianModule.js';
// import { MemoryModule } from '../memory/MemoryModule.js';
// import { StudioModule } from '../studio/StudioModule.js';
// import { ChangelogModule } from '../changelog/ChangelogModule.js';
// import { ReleaseModule } from '../release/ReleaseModule.js';

let container: Container;
let moduleRegistry: ModuleRegistry;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  console.log('[Lumo] Activating Lumo Orchestrator...');

  try {
    // 1. Criar container DI
    container = new Container();
    
    // 2. Registrar serviços core
    const eventBus = new EventBus();
    const logger = new Logger(context);
    const configManager = new ConfigManager(context);
    
    container.registerSingleton(Tokens.EventBus, () => eventBus);
    container.registerSingleton(Tokens.Logger, () => logger);
    container.registerSingleton(Tokens.ConfigManager, () => configManager);
    
    // 3. Inicializar ConfigManager
    await configManager.initialize();
    logger.info('ConfigManager initialized');

    // 4. Criar ModuleRegistry
    moduleRegistry = new ModuleRegistry(container, logger);
    container.registerSingleton(Tokens.ModuleRegistry, () => moduleRegistry);

    // 5. Registrar módulos (placeholder - serão implementados)
    // moduleRegistry.register(new ProvidersModule());
    // moduleRegistry.register(new OrchestratorModule());
    // moduleRegistry.register(new WorkersModule());
    // moduleRegistry.register(new GuardianModule());
    // moduleRegistry.register(new MemoryModule());
    // moduleRegistry.register(new StudioModule());
    // moduleRegistry.register(new ChangelogModule());
    // moduleRegistry.register(new ReleaseModule());

    // 6. Inicializar todos os módulos
    await moduleRegistry.initializeAll();
    logger.info('All modules initialized');

    // 7. Registrar comandos
    registerCommands(context, logger);

    // 8. Registrar views
    registerViews(context);

    // 9. Health checker
    const healthChecker = new HealthChecker(moduleRegistry, logger);
    container.registerSingleton('HealthChecker', () => healthChecker);
    healthChecker.startPeriodicCheck();

    // 10. Log de ativação bem-sucedida
    logger.info('Lumo Orchestrator activated successfully');
    
    // Emitir evento de ativação
    eventBus.emit({
      type: 'lumo.activated',
      payload: { version: context.extension.packageJSON.version },
      timestamp: Date.now(),
      sessionId: generateSessionId(),
    });

  } catch (error) {
    console.error('[Lumo] Activation failed:', error);
    throw error;
  }
}

export async function deactivate(): Promise<void> {
  console.log('[Lumo] Deactivating Lumo Orchestrator...');
  
  try {
    if (moduleRegistry) {
      await moduleRegistry.disposeAll();
    }
    console.log('[Lumo] Deactivated successfully');
  } catch (error) {
    console.error('[Lumo] Deactivation error:', error);
  }
}

function registerCommands(context: vscode.ExtensionContext, logger: Logger): void {
  // Comando: Abrir Chat
  context.subscriptions.push(
    vscode.commands.registerCommand('lumo.chat', () => {
      vscode.commands.executeCommand('workbench.view.extension.lumo');
      logger.info('Chat command executed');
    })
  );

  // Comando: Gerar Release
  context.subscriptions.push(
    vscode.commands.registerCommand('lumo.release', async () => {
      logger.info('Release command executed');
      // TODO: Implementar via ReleaseModule
      vscode.window.showInformationMessage('Release functionality will be implemented in ReleaseModule');
    })
  );

  // Comando: Gerenciar Modelos
  context.subscriptions.push(
    vscode.commands.registerCommand('lumo.models', () => {
      vscode.commands.executeCommand('workbench.view.extension.lumo.models');
      logger.info('Models command executed');
    })
  );

  // Comando: Visualizar Changelog
  context.subscriptions.push(
    vscode.commands.registerCommand('lumo.changelog', () => {
      vscode.commands.executeCommand('workbench.view.extension.lumo.changelog');
      logger.info('Changelog command executed');
    })
  );

  // Comando: Configurações
  context.subscriptions.push(
    vscode.commands.registerCommand('lumo.settings', () => {
      vscode.commands.executeCommand('workbench.action.openSettings', 'lumo');
      logger.info('Settings command executed');
    })
  );
}

function registerViews(context: vscode.ExtensionContext): void {
  // Views serão registradas pelo StudioModule quando implementado
  // Placeholder para registrar webview providers
}

function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

// Exportar container para acesso global (testes, etc.)
export function getContainer(): Container {
  if (!container) {
    throw new Error('Container not initialized. Call activate() first.');
  }
  return container;
}