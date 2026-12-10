# Arquitetura do Lumo Orchestrator

## Visão Geral

O Lumo Orchestrator segue uma arquitetura modular baseada em princípios de:
- **Separação de responsabilidades** — cada módulo tem propósito único e bem definido
- **Inversão de dependência** — módulos dependem de abstrações, não implementações
- **Event-driven** — comunicação assíncrona via EventBus tipado
- **Defesa em profundidade** — múltiplas camadas de validação e segurança

## Diagrama de Módulos

```
┌─────────────────────────────────────────────────────────────────┐
│                        LUMO CORE                                │
│  Container DI • EventBus • ConfigManager • ModuleRegistry      │
└──────────────────────────┬──────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│  PROVIDERS    │  │ ORCHESTRATOR  │  │   WORKERS     │
│  - Registry   │  │  - Planner    │  │  - ToolRegistry│
│  - Adapters   │  │  - Selector   │  │  - Permissions │
│  - Models     │  │  - Queue      │  │  - Isolation   │
└───────┬───────┘  └───────┬───────┘  └───────┬───────┘
        │                  │                  │
        └──────────────────┼──────────────────┘
                           ▼
                  ┌───────────────┐
                  │   GUARDIAN    │
                  │  - Audit      │
                  │  - Approval   │
                  │  - Security   │
                  │  - Review     │
                  └───────┬───────┘
                          │
        ┌─────────────────┼─────────────────┐
        ▼                 ▼                 ▼
┌───────────────┐ ┌───────────────┐ ┌───────────────┐
│   MEMORY      │ │    STUDIO     │ │  CHANGELOG    │
│  - ProjectMem │ │  - Webview    │ │  - Engine     │
│  - Context    │ │  - Components │ │  - Reconcile  │
## Módulos Principais

### 1. Lumo Core (`src/core/`)

**Responsabilidade**: Bootstrap, injeção de dependência, gerenciamento de eventos, configuração, ciclo de vida dos módulos.

**Componentes**:
- `Activation.ts` — Entry point `activate()`/`deactivate()`
- `Container.ts` — DI container manual (factory functions)
- `EventBus.ts` — EventEmitter tipado com correlação de sessão
- `ConfigManager.ts` — Schema Zod, workspace + global, migração
- `ModuleRegistry.ts` — Registro, inicialização ordenada, health checks
- `Errors/` — Hierarquia de erros tipados (`LumoError`, `ProviderError`, `GuardianError`, `ChangelogError`)

### 2. Lumo Providers (`src/providers/`)

**Responsabilidade**: Camada de abstração para comunicação com provedores de IA.

**Interface Base** (`ProviderAdapter`):
```typescript
interface ProviderAdapter {
  readonly id: string;
  readonly name: string;
  readonly capabilities: ProviderCapabilities;
  authenticate(credentials: ProviderCredentials): Promise<void>;
  listModels(): Promise<ModelInfo[]>;
  chatCompletion(request: ChatRequest): Promise<ChatResponse>;
  streamCompletion(request: ChatRequest): AsyncIterable<ChatChunk>;
  testConnection(): Promise<ConnectionTestResult>;
}
```

**Implementações**:
- `NvidiaAdapter` — Integração inicial (https://integrate.api.nvidia.com/v1)
- `OpenAIAdapter` — Futuro
- `AnthropicAdapter` — Futuro
- `OllamaAdapter` — Modelos locais
- `CustomAdapter` — Provedores personalizados

**Gerenciamento**: `ProviderRegistry` para descoberta, `ModelManager` para CRUD de modelos, especialidades, prioridades.
│  - ADRs       │ │  - StateSync  │ │  - Generate   │
└───────────────┘ └───────────────┘ └───────┬───────┘
                                            │
                                            ▼
                                   ┌───────────────┐
                                   │   RELEASE     │
### 3. Lumo Orchestrator (`src/orchestrator/`)

**Responsabilidade**: Inteligência de coordenação — planejamento, decomposição, seleção, delegação, supervisão.

**Fluxo Principal**:
```
User Request
    │
    ▼
┌─────────────┐
│  Planner    │ ──► TaskPlan (DAG de subtarefas)
└─────────────┘
    │
    ▼
┌─────────────┐
│  Selector   │ ──► AgentAssignment[] (modelo por subtarefa)
└─────────────┘
    │
    ▼
┌─────────────┐
│   Queue     │ ──► WorkerPool (execução paralela, max 3)
└─────────────┘
    │
    ▼
┌─────────────┐
│  Supervisor │ ──► Progress, conflitos, checkpoints
└─────────────┘
    │
    ▼
