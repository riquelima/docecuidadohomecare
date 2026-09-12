# SERVICES_MASTER — Base de Conhecimento dos Services

> Documento de conhecimento gerado por leitura direta de `apps/web/src/services/*.js`.
> Nenhum arquivo de código foi alterado. Origem: TASK-KNOWLEDGE-001, 2026-07-03.
> **Estado atual do código.** `apps/web/src/services/` tem hoje 56 arquivos de service (excluindo testes/`_to_delete/`), contra as 14 entradas abaixo (~25% de cobertura) — dezenas de services novos não documentados aqui (ex. `leadService.js`, `clienteService.js`, `comercialService.js`, a família `competencia*Service.js` — 8 arquivos —, `documentCenterService.js`, `documentGenerationService.js`, `coverageService.js`, `workflowService.js`, `financialService.js`, `dashboardService.js`, `permissionsService.js`, entre outros). Uma entrada documentada foi confirmada **removida** (ver `templatesService.js` abaixo).

## Padrão arquitetural (A0.3 — DAL enforcement)

Confirmado por cabeçalho idêntico em quase todos os arquivos: **"Sem regras de negócio
— apenas queries PocketBase tipadas."** Os services são a **camada de acesso a dados
(DAL)** e o único ponto de contato direto com PocketBase permitido para Páginas e
Componentes — Hooks consomem Services, nunca `pb.collection()` diretamente (Engines são
a única camada exemptada dessa regra). Duas exceções deliberadas a "sem regra de
negócio" estão documentadas no próprio código: `pendenciasService.js` (lógica de
deduplicação) e `systemHealthService.js` (lógica de auditoria) — ambos concentram
lógica explicitamente para que "nenhuma lógica...deve existir nas páginas".

Quase todos os services usam os helpers genéricos de `lib/pbClient.js`
(`paginado`, `listaLimitada`, `primeiro`, `contar`) por cima do cliente
`lib/pocketbaseClient.js`.

---

## `pacientesService.js`
- **Responsabilidade:** acesso exclusivo à coleção `pacientes`.
- **Métodos públicos:** `listarAtivos`, `listar`, `listarPaginado`, `buscarPorId`, `buscarPorNome`, `criar`, `atualizar`, `inativar`, `deletar`.
- **Collections utilizadas:** `pacientes`.
- **Consumidores:** `PacienteFormModal.jsx`, `PacientesSection.jsx`, `PacientesTable.jsx`, `AssistenteImplantacaoPage.jsx`, `ImportacaoModal.jsx`, `useReajustes.js`, indiretamente todo o domínio financeiro/escala via leitura de dados de paciente.
- **Dependências:** `lib/pocketbaseClient.js`, `lib/pbClient.js`.

## `cuidadorasService.js`
- **Responsabilidade:** `cuidadoras`, `config_pagamento`, `profissional_clientes` (3 coleções relacionadas ao profissional).
- **Métodos públicos:** `listarAtivas`, `listar`, `listarPaginado`, `buscarPorId`, `criar`, `atualizar`, `deletar`; `buscarConfigPagamento`, `listarConfigPagamento`, `criarConfigPagamento`, `atualizarConfigPagamento`; `listarVinculos`, `listarVinculosPorPaciente`, `criarVinculo`, `atualizarVinculo`, `deletarVinculo`.
- **Consumidores:** `CuidadoraFormModal.jsx`, `CuidadorasTable.jsx`, `CuidadorasSection.jsx`, `escalaEngine`.
- **Dependências:** `lib/pocketbaseClient.js`, `lib/pbClient.js`.

## `atendimentosService.js`
- **Responsabilidade:** `atendimentos`.
- **Métodos públicos:** `listarPaginado`, `listar`, `buscarPorDataEPaciente`, `criar`, `atualizar`, `deletar`.
- **Consumidores:** `escalaEngine/generator.js`, `AtendimentoFormModal.jsx`, `useAtendimentos.js`, `financialEngine`.

## `contratosService.js`
- **Responsabilidade:** `contratos`, `planos_assistenciais`, `plano_itens`, `reajustes_contratos` — exportado como 4 objetos namespaced (`contratos`, `planos`, `planoItens`, `reajustes`), não funções soltas.
- **Consumidores:** `ConfigFinanceiraPage.jsx`, `GerarContratoModal.jsx`, `PlanoFormModal.jsx`, `usePlanoAssistencial.js`, `useReajustes.js`, `PropostaConverterModal.jsx`.

## `financeiroService.js`
- **Responsabilidade:** `pagamentos_cuidadoras`, `historico_pagamentos`, `recebimentos_clientes`, `adiantamentos`, `despesas`, `config_faturamento`, `centros_custo`, `competencias` — exportado como 8 objetos namespaced (`pagamentos`, `historicoPagamentos`, `recebimentos`, `adiantamentos`, `despesas`, `configFaturamento`, `centrosCusto`, `competencias`).
- **Consumidores:** `usePagamentos.js`, `useRecebimentos.js`, `useAdiantamentos.js`, `useDespesas.js`, `useFluxoCaixa.js`, `ConfigFinanceiraPage.jsx`.
- **Observação:** é o service com maior número de coleções sob sua responsabilidade — reflete a fragmentação do domínio financeiro identificada em `DEC-006`.

## `documentosService.js`
- **Responsabilidade:** `documentos_cuidadoras`, `documentos_gerados`, `doc_historico` — exportado como 3 objetos (`docsCuidadoras`, `docsGerados`, `docHistorico`).
- **Consumidores:** `useDocumentos.js`, `useDocGerados.js`, `useContratoDocumentos.js`, `DocumentoViewer.jsx`, `GestaoDocumentosPage.jsx`.
- **Observação:** este service é a camada DAL sobre `documentos_gerados`; a regra de negócio de geração continua exclusivamente em `DocumentEngine.generate()` — este service não deve ser usado para *criar* documentos, apenas para listar/ler.

