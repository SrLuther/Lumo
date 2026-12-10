# Requisitos do Lumo Orchestrator

## 1. Identidade do Projeto

| Atributo | Valor |
|----------|-------|
| Nome | Lumo Orchestrator |
| Nome Simplificado | Lumo |
| Categoria | Plataforma de desenvolvimento assistido por IA multiagente |
| Ambiente Principal | Visual Studio Code |
| Formato Distribuição | VSIX |
| Repositório | https://github.com/SrLuther/Lumo.git |
| Branch Principal | main |
| Idioma Inicial | Português brasileiro |
| Disponibilidade | Uso privado e restrito |

## 2. Princípios de Desenvolvimento

- Modularidade
- Escalabilidade
- Segurança
- Transparência
- Independência tecnológica
- Independência de provedores de IA
- Independência de linguagens
- Personalização
- Rastreabilidade integral
- Responsabilidade operacional
- Recuperação de falhas
- Evolução contínua
- Documentação permanente
- Versionamento rigoroso

## 3. Objetivo Principal

Construir extensão VS Code que administre múltiplos modelos de IA via orquestrador central. Usuário interage com única interface; orquestrador interpreta, planeja, delega, supervisiona, consolida e registra tudo.

## 4. Tecnologias Iniciais

- TypeScript, Node.js, VS Code Extension API, Webview API
- Git, Git Worktrees
- APIs compatíveis OpenAI (NVIDIA inicial)
- VS Code SecretStorage
- @vscode/vsce para empacotamento
- Testes automatizados (Vitest, @vscode/test-electron)
- CI/CD (GitHub Actions)

## 5. Suporte a Linguagens

Arquitetura independente de linguagem. Preparado para: C, C++, C#, Python, JavaScript, TypeScript, HTML, CSS, PHP, SQL, Java, Kotlin, Rust, Go, Ruby, Lua, PowerShell, Bash, JSON, YAML, XML, INI, Markdown e futuras.

Sistema detecta características do projeto: linguagens, frameworks, dependências, gerenciadores, compiladores, ferramentas de teste/análise, estrutura, configs, documentação.

## 6. Módulos Arquiteturais

Ver [ARCHITECTURE.md](architecture.md) para detalhes de cada módulo:
1. Lumo Core
2. Lumo Providers
3. Lumo Orchestrator
4. Lumo Workers
5. Lumo Guardian
6. Lumo Memory
7. Lumo Studio
8. Lumo Changelog (crítico)
9. Lumo Release (crítico)

## 7. Independência de Provedores

Camada de abstração `ProviderAdapter`. Inicial: NVIDIA. Futuro: OpenAI, Anthropic, Google, DeepSeek, OpenRouter, Ollama, LM Studio, custom, locais.

## 8. Integração NVIDIA Inicial

- Base URL: https://integrate.api.nvidia.com/v1
- Auth: API Key no SecretStorage
- 5 modelos candidatos com especialidades definidas
- Identificadores e capacidades a validar via API real

## 9. Gerenciador de Modelos

CRUD completo: cadastrar, remover, ativar, desativar, configurar, testar, definir especialidades/prioridades/limites, consultar métricas. Sem limite fixo de modelos.

## 10. Seleção Inteligente de Agentes

Critérios: natureza tarefa, complexidade, linguagem, especialidades, capacidades, contexto, disponibilidade, limites, desempenho histórico, velocidade, consumo, dependências, permissões, preferências.

Distinção clara: Provedor ≠ Modelo ≠ Agente ≠ Sessão ≠ Tarefa ≠ Subtarefa.

## 11. Níveis de Autonomia

| Modo | Permite | Não Permite |
|------|---------|-------------|
| Consultivo | Analisar, investigar, explicar, sugerir, planejar | Alterar arquivos |
| Supervisionado | Planejar, solicitar autorizações, apresentar alternativas, executar autorizadas | Executar sem aprovação |
| Autônomo | Decisões técnicas, selecionar modelos, distribuir tarefas, modificar arquivos, executar comandos, testar, corrigir, revisar | Operações configuradas como críticas |

Autonomia NÃO desativa changelog, auditoria, segurança, versionamento.

## 12. Execução Simultânea

Múltiplas tarefas paralelas. Limite inicial: 3 agentes simultâneos (configurável). Filas, prioridades, dependências, cancelamento, pausa/retomada, tentativas controladas, recuperação, substituição, isolamento, prevenção conflitos, consolidação.

Git Worktrees para isolamento. Nenhuma integração automática com conflitos não resolvidos.

## 13. Ferramentas dos Agentes

Arquitetura extensível. Inicial: listagem, pesquisa, leitura, criação, edição, remoção, diff, comandos, compilação, testes, logs, Git, docs, dependências.

Toda ferramenta: ID, descrição, schema parâmetros, validação, permissões, erro handling, registro execução, limites, resultado estruturado.

Execução mediada pela extensão — sem acesso irrestrito ao SO.