┌─────────────┐
│ Consolidate │ ──► Resultado final + Changelog records
└─────────────┘
```

**Componentes**:
- `Planner` + `TaskDecomposer` — Prompt estruturado para decomposição
- `DependencyGraph` — DAG com detecção de ciclos
- `ModelSelector` + `ScoringEngine` — Scoring multi-critério (especialidades, caps, histórico, latência)
- `TaskQueue` + `AgentPool` — Fila priorizada, pool de sessões
- `SessionManager` — Checkpoints, pausa/retomada, substituição de agentes
### 4. Lumo Workers (`src/workers/`)

**Responsabilidade**: Execução operacional — ferramentas, permissões, isolamento.

**Tool Registry** — Ferramentas registradas com schema Zod, validação, permissões:

| Categoria | Ferramentas |
|-----------|-------------|
| FS | `ListDir`, `Glob`, `Grep`, `ReadFile`, `WriteFile`, `EditFile`, `DeleteFile` |
| Shell | `Shell`, `Compile`, `Test`, `Lint` |
| Git | `Status`, `Diff`, `Commit`, `WorktreeCreate`, `WorktreeMerge` |
| Analysis | `LintTool`, `TypeCheckTool`, `DepGraphTool` |
| Docs | `DocLookupTool` |

**Permissões** (`PermissionManager` + `PolicyEngine`):
- Níveis: `allow` | `deny` | `ask`
- Escopos: global, projeto, tarefa, agente, categoria
- Fila de aprovação (`ApprovalQueue`) integrada ao Studio

**Isolamento** (`WorktreeManager` + `SandboxExecutor`):
- Git Worktrees por tarefa/agente
- Validação de caminhos (`PathValidator`) — restringe a worktree ativa
- `ConflictResolver` — merge automático ou solicita resolução
- `Supervisor` + `ConflictDetector` — Monitoramento, detecção de conflitos de arquivo
                                   │  - Validators │
                                   │  - Packager   │
                                   │  - History    │
                                   └───────────────┘
```

### 5. Lumo Guardian (`src/guardian/`)

**Responsabilidade**: Segurança, fiscalização, aprovação, revisão independente.

**Camadas**:
1. **Audit** (`AuditLogger`) — Append-only, hash encadeado, integridade verificável
2. **Approval** (`ApprovalGate`) — Gateway para operações críticas, UI no Studio
3. **Security** — `CredentialGuard`, `PathValidator`, `CommandValidator`, `InjectionGuard`
4. **Review** (`ReviewCoordinator`) — Agente revisor independente (modelo diferente do implementador)

**Políticas de Bloqueio** (configuráveis, padrão estrito):
- Alteração sem registro → bloqueia
- Operação destrutiva sem aprovação → bloqueia
- Comando não permitido → bloqueia
- Conteúdo suspeito (injection) → bloqueia + alerta

### 6. Lumo Memory (`src/memory/`)

**Responsabilidade**: Persistência de conhecimento por projeto.

**Estrutura**:
```
.lumo/memory/
├── project.json          # Metadados do projeto
├── context/              # Contexto selecionado (cache)
├── adrs/                 # Architecture Decision Records
├── decisions/            # Decisões técnicas
├── preferences/          # Preferências do usuário
├── test-results/         # Resultados de testes
└── embeddings/           # Índice vetorial (opcional)
```

**Componentes**:
- `ProjectMemory` — Isolamento por workspace
- `ContextSelector` + `RelevanceScorer` — Seleção inteligente (TF-IDF → embeddings)

### 7. Lumo Studio (`src/studio/`)

**Responsabilidade**: Interface gráfica Webview (React + Vite).

**Áreas**:
- `Chat` — Interface principal de conversação
- `AgentPanel` — Status, logs, métricas por agente
- `TaskManager` — Árvore de tarefas, dependências, progresso
- `ModelManager` / `ProviderManager` — Configuração de modelos
- `SettingsPanel` — Autonomia, permissões, temas
- `ApprovalsPanel` — Fila de aprovações pendentes
- `HistoryPanel` + `DiffViewer` — Histórico visual com diff (Monaco)
- `DiagnosticsPanel` — Health checks, logs, métricas
- `MemoryViewer` — Memória do projeto, ADRs
- `VersionHistoryPanel` + `ChangelogViewer` + `AuditViewer` — Auditoria visual

**Arquitetura Webview**:
- `WebviewManager` — Ciclo de vida, CSP, messaging
- `MessageRouter` — Roteamento tipado Extension ↔ Webview

### 8. Lumo Changelog (`src/changelog/`) — CRÍTICO

**Responsabilidade**: Registro obrigatório, automatizado, verificável de alterações.

**ChangeRecord** (campos obrigatórios §16.3):
```typescript
interface ChangeRecord {
  id: string;                    // UUID v7
  taskId: string;
  sessionId: string;
  startedAt: string;
  completedAt?: string;
  sourceVersion: string;
  targetVersion?: string;
  category: ChangeCategory;
  title: string;
  description: string;
  rationale: string;
  agentId: string;
  providerId: string;
  modelId: string;
  orchestratorId: string;
  origin: 'human' | 'automated' | 'unknown';
  filesCreated: FileChange[];
  filesModified: FileChange[];
  filesRemoved: FileChange[];
  filesRenamed: FileRename[];
  // ... revisão, aprovação, Git, reversão, estado, integridade
}
```

