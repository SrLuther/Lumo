/**
 * Erros específicos do Guardian (Segurança/Auditoria)
 */

import { LumoError } from './LumoError.js';

export class GuardianError extends LumoError {
  public readonly operation?: string;
  public readonly riskLevel?: 'low' | 'medium' | 'high' | 'critical';

  constructor(
    message: string,
    code: string,
    options?: {
      operation?: string;
      riskLevel?: 'low' | 'medium' | 'high' | 'critical';
      details?: Record<string, unknown>;
      cause?: Error;
      sessionId?: string;
    }
  ) {
    super(message, code, {
      details: { operation: options?.operation, riskLevel: options?.riskLevel, ...options?.details },
      cause: options?.cause,
      sessionId: options?.sessionId,
    });
    this.name = 'GuardianError';
    this.operation = options?.operation;
    this.riskLevel = options?.riskLevel;
  }
}

export class PermissionDeniedError extends GuardianError {
  constructor(operation: string, requiredPermission: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Permission denied for operation: ${operation}. Required: ${requiredPermission}`, 'PERMISSION_DENIED', {
      operation,
      riskLevel: 'high',
      details: { requiredPermission, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'PermissionDeniedError';
  }
}

export class ApprovalRequiredError extends GuardianError {
  public readonly approvalId: string;

  constructor(approvalId: string, operation: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Approval required for operation: ${operation}`, 'APPROVAL_REQUIRED', {
      operation,
      riskLevel: 'high',
      details: { approvalId, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'ApprovalRequiredError';
    this.approvalId = approvalId;
  }
}

export class ApprovalDeniedError extends GuardianError {
  public readonly approvalId: string;

  constructor(approvalId: string, operation: string, reason: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Approval denied for operation: ${operation}. Reason: ${reason}`, 'APPROVAL_DENIED', {
      operation,
      riskLevel: 'high',
      details: { approvalId, reason, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'ApprovalDeniedError';
    this.approvalId = approvalId;
  }

export class ApprovalExpiredError extends GuardianError {
  public readonly approvalId: string;

  constructor(approvalId: string, operation: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Approval expired for operation: ${operation}`, 'APPROVAL_EXPIRED', {
      operation,
      riskLevel: 'medium',
      details: { approvalId, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'ApprovalExpiredError';
    this.approvalId = approvalId;
  }
}

export class PathTraversalError extends GuardianError {
  public readonly attemptedPath: string;
  public readonly allowedRoot: string;

  constructor(attemptedPath: string, allowedRoot: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Path traversal attempt blocked: ${attemptedPath}`, 'PATH_TRAVERSAL', {
      operation: 'file_access',
      riskLevel: 'critical',
      details: { attemptedPath, allowedRoot, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'PathTraversalError';
    this.attemptedPath = attemptedPath;
    this.allowedRoot = allowedRoot;
  }
}

export class CommandInjectionError extends GuardianError {
  public readonly command: string;
  public readonly detectedPattern: string;

  constructor(command: string, detectedPattern: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Command injection attempt blocked: ${detectedPattern}`, 'COMMAND_INJECTION', {
      operation: 'shell_exec',
      riskLevel: 'critical',
      details: { command, detectedPattern, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'CommandInjectionError';
    this.command = command;
    this.detectedPattern = detectedPattern;
  }

export class PromptInjectionError extends GuardianError {
  public readonly contentHash: string;
  public readonly detectedPattern: string;

  constructor(contentHash: string, detectedPattern: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Prompt injection attempt detected: ${detectedPattern}`, 'PROMPT_INJECTION', {
      operation: 'model_completion',
      riskLevel: 'critical',
      details: { contentHash, detectedPattern, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'PromptInjectionError';
    this.contentHash = contentHash;
    this.detectedPattern = detectedPattern;
  }
}

export class CredentialLeakageError extends GuardianError {
  public readonly credentialType: string;

  constructor(credentialType: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Credential leakage detected: ${credentialType}`, 'CREDENTIAL_LEAKAGE', {
      operation: 'model_completion',
      riskLevel: 'critical',
      details: { credentialType, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'CredentialLeakageError';
    this.credentialType = credentialType;
  }
}

export class ReviewRequiredError extends GuardianError {
  public readonly artifactHash: string;

  constructor(artifactHash: string, options?: { details?: Record<string, unknown>; sessionId?: string }) {
    super(`Independent review required for artifact: ${artifactHash}`, 'REVIEW_REQUIRED', {
      operation: 'review',
      riskLevel: 'high',
      details: { artifactHash, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'ReviewRequiredError';
    this.artifactHash = artifactHash;
  }
}

export class AuditIntegrityError extends GuardianError {
  public readonly recordId?: string;
  public readonly expectedHash: string;
  public readonly actualHash: string;

  constructor(message: string, expectedHash: string, actualHash: string, options?: { recordId?: string; details?: Record<string, unknown>; sessionId?: string }) {
    super(message, 'AUDIT_INTEGRITY_VIOLATION', {
      operation: 'audit_verification',
      riskLevel: 'critical',
      details: { recordId: options?.recordId, expectedHash, actualHash, ...options?.details },
      sessionId: options?.sessionId,
    });
    this.name = 'AuditIntegrityError';
    this.recordId = options?.recordId;
    this.expectedHash = expectedHash;
    this.actualHash = actualHash;
  }
}

export class ChangelogWriteError extends GuardianError {
  public readonly recordId?: string;

  constructor(message: string, options?: { recordId?: string; details?: Record<string, unknown>; cause?: Error; sessionId?: string }) {
    super(message, 'CHANGELOG_WRITE_FAILED', {
      operation: 'changelog_write',
      riskLevel: 'high',
      details: { recordId: options?.recordId, ...options?.details },
      cause: options?.cause,
      sessionId: options?.sessionId,
    });
    this.name = 'ChangelogWriteError';
    this.recordId = options?.recordId;
  }
}