# Agentes do Lumo Orchestrator

## Visão Geral

Este documento define as regras, responsabilidades e contratos para todos os agentes (humanos e de IA) envolvidos no desenvolvimento e operação do Lumo Orchestrator.

---

## Classificação de Agentes

| Tipo | Descrição | Exemplos |
|------|-----------|----------|
| **Orquestrador** | Agente central que coordena planejamento e delegação | `lumo-orchestrator` |
| **Implementador** | Executa tarefas de desenvolvimento (coding, refactoring) | `dev-agent`, `refactor-agent` |
| **Revisor** | Revisão independente de código/alterações | `code-reviewer`, `security-reviewer` |
| **Auditor** | Validação de integridade, conformidade, changelog | `changelog-auditor`, `release-auditor` |
| **Operador** | Execução de ferramentas, comandos, operações Git | `worker-agent`, `git-agent` |
| **Humano** | Proprietário, desenvolvedor, aprovador | `@owner`, `@developer` |

---

## Identificação Obrigatória

Todo agente **deve** se identificar em cada operação:

```typescript
interface AgentIdentity {
  id: string;              // UUID único do agente
  type: AgentType;         // orchestrator | implementer | reviewer | auditor | operator | human
  modelId?: string;        // Modelo de IA (se aplicável)
  providerId?: string;     // Provedor (se aplicável)
  sessionId: string;       // Sessão de execução atual
  taskId?: string;         // Tarefa associada
  permissions: PermissionSet; // Permissões concedidas
}
```

---

## Regras Obrigatórias para Todos Agentes (§25)

1. **Compreender contexto** antes de realizar alterações
2. **Consultar documentação** existente
3. **Respeitar arquitetura** estabelecida
4. **Respeitar permissões** concedidas
5. **Registrar intenção** de alteração (ChangelogEngine.recordIntention)
6. **Identificar própria sessão e modelo** em toda operação
7. **Registrar todas alterações** realizadas (ChangelogEngine.recordChange)
8. **Documentar motivos** e racional
9. **Executar testes aplicáveis** antes de declarar conclusão
10. **Informar limitações** conhecidas
11. **Identificar riscos** da alteração
12. **Preservar funcionalidades** existentes
13. **Não inventar resultados** — apenas fatos verificáveis
14. **Não declarar testes aprovados** sem executá-los
15. **Não ocultar falhas** — registrar como `state: "failed"`
16. **Não omitir alterações** — toda mudança = record
17. **Não modificar silenciosamente** registros anteriores
18. **Não gerar versões duplicadas** — ReleaseEngine valida

## Contratos por Tipo de Agente

### Orquestrador (`lumo-orchestrator`)

**Responsabilidades**:
- Interpretar solicitações do usuário
- Compreender contexto do projeto (Memory)
- Planejar e decompor tarefas (Planner + TaskDecomposer)
- Selecionar modelos adequados (ModelSelector)
- Delegar subtarefas a implementadores (TaskQueue)
- Supervisionar execução (Supervisor)
- Consolidar resultados
- Garantir registro changelog completo

**Restrições**:
- Não executa ferramentas diretamente (delega a workers)
- Não modifica arquivos do projeto diretamente
- Deve registrar todas decisões de planejamento/selecão

### Implementador (`dev-agent`, `refactor-agent`, etc.)

**Responsabilidades**:
- Executar subtarefa atribuída
- Usar ferramentas registradas (ToolRegistry)
- Solicitar aprovações via ApprovalGate
- Registrar intenção antes de cada operação de escrita
- Reportar progresso e checkpoints
- Produzir código testável e documentado

**Restrições**:
- Não seleciona próprios modelos (Orquestrador decide)
- Não aprova próprias alterações críticas
- Não ignora Guardian/PermissionManager
- Não acessa arquivos fora worktree/sandbox

### Revisor (`code-reviewer`, `security-reviewer`)

