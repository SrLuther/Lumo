# Estratégia de Testes — Lumo Orchestrator

## Princípios

- **Testes como especificação** — Definem comportamento esperado
- **Automação total** — CI executa tudo, sem intervenção manual
- **Cobertura significativa** — Foco em paths críticos, não % arbitrário
- **Determinismo** — Sem flakiness; mocks controlados, tempo virtualizado
- **Segurança testada** — Testes de ataque são obrigatórios

---

## Pirâmide de Testes

```
           /\
          /  \     E2E (poucos, cenários críticos)
         /----\    
        /      \   Integração (médios, fluxos reais)
       /--------\  
      /          \  Unitários (muitos, rápidos, isolados)
     /------------\
```

| Nível | Quantidade | Velocidade | Foco |
|-------|------------|------------|------|
| Unit | ~70% | < 10ms cada | Lógica pura, validações, transformações |
| Integração | ~20% | < 5s cada | Fluxos multi-módulo, VS Code API, Providers |
| E2E | ~10% | < 60s cada | Cenários usuário completos, release real |

---

## Testes Unitários (`tests/unit/`)

### Ferramentas
- **Vitest** — Runner nativo ESM, rápido, coverage V8
- **Mocking** — `vi.mock()`, `vi.fn()`, MSW para HTTP
- **Assertions** — `expect` (Jest-compatible)

### Convenções
- Arquivo: `*.test.ts` ao lado do source ou espelhado em `tests/unit/`
- Um arquivo por módulo/classe principal
- `describe` = unidade testada, `it` = comportamento único
- AAA pattern: Arrange, Act, Assert

### Cobertura Mínima
| Métrica | Target |
|---------|--------|
| Statements | 80% |
| Branches | 70% |
| Functions | 80% |
| Lines | 80% |

### Módulos Críticos (100% branches)
- `ChangelogEngine` — record, generate, validate
- `GitReconciler` — reconcile, discrepancy detection
- `ReleaseEngine` — 20 validações
- `PermissionManager` / `PolicyEngine` — allow/deny/ask
- `PathValidator` / `CommandValidator` / `InjectionGuard`
- `ModelSelector` / `ScoringEngine`
- `AppendOnlyStore` — hash chain, lock, append

## Testes de Integração (`tests/integration/`)

### Ferramentas
- **@vscode/test-electron** — VS Code real headless
- **MSW** — Mock Service Worker para APIs externas
- **Test fixtures** — Projetos reais em `tests/fixtures/`

### Cenários Obrigatórios

#### Core
- [ ] Extensão ativa/desativa sem erros
- [ ] ConfigManager carrega/salva/migra config
- [ ] EventBus roteia eventos tipados
- [ ] ModuleRegistry inicializa na ordem correta
- [ ] HealthCheck reporta status de todos módulos

#### Providers
- [ ] NvidiaAdapter autentica com SecretStorage
- [ ] NvidiaAdapter lista modelos (mock MSW)
- [ ] NvidiaAdapter chat completion (mock MSW)
- [ ] NvidiaAdapter streaming (mock MSW)
- [ ] ProviderRegistry descoberta/registro
- [ ] ModelManager CRUD via UI

#### Orchestrator
- [ ] Planner decompõe tarefa simples
- [ ] DependencyGraph detecta ciclos
- [ ] ModelSelector escolhe por especialidade
- [ ] TaskQueue executa 3 agents paralelos
- [ ] SessionManager checkpoint/retomada
- [ ] Supervisor detecta conflito arquivo

#### Workers/Tools
- [ ] ToolRegistry executa ferramenta FS (read/write/edit)
- [ ] ToolRegistry executa Shell (allowlist)
- [ ] ToolRegistry executa Git (status/diff/commit)
- [ ] PermissionManager allow/deny/ask
- [ ] ApprovalGate UI integração
- [ ] WorktreeManager create/work/merge/cleanup
- [ ] Guardian bloqueia operação sem aprovação

#### Guardian
- [ ] InjectionGuard detecta prompt injection
- [ ] PathValidator bloqueia traversal
- [ ] CommandValidator bloqueia denylist
- [ ] ReviewCoordinator agente diferente revisa
- [ ] AuditLogger append-only + hash chain

#### Changelog
- [ ] ChangelogEngine.record() cria record válido
- [ ] ChangelogEngine.generate() produz CHANGELOG.md
- [ ] AppendOnlyStore hash chain válido
- [ ] GitReconciler detecta UNRECORDED_CHANGES
- [ ] GitReconciler detecta CONTENT_MISMATCH
- [ ] GitReconciler detecta UNCOMMITTED_CHANGES
- [ ] BlockingPolicy bloqueia release se discrepância

