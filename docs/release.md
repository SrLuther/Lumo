# Processo de Release — Lumo Orchestrator

## Visão Geral

A geração de versões oficiais (arquivos `.vsix`) ocorre **exclusivamente** através do processo controlado `npm run release`, que executa o `ReleaseEngine` com **20 validações obrigatórias** (§18.1).

---

## Pré-requisitos

Antes de executar release:
- [ ] Branch `main` limpa (sem uncommitted changes)
- [ ] CI passando (último run verde)
- [ ] Todas as tarefas da versão concluídas e registradas no changelog
- [ ] Revisões obrigatórias aprovadas
- [ ] Testes obrigatórios passando
- [ ] Changelog reconciliado com Git (sem discrepâncias blocking)

---

## Comando de Release

```bash
npm run release
```

**Equivale a**: `tsx scripts/release.ts`

### Opções
```bash
# Dry-run (validações sem empacotar/taggear)
npm run release -- --dry-run

# Versão específica (override automático)
npm run release -- --version 0.2.0

# Pular push de tag (apenas local)
npm run release -- --no-push


## 20 Validações Obrigatórias (§18.1)

| # | Validação | Bloqueia Se |
|---|-----------|-------------|
| 1 | Versão nova válida | Formato SemVer inválido |
| 2 | Sem reutilização versões | Tag/history já contém versão |
| 3 | Consistência package.json | `version` difere de tag/history |
| 4 | Changelog correspondente | Versão sem records no changelog |
| 5 | Integridade registros auditoria | Hash chain quebrado |
| 6 | Correspondência alterações reais | Diff real ≠ records |
| 7 | Sem alterações não documentadas | Working tree/Git tem mudanças sem record |
| 8 | Sem tarefas incompletas | Tasks da versão com `state != completed` |
| 9 | Sem conflitos não resolvidos | Git merge conflicts ou worktree conflicts |
| 10 | Sem revisões pendentes | Review obrigatório não concluído |
| 11 | Aprovações necessárias | Aprovação humana/automatizada faltando |
| 12 | Compilação bem-sucedida | `tsc` ou `vite build` falha |
| 13 | Testes obrigatórios aprovados | Qualquer teste `required` falha |
| 14 | Verificação segurança | Credenciais no código, secrets scan falha |
| 15 | Ausência credenciais no conteúdo | SecretStorage keys, .env, *.pem no VSIX |
| 16 | Integridade repositório | Git status sujo, commits não assinados (se configurado) |
| 17 | Identificação commit origem | Release commit não identificável |
| 18 | Correspondência conteúdo validado | Arquivos modificados pós-validação |
| 19 | Sem modificações pós-validação | Working tree alterado após validação |
| 20 | Manifesto distribuição disponível | Falha ao gerar manifesto |

**Qualquer falha = release abortado**. Log detalhado em `out/release-{timestamp}.log`.
# Verbose logging
npm run release -- --verbose
```

## Fluxo Completo do ReleaseEngine

