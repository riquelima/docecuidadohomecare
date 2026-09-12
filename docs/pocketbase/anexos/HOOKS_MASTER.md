# HOOKS_MASTER — Base de Conhecimento dos Hooks

> Documento de conhecimento gerado por leitura direta de `apps/web/src/hooks/*.js` e
> dos imports declarados em cada um. Nenhum arquivo de código foi alterado para produzi-lo.
>
> **Cobertura parcial:** `apps/web/src/hooks/`
> tem hoje cerca de 40 arquivos (excluindo `_to_delete/`), contra as ~23 entradas abaixo. Não
> estão descritos aqui (`useAditivos`, `useAsyncAction`, `useCategorias`,
> `useContratos`, `useDataTableController`, `useDebouncedValue`, `useDocumentCenter`,
> `useDocumentFavoritos`, `useDocumentTags`, `useDocumentosArquivos`, `useGlobalSearch`,
> `useHeaderStatusCounts`, `useLeadCatalogos`, `usePageHeader`, `usePlaceholderCatalog`,
> `useSdpTemplateRegistry`, `useSmartHeaderData`, `useSmartHeaderPreferences`). Seis
> hooks descritos abaixo já foram removidos ou relocados e estão marcados
> `[REMOVIDO]`/`[MOVIDO]` inline. Para cobertura completa, o documento precisa ser
> regenerado a partir do código.

Convenção: **Responsabilidade**, **Componentes/páginas consumidores**, **Services
utilizados**, **Engines utilizadas**.

## `useAdiantamentos.js`
- **Responsabilidade:** calcular e gerenciar adiantamentos salariais; `calculateSalarioAtendimentos` usa o snapshot financeiro do Atendimento (`DEC-004`), com fallback legado só quando o snapshot está ausente.
- **Consumidores:** `AdiantamentosPage.jsx`, `AdiantamentoAlertCard.jsx`, `AdiantamentoFormModal.jsx`.
- **Services:** `cuidadorasService`, `financeiroService` (`adiantamentos`, `recebimentos`), `atendimentosService`.
- **Engines:** `financialEngine` (`calcAReceberAdiantamento`, `calcSalarioPorShifts`).

## `useAlertas.js`
- **Responsabilidade:** listar/gerenciar alertas gerados pelos `pb_hooks` server-side.
- **Consumidores:** `AlertasPage.jsx`, `AlertaSummaryCards.jsx`.
- **Services:** `alertasService`.
- **Observação:** `useAlerts.js` — a variação do Dashboard, quase homônima deste hook — **não existe mais em `apps/web/src/hooks/`**; a ambiguidade de nome deixou de existir.

## `useAtendimentos.js`
- **Responsabilidade:** CRUD de atendimentos para a tela de Escala.
- **Consumidores:** `EscalaPage.jsx`, `AtendimentoFormModal.jsx`.
- **Services:** `atendimentosService`.

## `useChartData.js` **[REMOVIDO]**
- Arquivo não existe mais em `apps/web/src/hooks/` (nem em `_to_delete/`).

## `useContratoDocumentos.js`
- **Responsabilidade:** listar/gerenciar documentos gerados vinculados a um contrato específico.
- **Consumidores:** `ContratoDocumentosSection.jsx`, `GerarContratoModal.jsx`.
- **Services:** `documentosService` (`docsGerados`), `templatesService`, `contratosService`.
- **Engines:** `documentEngine` (`DocumentEngine`, `WORKFLOW_ESTADOS`).

## `useConverterProposta.js`
- **Responsabilidade:** orquestrar a conversão de uma Proposta em Paciente + Contrato + Configuração de Faturamento.
- **Consumidores:** `PropostaConverterModal.jsx`.
- **Services:** `pacientesService`.
- **Lib (não-Engine):** `propostasShared.js` (`TIPOS_ITEM`).
- **Observação:** este é o ponto de código onde `config_faturamento` já é escrito diretamente pelo fluxo comercial de Propostas — vale checar consistência com o que `ConfigFinanceiraPage.jsx` grava para o mesmo schema.

## `useDespesas.js`
- **Responsabilidade:** CRUD de despesas administrativas.
- **Consumidores:** `DashboardPage.jsx`, `DespesasPage.jsx`, `GestaoFinanceiraPage.jsx`, `DespesaFormModal.jsx`.
- **Services:** `financeiroService` (`despesas`).

## `useDocGerados.js`
- **Responsabilidade:** listar documentos gerados e transicionar seu workflow de estados (aprovar/cancelar/arquivar).
- **Consumidores:** `GestaoDocumentosPage.jsx`, `DocumentoViewer.jsx`, `GerarDocumentoModal.jsx`.
- **Services:** `documentosService` (`docsGerados`, `docHistorico`).
- **Engines:** `documentEngine` (`DocumentEngine`, `WORKFLOW_ESTADOS`, `WORKFLOW_TRANSICOES`, `WORKFLOW_COR_CLASSES`).

## `useDocumentos.js` **[REMOVIDO]**
- O arquivo não existe mais em `apps/web/src/hooks/` — consistente com `DocumentosPage.jsx` também ter saído do roteador (ver [ROUTES_MASTER.md](ROUTES_MASTER.md)).

## `useEscalaCatalogos.js`
- **Responsabilidade:** fonte única do catálogo de tipos de atendimento/escala usado nos formulários — existe para eliminar a duplicação de catálogo entre as abas do `PacienteFormModal.jsx`.
- **Consumidores:** `PacienteFormModal.jsx`.
- **Lib (não-Engine):** `modalidadeAtendimento.js` (`TIPOS_ATENDIMENTO` legado).
- **Observação:** não usa `escalasService` diretamente segundo os imports lidos — mistura catálogo legado (`modalidadeAtendimento.js`) com o catálogo administrável (`turnos`/`tipos_atendimento`/`tipos_escala`/`regras_escala`); vale confirmar se há dupla fonte aqui também.

