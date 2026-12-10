# Auditoria do Lumo Orchestrator

## Visão Geral

A auditoria é um pilar fundamental do Lumo. Não é opcional, não é delegável a prompts — é **implementada em código determinístico** e executada automaticamente em múltiplos momentos.

---

## Tipos de Auditoria

| Tipo | Frequência | Executor | Bloqueia Release |
|------|------------|----------|------------------|
| **Changelog Integrity** | Startup + CI + Release | `IntegrityVerifier` | Sim |
| **Git ↔ Changelog Reconciliation** | Pre-release + CI noturno | `GitReconciler` | Sim (se blocking) |
| **Security Scan** | Pre-release + CI | `SecurityValidator` | Sim |
| **Release Process** | Release | `ReleaseEngine` (20 validações) | Sim |
| **VSIX Content** | Pós-empacotamento | `ContentInspector` | Sim |
| **Dependency Audit** | CI semanal + Release | `npm audit` / `osv-scanner` | Avisa |
| **Runtime Behavior** | Contínuo | `AuditLogger` + `Guardian` | N/A (alerta) |

---

## Auditoria de Integridade do Changelog

### Hash Chain Verification
```
record[0].integrityHash = SHA256("GENESIS" + JSON.stringify(record[0]))
record[n].integrityHash = SHA256(record[n-1].integrityHash + JSON.stringify(record[n]))
```

### Verificação no Startup
```typescript
// Em ChangelogEngine.initialize()
async function verifyIntegrity(): Promise<IntegrityReport> {
  const records = await store.loadAll();
  let expectedHash = "GENESIS";
  
  for (const record of records) {
    const calculated = sha256(expectedHash + JSON.stringify(record));
    if (calculated !== record.integrityHash) {
      return { valid: false, brokenAt: record.id, expected: calculated, actual: record.integrityHash };
    }
    expectedHash = record.integrityHash;
  }
  return { valid: true, recordCount: records.length, merkleRoot: expectedHash };
}
```

### Manifesto de Integridade por Versão
```json
{
  "version": "0.1.0",
  "generatedAt": "2026-10-12T10:00:00Z",
  "commitHash": "abc123...",
  "recordCount": 47,
  "firstRecordId": "uuid-1",
  "lastRecordId": "uuid-47",
  "merkleRoot": "sha256:...",
  "recordsHash": "sha256:...",
  "validator": "lumo-changelog@v0.1.0"
}
```

## Reconciliação Git ↔ Changelog (`GitReconciler`)

### Algoritmo
```typescript
async function reconcile(sinceVersion?: string): Promise<ReconciliationReport> {
  // 1. Commits desde última versão (tag)
  const commits = await git.log({ since: sinceVersion ?? lastVersionTag });
  
  // 2. Diff real por commit
  const realChanges = await Promise.all(commits.map(c => git.showDiff(c.hash)));
  
  // 3. Records no mesmo período
  const loggedRecords = await changelogStore.query({ sinceVersion, untilVersion: 'HEAD' });
  
  // 4. Mapear commitHash → records
  const byCommit = groupBy(loggedRecords, r => r.commitHash);
  
  // 5. Detectar discrepâncias
  const discrepancies: Discrepancy[] = [];
  
  // 5a. Commits sem records
  for (const commit of commits) {
    const records = byCommit.get(commit.hash) || [];
    const commitFiles = new Set(commit.files.map(f => f.path));
    const recordedFiles = new Set(records.flatMap(r => 
      [...r.filesCreated, ...r.filesModified, ...r.filesRemoved].map(f => f.path)
    ));
    const unrecorded = [...commitFiles].filter(f => !recordedFiles.has(f));
    if (unrecorded.length > 0) {
      discrepancies.push({ type: 'UNRECORDED_CHANGES', commit: commit.hash, files: unrecorded, severity: 'blocking' });
    }
  }
  
  // 5b. Records órfãos (sem commit)
  for (const record of loggedRecords) {
    if (record.state !== 'integrated' && record.state !== 'approved') continue;
    if (record.commitHash && !(await git.commitExists(record.commitHash))) {
      discrepancies.push({ type: 'ORPHAN_RECORD', recordId: record.id, severity: 'warning' });
    }
  }
  
  // 5c. Working tree não commitado
  const status = await git.status();
  if (status.modified.length || status.created.length || status.deleted.length) {
    discrepancies.push({ type: 'UNCOMMITTED_CHANGES', files: [...status.modified, ...status.created, ...status.deleted], severity: 'blocking' });
  }
  
  // 5d. Content mismatch (hash do arquivo)
  for (const record of loggedRecords) {
    for (const fc of [...record.filesModified, ...record.filesCreated]) {
      const currentHash = await fileHash(fc.path);
      if (currentHash !== fc.contentHash) {
        discrepancies.push({ type: 'CONTENT_MISMATCH', recordId: record.id, file: fc.path, severity: 'blocking' });
      }
    }
  }
  
  return { discrepancies, commitsAnalyzed: commits.length, recordsAnalyzed: loggedRecords.length };
}
```