**Armazenamento**: `.lumo/changelog/records.jsonl` (JSON Lines) + hash encadeado

**Integridade**:

### 9. Lumo Release (`src/release/`)

**Responsabilidade**: Validação completa e geração controlada de VSIX.

**20 Validações Obrigatórias** (§18.1):
1. Versão nova válida
2. Sem reutilização de versões
3. Consistência package.json ↔ manifest
4. Changelog correspondente
5. Integridade registros auditoria
6. Correspondência alterações reais ↔ registros
7. Sem alterações não documentadas
8. Sem tarefas incompletas
9. Sem conflitos não resolvidos
10. Sem revisões pendentes
11. Aprovações necessárias
12. Compilação bem-sucedida
13. Testes obrigatórios aprovados
14. Verificação segurança
15. Sem credenciais no conteúdo
16. Integridade repositório
17. Identificação commit origem
18. Correspondência conteúdo validado ↔ empacotado
19. Sem modificações pós-validação
20. Manifesto distribuição disponível

**Fluxo Release**:
```
lumo release
    │
    ▼
┌──────────────────┐
│ Validate Version │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Reconcile Git    │
└────────┬─────────┘

## Comunicação Entre Módulos

### EventBus (Tipado)
```typescript
interface LumoEvent<T> {
  type: string;
  payload: T;
  timestamp: number;
  sessionId: string;
  correlationId?: string;
}

// Exemplos de eventos
type TaskCreatedEvent = LumoEvent<{ taskId: string; plan: TaskPlan }>;
type ToolExecutedEvent = LumoEvent<{ toolId: string; result: ToolResult }>;
type ApprovalRequestedEvent = LumoEvent<ApprovalRequest>;
type ChangelogRecordedEvent = LumoEvent<ChangeRecord>;
```

### Injeção de Dependência
Container manual com factories — sem reflection, tipos seguros:
```typescript
interface Container {
  get<T>(token: Token<T>): T;
  register<T>(token: Token<T>, factory: () => T): void;
  registerSingleton<T>(token: Token<T>, factory: () => T): void;
}
```
         │

## Segurança por Design

1. **Credenciais** — Apenas `SecretStorage` do VS Code, nunca em disco/config
2. **Caminhos** — `PathValidator` restringe a workspace/worktree ativa
3. **Comandos** — `CommandValidator` allowlist + args sanitization
4. **Injeção** — `InjectionGuard` sanitiza conteúdo antes de enviar a modelos
5. **Isolamento** — Worktrees + validação de paths impedem vazamento
6. **Auditoria** — Todas operações críticas logadas com hash de integridade

## Extensibilidade

| Ponto de Extensão | Mecanismo |
|-------------------|-----------|
| Novos Provedores | Implementar `ProviderAdapter`, registrar no `ProviderRegistry` |
| Novas Ferramentas | Estender `Tool`, registrar no `ToolRegistry` |
| Novas Categorias Changelog | Adicionar ao enum `ChangeCategory`, atualizar validadores |
| Novos Validadores Release | Implementar `ReleaseValidator`, registrar no `ReleaseEngine` |
| Novos Níveis Autonomia | Estender `AutonomyLevel`, atualizar `PolicyEngine` |
| Novos Componentes UI | Adicionar em `src/studio/ui/`, registrar no `WebviewManager` |

## Decisões Arquiteturais (ADRs)

Consulte `docs/adr/` para decisões documentadas:
- ADR 0001: Fundação e Decisões Arquiteturais
- ADR 0002: Abstração de Provedores
- ADR 0003: Changelog Append-Only com Hash Encadeado
- ADR 0004: Git Worktrees para Isolamento
- ADR 0005: Webview React + Vite
         ▼
┌──────────────────┐
│ Run Tests        │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Compile + Pack   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Inspect VSIX     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Generate Manifest│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Git Tag + Push   │
└──────────────────┘
```
```
record[0].hash = SHA256("GENESIS" + JSON.stringify(record[0]))
record[n].hash = SHA256(record[n-1].hash + JSON.stringify(record[n]))
```

**Reconciliação Git** (`GitReconciler`):
- Compara commits ↔ records ↔ diff real ↔ working tree
- Detecta: alterações não registradas, órfãs, content mismatch, não commitadas
- Bloqueia release se discrepâncias `blocking`
- `StateSync` — Sincronização de estado (Redux-like ou signals)
- `TokenBudgetManager` — Truncamento inteligente para janela de contexto
- `AdrManager` — ADRs versionados com template
- `VectorIndex` — Transformers.js (ONNX) para embeddings locais