# Changelog do Lumo Orchestrator

## Visão Geral

O mecanismo de changelog é **requisito crítico e inegociável** (§16). Sua implementação não depende de memória de agentes, prompts ou disciplina — é **obrigatório, automatizado, verificável e fiscalizado pelo próprio sistema**.

## Princípios Fundamentais (§16.1)

- **Sem registro, não existe alteração aprovada**
- **Sem auditoria, não existe nova versão**
- **Sem validação, não existe VSIX oficial**
- Nenhuma alteração concluída, aprovada, integrada ou publicada sem registro
- Nenhuma versão oficial gerada com alterações não registradas
- Nenhum VSIX produzido sem changelog atualizado, auditado e validado
- Aplica-se **inclusive ao desenvolvimento do próprio Lumo**

---

## Registro Imediato (§16.2)

- **Durante execução**, não apenas no fim
- **Antes**: registrar intenção, origem, identificação
- **Depois**: registrar resultado efetivo e diffs produzidos
- Operações interrompidas/incompletas/malsucedidas = permanecem identificadas
- Sistema não permite esquecimento de alterações de dias/semanas anteriores

---

## Informações Obrigatórias por Registro (§16.3)

| Campo | Descrição |
|-------|-----------|
| `id` | UUID v7 (timestamp + random) |
| `taskId` | ID da tarefa pai |
| `subtaskId` | ID da subtarefa (opcional) |
| `sessionId` | ID da sessão de execução |
| `startedAt` | ISO 8601 início |
| `completedAt` | ISO 8601 fim (opcional) |
| `sourceVersion` | Versão de origem |
| `targetVersion` | Versão de destino (quando definida) |
| `category` | Categoria da alteração |
| `title` | Título resumido |
| `description` | Descrição detalhada |
| `rationale` | Motivo/justificativa |
| `expectedOutcome` | Resultado esperado |
| `actualOutcome` | Resultado efetivo |
| `agentId` | Agente responsável |
| `providerId` | Provedor utilizado |
| `modelId` | Identificador exato do modelo |
| `filesCreated/Modified/Removed/Renamed` | Array de `FileChange` |
| `affectedFeatures` | Funcionalidades impactadas |
| `dependenciesAdded/Updated/Removed` | Mudanças de dependências |
| `identifiedImpacts` | Impactos identificados |
| `risks` | Riscos conhecidos |
| `testsExecuted` | Testes rodados |
| `testSummary` | Resumo resultados |
| `reviewerAgentId/ModelId` | Agente/modelo revisor |
| `reviewResult` | Resultado revisão |
| `approval` | Registro aprovação (humana/auto) |
| `commitHash` | Hash do commit Git |
| `branch` | Branch Git |
| `reversalInfo` | Info para reversão |
| `state` | Estado: `intended`→`in_progress`→`completed`/`failed`→`approved`→`integrated` |
| `integrityHash` | Hash encadeado SHA256 |
| `previousRecordHash` | Hash do registro anterior |

**Não inventar informações ausentes**. Se origem não identificável → `origin: "unknown"` + exigir regularização antes de release.

---

## Categorias de Alteração (§16.4)

| Categoria | Descrição |
|-----------|-----------|
| `addition` | Nova funcionalidade/código |
| `improvement` | Melhoria compatível |
| `fix` | Correção de bug |
| `refactor` | Refatoração sem mudança comportamento |
| `removal` | Remoção de código/feature |
| `security` | Correção/ melhoria segurança |
| `documentation` | Apenas documentação |
| `configuration` | Configurações |
| `dependencies` | Dependências |
| `tests` | Testes |
| `performance` | Otimização desempenho |
| `ui` | Interface |
| `architecture` | Mudança arquitetural |
| `compatibility` | Compatibilidade |
| `reversal` | Reversão de alteração anterior |
| `history_correction` | Correção de registro histórico |

Expansão futura permitida.

---

## Alterações Manuais e Externas (§16.5)

O mecanismo **deve detectar** alterações realizadas por:
- Usuário manualmente
- Outros agentes/extensões
- Ferramentas externas/scripts
- Operações Git diretas
- Atualizações de dependências
- Processos automatizados

## Proteção do Histórico (§16.8)

- **Cumulativo e cronológico** — registros anteriores não apagados/substituídos/reescritos silenciosamente
- Correção = novo record associado ao original
- Mecanismos:
  - Append-only (JSONL)
  - UUIDs únicos
  - Hashes encadeados (Merkle chain)
  - Encadeamento de registros
  - Histórico Git
  - Manifestos de versão
  - Backups
  - Detecção adulteração
