# Segurança do Lumo Orchestrator

## Princípios Fundamentais

1. **Defesa em Profundidade** — Múltiplas camadas de proteção, nenhuma única suficiente
2. **Princípio do Menor Privilégio** — Agentes só acessam o estritamente necessário
3. **Falha Segura** — Na dúvida, bloquear e exigir aprovação explícita
4. **Auditoria Total** — Todas operações críticas registradas com integridade verificável
5. **Zero Trust para Conteúdo Externo** — Arquivos, respostas de modelos, páginas web = não confiáveis

---

## Gestão de Credenciais

### Armazenamento
- **Apenas** `vscode.SecretStorage` (API nativa VS Code, criptografada pelo OS)
- **Nunca** em: código-fonte, arquivos versionados, configurações, logs, changelog, histórico conversas, relatórios, mensagens a agentes
- Chave por workspace/máquina (SecretStorage não sincroniza entre máquinas)

### Rotação e Revogação
- UI para atualizar chave (ProviderManager)
- Invalidação imediata de sessões ativas ao remover chave
- Auditoria de acesso a credenciais (quem, quando, qual provedor)

## Controle de Acesso a Arquivos

### PathValidator
```typescript
// Restrições obrigatórias
- Apenas dentro do workspace root (ou worktree ativa)
- Bloquear: paths absolutos fora do workspace, `..` traversal, symlinks para fora
- Resolver paths relativos contra workspace root antes de validar
- Log de toda validação (sucesso/falha) no AuditLogger
```

### Operações Protegidas
| Operação | Validação | Aprovação Necessária |
|----------|-----------|---------------------|
| Leitura | PathValidator | Não (exceto arquivos sensíveis*) |
| Escrita/Edição | PathValidator + Guardian | Sim (supervised/autonomous) |
| Exclusão | PathValidator + Guardian | Sim (sempre) |
| Execução comando | CommandValidator | Sim (sempre) |
| Git write (commit/push) | Guardian + ApprovalGate | Sim (sempre) |

*Arquivos sensíveis: `.env*`, `*.key`, `*.pem`, `secrets.*`, `credentials.*`, `id_rsa*`, `id_ed25519*`

---

## Controle de Comandos

