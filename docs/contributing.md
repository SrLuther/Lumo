# Guia de Contribuição — Lumo Orchestrator

## Princípios

- **Qualidade sobre velocidade** — Código revisado, testado, documentado
- **Rastreabilidade total** — Toda alteração registrada no changelog
- **Segurança primeiro** — Guardian valida antes de merge
- **Documentação viva** — Docs atualizadas junto com código

---

## Fluxo de Desenvolvimento

### 1. Preparação
```bash
# Clonar e configurar
git clone https://github.com/SrLuther/Lumo.git
cd Lumo
npm install
npm run install-hooks  # Instala pre-commit hooks
```

### 2. Branch de Trabalho
```bash
# Sempre partir de main atualizada
git checkout main
git pull origin main
git checkout -b task/descricao-curta  # ou fix/, feat/, refactor/, docs/
```

### 3. Desenvolvimento
- Escrever código + testes + documentação
- `npm run lint` e `npm run test` passando
- Commits pequenos e atômicos
- Mensagens de commit convencionais:
  ```
  tipo(escopo): descrição curta

  Corpo explicando o quê e porquê (se necessário)

  Refs: #issue-number
  Changelog: addition|improvement|fix|refactor|removal|security|docs|config|deps|test|perf|ui|arch|compat|reversal|history_correction
  ```

### 4. Changelog Provisório (Durante Desenvolvimento)
```bash
# Registrar intenção de alteração
npm run provisional-changelog -- --intention "task-123" --title "Adicionar feature X" --category addition
```

### 5. Push e Pull Request
```bash
git push origin task/descricao-curta
# Abrir PR no GitHub
```

### 6. Validações Obrigatórias no PR
- ✅ CI passa (lint, typecheck, test)
- ✅ Code review aprovado (mínimo 1 reviewer)
- ✅ Changelog record criado/validado
- ✅ Testes de integração relevantes passam
- ✅ Sem conflitos com main

### 7. Merge
- Squash and merge (ou rebase + merge)
- Branch deletada após merge
- Tag de versão criada **apenas** via `npm run release`

---

## Padrões de Código

### TypeScript
- `strict: true` — sem `any` implícito
- Interfaces sobre types para contratos públicos
- Zod schemas para validação runtime
- Error handling explícito (Result types ou exceptions tipadas)
- Async/await — evitar Promise chains

### Arquitetura
- Seguir estrutura de módulos (`src/{core,providers,orchestrator,...}`)
- Injeção de dependência via Container manual
- EventBus para comunicação assíncrona
- Ferramentas via ToolRegistry (não chamadas diretas)

### Testes
- Unitários: `tests/unit/` — rápidos, isolados, mockados
- Integração: `tests/integration/` — com VS Code real
- E2E: `tests/e2e/` — cenários completos
- Cobertura mínima: 80% statements, 70% branches

### Documentação
- JSDoc em todas exports públicas
- README atualizado se nova funcionalidade visível ao usuário
- ADR para decisões arquiteturais significativas
- CHANGELOG.md **não editar manualmente** — gerado automaticamente

---

## Convenção de Commits

| Tipo | Descrição | Changelog Category |
|------|-----------|-------------------|
| `feat` | Nova funcionalidade | `addition` |
| `improve` | Melhoria compatível | `improvement` |
| `fix` | Correção de bug | `fix` |
| `refactor` | Refatoração sem mudança comportamento | `refactor` |
| `remove` | Remoção código/feature | `removal` |
| `security` | Segurança | `security` |
| `docs` | Documentação | `documentation` |
| `config` | Configurações | `configuration` |
| `deps` | Dependências | `dependencies` |
| `test` | Testes | `tests` |
| `perf` | Performance | `performance` |
| `ui` | Interface | `ui` |
| `arch` | Arquitetura | `architecture` |
| `compat` | Compatibilidade | `compatibility` |
| `revert` | Reversão | `reversal` |
| `chore` | Manutenção (build, deps, etc.) | — (sem changelog) |

---

## Regras de Release

**Apenas** via processo oficial:
```bash
npm run release  # Executa ReleaseEngine com 20 validações
```

**Nunca**:
- `vsce package` direto
- Editar `package.json` version manualmente para release
- Criar tag Git manualmente para release
- Publicar VSIX sem passar pelo ReleaseEngine

---

## Code Review Checklist

### Obrigatório
- [ ] Alteração registrada no changelog (intenção + resultado)
- [ ] Testes passam (unit + integration relevantes)
- [ ] Lint/typecheck sem erros
- [ ] Documentação atualizada (JSDoc, README, ADR se aplicável)
- [ ] Segurança: sem credenciais, path traversal, command injection
- [ ] Permissões: operações críticas têm aprovação
- [ ] Changelog record completo (campos §16.3)

### Recomendado
- [ ] Performance: sem regressão significativa
- [ ] Compatibilidade: não quebra API pública
- [ ] Observabilidade: logs/métricas adequadas
- [ ] Tratamento de erro: casos de falha cobertos

---

## Ambiente de Desenvolvimento

### VS Code Extensions Recomendadas (`.vscode/extensions.json`)
- `dbaeumer.vscode-eslint`
- `esbenp.prettier-vscode`
- `usernamehw.errorlens`
- `streetsidesoftware.code-spell-checker`

### Settings (`.vscode/settings.json`)
```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "vitest.enable": true
}
```

---

## Dúvidas e Suporte

- Issues: GitHub Issues (apenas para bugs/features — não para dúvidas gerais)
- Discussões: GitHub Discussions
- Segurança: Reporte privado via `security@` (se configurado) ou issue privado

---

## Licença e Direitos

Projeto **privado e restrito**. Todas as contribuições tornam-se propriedade do projeto sob os termos de uso interno. Não há concessão de licença pública.