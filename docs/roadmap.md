# Roadmap do Lumo Orchestrator

## Visão Geral

Este roadmap define as etapas de implementação sequenciais, com critérios de saída claros para cada fase. A ordem pode ser ajustada mediante justificativa técnica e aprovação, **exceto**: Changelog, Auditoria e Versionamento (Etapa 1) **devem** estar estabelecidos antes da primeira versão oficial.

---

## Etapa 0 — Fundação e Governança (Semanas 1-2)

**Objetivo**: Estabelecer base do repositório, documentação, tooling, CI e procedimentos de governança.

### Entregáveis

| Item | Descrição | Critério de Aceitação |
|------|-----------|----------------------|
| Repositório Git | `git init`, branch `main`, `.gitignore` | Repo inicializado, commit inicial |
| Package.json | Metadados, scripts, dependências dev/prod | `npm install` funciona |
| TypeScript Config | `tsconfig.json` (extension) + `tsconfig.webview.json` | `npm run compile` sem erros |
| Lint/Format | ESLint + Prettier configurados | `npm run lint` e `npm run format` passam |
| Testes | Vitest + @vscode/test-electron configurados | `npm test` passa (suite vazia) |
| CI/CD | GitHub Actions: `ci.yml` (lint, typecheck, test) | Pipeline verde no push |
| Documentação Base | 12 arquivos obrigatórios (§21) | Todos em `docs/` |
| ADR 0001 | Fundação e decisões arquiteturais | `docs/adr/0001-foundation.md` |
| Changelog Provisório | Script `provisional-changelog.ts` registra fundação | Registros criados para Etapa 0 |
| Git Hooks | `install-git-hooks.ts` instala pre-commit | `pre-commit` roda lint+test |
| Push Inicial | Push para `https://github.com/SrLuther/Lumo.git` | Repo remoto sincronizado |

### Critério de Saída da Etapa 0
✅ Repo pronto, CI verde, docs base, changelog provisório funcional, hooks ativos.

## Etapa 1 — Changelog, Auditoria e Release (Semanas 3-5)

**Objetivo**: Implementar o núcleo de rastreabilidade, integridade e geração controlada de versões. **Bloqueador para versão oficial.**

### Entregáveis

| Componente | Arquivos Principais | Funcionalidade |
|------------|---------------------|----------------|
| `ChangeRecord` + Validação | `src/changelog/records/` | Schema Zod, builder, validador |
| `AppendOnlyStore` | `src/changelog/storage/` | JSONL + hash encadeado + lock |
| `ChangelogEngine` | `src/changelog/ChangelogEngine.ts` | `record()`, `generate()`, `query()` |
| `GitReconciler` | `src/changelog/reconciliation/` | Diff real ↔ records ↔ commits |
| `BlockingPolicy` | `src/changelog/policies/` | Regras §16.10 (blocking/warning) |
| `ReleaseEngine` | `src/release/ReleaseEngine.ts` | 20 validações §18.1 |
| `VsixPackager` + `ContentInspector` | `src/release/packager/` | Wrapper vsce + inspeção VSIX |
| `VersionHistoryStore` + `RevocationManager` | `src/release/history/` | Histórico versões + revogação |
| Testes Bloqueio | `tests/integration/release-blocking.test.ts` | 13 cenários §22 |
| Scripts Release | `scripts/release.ts`, `verify-release.ts` | CLI controlado |

### Critério de Saída da Etapa 1
✅ `ReleaseEngine` bloqueia **todos** 13 cenários de teste §22. VSIX gerado + manifesto validado. Reconciliação Git ↔ Changelog funcional.

---

## Etapa 2 — Núcleo da Extensão (Semanas 6-7)

**Objetivo**: Extensão funcional no VS Code com configuração, DI, eventos, diagnósticos.

### Entregáveis

| Componente | Arquivos | Critério |
|------------|----------|----------|
| Activation | `src/core/activation.ts` | Extensão carrega no VS Code (F5) |
| Container DI | `src/core/container.ts` | Módulos registrados e resolvidos |
| EventBus | `src/core/event-bus.ts` | Eventos tipados roteados |
| ConfigManager | `src/core/config/` | Schema Zod, workspace+global, migração |
| ModuleRegistry | `src/core/lifecycle/` | Inicialização ordenada, health checks |
| Errors | `src/core/errors/` | Hierarquia tipada, serializável |
| Diagnostics | `src/core/diagnostics/` | Health check reporta status |
| Webview Bootstrap | `src/studio/webview/` | Webview abre, messaging básico |

### Critério de Saída da Etapa 2
✅ Extensão ativa, config persiste, webview abre, health check OK, eventos fluem entre módulos.

---

## Etapa 3 — Provedores e Modelos (Semanas 8-10)

**Objetivo**: Integração NVIDIA funcional + abstração para futuros provedores.