## 14. Memória e Contexto

Memória independente por projeto. Armazena: arquitetura, docs, regras, decisões, histórico, preferências, dependências, problemas, testes, infos relevantes.

Seleção inteligente de contexto (evita enviar arquivos desnecessários). Futuro: embeddings + busca semântica. Inicial não depende de serviço externo vetorial.

## 15. Interface Gráfica

Integrada ao VS Code. Moderna, minimalista, responsiva, organizada, intuitiva, compatível tema VS Code, pt-BR inicial, preparada i18n.

Áreas: Chat, Agentes, Tarefas, Modelos, Provedores, Autonomia, Aprovações, Histórico, Diff, Logs, Memória, Versões, Changelog, Auditoria, Info versão.

Acompanhar tarefas simultâneas sem perder chat principal.

## 16. Lumo Changelog — REQUISITO CRÍTICO

**Princípio**: Sem registro, não existe alteração aprovada. Sem auditoria, não existe nova versão. Sem validação, não existe VSIX oficial.

**Registro Imediato**: Durante execução, não só no fim. Intenção antes, resultado depois. Operações incompletas ficam identificadas.

**Campos Obrigatórios** (§16.3): ID único, task/subtask/session IDs, timestamps, versões, categoria, título, descrição, motivo, objetivo, resultados, agente, provedor, modelo, orquestrador, origem, arquivos (criados/modificados/removidos/renomeados), features afetadas, dependências, impactos, riscos, testes, revisão, aprovação, commit Git, branch, info reversão, estado, hash integridade.

**Categorias**: adição, melhoria, correção, refatoração, remoção, segurança, documentação, configuração, dependências, testes, desempenho, interface, arquitetura, compatibilidade, reversão, correção histórico.

**Alterações Externas**: Detectar manuais, outros agentes, extensões, ferramentas, scripts, Git, updates dependências. Reconciliação obrigatória antes de release.

**Auditoria Cruzada Git**: Comparar records ↔ commits ↔ diff real ↔ working tree. Divergência bloqueia versão.

**Revisão Independente**: Agente diferente do implementador revisa código, alterações, fidelidade docs, changelog, testes, impactos, segurança. IA complementa, não substitui verificações determinísticas.

**Proteção Histórico**: Cumulativo, cronológico. Correções = novo record associado. Append-only, UUIDs, hashes encadeados, encadeamento, histórico Git, manifestos, backups, detecção adulteração.

**Dois Níveis**: Changelog legível (humano) + Registro técnico auditoria (automatizado). CHANGELOG.md gerado dos records validados.

**Falhas no Registro**: Interrompe operações, preserva info, identifica incompletas, bloqueia aprovação/integração/VSIX, informa problema, exige regularização. Princípio: falha segura.

## 17. Versionamento Obrigatório

SemVer: MAJOR.MINOR.PATCH. Exemplos: 0.1.0, 0.1.1, 0.2.0, 1.0.0.

MAJOR: incompatível/estrutural. MINOR: feature compatível. PATCH: fix/compatível. Pré-1.0.0: MINOR = breaking, PATCH = fix.

Cada alteração = record próprio. VSIX oficial = versão inédita. Não reutilizar versão. Não substituir VSIX mesmo versão.

Consistência: package.json, manifest, changelog, history, VSIX filename, Git tag, distribution manifest, UI. Inconsistência = bloqueio.

## 18. Lumo Release — Geração Controlada VSIX

Distribuição: `.vsix` (ex: `lumo-orchestrator-0.1.0.vsix`). Apenas via processo controlado.

**Verificações Obrigatórias** (20 itens §18.1) — todas devem passar.

**Proteção Empacotamento Indevido**: Scripts oficiais, hooks, validações, CI, manifestos, assinaturas. Não confiar só em docs/hooks locais.

**Manifesto Distribuição**: Projeto, versão, data, commit, tag, release run ID, SHA256 VSIX, hash changelog, resultados validações/testes, aprovações, build info, filename.

**Validação Pós-Empacotamento**: Inspecionar conteúdo, confirmar versão, verificar arquivos, confirmar changelog incluído, ausência segredos, calcular hash, verificações finais, registrar geração.

**Histórico Versões**: Permanente. Consultar: versão, data, alterações, agentes, modelos, revisores, testes, aprovações, commit, tag, hash VSIX, situação, info reversão. Versões com problemas = revogadas/substituídas/descontinuadas (não apagadas).

## 19. Repositório GitHub

https://github.com/SrLuther/Lumo.git, branch `main`. Privado inicialmente. Verificar visibilidade antes de push. Não alterar visibilidade auto. Não publicar sem autorização.

## 21. Documentação Obrigatória

Arquivos iniciais: README.md, ARCHITECTURE.md, REQUIREMENTS.md, ROADMAP.md, SECURITY.md, CHANGELOG.md, AGENTS.md, CONTRIBUTING.md, VERSIONING.md, RELEASE.md, AUDIT.md, TESTING.md, .gitignore.

