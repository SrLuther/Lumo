/**
 * Erros específicos de Provedores de IA
 */

import { LumoError } from './LumoError.js';

export class ProviderError extends LumoError {
  public readonly providerId: string;
  public readonly modelId?: string;

  constructor(
    message: string,
    providerId: string,
    code: string,
    options?: {
      modelId?: string;
      details?: Record<string, unknown>;
      cause?: Error;
      sessionId?: string;
    }
  ) {
    super(message, code, {
      details: { providerId, modelId: options?.modelId, ...options?.details },
      cause: options?.cause,
      sessionId: options?.sessionId,
    });
    this.name = 'ProviderError';
    this.providerId = providerId;
    this.modelId = options?.modelId;
  }
}

export class ProviderAuthenticationError extends ProviderError {
  constructor(providerId: string, options?: { details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super('Authentication failed', providerId, 'AUTH_FAILED', options);
    this.name = 'ProviderAuthenticationError';
  }
}

export class ProviderConnectionError extends ProviderError {
  constructor(providerId: string, options?: { details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super('Connection failed', providerId, 'CONNECTION_FAILED', options);
    this.name = 'ProviderConnectionError';
  }
}

export class ProviderRateLimitError extends ProviderError {
  public readonly retryAfterMs?: number;

  constructor(providerId: string, options?: { retryAfterMs?: number; details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super('Rate limit exceeded', providerId, 'RATE_LIMIT', options);
    this.name = 'ProviderRateLimitError';
    this.retryAfterMs = options?.retryAfterMs;
  }
}

export class ProviderModelNotFoundError extends ProviderError {
  constructor(providerId: string, modelId: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Model not found: ${modelId}`, providerId, 'MODEL_NOT_FOUND', {
      modelId,
      ...options,
    });
    this.name = 'ProviderModelNotFoundError';
  }
}

export class ProviderModelUnavailableError extends ProviderError {
  constructor(providerId: string, modelId: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Model unavailable: ${modelId}`, providerId, 'MODEL_UNAVAILABLE', {
      modelId,
      ...options,
    });
    this.name = 'ProviderModelUnavailableError';
  }
}

export class ProviderInvalidRequestError extends ProviderError {
  constructor(providerId: string, reason: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Invalid request: ${reason}`, providerId, 'INVALID_REQUEST', options);
    this.name = 'ProviderInvalidRequestError';
  }
}

export class ProviderResponseError extends ProviderError {
  public readonly statusCode?: number;
  public readonly responseBody?: unknown;

  constructor(
    providerId: string,
    message: string,
    options?: {
      statusCode?: number;
      responseBody?: unknown;
      details?: Record<string, unknown>;
      cause?: Error;
      sessionId?: string;
    }
  ) {
    super(message, providerId, 'RESPONSE_ERROR', {
      details: { statusCode: options?.statusCode, responseBody: options?.responseBody, ...options?.details },
      cause: options?.cause,
      sessionId: options?.sessionId,
    });
    this.name = 'ProviderResponseError';
    this.statusCode = options?.statusCode;
    this.responseBody = options?.responseBody;
  }
}

export class ProviderStreamingError extends ProviderError {
  constructor(providerId: string, message: string, options?: { details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(`Streaming error: ${message}`, providerId, 'STREAMING_ERROR', options);
    this.name = 'ProviderStreamingError';
  }
}

export class ProviderToolCallError extends ProviderError {
  public readonly toolName?: string;
  public readonly toolCallId?: string;

  constructor(providerId: string, message: string, options?: { toolName?: string; toolCallId?: string; details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(`Tool call error: ${message}`, providerId, 'TOOL_CALL_ERROR', {
      details: { toolName: options?.toolName, toolCallId: options?.toolCallId, ...options?.details },
      cause: options?.cause,
      sessionId: options?.sessionId,
    });
    this.name = 'ProviderToolCallError';
    this.toolName = options?.toolName;
    this.toolCallId = options?.toolCallId;
  }
}