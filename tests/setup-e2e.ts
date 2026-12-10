/**
 * Vitest setup file for E2E tests
 * Usa @vscode/test-electron para VS Code real
 */

import * as vscode from 'vscode';
import { resolve } from 'path';

// Configurar caminhos para testes E2E
process.env.VSCODE_TEST_WORKSPACE = resolve(__dirname, '../fixtures/simple-ts-project');
process.env.VSCODE_TEST_EXTENSION_PATH = resolve(__dirname, '../../out');

// Exportar utilitários E2E
export const e2eUtils = {
  async waitForExtensionActivation(extensionId: string, timeout = 30000): Promise<void> {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const extension = vscode.extensions.getExtension(extensionId);
      if (extension?.isActive) return;
      await new Promise(r => setTimeout(r, 100));
    }
    throw new Error(`Extension ${extensionId} not activated within ${timeout}ms`);
  },

  async executeCommand(command: string, ...args: any[]): Promise<any> {
    return vscode.commands.executeCommand(command, ...args);
  },

  async openFile(uri: vscode.Uri): Promise<vscode.TextEditor | undefined> {
    const doc = await vscode.workspace.openTextDocument(uri);
    return vscode.window.showTextDocument(doc);
  },

  getWorkspaceRoot(): string {
    return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '';
  },
};