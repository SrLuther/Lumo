/**
 * Vitest setup file for unit/integration tests
 */

import { vi } from 'vitest';

// Mock vscode API
vi.mock('vscode', () => ({
  workspace: {
    getConfiguration: vi.fn(() => ({
      get: vi.fn(),
      update: vi.fn(),
      keys: vi.fn(() => []),
    })),
    workspaceFolders: [{ uri: { fsPath: '/mock/workspace' }, name: 'mock', index: 0 }],
    onDidChangeConfiguration: vi.fn(),
    fs: {
      readFile: vi.fn(),
      writeFile: vi.fn(),
      delete: vi.fn(),
      stat: vi.fn(),
    },
  },
  window: {
    createOutputChannel: vi.fn(() => ({
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      debug: vi.fn(),
      dispose: vi.fn(),
    })),
    showInformationMessage: vi.fn(),
    showWarningMessage: vi.fn(),
    showErrorMessage: vi.fn(),
    showQuickPick: vi.fn(),
    showInputBox: vi.fn(),
    createTreeView: vi.fn(),
    createWebviewView: vi.fn(),
    activeTextEditor: undefined,
    visibleTextEditors: [],
  },
  commands: {
    registerCommand: vi.fn(),
    executeCommand: vi.fn(),
  },
  extensions: {
    getExtension: vi.fn(),
  },
  languages: {
    registerHoverProvider: vi.fn(),
    registerCompletionItemProvider: vi.fn(),
  },
  SecretStorage: vi.fn(),
  Uri: {
    file: vi.fn((path: string) => ({ fsPath: path, scheme: 'file' })),
    parse: vi.fn(),
  },
  Position: vi.fn(),
  Range: vi.fn(),
  Location: vi.fn(),
  Diagnostic: vi.fn(),
  DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2, Hint: 3 },
  workspaceFs: vi.fn(),
}));

// Mock better-sqlite3
vi.mock('better-sqlite3', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      prepare: vi.fn().mockReturnValue({
        run: vi.fn(),
        get: vi.fn(),
        all: vi.fn(),
        iterate: vi.fn(),
      }),
      exec: vi.fn(),
      close: vi.fn(),
      pragma: vi.fn(),
    })),
  };
});

// Global test utilities
global.testUtils = {
  createMockContext: () => ({
    subscriptions: [],
    workspaceState: { get: vi.fn(), update: vi.fn() },
    globalState: { get: vi.fn(), update: vi.fn(), setKeysForSync: vi.fn() },
    secrets: { get: vi.fn(), store: vi.fn(), delete: vi.fn() },
    extensionUri: { fsPath: '/mock/extension' },
    extensionPath: '/mock/extension',
    environmentVariableCollection: {},
    asAbsolutePath: vi.fn((p: string) => `/mock/extension/${p}`),
    storageUri: { fsPath: '/mock/storage' },
    storagePath: '/mock/storage',
    globalStorageUri: { fsPath: '/mock/global-storage' },
    logUri: { fsPath: '/mock/logs' },
    extensionMode: 1,
  }),

  createMockWorkspaceFolder: (name = 'test') => ({
    uri: { fsPath: `/mock/workspace/${name}`, scheme: 'file' },
    name,
    index: 0,
  }),

  waitFor: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
};

// Type augmentation
declare global {
  namespace vi {
    interface Jest {
      testUtils: typeof global.testUtils;
    }
  }
  var testUtils: {
    createMockContext: () => any;
    createMockWorkspaceFolder: (name?: string) => any;
    waitFor: (ms: number) => Promise<void>;
  };
}