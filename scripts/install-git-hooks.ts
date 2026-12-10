#!/usr/bin/env tsx
/**
 * Script para instalar Git hooks do Lumo
 */

import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Command } from 'commander';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = join(__dirname, '..');
const GIT_HOOKS_DIR = join(PROJECT_ROOT, '.git', 'hooks');

const program = new Command();

program
  .name('install-git-hooks')
  .description('Install Lumo Git hooks')
  .version('0.0.1')
  .option('--force', 'Overwrite existing hooks')
  .action(async (options) => {
    await installHooks(options.force);
  });

program.parse();

async function installHooks(force = false): Promise<void> {
  console.log('🔧 Installing Lumo Git hooks...');

  // Verificar se estamos em um repo Git
  try {
    await fs.access(join(PROJECT_ROOT, '.git'));
  } catch {
    console.error('❌ Not a Git repository. Run `git init` first.');
    process.exit(1);
  }

  // Criar diretório de hooks se não existir
  await fs.mkdir(GIT_HOOKS_DIR, { recursive: true });

  // Pre-commit hook
  const preCommitHook = `#!/bin/sh
# Lumo pre-commit hook
# Executa lint e testes rápidos antes de commit

echo "🔍 Running Lumo pre-commit checks..."

# Verificar se node_modules existe
if [ ! -d "node_modules" ]; then
  echo "⚠️  node_modules not found. Skipping checks."
  exit 0
fi

# Lint
echo "  → Running lint..."
npm run lint --if-present 2>/dev/null || npx eslint src --ext ts 2>/dev/null
if [ $? -ne 0 ]; then
  echo "❌ Lint failed. Commit aborted."
  echo "   Run 'npm run lint:fix' to auto-fix issues."
  exit 1
fi

# Typecheck
echo "  → Running typecheck..."
npx tsc --noEmit 2>/dev/null
if [ $? -ne 0 ]; then
  echo "❌ Typecheck failed. Commit aborted."
  exit 1
fi

# Testes unitários rápidos (apenas changelog/core)
echo "  → Running quick tests..."
npx vitest run tests/unit 2>/dev/null
if [ $? -ne 0 ]; then
  echo "❌ Tests failed. Commit aborted."
  exit 1
fi

echo "✅ Pre-commit checks passed"
exit 0
`;

  // Pre-push hook
  const prePushHook = `#!/bin/sh
# Lumo pre-push hook
# Validações adicionais antes de push

echo "🔍 Running Lumo pre-push checks..."

# Verificar se node_modules existe
if [ ! -d "node_modules" ]; then
  echo "⚠️  node_modules not found. Skipping checks."
  exit 0
fi

# Verificar se não há arquivos .env ou segredos sendo commitados
if git diff --cached --name-only | grep -E '\\.(env|key|pem)$' > /dev/null; then
  echo "❌ Potential secret files detected in commit:"
  git diff --cached --name-only | grep -E '\\.(env|key|pem)$'
  echo "   Remove these files from commit."
  exit 1
fi

# Verificar versão no package.json não foi alterada manualmente sem release
if git diff --cached --name-only | grep 'package.json' > /dev/null; then
  # Verificar se version mudou
  if git diff --cached package.json | grep -E '^\\+.*"version"' > /dev/null; then
    echo "⚠️  package.json version changed in commit."
    echo "   Ensure this is part of an official release (npm run release)."
  fi
fi

echo "✅ Pre-push checks passed"
exit 0
`;

  // Commit-msg hook (validar conventional commits)
  const commitMsgHook = `#!/bin/sh
# Lumo commit-msg hook
# Valida formato de commit message (Conventional Commits)

commit_msg_file="$1"
commit_msg=$(cat "$commit_msg_file")

# Padrão: tipo(escopo): descrição
# Tipos permitidos: feat, improve, fix, refactor, remove, security, docs, config, deps, test, perf, ui, arch, compat, revert, chore
pattern='^(feat|improve|fix|refactor|remove|security|docs|config|deps|test|perf|ui|arch|compat|revert|chore)(\\([a-z0-9_-]+\\))?: .+'

if ! echo "$commit_msg" | grep -qE "$pattern"; then
  echo "❌ Invalid commit message format."
  echo "   Expected: <type>(<scope>): <description>"
  echo "   Types: feat, improve, fix, refactor, remove, security, docs, config, deps, test, perf, ui, arch, compat, revert, chore"
  echo "   Example: feat(orchestrator): add task decomposition"
  exit 1
fi

# Verificar se tem linha em branco após header (para body)
if echo "$commit_msg" | head -1 | grep -q ':$'; then
  echo "⚠️  Commit message ends with colon. Consider adding body."
fi

exit 0
`;

  const hooks = [
    { name: 'pre-commit', content: preCommitHook },
    { name: 'pre-push', content: prePushHook },
    { name: 'commit-msg', content: commitMsgHook },
  ];

  for (const hook of hooks) {
    const hookPath = join(GIT_HOOKS_DIR, hook.name);
    
    try {
      const existing = await fs.readFile(hookPath, 'utf-8');
      if (!force && existing.includes('Lumo')) {
        console.log(`  ⏭️  ${hook.name} already installed (use --force to overwrite)`);
        continue;
      }
      if (!force && existing.trim() !== '') {
        console.log(`  ⚠️  ${hook.name} exists and is not empty. Use --force to overwrite.`);
        continue;
      }
    } catch {
      // Arquivo não existe, ok para criar
    }

    await fs.writeFile(hookPath, hook.content, { mode: 0o755 });
    console.log(`  ✅ ${hook.name} installed`);
  }

  console.log('\\n🎉 Git hooks installed successfully!');
  console.log('\\nHooks installed:');
  console.log('  • pre-commit: lint + typecheck + unit tests');
  console.log('  • pre-push: secret detection + version check');
  console.log('  • commit-msg: Conventional Commits validation');
  console.log('\\nTo bypass hooks (not recommended):');
  console.log('  git commit --no-verify');
  console.log('  git push --no-verify');
}