## `escalasService.js`
- **Responsabilidade:** `escalas_padrao`, `regras_escala`, `tipos_escala`, `turnos`, `tipos_atendimento` — exportado como 5 objetos namespaced.
- **Consumidores:** `useEscalaCatalogos.js`, `useEscalaPadrao.js`, `useGerarEscala.js`, `MotorEscalasAdmin.jsx`, `EscalaPadraoModal.jsx`.

## `eventosAssistenciaisService.js`
- **Responsabilidade:** `eventos_assistenciais`, `agenda_eventos_assistenciais` — único service que expõe constantes de domínio junto com as funções (`TIPO_EVENTO`, `STATUS_EVENTO`, `STATUS_SESSAO` e seus mapas de cor/ícone), além de conter verbos de negócio no próprio nome (`suspenderEvento`, `concluirEvento`, `realizarSessao`, `registrarFalta`) — mais próximo de um "service com regra de estado" do que de um DAL puro, mesmo sem header dizendo isso explicitamente.
- **Métodos públicos:** `fetchEventos`, `fetchEventoPorId`, `criarEvento`, `atualizarEvento`, `suspenderEvento`, `reativarEvento`, `concluirEvento`, `deletarEvento`, `contarEventosPorPaciente`, `fetchSessoes`, `fetchSessaoPorId`, `agendarSessao`, `atualizarSessao`, `realizarSessao`, `cancelarSessao`, `registrarFalta`, `deletarSessao`, `contarSessoesPorEvento`, `formatFrequencia`.
- **Consumidores:** `EventosAssistenciaisPage.jsx`, `AgendaEventosPage.jsx`.

## `proposalsService.js`
- **Responsabilidade:** `propostas`, `proposta_itens` — exportado como 2 objetos namespaced.
- **Consumidores:** `usePropostas.js`, `useConverterProposta.js`, `PropostaFormModal.jsx`, `PropostaViewModal.jsx`, `PropostaConverterModal.jsx`.

## `templatesService.js` **[REMOVIDO — confirmado 04/08/2026]**
- Arquivo não existe mais em `apps/web/src/services/`. Consistente com `useTemplates.js`
 e `TemplateFormModal.jsx` (seus únicos consumidores documentados) também terem
 sido confirmados removidos — ver `HOOKS_MASTER.md`/`COMPONENTS_MASTER.md`. Fluxo
 de templates hoje é Document Studio/SDP (`sdp_templates`), não coberto por
 nenhum service documentado nesta base.

## `alertasService.js`
- **Responsabilidade:** `alertas` (registros são criados por `pb_hooks` server-side, não por este service — este service é só leitura/atualização de status pelo lado do cliente).
- **Métodos públicos:** `listarPaginado`, `listarAtivos`, `listarPorPeriodo`, `atualizarStatus`, `deletar`.
- **Consumidores:** `useAlertas.js`, `useAlerts.js`, `AlertasPage.jsx`, `AlertCard.jsx`.

## `usuariosService.js`
- **Responsabilidade:** `users`.
- **Métodos públicos:** `listarPaginado`, `listar`, `criar`, `atualizar`, `deletar`.
- **Consumidores:** `UsuariosPage.jsx`.

## `pendenciasService.js` (contém regra de negócio — exceção deliberada)
- **Responsabilidade:** ciclo de vida completo de `pendencias_operacionais`, incluindo deduplicação por `chave_dedup` e transições de status.
- **Métodos/constantes públicos:** `SEVERIDADE_META`, `STATUS_META`, `CATEGORIA_META_PEND`, `TRANSICOES_PERMITIDAS`, `fetchPendencias`, `contarPorSeveridade`, `gerarPendenciasDeFindings`, `atualizarStatus`, `criarPendenciaManual`, `buscarPendenciaPorId`, `atualizarResponsavel`.
- **Consumidores:** `PendenciasPage.jsx`, alimentado por `systemHealthService.runHealthCheck()`.
- **Dependências:** `systemHealthService.js` (findings de auditoria viram pendências via `gerarPendenciasDeFindings`).

## `systemHealthService.js` (contém regra de negócio — exceção deliberada)
- **Responsabilidade:** auditoria de integridade operacional de ponta a ponta — "fonte única de todas as verificações de saúde do sistema". Audita a cadeia Proposta → Contrato → Config Faturamento → Plano Assistencial → Itens do Plano → Atendimentos → Config Pagamento → Profissionais.
- **Métodos/constantes públicos:** `SEVERITY`, `CATEGORY_META`, `CATEGORY_ORDER`, `runHealthCheck`, `groupByCategory`, `countBySeverity`, `totalAffected`.
- **Consumidores:** `SystemHealthPage.jsx`; alimenta `pendenciasService.gerarPendenciasDeFindings()`.
- **Observação:** é o único service que lê através de praticamente todo o domínio comercial/operacional de uma vez — arquitetonicamente mais parecido com um Engine (camada de regra que cruza múltiplas coleções) do que com um Service de DAL. Candidato a reclassificação em uma futura revisão arquitetural (ver seção de violações no documento de código morto/órfãos).

---

## Services sem arquivo próprio (acesso direto por Engine)

As coleções `estados_paciente`, `estados_contrato`, `estados_plano_assistencial`,
`estados_escala`, `estados_atendimento` não têm um service dedicado — são acessadas
diretamente por `lib/operationalStateEngine/resolver.js` via `pb.collection()`. Isso é
consistente com a regra documentada do projeto ("Engines são exemptas da regra de DAL
exclusivo por Service"), não uma violação.