## `useEscalaPadrao.js`
- **Responsabilidade:** CRUD do template de escala recorrente por paciente.
- **Consumidores:** `AssistenteImplantacaoPage.jsx`, `EscalaPadraoModal.jsx`.
- **Services:** `escalasService` (`escalasPadrao`).

## `useFinancialAnalysis.js`
- **Responsabilidade:** análises financeiras agregadas para os dashboards.
- **Consumidores:** `DashboardPage.jsx`. (`GestaoFinanceiraPage.jsx` já foi consumidora, mas não existe mais no código — ver [ROUTES_MASTER.md](ROUTES_MASTER.md).)
- **Services:** `atendimentosService`.
- **Engines:** `financialEngine` (`calcReceitaBruta`, `calcCustoTotalAtendimentos`, `calcMargemBruta`, `calcSaldosAberto`).
- **`useFinancialMetrics.js` [REMOVIDO]:** não existe mais em `apps/web/src/hooks/`.

## `useFluxoCaixa.js`
- **Responsabilidade:** consolidação de fluxo de caixa mensal (entradas/saídas).
- **Consumidores:** `DashboardPage.jsx`, `FluxoCaixaPage.jsx`.
- **Services:** `financeiroService` (`recebimentos`, `pagamentos`, `adiantamentos`, `despesas`).
- **Engines:** `financialEngine` (`calcFluxoCaixaMes`).

## `useGerarEscala.js`
- **Responsabilidade:** orquestra a geração em lote de atendimentos a partir de um plano/escala padrão — o hook com mais dependências de engine do sistema.
- **Consumidores:** `AssistenteImplantacaoPage.jsx`, `GerarEscalaModal.jsx`.
- **Lib (não-Engine):** `escalaShared.js` (`getGradeDoPacienteAsync`, `acharVinculo`, `resolverCustoPlantao`, `faturamentoDiarioPaciente`).
- **Engines:** `escalaEngine` (`ensureLoaded`), `operationalStateEngine` (`podeGerarEscala` — gate antes de gerar), `domainEvents` (publica `escalaGerada`), `financialEngine` (`calcMargemBruta`), `coverageEngine` (`construirMapaAlocadas`, `verificarConflitoMapa`).

## `usePagamentos.js`
- **Responsabilidade:** CRUD e cálculo de pagamento consolidado ao profissional.
- **Consumidores:** `PagamentosPage.jsx`, `PagamentoAlertCard.jsx`, `PagamentoFormModal.jsx`.
- **Services:** `financeiroService` (`pagamentos`, `historicoPagamentos`).
- **Engines:** `financialEngine` (`calcSaldoPagar`, `calcStatusPagamento`, `calcCustoCuidadora`).

## `usePlanoAssistencial.js`
- **Responsabilidade:** CRUD de Plano Assistencial e seus itens (com versionamento).
- **Consumidores:** `PlanoAssistencialPage.jsx`, `PlanoFormModal.jsx`, `PlanoResumoModal.jsx`.
- **Services:** `contratosService` (`planos`, `planoItens`).

## `usePropostas.js`
- **Responsabilidade:** CRUD de Propostas e seus itens, cálculo de subtotal/total.
- **Consumidores:** `PropostasPage.jsx`, `PropostaFormModal.jsx`, `PropostaViewModal.jsx`.
- **Services:** `proposalsService` (`propostas`, `propostaItens`).
- **Lib (não-Engine):** `propostasShared.js` (`subtotalItem`, `totalProposta`).

## `useReajustes.js`
- **Responsabilidade:** salvar reajuste de valor — intercepta via WorkflowEngine (`REAJUSTE_CONTRATUAL`) com fallback fail-open que escreve diretamente em `pacientes.valor_diario` — o reajuste ainda não é ancorado no contrato.
- **Consumidores:** `ReajusteFormModal.jsx`.
- **Services:** `contratosService` (`reajustes`), `pacientesService`.

## `useRecebimentos.js`
- **Responsabilidade:** consolidação mensal do valor a receber por paciente (`consolidarMes`).
- **Consumidores:** `RecebimentosPage.jsx`.
- **Services:** `financeiroService` (`recebimentos`), `pacientesService`, `atendimentosService`.
- **Engines:** `financialEngine` (`calcReceitaBruta`).
- **Observação:** zero referência a `contrato_id`/`config_faturamento`/`competencia` neste hook — a consolidação de recebimento ainda não passa pela regra de faturamento do contrato.

## `useRelatorios.js`
- **Responsabilidade:** agregação de dados para a tela de relatórios (paciente, cuidadora, atendimento, alertas, financeiro juntos).
- **Consumidores:** `RelatoriosPage.jsx`.
- **Services:** `pacientesService`, `cuidadorasService`, `atendimentosService`, `alertasService`, `financeiroService` (`adiantamentos`, `pagamentos`).

## `useTemplates.js` **[REMOVIDO]**
- Arquivo não existe mais (nem `templatesService.js`, seu service). Fluxo de templates hoje é Document Studio (SDP) — não coberto por esta base.

## Hooks utilitários (sem domínio de negócio)
`use-toast.js` (wrapper de notificação `sonner`) — genérico de UI, sem relação com PocketBase/services/engines. `use-mobile.jsx` **[REMOVIDO]**: não existe mais em `apps/web/src/hooks/`.