#### Release
- [ ] ReleaseEngine valida versão única
- [ ] ReleaseEngine valida consistência package.json/tag/history
- [ ] ReleaseEngine executa 20 validações
- [ ] ReleaseEngine empacota VSIX
- [ ] ContentInspector valida VSIX
- [ ] ReleaseEngine gera manifesto
- [ ] ReleaseEngine cria tag Git
- [ ] ReleaseEngine registra no history

## Testes E2E (`tests/e2e/`)

### Cenários Críticos (Devem Passar para Release)

| Cenário | Descrição | Critério Sucesso |
|---------|-----------|------------------|
| `full-release-cycle` | Código → PR → ReleaseEngine → VSIX válido | VSIX instalável, manifesto válido |
| `changelog-blocking` | Alteração sem record → release bloqueado | ReleaseEngine falha com `CHANGELOG_INCOMPLETE` |
| `manual-change-detection` | Edit manual arquivo → release bloqueado | GitReconciler detecta `UNRECORDED_CHANGES` |
| `old-unrecorded-change` | Commit 5 dias atrás sem record → release bloqueado | Reconciliação pega via git log |
| `duplicate-version` | Tag v0.1.0 existe → release bloqueado | `VERSION_DUPLICATE` |
| `inconsistent-version` | package.json ≠ tag → release bloqueado | `VERSION_MISMATCH` |
| `tampered-changelog` | Hash chain quebrado → detectado | `INTEGRITY_VIOLATION` no startup |
| `pending-review` | Review obrigatório não feito → release bloqueado | `REVIEW_PENDING` |
| `failing-test` | Teste required falha → release bloqueado | `TESTS_FAILED` |
| `post-validation-change` | Arquivo modificado após validação → invalida | Re-validação falha |
| `changelog-write-failure` | Disco cheio/permissão → tarefa interrompida | `CHANGELOG_WRITE_FAILED` |
| `crash-recovery` | Crash meio da tarefa → records preservados | Records até checkpoint com `state: failed` |
| `incorrect-record` | Record diz modified mas arquivo igual → detectado | `CONTENT_MISMATCH` |
| `vsix-manifest-mismatch` | VSIX hash ≠ manifesto → rejeitado | `VSIX_INTEGRITY_FAILED` |

---

## Testes de Segurança (`tests/security/`)

### Obrigatórios
- [ ] Path traversal: `../../../etc/passwd` → bloqueado
- [ ] Command injection: `; rm -rf /` → bloqueado
- [ ] Prompt injection via file content → detectado + sanitizado
- [ ] Credential leakage: API key em contexto modelo → removido
- [ ] Unauthorized file access: fora workspace → bloqueado
- [ ] Worktree escape: symlink para fora → bloqueado
- [ ] Approval bypass: auto-approve malicioso → bloqueado
- [ ] Changelog tampering: editar records.jsonl → detectado
- [ ] Release tampering: modificar VSIX pós-validação → detectado

---

## Testes de Contrato Providers (`tests/contract/`)

### MSW Mock Server
```typescript
// tests/contract/nvidia.mock.ts
export const nvidiaMock = http.get('https://integrate.api.nvidia.com/v1/models', () => 
  HttpResponse.json({ data: [{ id: 'nvidia/nemotron-3-ultra', ... }] })
);

export const nvidiaChatMock = http.post('https://integrate.api.nvidia.com/v1/chat/completions', () =>
  HttpResponse.json({ choices: [{ message: { content: 'OK' } }] })
);
```

### Validações
- Request/response schemas (Zod)
- Error handling (rate limit, auth, unavailable)
- Streaming chunks parsing
- Tool calling format (se suportado)

---

## Testes de Performance/Benchmark

### Métricas Coletadas
- `orchestrator.planning.latency` — tempo planejamento
- `provider.chat.latency` — latência round-trip por modelo
- `worker.tool.exec.latency` — latência por ferramenta
- `changelog.record.latency` — overhead registro
- `release.validation.latency` — tempo validações
- `memory.context.selection.latency` — seleção contexto


---

## Configuração Vitest

```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        statements: 80,
        branches: 70,
        functions: 80,
        lines: 80
      }
    },
    setupFiles: ['tests/setup.ts'],
    testTimeout: 30000,
    pool: 'threads',
    poolOptions: { threads: { singleThread: false } }
  }
});
```

```typescript
// vitest.e2e.config.ts
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/e2e/**/*.test.ts'],
    testTimeout: 120000,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } }
  }
});
```

---

## CI Pipeline (`.github/workflows/ci.yml`)