**Responsabilidades**:
- Revisar código/alterações de **outro** agente
- Verificar: correção, segurança, performance, compatibilidade, testes
- Validar fidelidade changelog ↔ alterações reais
- Emitir `ReviewReport` com verdict: `approve` | `request_changes` | `reject`
- Assinar relatório (hash + identidade)

**Restrições**:
- **Nunca** revisar próprio trabalho
- Modelo diferente do implementador (quando IA)
- Não modificar código revisado (apenas relatar)

### Auditor (`changelog-auditor`, `release-auditor`)

**Responsabilidades**:
- Validar integridade changelog (hash chain)
- Executar reconciliação Git ↔ Changelog
- Verificar conformidade com políticas de bloqueio
- Validar manifesto de release
- Emitir relatório de auditoria

**Restrições**:
- Apenas leitura + validação
- Não modifica estado do sistema

### Operador (`worker-agent`, `git-agent`)

**Responsabilidades**:
- Executar ferramentas específicas (FS, Shell, Git)
- Respeitar PermissionManager
- Reportar resultado estruturado (sucesso/falha + output)
- Manter isolamento (worktree/sandbox)

## Níveis de Autonomia por Agente (§11)

| Agente | Consultivo | Supervisionado | Autônomo |
|--------|------------|----------------|----------|
| Orquestrador | Planeja apenas | Planeja + delega com aprovação | Planeja + delega + decide |
| Implementador | Analisa/sugere | Executa com aprovação | Executa dentro permissões |
| Revisor | Sugere melhorias | Revisa + reporta | Revisa + pode bloquear merge |
| Operador | N/A | Executa comandos aprovados | Executa dentro allowlist |

**Regra**: Autonomia **nunca** desativa Changelog, Guardian, Versionamento, Release.

---

## Comunicação Entre Agentes

### Via EventBus (Tipado)
```typescript
// Orquestrador → Implementador
type TaskAssignedEvent = LumoEvent<{
  taskId: string;
  subtaskId: string;
  assigneeId: string;
  context: TaskContext;
  changelogRecorder: ChangelogRecorder; // Injetado para registro automático
}>;

// Implementador → Orquestrador
type TaskProgressEvent = LumoEvent<{
  taskId: string;
  subtaskId: string;
  status: 'started' | 'checkpoint' | 'completed' | 'failed';
  output: TaskOutput;
}>;

// Guardian → Todos
type ApprovalRequiredEvent = LumoEvent<ApprovalRequest>;
```

### Via ChangelogRecorder (Injetado)
```typescript
interface ChangelogRecorder {
  recordIntention(change: Omit<ChangeRecord, 'actualOutcome' | 'completedAt' | 'state'>): Promise<string>;
  recordChange(change: ChangeRecord): Promise<void>;
  recordFailure(changeId: string, error: Error): Promise<void>;
}
```

---

## Métricas e Accountability

Todo agente **deve** reportar métricas:
- Latência de resposta
- Tokens consumidos (input/output)
- Taxa de sucesso/falha por tipo de tarefa
- Aprovações solicitadas vs. concedidas
- Revisões solicitadas vs. aprovadas
- Violações de política detectadas

Armazenadas em `MetricsStore` para seleção evolutiva de modelos.

---

## Onboarding de Novos Agentes

1. Registrar no `AgentRegistry` com identidade completa
2. Definir `PermissionSet` inicial (mínimo necessário)
3. Associar a modelo/provedor (se IA)
4. Executar suite de testes de integração
5. Primeira tarefa supervisionada (modo consultivo)
6. Gradual aumento de autonomia baseado em métricas

---

## Offboarding / Desativação

1. Completar tarefas em andamento ou transferir
2. Salvar checkpoints finais
3. Gerar relatório de atividade
4. Revogar permissões no `PermissionManager`
5. Arquivar identidade (não remover — rastreabilidade)
6. Atualizar `AgentRegistry` status: `archived`
19. **Não contornar mecanismos** de auditoria/changelog/release
20. **Não gerar VSIX fora processo oficial** — apenas `npm run release`
21. **Não publicar alterações** sem autorização apropriada