#!/usr/bin/env tsx
/**
 * Script provisório de changelog para registrar alterações durante a fundação
 * Antes do ChangelogEngine estar implementado
 */

import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { v7 as uuidv7 } from 'uuid';
import { Command } from 'commander';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = join(__dirname, '..');
const CHANGELOG_DIR = join(PROJECT_ROOT, '.lumo', 'changelog');
const RECORDS_FILE = join(CHANGELOG_DIR, 'records.jsonl');
const MANIFEST_FILE = join(CHANGELOG_DIR, 'integrity.manifest.json');

interface ChangeRecord {
  id: string;
  taskId: string;
  subtaskId?: string;
  sessionId: string;
  startedAt: string;
  completedAt?: string;
  sourceVersion: string;
  targetVersion?: string;
  category: string;
  title: string;
  description: string;
  rationale: string;
  expectedOutcome: string;
  actualOutcome?: string;
  agentId: string;
  providerId: string;
  modelId: string;
  orchestratorId: string;
  origin: 'human' | 'automated' | 'unknown';
  filesCreated: Array<{ path: string; contentHash: string }>;
  filesModified: Array<{ path: string; contentHash: string }>;
  filesRemoved: Array<{ path: string; contentHash: string }>;
  filesRenamed: Array<{ oldPath: string; newPath: string; contentHash: string }>;
  affectedFeatures: string[];
  dependenciesAdded: string[];
  dependenciesUpdated: string[];
  dependenciesRemoved: string[];
  identifiedImpacts: string[];
  risks: string[];
  testsExecuted: string[];
  testSummary: string;
  reviewerAgentId?: string;
  reviewerModelId?: string;
  reviewResult?: string;
  approval: { type: 'human' | 'automated' | 'pending'; approver?: string; timestamp?: string };
  commitHash?: string;
  branch: string;
  reversalInfo: { possible: boolean; instructions?: string };
  state: 'intended' | 'in_progress' | 'completed' | 'failed' | 'rolled_back' | 'pending_review' | 'approved' | 'integrated';
  integrityHash: string;
  previousRecordHash?: string;
}

const program = new Command();

program
  .name('provisional-changelog')
  .description('Provisional changelog recorder for Lumo foundation')
  .version('0.0.1');

program
  .command('record')
  .description('Record a change intention or completion')
  .requiredOption('--task-id <id>', 'Task ID')
  .option('--subtask-id <id>', 'Subtask ID')
  .requiredOption('--title <title>', 'Change title')
  .requiredOption('--description <desc>', 'Change description')
  .requiredOption('--rationale <reason>', 'Reason for change')
  .requiredOption('--category <cat>', 'Change category (addition|improvement|fix|refactor|removal|security|docs|config|deps|test|perf|ui|arch|compat|reversal|history_correction)')
  .option('--agent-id <id>', 'Agent ID', 'human-developer')
  .option('--provider-id <id>', 'Provider ID', 'manual')
  .option('--model-id <id>', 'Model ID', 'manual')
  .option('--orchestrator-id <id>', 'Orchestrator ID', 'manual')
  .option('--origin <type>', 'Origin type', 'human')
  .option('--files-created <files>', 'Comma-separated list of created files')
  .option('--files-modified <files>', 'Comma-separated list of modified files')
  .option('--expected-outcome <outcome>', 'Expected outcome', 'Change implemented')
  .option('--actual-outcome <outcome>', 'Actual outcome')
  .option('--state <state>', 'Change state', 'intended')
  .option('--source-version <ver>', 'Source version', '0.0.0')
  .option('--target-version <ver>', 'Target version')
  .action(async (options) => {
    await recordChange(options);
  });

program
  .command('verify')
  .description('Verify integrity of changelog records')
  .action(async () => {
    await verifyIntegrity();
  });

program
  .command('generate')
  .description('Generate CHANGELOG.md from records')
  .option('--output <file>', 'Output file', 'CHANGELOG.md')
  .action(async (options) => {
    await generateChangelog(options.output);
  });

async function ensureChangelogDir(): Promise<void> {
  await fs.mkdir(CHANGELOG_DIR, { recursive: true });
}

async function loadRecords(): Promise<ChangeRecord[]> {
  await ensureChangelogDir();
  try {
    const content = await fs.readFile(RECORDS_FILE, 'utf-8');
    return content.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch {
    return [];
  }
}

async function saveRecords(records: ChangeRecord[]): Promise<void> {
  await ensureChangelogDir();
  const content = records.map(r => JSON.stringify(r)).join('\n') + '\n';
  await fs.writeFile(RECORDS_FILE, content, 'utf-8');
}

function computeHash(record: Omit<ChangeRecord, 'integrityHash' | 'previousRecordHash'>, previousHash?: string): string {
  const input = (previousHash || 'GENESIS') + JSON.stringify(record);
  return createHash('sha256').update(input).digest('hex');
}

function computeFileHash(filePath: string): string {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return createHash('sha256').update(content).digest('hex');
  } catch {
    return 'unknown';
  }
}