### Severidades
| Tipo | Severidade | Bloqueia Release |
|------|------------|------------------|
| `UNRECORDED_CHANGES` | blocking | **SIM** |
| `UNCOMMITTED_CHANGES` | blocking | **SIM** |

## Auditoria de Segurança

### Credential Scan
- Patterns: AWS keys, GitHub tokens, NVIDIA API keys, generic API keys, passwords, private keys
- Ferramentas: `truffleHog`, `gitleaks`, custom regex para `nvidia-api-key`
- Escopo: Todo código fonte, config, docs, VSIX content

### SecretStorage Audit
- Log de todo acesso (read/write/delete) no `AuditLogger`
- Verificação: chaves não aparecem em logs, changelog, VSIX, relatórios

### Dependency Audit
- `npm audit` (moderate+)
- `osv-scanner` para CVEs conhecidos
- Política: `critical` = bloqueia release, `high` = avisa + exige justificativa

---

## Auditoria do Processo de Release

Executada pelo `ReleaseEngine` — 20 validações determinísticas (ver [RELEASE.md](release.md)).

### Princípio: Código, não Prompts
- Validações implementadas em TypeScript, não instruções a modelos
- Testáveis unitariamente
- Falha = exceção clara, não "modelo esqueceu"

---

## Auditoria de VSIX

`ContentInspector` verifica VSIX gerado:
1. Estrutura de arquivos vs `package.json` `files`
2. `package.json` version = versão esperada
3. `CHANGELOG.md` incluído e válido
4. Ausência de: `.env*`, `*.key`, `*.pem`, `secrets.*`, `node_modules/`, `.git/`
5. Tamanho < 50MB (limite Marketplace)
6. SHA256 calculado e registrado no manifesto

---

## Auditoria Noturna (CI Agendado)

GitHub Actions `audit.yml` — executa diariamente 02:00 UTC:
```yaml
jobs:
  nightly-audit:
    runs-on: ubuntu-latest
    steps:
      - checkout
      - setup-node
      - run: npm ci
      - run: npm run test:security
      - run: npm run audit:changelog-integrity
      - run: npm run audit:git-reconciliation
      - run: npm run audit:dependency-scan
      - run: npm run audit:manifest-verification
```

Falhas → Issue automática + alerta.

---

## Relatório de Auditoria

Formato padrão:
```typescript
interface AuditReport {
  id: string;                    // UUID v7
  type: AuditType;
  executedAt: string;            // ISO 8601
  executedBy: AgentIdentity;     // auditor agent
  scope: AuditScope;             // what was audited
  findings: AuditFinding[];      // cada finding
  verdict: 'pass' | 'fail' | 'warning';
  evidence: Evidence[];          // logs, hashes, diffs
  signature: string;             // hash do relatório + chave auditor
}
```

### Finding Severities
- `critical` — Bloqueia release, requer correção imediata
- `high` — Bloqueia release se não justificado
- `medium` — Avisa, requer plano de ação
- `low` — Informativo
- `info` — Apenas registro

---

## Rastreabilidade de Auditoria

Toda auditoria gera record no changelog (category: `audit`) + entry no `AuditLogger`:
- Quem auditou (agent/human)
- O que foi auditado
- Resultado (pass/fail/warning)
- Evidências (hashes, diffs, logs)
- Assinatura digital (futuro: cosign)

---

## Responsabilidades

| Papel | Responsabilidade |
|-------|------------------|
| `changelog-auditor` | Integridade hash chain, completude records |
| `release-auditor` | Validações ReleaseEngine, manifesto, VSIX |
| `security-auditor` | Credential scan, dependency audit, injection attempts |
| `git-auditor` | Reconciliação Git ↔ Changelog, commit hygiene |
| `human-owner` | Aprovação final de release, decisões de risco |
| `CONTENT_MISMATCH` | blocking | **SIM** |
| `ORPHAN_RECORD` | warning | Não |
| `MISSING_REVIEW` | blocking | **SIM** |