ADRs para decisões arquiteturais. Docs em pt-BR. Evoluem com código. Docs desatualizadas = bloqueio release.

## 22. Testes Obrigatórios

Estratégia: unitários, integração, VS Code, segurança, provedores, permissões, concorrência, recuperação, isolamento, versionamento, auditoria, changelog, empacotamento.

Testes específicos de bloqueio (devem falhar se proteção não funcionar):
- Alteração sem registro → bloqueia release
- Alteração manual não registrada → bloqueia
- Alteração dias antes não registrada → bloqueia
- Versão duplicada → bloqueia
- Versão inconsistente → bloqueia
- Changelog adulterado → identificado
- Revisão pendente → bloqueia
- Teste falha → bloqueia
- Alteração pós-validação → invalida aprovação
- Falha armazenamento registro → impede conclusão tarefa
- Interrupção inesperada → não elimina rastreabilidade
- Registro incorreto → identificado
- VSIX incompatível manifesto → rejeitado

## 23. Ordem de Implementação

Ver [ROADMAP.md](roadmap.md) para detalhes por etapa.

Etapa 0: Fundação e governança (repo, docs, policies, Git, versionamento, critérios aceitação)
Etapa 1: Changelog, auditoria, release (registro, reconciliação, validações, bloqueios, manifestos)
Etapa 2: Núcleo extensão (TS, ativação, config, comunicação, diagnósticos)
Etapa 3: Provedores e modelos (NVIDIA, SecretStorage, gerenciamento, conectividade, capacidades)
Etapa 4: Orquestração (planejamento, distribuição, seleção, filas, simultâneo, contingência)
Etapa 5: Ferramentas e segurança (leitura/edição, comandos, permissões, isolamento, revisões, testes)
Etapa 6: Interface gráfica (chat, painéis, tarefas, configs, aprovações, histórico, changelog, diagnósticos)
Etapa 7: Memória e inteligência evolutiva (contexto persistente, memória projeto, métricas, seleção aprimorada)

Changelog/auditoria/versionamento ANTES da primeira versão oficial.

## 24. MVP — Primeira Versão Funcional

Prioridades: estrutura básica, ativação VS Code, chat inicial, config segura NVIDIA, gerenciamento modelos básico, conectividade, comunicação modelos, orquestração básica, ferramentas controladas, permissões configuráveis, registro obrigatório alterações, auditoria, versionamento, VSIX controlado, testes automatizados.

Versão 0.1.0 condicionada a aprovação de todos critérios.

## 25. Regras para Todos Agentes

1. Compreender contexto antes de alterar
2. Consultar documentação
3. Respeitar arquitetura
4. Respeitar permissões
5. Registrar intenção
6. Identificar sessão/modelo
7. Registrar todas alterações
8. Documentar motivos
9. Executar testes aplicáveis
10. Informar limitações
11. Identificar riscos
12. Preservar funcionalidades
13. Não inventar resultados
14. Não declarar testes sem executar
15. Não ocultar falhas
16. Não omitir alterações
17. Não modificar records anteriores silenciosamente
18. Não gerar versões duplicadas
19. Não contornar auditoria
20. Não gerar VSIX fora processo oficial
21. Não publicar sem autorização

Incorporadas em AGENTS.md e fiscalizadas automatizadas quando possível.

## 26. Critérios Fundamentais de Aceitação

Alteração concluída quando:
- Identificada
- Responsável identificado/origem regularizada
- Motivo documentado
- Arquivos afetados registrados
- Diffs reais reconciliados
- Testes obrigatórios aprovados
- Revisões necessárias concluídas
- Permissões respeitadas
- Changelog consistente
- Sem pendências impeditivas

Versão oficial só quando todas alterações registradas e validadas. VSIX gerado ≠ versão legítima. Legítima = aprovada integralmente pelo Lumo Release.

## 27. Diretriz Central

**SEM REGISTRO, NÃO EXISTE ALTERAÇÃO APROVADA.**
**SEM AUDITORIA, NÃO EXISTE NOVA VERSÃO.**
**SEM VALIDAÇÃO, NÃO EXISTE NOVO VSIX OFICIAL.**

Não desativável por configurações, preferências ou decisões operacionais. Alteração futura = apresentação explícita ao proprietário.

Estratégia: main protegida, branches dev/task, worktrees, commits rastreáveis, reviews, tags versão, histórico releases, recuperação, CI.

## 20. Segurança

Requisito estrutural. Mecanismos: credenciais seguras, controle acesso arquivos, restrição diretórios, validação paths, proteção fora workspace, controle comandos, proteção operações destrutivas, limites execução, isolamento agentes, proteção injection, proteção vazamento, auditoria, recuperação, controle permissões.

Conteúdos externos = não confiáveis. Instruções neles não substituem políticas. Operações críticas = autorização explícita. Autônomo ≠ acesso irrestrito.