### Entregáveis

| Componente | Arquivos | Critério |
|------------|----------|----------|
| ProviderAdapter | `src/providers/types.ts` | Interface completa |
| ProviderRegistry | `src/providers/ProviderRegistry.ts` | Descoberta, registro, ciclo vida |
| NvidiaAdapter | `src/providers/nvidia/` | Auth, models, chat, stream |
| NvidiaAuth | `src/providers/nvidia/NvidiaAuth.ts` | SecretStorage apenas |
| NvidiaModels | `src/providers/nvidia/NvidiaModels.ts` | Catálogo dinâmico via `/models` |
| ModelManager UI | `src/studio/ui/ModelManager/` | CRUD modelos, testar, especialidades |
| Testes Contrato | `tests/contract/` | MSW mock NVIDIA API |
| Adapters Stub | `src/providers/{openai,anthropic,ollama,custom}/` | Estrutura pronta para implementação |


## Etapa 4 — Orquestração (Semanas 11-13)

**Objetivo**: Orquestrador central planeja, delega, supervisiona execução paralela.

### Entregáveis

| Componente | Arquivos | Critério |
|------------|----------|----------|
| Planner + TaskDecomposer | `src/orchestrator/planning/` | Decomposição via prompt estruturado |
| DependencyGraph | `src/orchestrator/planning/` | DAG, detecção ciclos, ordenação topológica |
| ModelSelector + ScoringEngine | `src/orchestrator/selection/` | Multi-critério (especialidades, caps, histórico) |
| TaskQueue + AgentPool | `src/orchestrator/delegation/` | Fila priorizada, pool sessões (max 3) |
| SessionManager | `src/orchestrator/delegation/` | Checkpoints, pausa/retomada, substituição |
| Supervisor + ConflictDetector | `src/orchestrator/supervision/` | Monitoramento, detecção conflitos arquivo |

### Critério de Saída da Etapa 4
✅ Tarefa complexa → plano → 3 agents paralelos → resultado consolidado com changelog.

---

## Etapa 5 — Ferramentas e Segurança (Semanas 14-16)

**Objetivo**: Agentes executam operações reais com segurança, permissões, isolamento, revisão.

### Entregáveis

| Categoria | Ferramentas | Arquivos |
|-----------|-------------|----------|
| FS | ListDir, Glob, Grep, ReadFile, WriteFile, EditFile, DeleteFile | `src/workers/tools/fs/` |
| Shell | Shell, Compile, Test, Lint | `src/workers/tools/shell/` |
| Git | Status, Diff, Commit, WorktreeCreate, WorktreeMerge | `src/workers/tools/git/` |
| Analysis | LintTool, TypeCheckTool, DepGraphTool | `src/workers/tools/analysis/` |
| Docs | DocLookupTool | `src/workers/tools/docs/` |

| Componente Segurança | Arquivos |
|---------------------|----------|
| ToolRegistry + base Tool | `src/workers/tools/` |
| PermissionManager + PolicyEngine | `src/workers/permissions/` |
| ApprovalQueue + UI | `src/workers/permissions/` + Studio |
| WorktreeManager + SandboxExecutor | `src/workers/isolation/` |
| Guardian facade | `src/guardian/Guardian.ts` |
| InjectionGuard + PathValidator + CommandValidator | `src/guardian/security/` |
| ReviewCoordinator + CodeReviewer | `src/guardian/review/` |

### Critério de Saída da Etapa 5
✅ Agente edita arquivo → pede aprovação → executa em worktree → revisão independente → merge controlado.

---

## Etapa 6 — Interface Gráfica (Semanas 17-20)

**Objetivo**: UI completa, responsiva, integrada ao VS Code, todas as áreas funcionais.

### Entregáveis (Componentes React em `src/studio/ui/`)

| Área | Componente | Funcionalidade |
|------|------------|----------------|
| Chat | `Chat/` | Conversação principal, streaming, histórico |
| Agentes | `AgentPanel/` | Status, logs, métricas por agente |

## Etapa 7 — Memória e Inteligência Evolutiva (Semanas 21-24)

**Objetivo**: Persistência contextual, seleção inteligente, métricas reais, ADRs.

### Entregáveis

| Componente | Arquivos | Critério |
|------------|----------|----------|
| ProjectMemory + FilePersistence | `src/memory/persistence/` | JSON persistência base |
| SqlitePersistence (opcional) | `src/memory/persistence/` | Performance para escala |
| ContextSelector + RelevanceScorer | `src/memory/context/` | TF-IDF inicial, token budget |
| TokenBudgetManager | `src/memory/context/` | Truncamento inteligente |
| VectorIndex | `src/memory/persistence/` | Transformers.js (ONNX) local |
| AdrManager + templates | `src/memory/adr/` | ADRs versionados |
| MetricsStore | `src/orchestrator/selection/MetricsStore.ts` | Latência, tokens, sucesso, falhas |
| ModelSelector evolutivo | `src/orchestrator/selection/` | Usa métricas históricas > especialidades |

