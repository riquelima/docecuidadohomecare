# Documentação

Uma pasta por domínio. Dentro de cada uma, `README.md` é a porta de entrada,
`ARCHITECTURE.md` descreve como o domínio é construído e `WORKFLOW.md` descreve
o processo operacional — quando o domínio tem um. Material de apoio fica em
`anexos/`; decisões formais, em `adrs/` com um `ADR_INDEX.md`.

## Produto

| pasta | o que documenta |
|---|---|
| [crm](crm/) | jornada comercial: leads, estudo, cenários, propostas e contratos |
| [pacientes](pacientes/) | agregado Paciente, Workspace do Paciente e plano assistencial |
| [profissionais](profissionais/) | cuidadoras, regimes de contratação e documentos do profissional |
| [escalas](escalas/) | EscalaEngine, EscalaValidator e Coverage Engine |
| [operacao](operacao/) | atendimentos, estados operacionais e execução do plantão |
| [financeiro](financeiro/) | competência, apuração, snapshot, fechamento, recebimentos e pagamentos |
| [document-platform](document-platform/) | SDP: registry, publisher, DDS, projeção e impressão |
| [documentos](documentos/) | templates de documento entregues ao cliente |
| [academia](academia/) | módulo de treinamento dentro do produto |
| [treinamento](treinamento/) | currículo, trilhas e conteúdo de origem da Academia |

## Plataforma

| pasta | o que documenta |
|---|---|
| [pocketbase](pocketbase/) | camada de acesso a dados, coleções e hooks de servidor |
| [autenticacao](autenticacao/) | tela de login e seu processo de reimplementação |
| [seguranca](seguranca/) | autorização em duas camadas, guardas de servidor e credenciais |
| [workflow](workflow/) | WorkflowEngine: definição, execução e contexto |
| [configuracoes](configuracoes/) | Configuration Engine e a cadeia sistema → perfil → usuário |
| [dashboard](dashboard/) | as 3 Zonas, matriz de KPIs e matriz de gráficos |
| [busca-global](busca-global/) | arquitetura da busca global |
| [smart-header](smart-header/) | header, sidebar e UserPopover |
| [design-system](design-system/) | component library, tokens e as ADRs do Design System |
| [design](design/) | folha de estilo do sistema de documentos |
| [architecture](architecture/) | ADRs transversais, diagramas e mockups |

## Salutis Agent OS

| pasta | o que documenta |
|---|---|
| [ai](ai/) | arquitetura, governança, identidade, canais e especificação de cada agente |

Comece por [`ai/AGENT-OS-ARCHITECTURE.md`](ai/AGENT-OS-ARCHITECTURE.md) para a
topologia, [`ai/GOVERNANCE-FREEZE.md`](ai/GOVERNANCE-FREEZE.md) para a regra de
governança vigente e [`ai/AGENT-CATALOG.md`](ai/AGENT-CATALOG.md) para quem é
quem.

## Governança e operação

| documento | o que traz |
|---|---|
| [governanca](governanca/) | padrões de desenvolvimento, fronteiras de módulo e engine, decisões arquiteturais |
| [governanca/PORTOES.md](governanca/PORTOES.md) | os portões de validação e como instalá-los |
| [governanca/AMBIENTE_OPERACIONAL.md](governanca/AMBIENTE_OPERACIONAL.md) | serviços, portas, configuração necessária e como subir |
| [governanca/BACKUP_E_RECUPERACAO.md](governanca/BACKUP_E_RECUPERACAO.md) | como tirar e como provar um backup do banco |
| [governanca/TESTES.md](governanca/TESTES.md) | o comando oficial, o que a suíte trava e o que ficou de fora |
| [governanca/ENCERRAMENTO_MIGRACAO.md](governanca/ENCERRAMENTO_MIGRACAO.md) | o registro do fim da migração: origem, destino, provas e riscos residuais |
| [produto](produto/) | visão, princípios de UX, naming e copywriting |
| [SALUTIS_LAUNCHER.md](SALUTIS_LAUNCHER.md) | como operar o Launcher |
| [SALUTIS_LAUNCHER_ARCHITECTURE.md](SALUTIS_LAUNCHER_ARCHITECTURE.md) | como o Launcher é construído |

## Regras que atravessam tudo

- `apps/web` nunca importa de `apps/agent-*`. A plataforma de agentes conhece o
 produto; o produto não conhece os agentes.
- A autorização tem uma fonte só: `apps/web/src/lib/permissions.js`. A camada de
 API (regras de coleção do PocketBase) precisa concordar com ela — e é a única
 que vale contra um cliente que não seja a aplicação.
- Toda escrita no banco passa por um service. As exceções existentes estão
 marcadas no próprio código.
