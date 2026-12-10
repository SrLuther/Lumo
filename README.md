# Lumo Orchestrator

Plataforma de desenvolvimento de software assistido por inteligência artificial com arquitetura multiagente.

## Visão Geral

O **Lumo Orchestrator** é uma extensão para Visual Studio Code que administra múltiplos modelos de inteligência artificial através de um agente orquestrador central. O usuário interage com uma única interface de conversação enquanto o orquestrador coordena planejamento, delegação, execução e supervisão de tarefas complexas.

## Características Principais

- **Orquestração Multiagente**: Um orquestrador central interpreta solicitações, planeja, decompose tarefas e delega para agentes especializados
- **Independência de Provedores**: Suporte a NVIDIA, OpenAI, Anthropic, Google, DeepSeek, OpenRouter, Ollama, LM Studio e modelos locais
- **Níveis de Autonomia**: Consultivo, Supervisionado e Autônomo — controle granular sobre o que os agentes podem fazer
- **Execução Paralela**: Múltiplos agentes executando simultaneamente com isolamento via Git Worktrees
- **Segurança Integrada**: Guardian fiscaliza permissões, audita operações e exige aprovações para ações críticas
- **Memória Persistente**: Contexto por projeto com histórico de decisões, ADRs e preferências
- **Changelog Obrigatório**: Registro automatizado, verificável e imutável de todas as alterações
- **Release Controlado**: Geração de VSIX com 20+ validações obrigatórias antes do empacotamento

## Arquitetura Modular

```
src/
├── core/           # Núcleo: inicialização, config, eventos, lifecycle
├── providers/      # Abstração + adapters para provedores de IA
├── orchestrator/   # Planejamento, seleção, delegação, supervisão
├── workers/        # Ferramentas, permissões, isolamento, execução
├── guardian/       # Segurança, auditoria, aprovação, revisão
├── memory/         # Persistência, contexto, ADRs, embeddings
├── studio/         # Interface Webview (React + Vite)
├── changelog/      # Registro obrigatório + reconciliação Git
├── release/        # Validação + empacotamento VSIX controlado
└── shared/         # Utilitários compartilhados
```

## Requisitos

- Visual Studio Code ^1.85.0
- Node.js ^20.10.0
- Git ^2.40.0

## Instalação (Desenvolvimento)

```bash
# Clonar repositório
git clone https://github.com/SrLuther/Lumo.git
cd Lumo

# Instalar dependências
npm install

# Compilar
npm run compile
npm run compile:webview

# Executar testes
npm test

# Empacotar VSIX
npm run package
```

## Configuração Inicial

1. Abra o VS Code na pasta do projeto
2. Pressione `F5` para iniciar a extensão em modo de desenvolvimento
3. Configure a chave de API NVIDIA em `Configurações > Lumo > Providers > NVIDIA`
4. Abra o painel Lumo na Activity Bar (`Ctrl+Alt+L`)

## Documentação

- [Arquitetura](docs/architecture.md)
- [Requisitos](docs/requirements.md)
- [Roadmap](docs/roadmap.md)
- [Segurança](docs/security.md)
- [Changelog](docs/changelog.md)
- [Agentes](docs/agents.md)
- [Contribuindo](docs/contributing.md)
- [Versionamento](docs/versioning.md)
- [Release](docs/release.md)
- [Auditoria](docs/audit.md)
- [Testes](docs/testing.md)
- [ADRs](docs/adr/)

## Versionamento

Este projeto segue [Versionamento Semântico](https://semver.org/lang/pt-BR/).
Veja [VERSIONING.md](docs/versioning.md) para detalhes.

## Licença

Uso privado e restrito. Todos os direitos reservados.

## Repositório

https://github.com/SrLuther/Lumo.git