/**
 * Container DI manual simples — factory functions, sem reflection
 */

import { Container as ContainerInterface, Token, createToken } from './types.js';

export class Container implements ContainerInterface {
  private factories = new Map<Token<unknown>, () => unknown>();
  private singletons = new Map<Token<unknown>, unknown>();

  get<T>(token: Token<T>): T {
    // Verificar singleton primeiro
    if (this.singletons.has(token)) {
      return this.singletons.get(token) as T;
    }

    const factory = this.factories.get(token);
    if (!factory) {
      throw new Error(`No registration found for token: ${token.name}`);
    }

    const instance = factory() as T;
    return instance;
  }

  register<T>(token: Token<T>, factory: () => T): void {
    this.factories.set(token, factory);
    // Remover singleton se existir (re-registro)
    this.singletons.delete(token);
  }

  registerSingleton<T>(token: Token<T>, factory: () => T): void {
    this.factories.set(token, factory);
    // Limpar singleton existente
    this.singletons.delete(token);
    // Criar instância imediatamente
    const instance = factory();
    this.singletons.set(token, instance);
  }

  // Utilitário para registrar múltiplos de uma vez
  registerMany(registrations: Array<{ token: Token<unknown>; factory: () => unknown; singleton?: boolean }>): void {
    for (const { token, factory, singleton } of registrations) {
      if (singleton) {
        this.registerSingleton(token, factory);
      } else {
        this.register(token, factory);
      }
    }
  }

  // Verificar se token está registrado
  has(token: Token<unknown>): boolean {
    return this.factories.has(token) || this.singletons.has(token);
  }

  // Limpar tudo (útil para testes)
  clear(): void {
    this.factories.clear();
    this.singletons.clear();
  }
}

// Tokens padrão do core
export const Tokens = {
  EventBus: createToken<EventBus>('EventBus', 'Global event bus'),
  ConfigManager: createToken<ConfigManager>('ConfigManager', 'Configuration manager'),
  ModuleRegistry: createToken<ModuleRegistry>('ModuleRegistry', 'Module registry'),
  Logger: createToken<Logger>('Logger', 'Logger instance'),
} as const;

// Interfaces para tokens (definidas em outros arquivos)
export interface EventBus {
  emit<T>(event: { type: string; payload: T; timestamp: number; sessionId: string; correlationId?: string }): void;
  on<T>(type: string, handler: (event: { type: string; payload: T; timestamp: number; sessionId: string; correlationId?: string }) => void | Promise<void>): () => void;
  off<T>(type: string, handler: (event: { type: string; payload: T; timestamp: number; sessionId: string; correlationId?: string }) => void | Promise<void>): void;
}

export interface ConfigManager {
  get<T>(key: string): T | undefined;
  set<T>(key: string, value: T): Promise<void>;
  getAll(): Record<string, unknown>;
  registerSchema(schema: ConfigSchema): void;
}

export interface ModuleRegistry {
  register(module: Module): void;
  initializeAll(): Promise<void>;
  disposeAll(): Promise<void>;
  getModule(name: string): Module | undefined;
}

export interface Logger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, error?: Error, meta?: Record<string, unknown>): void;
  debug(message: string, meta?: Record<string, unknown>): void;
}

export interface Module {
  readonly name: string;
  readonly version: string;
  initialize(container: Container): Promise<void>;
  dispose(): Promise<void>;
  healthCheck(): Promise<{ healthy: boolean; details?: Record<string, unknown> }>;
}

export interface ConfigSchema {
  key: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  default?: unknown;
  description?: string;
  validate?: (value: unknown) => boolean | string;
}