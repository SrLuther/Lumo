# Versionamento do Lumo Orchestrator

## Semantic Versioning (SemVer)

Formato: **MAJOR.MINOR.PATCH**

Exemplos:
- `0.1.0` — Versão inicial de desenvolvimento
- `0.1.1` — Patch (fix compatível)
- `0.2.0` — Minor (feature compatível)
- `1.0.0` — Primeira versão estável
- `1.0.1` — Patch pós-1.0
- `1.1.0` — Minor pós-1.0
- `2.0.0` — Breaking change

---

## Regras de Classificação

### MAJOR (X.0.0)
- Alterações **incompatíveis** com versão anterior
- Mudanças estruturais significativas
- Remoção de APIs públicas
- Mudança de comportamento que quebra dependentes
- **Pré-1.0.0**: Qualquer breaking change = MAJOR

### MINOR (0.X.0)
- Novas funcionalidades **compatíveis** (backward-compatible)
- Adição de APIs públicas
- Melhorias que não quebram existente
- **Pré-1.0.0**: MINOR = breaking change permitido (ecossistema instável)

### PATCH (0.0.X)
- Correções de bugs **compatíveis**
- Melhorias internas sem mudança de API
- Otimizações, refatorações seguras
- Atualizações de documentação
- **Sempre** backward-compatible

---

## Versionamento Pré-1.0.0

| Versão | Significado |
|--------|-------------|
| `0.1.0` | Primeira versão funcional (MVP) |
| `0.1.x` | Patches no MVP |
| `0.2.0` | Nova feature set (pode breaking) |
| `0.x.0` | Iterações de desenvolvimento |
| `1.0.0` | API estável, garantia compatibilidade |

**Regra**: Antes de 1.0.0, **MINOR pode ser breaking**. Documentar claramente no changelog.

---

## Consistência Obrigatória

O número de versão **deve ser idêntico** em:

| Local | Verificação |
|-------|-------------|
| `package.json` | `version` field |
| Extension Manifest | `package.json` (mesmo arquivo) |
| CHANGELOG.md | Header da versão |
| Version History | `VersionHistoryStore` |
| VSIX Filename | `lumo-orchestrator-{version}.vsix` |
| Git Tag | `v{version}` (ex: `v0.1.0`) |
| Distribution Manifest | `distribution-manifest-{version}.json` |
| UI (About/Status) | `ConfigManager.getVersion()` |

**Qualquer inconsistência = bloqueio total do release** (ReleaseEngine valida).

---

## Processo de Versionamento

### 1. Desenvolvimento (main branch)
- Versão em `package.json` = próxima versão planejada (ex: `0.1.0-dev`)
- Commits não alteram versão

### 2. Preparação Release
```bash
# Script oficial valida tudo e incrementa versão
npm run release
```

### 3. ReleaseEngine Executa
1. Valida versão única (não existe tag local/remoto, não no history)
2. Valida consistência package.json ↔ tag ↔ history
3. Valida SemVer ordering (nova > última)
4. Gera changelog para versão
5. Roda testes + compilação
6. Empacota VSIX
7. Inspeciona VSIX
8. Gera manifesto distribuição
9. Cria tag Git `v{version}`
10. Atualiza `package.json` para próxima versão `-dev`
11. Push tag + commits (se autorizado)

### 4. Pós-Release
- VSIX em `out/lumo-orchestrator-{version}.vsix`
- Manifesto em `out/distribution-manifest-{version}.json`
- Histórico atualizado em `.lumo/releases/history.json`
- CHANGELOG.md atualizado

---

## Proibido

- ❌ Reutilizar versão oficial já gerada (mesmo se não publicada)
- ❌ Substituir VSIX existente com mesmo número de versão
- ❌ Pular validações do ReleaseEngine
- ❌ Editar `package.json` version manualmente para release
- ❌ Criar tag Git `v{version}` manualmente
- ❌ Publicar VSIX sem aprovação ReleaseEngine

---

## Versionamento de Componentes Internos

| Componente | Esquema |
|------------|---------|
| Extension API | SemVer (público) |
| Provider Adapters | SemVer (interno, via ProviderRegistry) |
| Tool Schemas | SemVer (breaking = nova major tool version) |
| Changelog Record Format | Versionado no `integrity.manifest.json` |
| Memory Schema | Migração via `ConfigManager.migration` |
| ADR Format | Não versionado (append-only) |

---

## Hotfix Process

Para correção urgente em versão já released:

```bash
# 1. Branch de hotfix a partir da tag
git checkout v0.1.0
git checkout -b hotfix/descricao

# 2. Corrigir + testar
# 3. Release patch (automático incrementa PATCH)
npm run release  # Gera 0.1.1

# 4. Merge hotfix → main (se necessário)
git checkout main
git merge hotfix/descricao
```

---

## Depreciação e Remoção

1. **Depreciate** (MINOR): Marcar como deprecated, manter funcional, avisar no changelog
2. **Remover** (MAJOR): Próxima major remove completamente
3. Mínimo 1 versão MINOR entre depreciação e remoção
4. Documentar migração no ADR e CHANGELOG

---

## Versionamento de Configuração

`ConfigManager` suporta migração:
```typescript
interface ConfigMigration {
  fromVersion: string;
  toVersion: string;
  migrate: (config: unknown) => unknown;
}
```
- Executada automaticamente no startup se versão config < versão extensão
- Testes de migração obrigatórios