```
┌─────────────────────────────────────────────────────────────┐
│                    RELEASE ENGINE                           │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 1. VALIDATE VERSION                                         │
│    - SemVer parsing                                         │
│    - Uniqueness (local tags, remote tags, history store)   │
│    - Ordering (gt last version)                            │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. VALIDATE CONSISTENCY                                     │
│    - package.json.version === tag === history === manifest │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. RECONCILE GIT ↔ CHANGELOG                                │
│    - GitReconciler.run()                                    │
│    - Zero blocking discrepancies                            │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. VALIDATE CHANGELOG COMPLETENESS                          │
│    - All tasks for version have records                     │
│    - All records have required fields                       │
│    - Integrity hashes valid                                 │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. VALIDATE REVIEWS & APPROVALS                             │
│    - Required reviews completed                             │
│    - Required approvals granted                             │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. RUN TESTS                                                │
│    - Unit + Integration + Security (required suites)       │
│    - Coverage thresholds                                    │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. SECURITY SCAN                                            │
│    - Credential scan (truffleHog/gitleaks patterns)        │
│    - SecretStorage keys not in code                         │
│    - Dependency audit (npm audit / osv-scanner)            │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 8. COMPILE                                                  │
│    - tsc -p tsconfig.json (extension)                      │
│    - tsc -p tsconfig.webview.json (webview types)          │
│    - vite build (webview assets)                           │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 9. PACKAGE VSIX                                             │
│    - vsce package --no-dependencies                         │
│    - Output: out/lumo-orchestrator-{version}.vsix          │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 10. INSPECT VSIX                                            │
│     - Unzip + verify contents                               │
│     - package.json version matches                          │
│     - CHANGELOG.md included                                 │

## Manifesto de Distribuição

Gerado em `out/distribution-manifest-{version}.json`:

```json
{
  "project": "lumo-orchestrator",
  "version": "0.1.0",
  "generatedAt": "2026-10-12T10:00:00.000Z",
  "commitHash": "a1b2c3d4...",
  "gitTag": "v0.1.0",
  "releaseRunId": "018f3e8a-7b2c-4d5e-9f1a-2b3c4d5e6f7g",
  "vsix": {
    "filename": "lumo-orchestrator-0.1.0.vsix",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "sizeBytes": 2847392
  },
  "changelog": {
    "recordsCount": 47,
    "merkleRoot": "sha256:...",
    "recordsHash": "sha256:..."
  },
  "validations": {
    "versionUnique": true,
    "consistency": true,
    "changelogComplete": true,
    "reconciliation": { "passed": true, "discrepancies": 0 },
    "reviews": { "required": 3, "completed": 3 },
    "tests": { "suite": "full", "passed": 142, "failed": 0 },
    "security": { "credentialsScan": "clean", "secretsScan": "clean" },
    "build": { "typescript": "ok", "webview": "ok" },
    "vsixInspection": "ok"
  },
  "approvals": [
    { "role": "architect", "agentId": "nemotron-3-ultra", "timestamp": "..." },
    { "role": "security", "agentId": "nemotron-3.5-super-vl", "timestamp": "..." },
    { "role": "human", "userId": "owner", "timestamp": "..." }
  ],
  "buildInfo": {
    "nodeVersion": "20.10.0",
    "typescriptVersion": "5.3.3",
    "vscodeVersion": "1.85.0",
    "platform": "win32"
  }

## Histórico de Versões

Armazenado em `.lumo/releases/history.json`:

```json
{
  "versions": [
    {
      "version": "0.1.0",
      "generatedAt": "2026-10-12T10:00:00Z",
      "commitHash": "a1b2c3d4...",
      "gitTag": "v0.1.0",
      "vsixHash": "sha256:...",
      "manifestHash": "sha256:...",
      "status": "active",
      "changelogRecords": 47,
      "approvals": 3,
      "testsPassed": 142,
      "revoked": false,
      "revocationReason": null
    }
  ],
  "lastVersion": "0.1.0",
  "totalVersions": 1
}
```

### Status de Versão
- `active` — Versão atual válida
- `revoked` — Revogada (problema crítico), mantida para rastreabilidade
- `superseded` — Substituída por versão posterior
- `discontinued` — Descontinuada (ex: branch de manutenção antiga)

**Versões com problemas NÃO são apagadas** — marcadas como `revoked`/`superseded`.

---

## Proteção contra Empacotamento Indevido (§18.2)

### Camadas de Defesa
1. **ReleaseEngine** — Validações determinísticas no código (não prompts)
2. **GitHub Actions** — `release.yml` required check no branch protection
3. **Branch Protection** — `main` requer PR + reviews + CI passing
4. **Git Hooks** — `pre-push` valida versão (mas não confiável sozinho)
5. **Manifest Assinado** — cosign/sigstore (futuro)
6. **Auditoria Noturna** — GitHub Actions `schedule` verifica integridade

### Bypass Conhecidos e Mitigações
| Bypass | Mitigação |
|--------|-----------|
| `git push --no-verify` | Branch protection + required CI |
| `vsce package` manual | `vsce` não no PATH; script `release` único entry point |
| Editar `package.json` version | ReleaseEngine valida consistência tag/history |
| Tag local `v0.1.0` + push | Remote tag check + history store check |
| Modificar arquivos pós-validação | Workspace lock durante release + re-validação |

---

## Rollback / Revogação

```bash
# Revogar versão (mantém histórico)
npm run release -- --revoke 0.1.0 --reason "Critical security flaw"

# Gera nova versão patch com correção
npm run release -- --version 0.1.1
```

Revogação:
- Marca versão como `revoked` no history
- Adiciona record `category: "reversal"` no changelog
- Não remove VSIX/manifesto (rastreabilidade)
- Alerta em UI sobre versão revogada
}
```

---

## Validação Pós-Empacotamento (§18.4)

Após gerar VSIX, `ContentInspector` verifica:
1. **Conteúdo**: Lista arquivos vs. `package.json` `files` field
2. **Versão interna**: `package.json` dentro do VSIX = versão esperada
3. **CHANGELOG.md**: Presente e corresponde aos records
4. **Ausência segredos**: Scan por padrões de credenciais
5. **Hash VSIX**: SHA256 calculado e registrado no manifesto
6. **Assinatura** (opcional): cosign/sigstore se configurado
│     - No sensitive files                                    │
│     - Size limits                                           │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 11. GENERATE MANIFEST                                       │
│     - distribution-manifest-{version}.json                  │
│     - SHA256 VSIX                                           │
│     - All validation results                                │
│     - Approvals, test results, build info                   │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 12. GIT TAG & COMMIT                                        │
│     - git tag -a v{version} -m "Release {version}"         │
│     - git commit (changelog + manifest + version bump)     │
│     - git push origin main --tags (se autorizado)          │
└──────────────────────────┬──────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ 13. RECORD IN HISTORY                                       │
│     - VersionHistoryStore.add({version, manifest, vsix})   │
└─────────────────────────────────────────────────────────────┘
```