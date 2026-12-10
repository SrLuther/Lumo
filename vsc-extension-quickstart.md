# Quickstart: Lumo Orchestrator Development

## Pré-requisitos

- Node.js 20 LTS+
- Visual Studio Code 1.85+
- Git 2.40+

## Setup Inicial

```bash
# 1. Clonar repositório
git clone https://github.com/SrLuther/Lumo.git
cd Lumo

# 2. Instalar dependências
npm install

# 3. Instalar Git hooks
npm run install-hooks

# 4. Compilar
npm run compile
npm run compile:webview

# 5. Executar testes
npm test
```

## Desenvolvimento

### Iniciar Extensão (F5)
1. Abrir VS Code na pasta do projeto
2. Pressionar `F5` → abre nova janela VS Code com extensão carregada
3. Abrir painel Lumo na Activity Bar (`Ctrl+Alt+L`)

### Watch Mode (Recompilação Automática)
```bash
# Terminal 1: Extension
npm run watch

# Terminal 2: Webview
npm run watch:webview
```

### Testes
```bash
# Unitários + cobertura
npm run test:coverage

# Integração (requer VS Code)
npm run test:integration

# E2E (completo)
npm run test:e2e

# Segurança
npm run test:security
```

### Lint/Format
```bash
npm run lint        # Verificar
npm run lint:fix    # Corrigir auto
npm run format      # Prettier
```

## Changelog Provisório (Durante Desenvolvimento)

```bash
# Registrar intenção de alteração
npm run provisional-changelog -- record \
  --task-id=task-001 \
  --title="Adicionar nova feature" \
  --description="Implementa feature X" \
  --rationale="Necessária para Y" \
  --category=addition \
  --files-created=src/nova-feature.ts \
  --files-modified=src/existente.ts

# Verificar integridade
npm run provisional-changelog -- verify

# Gerar CHANGELOG.md
npm run provisional-changelog -- generate
```

## Release Oficial

```bash
# Dry-run (validações apenas)
npm run release -- --dry-run

# Release real (executa 20 validações, empacota VSIX, cria tag)
npm run release

# Release com versão específica
npm run release -- --version 0.2.0

# Release sem push de tag
npm run release -- --no-push
```

## Estrutura de Pastas Principais

```
src/
├── core/           # Núcleo: ativação, DI, eventos, config
├── providers/      # Abstração + adapters provedores IA
├── orchestrator/   # Planejamento, seleção, delegação
├── workers/        # Ferramentas, permissões, isolamento
├── guardian/       # Segurança, auditoria, aprovação
├── memory/         # Persistência, contexto, ADRs
├── studio/         # Webview UI (React + Vite)
├── changelog/      # Registro obrigatório + reconciliação
├── release/        # Validação + empacotamento VSIX
└── shared/         # Utilitários compartilhados
```

## Debugging

### Logs da Extensão
- Abrir Output Channel: "Lumo Orchestrator"
- Logs estruturados com nível configurável

### Debug no VS Code
- `F5` → Extension Host com source maps
- Breakpoints em `.ts` funcionam diretamente
- Console integrado mostra logs

### Inspecionar Webview
- `Ctrl+Shift+I` na webview aberta
- DevTools do Chromium para React/TypeScript

## Problemas Comuns

| Problema | Solução |
|----------|---------|
| Extensão não ativa | Verificar `out/extension.js` existe (`npm run compile`) |
| Webview não carrega | Verificar `out/webview/` (`npm run compile:webview`) |
| Testes falham | `npm run compile` antes de testar |
| Git hooks não rodam | `npm run install-hooks` |
| TypeScript errors | `npx tsc --noEmit` para ver erros completos |

## Scripts Úteis

```bash
# Verificar versão atual
node -p "require('./package.json').version"

# Listar módulos registrados
node -e "console.log(Object.keys(require('./src/core/container.js').Tokens))"

# Verificar integridade changelog
npm run provisional-changelog -- verify

# Gerar ADRs
npm run generate-adrs
```

## Recursos

- [Documentação da API VS Code](https://code.visualstudio.com/api)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vitest Guide](https://vitest.dev/guide/)
- [React + Vite](https://vitejs.dev/guide/)
- [Zod Validation](https://zod.dev/)