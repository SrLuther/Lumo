/**
 * Logger estruturado para Lumo
 */

import * as vscode from 'vscode';
import { LogLevel } from './LogLevel.js';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  meta?: Record<string, unknown>;
  sessionId?: string;
}

export class Logger {
  private context: vscode.ExtensionContext;
  private outputChannel: vscode.LogOutputChannel;
  private logLevel: LogLevel;
  private sessionId: string;
  private logs: LogEntry[] = [];
  private maxLogs = 10000;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    this.logLevel = LogLevel.INFO;
    
    // Criar output channel dedicado
    this.outputChannel = vscode.window.createOutputChannel('Lumo Orchestrator', { log: true });
  }

  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  getLogLevel(): LogLevel {
    return this.logLevel;
  }

  getSessionId(): string {
    return this.sessionId;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
    return levels.indexOf(level) >= levels.indexOf(this.logLevel);
  }

  private log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      meta,
      sessionId: this.sessionId,
    };

    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Output para VS Code Log Output Channel
    const logMessage = `[${entry.timestamp}] [${level}] ${message}${meta ? ` ${JSON.stringify(meta)}` : ''}`;
    
    switch (level) {
      case LogLevel.DEBUG:
        this.outputChannel.debug(logMessage);
        break;
      case LogLevel.INFO:
        this.outputChannel.info(logMessage);
        break;
      case LogLevel.WARN:
        this.outputChannel.warn(logMessage);
        break;
      case LogLevel.ERROR:
        this.outputChannel.error(logMessage);
        break;
    }
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.log(LogLevel.DEBUG, message, meta);
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.log(LogLevel.INFO, message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.log(LogLevel.WARN, message, meta);
  }

  error(message: string, error?: Error, meta?: Record<string, unknown>): void {
    const errorMeta = error ? {
      errorMessage: error.message,
      errorStack: error.stack,
      errorName: error.name,
      ...meta,
    } : meta;
    this.log(LogLevel.ERROR, message, errorMeta);
  }

  // Obter logs recentes (para diagnósticos/UI)
  getLogs(options?: { level?: LogLevel; since?: Date; limit?: number }): LogEntry[] {
    let filtered = this.logs;
    
    if (options?.level) {
      filtered = filtered.filter((entry) => entry.level === options.level);
    }
    
    if (options?.since) {
      filtered = filtered.filter((entry) => new Date(entry.timestamp) >= options.since!);
    }
    
    if (options?.limit) {
      filtered = filtered.slice(-options.limit);
    }
    
    return filtered;
  }

  // Exportar logs (para relatórios, debugging)
  exportLogs(): string {
    return this.logs.map((entry) => 
      `${entry.timestamp} [${entry.level}] ${entry.message}${entry.meta ? ` ${JSON.stringify(entry.meta)}` : ''}`
    ).join('\n');
  }

  // Limpar logs antigos
  clear(): void {
    this.logs = [];
  }

  dispose(): void {
    this.outputChannel.dispose();
  }
}