### Critério de Saída da Etapa 7
✅ Contexto relevante selecionado automaticamente. Métricas coletadas melhoram seleção de modelos. ADRs criados e versionados.

---

## MVP — Versão 0.1.0 (Marco Oficial)

**Condicionado a**: Aprovação de **todos** critérios das Etapas 0-6 + validações Etapa 1.

**Escopo Mínimo**:
- Estrutura extensão + ativação VS Code
- Chat inicial funcional
- Config segura NVIDIA + gerenciamento modelos básico
- Conectividade + comunicação modelos
- Orquestração básica (planejar → delegar → consolidar)
- Ferramentas controladas (FS, Shell, Git básicos)
- Permissões configuráveis (allow/deny/ask)
- **Registro obrigatório alterações** (Changelog Engine)
- **Auditoria** (Guardian + Reconciliação)
- **Versionamento** (SemVer + validações)
- **VSIX controlado** (ReleaseEngine 20 validações)
- Testes automatizados (unit + integration + bloqueio)

---

## Pós-MVP (Backlog Priorizado)

| Prioridade | Item | Dependência |
|------------|------|-------------|
| Alta | Provedores: OpenAI, Anthropic, Ollama | Etapa 3 |
| Alta | Embeddings vetoriais completos (semântica) | Etapa 7 |
| Alta | Pausa/retomada robusta (checkpoint LLM) | Etapa 4 |
| Média | Marketplace publicação (se decidido) | MVP + review |
| Média | Internacionalização (en-US, es-ES) | Etapa 6 |
| Média | Telemetria opt-in (uso, performance) | Etapa 2 |
| Baixa | Plugin system (extensões de terceiros) | Arquitetura madura |
| Baixa | Multi-workspace support | Core refatoração |

---

## Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| API NVIDIA mudar/indisponível | Média | Alto | Adapter abstraction + fallback providers |
| Modelos não suportam function calling | Alta | Médio | Prompt engineering estruturado + validação schema |
| Git Worktrees problemático Windows | Média | Médio | Testes dedicados Windows, fallback temp dirs |
| Changelog integridade contornável | Baixa | Crítico | Hash encadeado + CI noturno + manifestos assinados |
| VSIX > 50MB (limite Marketplace) | Baixa | Baixo | Tree-shaking, lazy-load, externalizar assets |
| SecretStorage não sincroniza máquinas | Baixa | Médio | Documentar: chave por workspace/máquina |

---

## Métricas de Sucesso por Etapa

| Etapa | Métrica Chave | Target |
|-------|---------------|--------|
| 0 | CI verde, docs completas | 100% |
| 1 | 13/13 testes bloqueio passam | 100% |
| 1 | ReleaseEngine gera VSIX válido | 1/1 |
| 2 | Extensão carrega sem erros | 100% |
| 3 | Chat NVIDIA round-trip < 5s | P95 |
| 4 | Tarefa 5 subtarefas → 3 agents paralelos | Sucesso |
| 5 | Operação destrutiva → aprovação → execução | 100% |
| 6 | Todas 13 áreas UI funcionais | 13/13 |
| 7 | Seleção contexto reduz tokens 40% | >40% |
| MVP | Versão 0.1.0 aprovada Lumo Release | ✅ |
| Tarefas | `TaskManager/` | Árvore, dependências, progresso, ações |
| Modelos | `ModelManager/` | CRUD, teste conectividade, especialidades |
| Provedores | `ProviderManager/` | Config credenciais, status |
| Configurações | `SettingsPanel/` | Autonomia, permissões, temas, limites |
| Aprovações | `ApprovalsPanel/` | Fila, detalhes, decidir (allow/deny/modify) |
| Histórico | `HistoryPanel/` + `DiffViewer/` | Timeline, diff Monaco, filtrar |
| Diagnósticos | `DiagnosticsPanel/` | Health, logs, métricas, export |
| Memória | `MemoryViewer/` | Project memory, ADRs, contexto |
| Versões | `VersionHistoryPanel/` | Lista versões, manifestos, revogar |
| Changelog | `ChangelogViewer/` | Legível + técnico, buscar, filtrar |
| Auditoria | `AuditViewer/` | Integridade, discrepâncias, logs |

**Infra Webview**: Vite + React + TypeScript, `WebviewManager`, `MessageRouter`, `StateSync`, CSP, i18n (pt-BR base).

### Critério de Saída da Etapa 6
✅ UI completa, responsiva, tema VS Code, todas áreas acessíveis, state sync bidirecional.
### Critério de Saída da Etapa 3
✅ Chat com modelo NVIDIA real funcional. Modelos gerenciados via UI. Chave segura no SecretStorage. Abstração validada.