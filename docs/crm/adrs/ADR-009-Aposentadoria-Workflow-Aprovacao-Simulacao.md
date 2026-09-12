# ADR-009 — Depreciação do Workflow APROVACAO_SIMULACAO (WF-020)

- **Status**: Aprovada — **Revisão 2 (2026-07-13)**: por diretriz de governança do product owner, a remoção física foi substituída por **DEPRECATED com preservação do código até o pós-Go-Live**. A Revisão 1 (remoção física) chegou a ser aplicada e foi revertida na mesma data.
- **Data**: 2026-07-13
- **Decisores**: William (product owner) + auditoria técnica
- **Referências**: (achado C1), `AUDITORIA_COMERCIAL_PROPOSTA_2026.md`, DOMAIN_MODEL_CRM.md §"Simulação 1:1 Proposta"

## Contexto

O sistema possuía **dois workflows capazes de criar uma Proposta a partir de uma Simulação**:

1. `GERAR_PROPOSTA_RASCUNHO` (WF vivo) — disparado pelo `LeadViewModal`, cria simulação + proposta + itens (Pricing) em um passo. É o único caminho usado pela operação.
2. `APROVACAO_SIMULACAO` (WF-020) — 5 etapas (`aprovarSimulacaoWF`, `criarPropostaDeSimulacaoWF`, `atualizarECPublicadoWF`, `avancarLeadPropostaEnviadaWF`, `registrarTimelineAprovacaoSimulacao` + `rollbackCriarProposta`), completo e registrado, porém **sem nenhum gatilho**.

## Comprovação de que o WF-020 estava morto (mapeamento completo, 2026-07-13)

| Dimensão | Resultado |
|---|---|
| Chamadores (`executar(WORKFLOW_IDS.APROVACAO_SIMULACAO)`) | **Zero** em `pages/`, `components/`, `hooks/`, `services/`, `lib/` — incluindo imports dinâmicos |
| Evento inicial (`simulacao.aprovacao_solicitada`) | Nunca publicado em nenhum arquivo — só citado no próprio registry |
| Handlers usados por outros workflows | **Nenhum** — os 6 handlers eram exclusivos (verificado handler a handler em `workflowDefinitions.js`) |
| Testes (unit `lib/__tests__`, e2e `tests/`, seeds `homologacao/`) | Zero referências |
| Simulador (`workflowSimulator.js`) | Sem case para o WF-020 |
| Consumo indireto | `simulacaoService.aprovarCenario` era chamado APENAS pelo handler morto |

## Risco que a duplicidade já causou

Os dois handlers de criação de Proposta (`criarPropostaRascunhoWF` × `criarPropostaDeSimulacaoWF`) divergiram em produção: campos `valor_por_periodo`/`valor_por_ciclo`/`responsavel_financeiro` eram gravados por um caminho e não pelo outro (bugs documentados in-loco em `workflowExecutor.js` — "BUG-HML-Proposta-Vazia"). Manter o caminho morto perpetuaria essa classe de bug.

## Decisão (Revisão 2 — vigente)

1. **DEPRECATED, não removido**: o código do WF-020 permanece integralmente no repositório até o pós-Go-Live (definição em `workflowDefinitions.js`, entrada do REGISTRY com `deprecated: true` em `workflowRegistry.js`, 6 handlers em `workflowExecutor.js`) — todos com banner `⚠️ DEPRECATED (ADR-009)`.
2. **Fora do fluxo ativo — impossível utilizar**: a entrada do WF-020 no mapa `WORKFLOW_DEFINITIONS` foi retirada (comentário explicativo no local). Consequência mecânica: `wfe.executar(WORKFLOW_IDS.APROVACAO_SIMULACAO)` devolve `WFE001 — Workflow não encontrado`. Nenhum mecanismo novo foi criado — é o comportamento padrão do motor para definição ausente.
3. **Proibido construir sobre ele**: qualquer nova utilização exige revisão formal desta ADR. O caminho oficial único de criação de Proposta a partir do funil é `GERAR_PROPOSTA_RASCUNHO`; a proposta multi-cenários (C2) **estende esse workflow**, nunca ressuscita o WF-020.
4. **Preservar `simulacaoService`** integralmente — incluindo `aprovarCenario`/`descartarCenario`: é a API de domínio que a evolução C2 (múltiplos cenários / tela de cenários) vai consumir.
5. **Remoção física**: reavaliada no pós-Go-Live (Etapa 12 — Consolidação Final).

## Consequências

- O fluxo paralelo fica inexecutável (WFE001) sem perda de código — elimina o risco de uso/divergência mantendo a reversibilidade máxima até o Go-Live.
- /`DOMAIN_MODEL_CRM.md` continuam válidos (o WF-020 não constava do fluxo oficial §5).
- Nenhum dado é afetado: o workflow nunca gravou nada em produção (zero execuções).
- Custo residual aceito conscientemente: os handlers preservados continuam contando como código não-executável até a remoção física (registrado para a Etapa 12).