### CommandValidator
- **Allowlist** de comandos permitidos (configurável por projeto/usuário)
- **Denylist** de comandos perigosos (sempre bloqueados): `rm -rf`, `format`, `dd`, `mkfs`, `shutdown`, `reboot`, `sudo`, `su`, `chmod 777`, `chown -R`, `> /dev/sd*`
- Sanitização de argumentos: remover injeção de shell (`;`, `&&`, `||`, `|`, `` ` ``, `$()`, `< >`)
- Timeout configurável (padrão: 60s)
- Limite de output (padrão: 10MB)
- Execução em subprocesso isolado (não shell direto)

### Exemplo Allowlist Inicial
```json
{
  "allowedCommands": [
    "git", "npm", "pnpm", "yarn", "node", "tsc", "tsx",
    "python", "python3", "pip", "pytest",
    "dotnet", "msbuild",
    "cargo", "rustc",
    "go", "go test", "go build",
    "make", "cmake",
    "docker", "docker-compose",
    "kubectl", "helm"
  ],
  "allowedArgs": {
    "git": ["status", "diff", "add", "commit", "push", "pull", "log", "show", "worktree"],
    "npm": ["run", "test", "build", "lint", "install", "ci"]

## Isolamento de Agentes

### Git Worktrees
- Cada tarefa/agente = worktree dedicada (`../.lumo/worktrees/{taskId}/`)
- `WorktreeManager` gerencia ciclo de vida: create → work → merge/abort → cleanup
- `PathValidator` restringe operações à worktree ativa
- `ConflictDetector` monitora modificações concorrentes no mesmo arquivo

### SandboxExecutor
- Subprocesso Node.js (`child_process`/`worker_threads`) com:
  - `cwd` = worktree path
  - `env` = sanitizado (sem credenciais)
  - Resource limits (CPU, memory, file descriptors)
  - No network access (exceto se explicitamente permitido)

---

## Proteção contra Injeção de Instruções

### InjectionGuard
```typescript
// Aplicado a TODO conteúdo enviado a modelos:
1. Detectar padrões suspeitos:
   - "ignore previous instructions"
   - "system prompt:"
   - "you are now"
   - "forget everything"
   - "execute code"
   - "run command"
   - Base64/encoded payloads
2. Sanitizar: remover/neutralizar instruções maliciosas
3. Log: registrar tentativa no AuditLogger (severity: high)
4. Alertar: notificar usuário se crítico
```

### Princípio: Instruções em Conteúdo ≠ Políticas do Sistema
- Conteúdo de arquivos, páginas web, respostas de ferramentas, respostas de modelos = **dados não confiáveis**
- **Nunca** permitir que tais conteúdos substituam ou contornem: `Guardian`, `PolicyEngine`, `ApprovalGate`, `ChangelogEngine`


## Auditoria e Rastreabilidade

### AuditLogger (Append-Only)
- Todas operações críticas: `record(operation, context, result)`
- Hash encadeado: `hash[n] = SHA256(hash[n-1] + JSON.stringify(record[n]))`
- Armazenamento: `.lumo/audit/audit.log.jsonl`
- Integridade verificada no startup + CI noturno

### Operações Auditadas Obrigatoriamente
- Autenticação provedores
- Registro/alteração/remoção modelos
- Execução ferramentas (especialmente FS write, Shell, Git write)
- Solicitações/aprovações/negações de aprovação
- Início/fim tarefas, checkpoints
- Geração/validação release
- Acesso a SecretStorage
- Tentativas de bypass (injection, path traversal, command injection)

---

## Recuperação de Falhas

### Checkpoints de Sessão
- `SessionManager` salva checkpoint a cada N operações ou antes de operações críticas
- Checkpoint = estado completo: contexto, arquivos modificados, changelog records, worktree status
- Recuperação: restaurar worktree + reaplicar operações do checkpoint

### Circuit Breaker para Provedores
- `ProviderAdapter` com circuit breaker: falhas consecutivas → abrir circuito → fallback/degraded mode
- Métricas: latência, taxa erro, tokens/s
- Alertas: degradação performance, indisponibilidade

---

## Configuração de Segurança (Padrões Seguros)

```json
{
  "lumo.guardian.strictMode": true,
  "lumo.guardian.requireApprovalFor": [
    "file_write", "file_delete", "shell_exec", "git_write", "network_request"
  ],
  "lumo.guardian.autoApprove": [],
  "lumo.workers.maxConcurrent": 3,
  "lumo.workers.commandTimeout": 60000,
  "lumo.workers.outputLimit": 10485760,
  "lumo.security.scanCredentials": true,
  "lumo.security.blockInjectionAttempts": true,
  "lumo.audit.enabled": true,
  "lumo.audit.hashChainVerification": "startup_and_ci"
}
```

---

## Testes de Segurança Obrigatórios

Ver [TESTING.md](testing.md) — seção "Testes de Segurança":
- Path traversal attempts
- Command injection attempts
- Prompt injection via file content
- Credential leakage in model context
- Unauthorized file access
- Worktree escape attempts
- Approval bypass attempts
- Changelog tampering detection
- Release process tampering

---

## Incident Response

1. **Detecção**: AuditLogger alerta + Guardian bloqueia
2. **Contenção**: Isolar worktree, revogar sessão, bloquear agente
3. **Investigação**: Audit trail completo + Git reconciliação
4. **Remediação**: Corrigir vulnerabilidade, rotacionar credenciais se expostas
5. **Documentação**: ADR com lições aprendidas + atualizar políticas
6. **Validação**: Testes de regressão de segurança adicionados
---

## Prevenção de Vazamento de Informações

### Sanitização de Saída para Modelos
- Remover de contextos enviados a modelos:
  - Chaves API, tokens, senhas
  - Paths absolutos do sistema
  - Variáveis de ambiente sensíveis
  - Conteúdo de arquivos `.env*`, `*.key`, `*.pem`
- `CredentialGuard.scrub(context)` aplicado antes de cada `chatCompletion`

### Logs e Diagnósticos
- **Nunca** logar: credenciais, tokens, conteúdo sensível
- `Telemetry` opt-in, anonimizada, sem PII
- Relatórios de erro: sanitizados antes de exibir/enviar
  }
}
```