async function recordChange(options: any): Promise<void> {
  const records = await loadRecords();
  const previousHash = records.length > 0 ? records[records.length - 1].integrityHash : undefined;
  
  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  
  const record: Omit<ChangeRecord, 'integrityHash' | 'previousRecordHash'> = {
    id: uuidv7(),
    taskId: options.taskId,
    subtaskId: options.subtaskId,
    sessionId,
    startedAt: new Date().toISOString(),
    completedAt: options.state === 'completed' ? new Date().toISOString() : undefined,
    sourceVersion: options.sourceVersion,
    targetVersion: options.targetVersion,
    category: options.category,
    title: options.title,
    description: options.description,
    rationale: options.rationale,
    expectedOutcome: options.expectedOutcome,
    actualOutcome: options.actualOutcome,
    agentId: options.agentId,
    providerId: options.providerId,
    modelId: options.modelId,
    orchestratorId: options.orchestratorId,
    origin: options.origin as 'human' | 'automated' | 'unknown',
    filesCreated: (options.filesCreated || '').split(',').filter(Boolean).map((f: string) => ({
      path: f.trim(),
      contentHash: computeFileHash(join(PROJECT_ROOT, f.trim())),
    })),
    filesModified: (options.filesModified || '').split(',').filter(Boolean).map((f: string) => ({
      path: f.trim(),
      contentHash: computeFileHash(join(PROJECT_ROOT, f.trim())),
    })),
    filesRemoved: [],
    filesRenamed: [],
    affectedFeatures: [],
    dependenciesAdded: [],
    dependenciesUpdated: [],
    dependenciesRemoved: [],
    identifiedImpacts: [],
    risks: [],
    testsExecuted: [],
    testSummary: 'Pending',
    approval: { type: 'human', approver: 'developer', timestamp: new Date().toISOString() },
    commitHash: undefined,
    branch: 'main',
    reversalInfo: { possible: true, instructions: 'Manual revert via git' },
    state: options.state as ChangeRecord['state'],
  };

  const integrityHash = computeHash(record, previousHash);
  const fullRecord: ChangeRecord = {
    ...record,
    integrityHash,
    previousRecordHash: previousHash,
  };

  records.push(fullRecord);
  await saveRecords(records);

  console.log(`✅ Recorded change: ${fullRecord.id}`);
  console.log(`   Task: ${fullRecord.taskId}`);
  console.log(`   Title: ${fullRecord.title}`);
  console.log(`   State: ${fullRecord.state}`);
  console.log(`   Hash: ${fullRecord.integrityHash.substring(0, 16)}...`);
}

async function verifyIntegrity(): Promise<void> {
  const records = await loadRecords();
  
  if (records.length === 0) {
    console.log('📭 No records to verify');
    return;
  }

  let expectedHash = 'GENESIS';
  let allValid = true;

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const { integrityHash, previousRecordHash, ...recordData } = record;
    
    const calculatedHash = computeHash(recordData, expectedHash === 'GENESIS' ? undefined : expectedHash);
    
    if (calculatedHash !== integrityHash) {
      console.error(`❌ INTEGRITY VIOLATION at record ${i} (${record.id})`);
      console.error(`   Expected: ${calculatedHash}`);
      console.error(`   Actual:   ${integrityHash}`);
      allValid = false;
      break;
    }
    
    if (previousRecordHash !== expectedHash) {
      console.error(`❌ CHAIN BROKEN at record ${i} (${record.id})`);
      console.error(`   Expected previous: ${expectedHash}`);
      console.error(`   Actual previous:   ${previousRecordHash}`);
      allValid = false;
      break;
    }
    
    expectedHash = integrityHash;
  }

  if (allValid) {
    console.log(`✅ All ${records.length} records verified successfully`);
    console.log(`   Merkle root: ${expectedHash.substring(0, 32)}...`);
  } else {
    process.exit(1);
  }
}

async function generateChangelog(outputFile: string): Promise<void> {
  const records = await loadRecords();
  
  if (records.length === 0) {
    console.log('📭 No records to generate changelog from');
    return;
  }

  const completedRecords = records.filter(r => r.state === 'completed' || r.state === 'approved' || r.state === 'integrated');
  const byCategory = new Map<string, ChangeRecord[]>();
  
  for (const record of completedRecords) {
    const cat = record.category;
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat)!.push(record);
  }

  const categoryLabels: Record<string, string> = {
    addition: 'Adicionado',
    improvement: 'Melhorado',
    fix: 'Corrigido',
    refactor: 'Refatorado',
    removal: 'Removido',
    security: 'Segurança',
    documentation: 'Documentação',
    configuration: 'Configuração',
    dependencies: 'Dependências',
    test: 'Testes',
    performance: 'Performance',
    ui: 'Interface',
    architecture: 'Arquitetura',
    compatibility: 'Compatibilidade',
    reversal: 'Reversão',
    history_correction: 'Correção de Histórico',
  };

  let changelog = '# Changelog\n\n';
  changelog += `*Gerado automaticamente pelo Lumo Provisional Changelog - ${new Date().toISOString()}*\n\n`;

  for (const [category, catRecords] of byCategory) {
    const label = categoryLabels[category] || category;
    changelog += `## ${label}\n\n`;
    
    for (const record of catRecords) {
      changelog += `- **${record.title}** (${record.taskId}) — ${record.description} [@${record.agentId}]\n`;
    }
    changelog += '\n';
  }

  await fs.writeFile(join(PROJECT_ROOT, outputFile), changelog, 'utf-8');
  console.log(`✅ Generated ${outputFile} with ${completedRecords.length} records`);
}

program.parse();