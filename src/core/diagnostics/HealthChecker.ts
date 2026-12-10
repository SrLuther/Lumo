/**
 * Health checker periódico para módulos
 */

import { ModuleRegistry } from '../lifecycle/ModuleRegistry.js';
import { Logger } from './Logger.js';
import { HealthStatus } from '../types.js';

export class HealthChecker {
  private moduleRegistry: ModuleRegistry;
  private logger: Logger;
  private intervalId?: NodeJS.Timeout;
  private checkInterval: number;
  private lastResults: Record<string, HealthStatus> = {};

  constructor(moduleRegistry: ModuleRegistry, logger: Logger, checkInterval = 300000) {
    this.moduleRegistry = moduleRegistry;
    this.logger = logger;
    this.checkInterval = checkInterval;
  }

  startPeriodicCheck(): void {
    if (this.intervalId) {
      return; // Já rodando
    }

    this.logger.debug(`Starting periodic health check (interval: ${this.checkInterval}ms)`);
    
    // Check inicial
    this.runCheck().catch((error) => {
      this.logger.error('Initial health check failed', error);
    });

    // Agendar checks periódicos
    this.intervalId = setInterval(() => {
      this.runCheck().catch((error) => {
        this.logger.error('Periodic health check failed', error);
      });
    }, this.checkInterval);
  }

  stopPeriodicCheck(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
      this.logger.debug('Stopped periodic health check');
    }
  }

  async runCheck(): Promise<Record<string, HealthStatus>> {
    this.logger.debug('Running health check...');
    
    const results = await this.moduleRegistry.healthCheckAll();
    this.lastResults = results;

    // Log apenas mudanças de status
    for (const [name, status] of Object.entries(results)) {
      const previous = this.lastResults[name];
      if (previous && previous.healthy !== status.healthy) {
        this.logger.warn(`Health status changed: ${name}`, {
          previous: previous.healthy,
          current: status.healthy,
          details: status.details,
        });
      }
    }

    return results;
  }

  getLastResults(): Record<string, HealthStatus> {
    return { ...this.lastResults };
  }

  isHealthy(): boolean {
    return Object.values(this.lastResults).every((status) => status.healthy);
  }

  getUnhealthyModules(): string[] {
    return Object.entries(this.lastResults)
      .filter(([, status]) => !status.healthy)
      .map(([name]) => name);
  }
}