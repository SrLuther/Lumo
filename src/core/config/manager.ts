/**
 * Gerenciador de configuração do Lumo
 */

import { EventEmitter } from 'eventemitter3';
import * as vscode from 'vscode';
import { LumoConfig, LumoConfigSchema, PartialLumoConfigSchema, validateConfig, DEFAULT_CONFIG } from './schema.js';
import { ConfigurationError } from '../errors/LumoError.js';

export interface ConfigChangeEvent {
  key: string;
  oldValue: unknown;
  newValue: unknown;
  scope: 'global' | 'workspace';
}

export class ConfigManager extends EventEmitter<{ change: [ConfigChangeEvent] }> {
  private config: LumoConfig = DEFAULT_CONFIG;
  private context: vscode.ExtensionContext;
  private workspaceFolder?: vscode.WorkspaceFolder;

  constructor(context: vscode.ExtensionContext) {
    super();
    this.context = context;
    this.workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  }

  async initialize(): Promise<void> {
    // Carregar configuração global (user settings)
    const globalConfig = this.context.globalState.get<Partial<LumoConfig>>('lumo.config') || {};
    
    // Carregar configuração do workspace (workspace settings)
    const workspaceConfig = vscode.workspace.getConfiguration('lumo');
    const workspaceSettings: Partial<LumoConfig> = {};
    
    // Extrair settings do workspace
    for (const key of workspaceConfig.keys()) {
      const value = workspaceConfig.get(key);
      if (value !== undefined) {
        this.setNestedValue(workspaceSettings, key, value);
      }
    }

    // Merge: defaults < global < workspace
    this.config = this.mergeConfigs(DEFAULT_CONFIG, globalConfig, workspaceSettings);
    
    // Validar
    const validation = validateConfig(this.config);
    if (!validation.success) {
      throw new ConfigurationError('Invalid configuration', {
        details: { errors: validation.errors.format() },
      });
    }

    // Escutar mudanças no workspace
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('lumo')) {
        this.reloadWorkspaceConfig();
      }
    });
  }

  private reloadWorkspaceConfig(): void {
    const workspaceConfig = vscode.workspace.getConfiguration('lumo');
    const workspaceSettings: Partial<LumoConfig> = {};
    
    for (const key of workspaceConfig.keys()) {
      const value = workspaceConfig.get(key);
      if (value !== undefined) {
        this.setNestedValue(workspaceSettings, key, value);
      }
    }

    const oldConfig = { ...this.config };
    this.config = this.mergeConfigs(DEFAULT_CONFIG, this.getGlobalConfig(), workspaceSettings);
    
    // Emitir eventos de mudança
    this.emitChanges(oldConfig, this.config);
  }

  private getGlobalConfig(): Partial<LumoConfig> {
    return this.context.globalState.get<Partial<LumoConfig>>('lumo.config') || {};
  }

  private mergeConfigs(...configs: Partial<LumoConfig>[]): LumoConfig {
    let merged = { ...DEFAULT_CONFIG };
    for (const config of configs) {
      merged = this.deepMerge(merged, config);
    }
    return merged;
  }

  private deepMerge(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
    const result = { ...target };
    for (const key of Object.keys(source)) {
      const sourceValue = source[key];
      const targetValue = result[key];
      
      if (
        sourceValue !== null &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue) &&
        targetValue !== null &&
        typeof targetValue === 'object' &&
        !Array.isArray(targetValue)
      ) {
        result[key] = this.deepMerge(targetValue as Record<string, unknown>, sourceValue as Record<string, unknown>);
      } else {
        result[key] = sourceValue;
      }
    }
    return result;
  }

  private setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
    const keys = path.split('.');
    let current = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!(key in current) || typeof current[key] !== 'object' || current[key] === null) {
        current[key] = {};
      }
      current = current[key] as Record<string, unknown>;
    }
    current[keys[keys.length - 1]] = value;
  }

  private emitChanges(oldConfig: LumoConfig, newConfig: LumoConfig): void {
    const allKeys = new Set([...Object.keys(oldConfig), ...Object.keys(newConfig)]);
    for (const key of allKeys) {
      const oldValue = this.getNestedValue(oldConfig, key);
      const newValue = this.getNestedValue(newConfig, key);
      if (oldValue !== newValue) {
        this.emit('change', {
          key,
          oldValue,
          newValue,
          scope: 'workspace',
        });
      }
    }
  }

  private getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce((current, key) => (current as Record<string, unknown>)?.[key], obj);
  }

  // API pública
  get<T = unknown>(key: string): T | undefined {
    return this.getNestedValue(this.config, key) as T | undefined;
  }

  getAll(): LumoConfig {
    return { ...this.config };
  }

  async set<T>(key: string, value: T, scope: 'global' | 'workspace' = 'workspace'): Promise<void> {
    const validation = PartialLumoConfigSchema.safeParse({ [key]: value });
    if (!validation.success) {
      throw new ConfigurationError(`Invalid value for ${key}`, {
        details: { errors: validation.error.format() },
      });
    }

    if (scope === 'global') {
      const globalConfig = this.getGlobalConfig();
      this.setNestedValue(globalConfig, key, value);
      await this.context.globalState.update('lumo.config', globalConfig);
    } else {
      const workspaceConfig = vscode.workspace.getConfiguration('lumo');
      await workspaceConfig.update(key, value, vscode.ConfigurationTarget.Workspace);
    }

    // Recarregar para aplicar validação
    this.reloadWorkspaceConfig();
  }

  async reset(key?: string, scope: 'global' | 'workspace' = 'workspace'): Promise<void> {
    if (key) {
      if (scope === 'global') {
        const globalConfig = this.getGlobalConfig();
        delete (globalConfig as Record<string, unknown>)[key];
        await this.context.globalState.update('lumo.config', globalConfig);
      } else {
        const workspaceConfig = vscode.workspace.getConfiguration('lumo');
        await workspaceConfig.update(key, undefined, vscode.ConfigurationTarget.Workspace);
      }
    } else {
      // Reset all
      if (scope === 'global') {
        await this.context.globalState.update('lumo.config', undefined);
      } else {
        const workspaceConfig = vscode.workspace.getConfiguration('lumo');
        for (const k of workspaceConfig.keys()) {
          await workspaceConfig.update(k, undefined, vscode.ConfigurationTarget.Workspace);
        }
      }
    }
    this.reloadWorkspaceConfig();
  }

  // Helper para obter configuração tipada de seção
  getSection<K extends keyof LumoConfig>(section: K): LumoConfig[K] {
    return this.config[section];
  }
}