- **Limitações documentadas** — não declarar inviolabilidade absoluta

---

## Dois Níveis de Registro (§16.9)

| Nível | Público | Finalidade | Fonte |
|-------|---------|------------|-------|
| **Changelog Legível** | Humanos | Versões, features, fixes, responsáveis | Gerado dos records validados |
| **Registro Técnico Auditoria** | Automatizado | Fiscalização, IDs, eventos, hashes, refs, estados | `.lumo/changelog/records.jsonl` |

**CHANGELOG.md** gerado/atualizado a partir dos records estruturados validados. **Evitar duas fontes independentes** que possam divergir.

---

## Falhas no Registro (§16.10)

| Falha | Ação do Sistema |
|-------|-----------------|
| Escrita falha | Interromper novas operações alteração, preservar info, identificar incompletas, bloquear aprovação/integração/VSIX, informar problema, exigir regularização |
| Integridade quebrada | Detectar no startup/CI, alertar, bloquear release até regularização |
| Registro incompleto | Marcar `state: "failed"`, bloquear integração |

**Princípio Falha Segura**: Na ausência de comprovação de integridade → recusar aprovação/distribuição.

**Nunca ignorar falha de changelog para concluir tarefa**.

---

## Formato de Armazenamento

```
.lumo/changelog/
├── records.jsonl          # JSON Lines - um ChangeRecord por linha
├── integrity.manifest.json # Manifesto por versão (Merkle root, record count, hashes)
└── index/                 # Índices para query rápida (opcional)
    ├── by-task.json
    ├── by-session.json
    ├── by-file.json
    └── by-version.json
```

### Exemplo Record (JSONL)
```json
{"id":"018f3e8a-7b2c-4d5e-9f1a-2b3c4d5e6f7g","taskId":"task-001","sessionId":"sess-abc","startedAt":"2026-10-12T10:00:00Z","sourceVersion":"0.1.0","category":"addition","title":"Adicionar ProviderAdapter base","description":"Criar interface abstrata para provedores de IA","rationale":"Permitir múltiplos provedores sem acoplamento","agentId":"architect-agent","providerId":"nvidia","modelId":"nvidia/nemotron-3-ultra-550b-a55b","orchestratorId":"lumo-core","origin":"automated","filesCreated":[{"path":"src/providers/types.ts","contentHash":"sha256:abc123..."}],"state":"completed","integrityHash":"sha256:def456...","previousRecordHash":"sha256:genesis..."}
```

---

## Geração do CHANGELOG.md

```markdown
# Changelog

## [0.1.0] - 2026-10-12

### Adicionado
- **ProviderAdapter interface** (task-001) — Interface base para provedores de IA [@architect-agent]
- **NvidiaAdapter** (task-002) — Integração inicial com API NVIDIA [@architect-agent]

### Melhorado
- **ConfigManager** (task-003) — Suporte a migração de versões de config [@core-agent]

### Corrigido
- **EventBus** (task-004) — Race condition em emissão concorrente [@core-agent]

---
*Gerado automaticamente pelo Lumo Changelog Engine v0.1.0*
*Registros técnicos: .lumo/changelog/records.jsonl*
```

**Reconciliação obrigatória** antes de release. Alteração externa não regularizada = bloqueio.

---

## Auditoria Cruzada com Git (§16.6)

Antes de concluir tarefas ou gerar versões, comparar:
- Records do changelog
- Histórico de commits
- Diffs reais dos arquivos
- Estado working tree
- Arquivos rastreados/novos/removidos/renomeados
- Alterações não commitadas
- Alterações acumuladas desde última versão oficial

**Comparação por conteúdo efetivo**, não apenas nomes. Presença no changelog ≠ todas alterações documentadas.

**Mecanismo**: Identificadores, hashes, commits, refs a diffs para correspondência records ↔ alterações reais.

**Divergência = bloqueio aprovação versão**.

---

## Revisão Independente (§16.7)

- Agente **diferente** do implementador revisa:
  - Código produzido
  - Alterações realizadas
  - Fidelidade documentação
  - Descrição changelog
  - Resultados testes
  - Impactos, segurança, compatibilidade
- Revisão IA **complementa**, não substitui verificações determinísticas
- Implementador **não aprova sozinho** alterações que exigem revisão independente
| `orchestratorId` | Orquestrador responsável |
| `origin` | `human` \| `automated` \| `unknown` |