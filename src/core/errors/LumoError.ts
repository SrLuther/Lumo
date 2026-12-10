/**
 * Hierarquia base de erros do Lumo
 */

export class LumoError extends Error {
  public readonly code: string;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;
  public readonly sessionId?: string;

  constructor(
    message: string,
    code: string,
    options?: {
      details?: Record<string, unknown>;
      cause?: Error;
      sessionId?: string;
    }
  ) {
    super(message, { cause: options?.cause });
    this.name = 'LumoError';
    this.code = code;
    this.details = options?.details;
    this.timestamp = new Date();
    this.sessionId = options?.sessionId;

    // Manter stack trace correto
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, LumoError);
    }
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      details: this.details,
      timestamp: this.timestamp.toISOString(),
      sessionId: this.sessionId,
      stack: this.stack,
    };
  }
}

export class ConfigurationError extends LumoError {
  constructor(message: string, options?: { details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(message, 'CONFIGURATION_ERROR', options);
    this.name = 'ConfigurationError';
  }
}

export class ValidationError extends LumoError {
  public readonly field?: string;
  public readonly value?: unknown;

  constructor(message: string, options?: { field?: string; value?: unknown; details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(message, 'VALIDATION_ERROR', options);
    this.name = 'ValidationError';
    this.field = options?.field;
    this.value = options?.value;
  }
}

export class NotFoundError extends LumoError {
  constructor(resource: string, identifier: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`${resource} not found: ${identifier}`, 'NOT_FOUND', {
      details: { resource, identifier, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends LumoError {
  constructor(message: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(message, 'UNAUTHORIZED', options);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends LumoError {
  constructor(message: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(message, 'FORBIDDEN', options);
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends LumoError {
  constructor(message: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(message, 'CONFLICT', options);
    this.name = 'ConflictError';
  }
}

export class InternalError extends LumoError {
  constructor(message: string, options?: { details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(message, 'INTERNAL_ERROR', options);
    this.name = 'InternalError';
  }
}

export class TimeoutError extends LumoError {
  constructor(operation: string, timeoutMs: number, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Operation timed out: ${operation} (${timeoutMs}ms)`, 'TIMEOUT', {
      details: { operation, timeoutMs, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'TimeoutError';
  }
}

export class RateLimitError extends LumoError {
  public readonly retryAfterMs?: number;

  constructor(message: string, options?: { retryAfterMs?: number; details?: Record<string, unknown>; sessionId?: string }) {
    super(message, 'RATE_LIMIT', options);
    this.name = 'RateLimitError';
    this.retryAfterMs = options?.retryAfterMs;
  }
}

// Utilitário para verificar tipos de erro
export function isLumoError(error: unknown): error is LumoError {
  return error instanceof LumoError;
}

export function getErrorCode(error: unknown): string | undefined {
  if (isLumoError(error)) {
    return error.code;
  }
  if (error instanceof Error) {
    return 'UNKNOWN_ERROR';
  }
  return 'NON_ERROR_THROWN';
}