/**
 * EventBus tipado para comunicação assíncrona entre módulos
 */

import { EventEmitter } from 'eventemitter3';
import { LumoEvent } from './types.js';

type EventHandler<T> = (event: LumoEvent<T>) => void | Promise<void>;

export class EventBus {
  private emitter = new EventEmitter<string, LumoEvent<unknown>[]>();
  private handlers = new Map<string, Set<EventHandler<unknown>>>();

  emit<T>(event: LumoEvent<T>): void {
    this.emitter.emit(event.type, [event]);
  }

  on<T>(type: string, handler: EventHandler<T>): () => void {
    const handlers = this.handlers.get(type) || new Set();
    handlers.add(handler as EventHandler<unknown>);
    this.handlers.set(type, handlers);

    // Retornar função de cleanup
    return () => this.off(type, handler);
  }

  off<T>(type: string, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(type);
    if (handlers) {
      handlers.delete(handler as EventHandler<unknown>);
      if (handlers.size === 0) {
        this.handlers.delete(type);
      }
    }
  }

  async waitFor<T>(type: string, timeout = 5000): Promise<LumoEvent<T>> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${type}`)), timeout);
      
      const cleanup = this.on<T>(type, (event) => {
        clearTimeout(timer);
        cleanup();
        resolve(event);
      });
    });
  }

  getEventNames(): string[] {
    return this.emitter.eventNames();
  }

  listenerCount(type: string): number {
    return this.emitter.listenerCount(type);
  }
}

// Singleton global para uso conveniente
export const globalEventBus = new EventBus();