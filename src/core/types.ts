/**
 * Tipos base compartilhados do Lumo Core
 */

export interface LumoEvent<T = unknown> {
  type: string;
  payload: T;
  timestamp: number;
  sessionId: string;
  correlationId?: string;
}

export interface Module {
  readonly name: string;
  readonly version: string;
  initialize(container: Container): Promise<void>;
  dispose(): Promise<void>;
  healthCheck(): Promise<HealthStatus>;
}

export interface HealthStatus {
  healthy: boolean;
  details?: Record<string, unknown>;
  timestamp: number;
}

export interface Container {
  get<T>(token: Token<T>): T;
  register<T>(token: Token<T>, factory: () => T): void;
  registerSingleton<T>(token: Token<T>, factory: () => T): void;
}

export interface Token<T> {
  readonly name: string;
  readonly description?: string;
}

export function createToken<T>(name: string, description?: string): Token<T> {
  return { name, description };
}