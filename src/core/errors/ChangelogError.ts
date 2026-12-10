/**
 * Erros específicos do Changelog
 */

import { LumoError } from './LumoError.js';

export class ChangelogError extends LumoError {
  public readonly recordId?: string;
  public readonly operation: 'read' | 'write' | 'validate' | 'reconcile' | 'generate';

  constructor(
    message: string,
    operation: ChangelogError['operation'],
    code: string,
    options?: {
      recordId?: string;
      details?: Record<string, unknown>;
      cause?: Error;
      sessionId?: string;
    }
  ) {
    super(message, code, {
      details: { operation, recordId: options?.recordId, ...options?.details },
      cause: options?.cause,
      sessionId: options?.sessionId,
    });
    this.name = 'ChangelogError';
    this.operation = operation;
    this.recordId = options?.recordId;
  }
}

export class ChangelogRecordNotFoundError extends ChangelogError {
  constructor(recordId: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Changelog record not found: ${recordId}`, 'read', 'RECORD_NOT_FOUND', {
      recordId,
      ...options,
    });
    this.name = 'ChangelogRecordNotFoundError';
  }
}

export class ChangelogValidationError extends ChangelogError {
  public readonly validationErrors: string[];

  constructor(message: string, validationErrors: string[], options?: { recordId?: string; details?: Record<string, unknown>; sessionId?: string }) {
    super(message, 'validate', 'VALIDATION_FAILED', {
      recordId: options?.recordId,
      details: { validationErrors, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'ChangelogValidationError';
    this.validationErrors = validationErrors;
  }
}

export class ChangelogIntegrityError extends ChangelogError {
  public readonly expectedHash: string;
  public readonly actualHash: string;
  public readonly recordIndex: number;

  constructor(expectedHash: string, actualHash: string, recordIndex: number, options?: { recordId?: string; details?: Record<string, unknown>; sessionId?: string }) {
    super(
      `Changelog integrity violation at record index ${recordIndex}: expected ${expectedHash}, got ${actualHash}`,
      'validate',
      'INTEGRITY_VIOLATION',
      {
        recordId: options?.recordId,
        details: { expectedHash, actualHash, recordIndex, ...options?.details },
        sessionId: options?.sessionId,
      }
    );
    this.name = 'ChangelogIntegrityError';
    this.expectedHash = expectedHash;
    this.actualHash = actualHash;
    this.recordIndex = recordIndex;
  }
}

export class ChangelogWriteError extends ChangelogError {
  constructor(message: string, options?: { recordId?: string; details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(message, 'write', 'WRITE_FAILED', options);
    this.name = 'ChangelogWriteError';
  }
}

export class ChangelogReconciliationError extends ChangelogError {
  public readonly discrepancies: Array<{ type: string; severity: 'blocking' | 'warning'; details: Record<string, unknown> }>;

  constructor(
    message: string,
    discrepancies: ChangelogReconciliationError['discrepancies'],
    options?: { details?: Record<string, unknown>; sessionId?: string }
  ) {
    super(message, 'reconcile', 'RECONCILIATION_FAILED', {
      details: { discrepancies, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'ChangelogReconciliationError';
    this.discrepancies = discrepancies;
  }
}

export class ChangelogGenerationError extends ChangelogError {
  constructor(message: string, options?: { details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(message, 'generate', 'GENERATION_FAILED', options);
    this.name = 'ChangelogGenerationError';
  }
}

export class ChangelogLockError extends ChangelogError {
  constructor(message: string, options?: { details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(message, 'write', 'LOCK_FAILED', options);
    this.name = 'ChangelogLockError';
  }
}