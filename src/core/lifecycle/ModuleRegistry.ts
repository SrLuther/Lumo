/**
 * Registry de módulos com inicialização ordenada e health checks
 */

import { Container } from '../container.js';
import { Module, HealthStatus } from '../types.js';
import { Logger } from '../diagnostics/Logger.js';
import { InternalError } from '../errors/LumoError.js';

export interface ModuleDependency {
  moduleName: string;
  optional?: boolean;
}

export interface RegisteredModule {
  module: Module;
  dependencies: ModuleDependency[];
  initialized: boolean;
  healthCheck?: () => Promise<HealthStatus>;
}

export class ModuleRegistry {
  private modules = new Map<string, RegisteredModule>();
  private initializationOrder: string[] = [];
  private container: Container;
  private logger: Logger;

  constructor(container: Container, logger: Logger) {
    this.container = container;
    this.logger = logger;
  }

  register(module: Module, dependencies: ModuleDependency[] = []): void {
    if (this.modules.has(module.name)) {
      throw new InternalError(`Module already registered: ${module.name}`);
    }

    this.modules.set(module.name, {
      module,
      dependencies,
      initialized: false,
    });

    this.logger.debug(`Module registered: ${module.name} v${module.version}`, { dependencies });
  }

  async initializeAll(): Promise<void> {
    // Calcular ordem de inicialização (topological sort)
    this.initializationOrder = this.calculateInitializationOrder();
    
    this.logger.info('Initializing modules', { order: this.initializationOrder });

    for (const moduleName of this.initializationOrder) {
      const registered = this.modules.get(moduleName)!;
      
      try {
        this.logger.debug(`Initializing module: ${moduleName}`);
        await registered.module.initialize(this.container);
        registered.initialized = true;
        this.logger.info(`Module initialized: ${moduleName}`);
      } catch (error) {
        this.logger.error(`Failed to initialize module: ${moduleName}`, error as Error);
        throw new InternalError(`Module initialization failed: ${moduleName}`, { cause: error as Error });
      }
    }

    this.logger.info('All modules initialized successfully');
  }

  async disposeAll(): Promise<void> {
    // Dispose em ordem reversa
    for (const moduleName of [...this.initializationOrder].reverse()) {
      const registered = this.modules.get(moduleName)!;
      
      if (registered.initialized) {
        try {
          this.logger.debug(`Disposing module: ${moduleName}`);
          await registered.module.dispose();
          registered.initialized = false;
          this.logger.info(`Module disposed: ${moduleName}`);
        } catch (error) {
          this.logger.error(`Error disposing module: ${moduleName}`, error as Error);
          // Continuar disposal dos outros módulos
        }
      }
    }

    this.logger.info('All modules disposed');
  }

  private calculateInitializationOrder(): string[] {
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const order: string[] = [];

    const visit = (moduleName: string): void => {
      if (visited.has(moduleName)) return;
      if (visiting.has(moduleName)) {
        throw new InternalError(`Circular dependency detected involving: ${moduleName}`);
      }

      visiting.add(moduleName);
      
      const registered = this.modules.get(moduleName);
      if (!registered) {
        throw new InternalError(`Module not found: ${moduleName}`);
      }

      for (const dep of registered.dependencies) {
        if (!dep.optional) {
          visit(dep.moduleName);
        }
      }

      visiting.delete(moduleName);
      visited.add(moduleName);
      order.push(moduleName);
    };

    for (const moduleName of this.modules.keys()) {
      visit(moduleName);
    }

    return order;
  }

  getModule(name: string): Module | undefined {
    return this.modules.get(name)?.module;
  }

  getModuleInfo(name: string): RegisteredModule | undefined {
    return this.modules.get(name);
  }

  getAllModules(): Map<string, RegisteredModule> {
    return new Map(this.modules);
  }

  isInitialized(name: string): boolean {
    return this.modules.get(name)?.initialized ?? false;
  }

  async healthCheckAll(): Promise<Record<string, HealthStatus>> {
    const results: Record<string, HealthStatus> = {};
    
    for (const [name, registered] of this.modules) {
      if (registered.initialized) {
        try {
          if (registered.healthCheck) {
            results[name] = await registered.healthCheck();
          } else {
            results[name] = await registered.module.healthCheck();
          }
        } catch (error) {
          results[name] = {
            healthy: false,
            details: { error: (error as Error).message },
            timestamp: Date.now(),
          };
        }
      } else {
        results[name] = {
          healthy: false,
          details: { reason: 'not_initialized' },
          timestamp: Date.now(),
        };
      }
    }

    return results;
  }
}