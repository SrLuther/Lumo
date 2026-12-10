# ADR 0001: Fundação e Decisões Arquiteturais Iniciais

**Status**: Accepted  
**Data**: 2026-10-12  
**Autor**: Arquiteto Responsável

## Contexto

Início do projeto Lumo Orchestrator — plataforma de desenvolvimento assistido por IA com arquitetura multiagente para VS Code. Necessidade de estabelecer decisões fundamentais que guiarão toda implementação.

## Decisões

### 1. Linguagem e Runtime
- **TypeScript 5.3+** com `strict: true`
- **Node.js 20 LTS** (runtime da extensão)
- **ESM** (package.json `"type": "module"`)

**Justificativa**: Type safety, ecossistema VS Code, performance, manutenibilidade.

### 2. Arquitetura Modular com DI Manual
- 9 módulos principais (Core, Providers, Orchestrator, Workers, Guardian, Memory, Studio, Changelog, Release)
- Container DI manual (factory functions) — sem reflection, sem decorators
- EventBus tipado para comunicação assíncrona

**Justificativa**: Separação clara, testabilidade, zero dependências de DI framework, controle total.

### 3. Abstração de Provedores (ProviderAdapter)
- Interface única `ProviderAdapter` para todos provedores
- NVIDIA como provedor inicial (https://integrate.api.nvidia.com/v1)
- Stub adapters para OpenAI, Anthropic, Ollama, Custom

**Justificativa**: Independência tecnológica, troca fácil, testes com mocks.

### 4. Changelog Append-Only com Hash Encadeado
- Armazenamento: `.lumo/changelog/records.jsonl` (JSON Lines)
- Integridade: Hash chain SHA256 (Merkle-like)
- `record[n].hash = SHA256(record[n-1].hash + JSON.stringify(record[n]))`
- Lock de arquivo (`proper-lockfile`) para concorrência
- Manifesto por versão com Merkle root

**Justificativa**: Imutabilidade verificável, auditoria automática, falha segura.

### 5. Reconciliação Git ↔ Changelog Obrigatória
- `GitReconciler` compara: commits ↔ records ↔ diff real ↔ working tree
- Discrepâncias `blocking` bloqueiam release
- Detecção: UNRECORDED_CHANGES, CONTENT_MISMATCH, UNCOMMITTED_CHANGES

**Justificativa**: Garantia de que changelog reflete realidade, não apenas intenção.

### 6. ReleaseEngine com 20 Validações Determinísticas
- Validações em código TypeScript (não prompts)
- Bloqueia release se qualquer validação falhar
- Manifesto de distribuição com SHA256 VSIX
- Histórico de versões imutável (revogação = status, não deleção)

**Justificativa**: Processo controlado, auditável, não contornável por documentação.

### 7. Git Worktrees para Isolamento de Tarefas
- Cada task/agent = worktree dedicada (`../.lumo/worktrees/{taskId}/`)
- `WorktreeManager` gerencia ciclo de vida
- `PathValidator` restringe operações à worktree ativa
- Fallback para diretórios temporários no Windows se symlinks problemáticos

**Justificativa**: Isolamento real no FS, Git nativo, merge controlado.

### 8. Webview UI com React + Vite
- React 18 + TypeScript + Vite
- `@vscode/webview-ui-toolkit` para componentes nativos VS Code
- CSS Variables seguindo tema ativo (`var(--vscode-*)`)
- i18n ready (pt-BR inicial)
- MessageRouter tipado Extension ↔ Webview

**Justificativa**: Ecossistema maduro, performance, integração nativa VS Code, DX.

### 9. Segurança: SecretStorage + Guardian + Validações
- Credenciais **apenas** em `vscode.SecretStorage`
- `Guardian` facade: AuditLogger, ApprovalGate, Security validators, ReviewCoordinator
- `InjectionGuard` sanitiza todo conteúdo para modelos
- `PathValidator` + `CommandValidator` allowlist/denylist
- Zero trust para conteúdo externo

**Justificativa**: Defesa em profundidade, falha segura, conformidade.

### 10. Memória: Persistência Local + Embeddings Opcionais
- `ProjectMemory` por workspace (isolamento total)
- `FilePersistence` (JSON) + `SqlitePersistence` (opcional, performance)
- `ContextSelector` + `RelevanceScorer` (TF-IDF inicial)
- `VectorIndex` com Transformers.js (ONNX local) — opcional, sem serviço externo
- ADRs versionados em `.lumo/memory/adrs/`

**Justificativa**: Privacidade, offline-first, escalável, sem vendor lock-in.

### 11. Testes: Vitest + @vscode/test-electron + MSW
- Unit: Vitest (rápido, V8 coverage)
- Integração: VS Code real headless
- Contrato: MSW mock providers
- E2E: Cenários completos incluindo release real
- 13 testes de bloqueio obrigatórios (§22)

**Justificativa**: Confiabilidade, velocidade, cobertura realista.

### 12. CI/CD: GitHub Actions
- `ci.yml`: lint, typecheck, unit, integration, security
- `release.yml`: ReleaseEngine completo (required check)
- `audit.yml`: Auditoria noturna agendada
- Branch protection: main requer PR + reviews + CI passing

**Justificativa**: Automação, portas de qualidade, auditoria contínua.

### 13. Versionamento: SemVer Estrito
- MAJOR.MINOR.PATCH
- Pré-1.0.0: MINOR = breaking permitido
- Consistência obrigatória: package.json = tag = history = manifest = VSIX filename = UI
- Qualquer inconsistência = bloqueio release

**Justificativa**: Padrão da indústria, clareza, automação.

### 14. Documentação: Viva + ADRs
- 12 arquivos obrigatórios iniciais
- ADRs para decisões arquiteturais
- CHANGELOG.md gerado automaticamente (não editado manualmente)
- Docs em pt-BR, preparadas para i18n

**Justificativa**: Rastreabilidade, onboarding, compliance.

## Consequências

### Positivas
- Base sólida para evolução independente
- Rastreabilidade total desde dia 1
- Segurança por design
- Independência de provedores/linguagens
- Processo de release auditável e não contornável

### Negativas/Riscos
- Complexidade inicial maior (módulos, validações)
- Curva de aprendizado para contributors
- Overhead de changelog/hash chain em operações simples
- Git Worktrees podem ter issues no Windows (mitigado com fallback)

### Mitigações
- Documentação extensa + ADRs
- Scripts auxiliares (`provisional-changelog`, `install-hooks`)
- Testes de bloqueio validam proteções
- Fallback Windows para worktrees

## Alternativas Consideradas

| Decisão | Alternativa | Por que Não |
|---------|-------------|-------------|
| DI Manual | Inversify/TSyringe | Reflection, decorators, dependência extra |
| Changelog | SQLite apenas | JSONL + hash chain = transparência, git-friendly |
| Worktrees | Temp dirs + patches | Worktrees = Git nativo, merge real, histórico |
| React | Svelte/Vue/Lit | Ecossistema VS Code, `@vscode/webview-ui-toolkit` |
| Vitest | Jest | ESM nativo, mais rápido, V8 coverage |
| SecretStorage | .env criptografado | API nativa VS Code, OS-level encryption |

## Próximos ADRs Planejados

- ADR 0002: Detalhamento ProviderAdapter + NvidiaAdapter
- ADR 0003: Changelog Engine — hash chain, reconciliação, geração
- ADR 0004: Git Worktrees — ciclo de vida, conflitos, Windows
- ADR 0005: Webview Architecture — React, Vite, messaging, state
- ADR 0006: Guardian — políticas, aprovação, revisão independente
- ADR 0007: ReleaseEngine — 20 validações, manifesto, assinatura