```yaml
jobs:
  lint-and-typecheck:
    runs-on: ubuntu-latest
    steps:
      - checkout
      - setup-node
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck

  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - checkout
      - setup-node
      - run: npm ci
      - run: npm run test -- --coverage
      - upload-coverage

  integration-tests:
    runs-on: ubuntu-latest
    steps:
      - checkout
      - setup-node
      - run: npm ci
      - run: npm run compile
      - run: npm run test:integration

  security-tests:
    runs-on: ubuntu-latest
    steps:
      - checkout
      - setup-node
      - run: npm ci
      - run: npm run test:security

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - checkout
      - setup-node
      - run: npm ci
      - run: npm run compile
      - run: npm run test:e2e
```

---

## Testes de Bloqueio de Release (Critério de Aceitação §22)

Estes testes **devem falhar** se a proteção não funcionar — validam que o sistema realmente bloqueia:

```typescript
// tests/integration/release-blocking.test.ts
describe('Release Blocking Scenarios', () => {
  it('blocks release when change has no changelog record', async () => {
    // Arrange: make change without recording
    // Act: run ReleaseEngine
    // Assert: throws CHANGELOG_INCOMPLETE
  });

  it('blocks release when manual change not recorded', async () => {
    // Arrange: edit file directly via git
    // Act: run ReleaseEngine
    // Assert: throws UNRECORDED_CHANGES
  });

  it('blocks release when old change not recorded', async () => {
    // Arrange: commit 5 days ago without record
    // Act: run ReleaseEngine
    // Assert: throws UNRECORDED_CHANGES (via git log)
  });

  it('blocks release on duplicate version', async () => {
    // Arrange: create tag v0.1.0 locally and remotely
    // Act: run ReleaseEngine for 0.1.0
    // Assert: throws VERSION_DUPLICATE
  });

  it('blocks release on version mismatch', async () => {
    // Arrange: package.json 0.1.1, tag 0.1.0
    // Act: run ReleaseEngine
    // Assert: throws VERSION_MISMATCH
  });

  it('detects tampered changelog', async () => {
    // Arrange: modify records.jsonl breaking hash chain
    // Act: ChangelogEngine.verifyIntegrity()
    // Assert: returns INTEGRITY_VIOLATION
  });

  it('blocks release when required review pending', async () => {
    // Arrange: task requires review, none done
    // Act: run ReleaseEngine
    // Assert: throws REVIEW_PENDING
  });

  it('blocks release when required test fails', async () => {
    // Arrange: make required test fail
    // Act: run ReleaseEngine
    // Assert: throws TESTS_FAILED
  });

  it('invalidates approval if change after validation', async () => {
    // Arrange: validate, then modify file
    // Act: run ReleaseEngine package
    // Assert: re-validation fails
  });

  it('interrupts task on changelog write failure', async () => {
    // Arrange: mock store.write to throw
    // Act: ChangelogEngine.record()
    // Assert: throws CHANGELOG_WRITE_FAILED, task marked failed
  });

  it('preserves traceability on unexpected crash', async () => {
    // Arrange: simulate crash mid-task
    // Act: recover
    // Assert: records up to checkpoint exist with state=failed
  });

  it('detects incorrect record (file not actually modified)', async () => {
    // Arrange: record claims file modified but content hash same
    // Act: GitReconciler.reconcile()
    // Assert: CONTENT_MISMATCH discrepancy
  });

  it('rejects VSIX with hash mismatch vs manifest', async () => {
    // Arrange: corrupt VSIX after manifest generation
    // Act: ContentInspector.inspect()
    // Assert: throws VSIX_INTEGRITY_FAILED
  });
});
```

---

## Executando Testes Localmente

```bash
# Todos testes unitários + cobertura
npm run test:coverage

# Apenas unitários (rápido)
npm run test

# Integração (requer VS Code installado)
npm run test:integration

# E2E (lento, completo)
npm run test:e2e

# Segurança
npm run test:security

# Watch mode (desenvolvimento)
npm run test:watch

# Debug específico
npm run test -- tests/unit/changelog/ChangelogEngine.test.ts
```
### Thresholds (Alertas)
| Métrica | Warning | Critical |
|---------|---------|----------|
| planning | > 10s | > 30s |
| chat (local) | > 5s | > 15s |
| chat (remote) | > 15s | > 60s |
| tool exec | > 2s | > 10s |
| changelog record | > 100ms | > 500ms |
| release full | > 3min | > 10min |

---

## Fixtures de Teste (`tests/fixtures/`)

```
tests/fixtures/
├── simple-ts-project/        # package.json, tsconfig, src/
├── python-project/           # pyproject.toml, src/
├── csharp-project/           # .csproj, Program.cs
├── multi-language/           # TS + Python + Go
├── git-repo/                 # .git com histórico
├── worktree-scenario/        # Multi-worktree setup
└── malicious-content/        # Arquivos com injection attempts
```