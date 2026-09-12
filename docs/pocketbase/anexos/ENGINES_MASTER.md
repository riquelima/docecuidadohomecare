# ENGINES_MASTER — Base de Conhecimento dos Motores (Engines)

> Documento de conhecimento gerado por leitura direta de `apps/web/src/lib/*Engine/`.
> Nenhum arquivo de código foi alterado para produzi-lo.
> **Cobertura parcial:** `apps/web/src/lib/` tem hoje **22 diretórios/arquivos de engine**, contra os 8 descritos aqui. Ficam de fora desta base `alertEngine`, `atividadeEngine`, `clienteEngine`, `comercialEngine`, `commercialProjectionEngine`, `competenciaEngine`, `configurationEngine`, `dashboardEngine`, `estudoComercialEngine`, `leadEngine`, `pricingEngine`, `propostaVersioningEngine.js`, `simulacaoEngine` e `timelineEngine` — todos ligados à expansão do módulo Comercial (Leads/Estudos/Precificação/Competências). Para cobri-los, o documento precisa ser regenerado a partir do código.

Todos os motores seguem o mesmo padrão arquitetural: **singleton exportado** (`fe`,
`ce`, `bre`, `wfe`, `DocumentEngine`, `OperationalStateEngine`), **módulos internos
padronizados** (`errorCodes.js`, `logger.js`, `explainer.js`, `validator.js`,
`resolver.js`), método **`status()`** para diagnóstico, e **lazy import** entre
motores para evitar dependência circular. Engines são a única camada exemptada da
regra de "Service é o único ponto de contato com PocketBase".

---

## `financialEngine` (FE)
- **Responsabilidade:** todo cálculo financeiro — receita, custo, margem, saldo a pagar/receber, adiantamento, fluxo de caixa, acertos.
- **Entradas:** registros de `pacientes`, `cuidadoras`, `atendimentos` (snapshot financeiro), `profissional_clientes`.
- **Saídas:** valores calculados (não persiste diretamente na maioria dos casos — os hooks é que gravam).
- **Funções-chave confirmadas por uso nos hooks:** `calcReceitaBruta`, `calcCustoTotalAtendimentos`, `calcMargemBruta`, `calcMargemMensalPercent`, `calcSaldosAberto`, `calcSaldoPagar`, `calcStatusPagamento`, `calcCustoCuidadora`, `calcFluxoCaixaMes`, `calcAReceberAdiantamento`, `calcSalarioPorShifts`, `calcValorReceber` (`calculator.js` — lê `paciente.tipo_cobranca` diretamente hoje, em vez da regra de faturamento do contrato).
- **Dependências:** nenhuma leitura direta a PocketBase confirmada nos módulos centrais — recebe dados já carregados pelos hooks/services chamadores.
- **Eventos emitidos/consumidos:** registrado via `fe.registrarConsumidores()` no bootstrap do `App.jsx` (padrão idêntico aos demais motores) — o módulo `events.js` existe, mas seu detalhamento não está coberto nesta base.
- **Observações:** é o motor com **maior número de implementações duplicadas da mesma regra de negócio fora dele mesmo** — a fórmula de faturamento por `tipo_cobranca` está replicada em `escalaShared.js`, `escalaEngine/generator.js`, `AtendimentoFormModal.jsx` e `businessRulesEngine/registry.js`. `resolver.js` já expõe `resolverAliquotaImposto()` lendo `config_faturamento`, mas sem nenhum chamador até hoje.

## `documentEngine` (DocumentEngine)
- **Responsabilidade:** motor central de geração de documentos — a **regra arquitetural explícita no próprio código-fonte** é "todo documento deve ser gerado exclusivamente por `DocumentEngine.generate()`; nenhum componente de interface pode montar placeholders diretamente".
- **Entradas:** `templateId`, `pacienteId`/`profissionalId`/`contratoId`, `contextosExtras`, `motivo`.
- **Saídas:** registro em `documentos_gerados` com snapshot completo (contexto + conteúdo do template no momento da geração).
- **Máquina de estados própria (8 estados):** `rascunho → gerado → em_revisao → aprovado → pdf_gerado → assinado → arquivado`, mais `cancelado` como terminal alternativo — transições validadas via BRE (`BR-055`, `BR-058`).
- **Dependências:** `documentContextBuilder.js` (monta o contexto genérico), `placeholderResolver.js` (renderiza), `domainEvents` (publica `documentoGerado`), `businessRulesEngine` (valida transição de workflow).
 - **Sem gate de estado:** `operationalStateEngine.podeGerarDocumento` não existe mais e não tem substituto — nenhum estado do paciente restringe a emissão de documento. As barreiras efetivas são as API rules de `documentos_gerados`/`doc_historico`/`documentos_logicos` no servidor.
- **Eventos emitidos:** `DocumentoGerado` (via `eventBus.publish`).
- **Observações:** sub-domínio mais maduro entre os avaliados nesta base de conhecimento — sem lacunas identificadas em `generate()`/versionamento de template.

## `workflowEngine` (WFE)
- **Responsabilidade:** orquestrador central de fluxos multi-etapa (`workflowExecutor.js`, ~1700 linhas) — cada workflow é uma sequência de passos (`workflowDefinitions.js`) associados a um `motor` + `handler`, com suporte a `condicao`, `rollback` e `opcional` por passo.
- **Entradas:** `workflowId` + `ctx` (contexto com IDs e dados do formulário chamador).
- **Saídas:** efeitos colaterais nas coleções envolvidas (contratos, pacientes, atendimentos, planos_assistenciais, reajustes_contratos etc.), conforme os handlers de cada passo.
- **Dependências (lazy import):** `businessRulesEngine`, `escalaEngine`, `coverageEngine`, `financialEngine`, `documentEngine`, `operationalStateEngine`, `domainEvents` — **~50 chamadas diretas a `pb.collection()` distribuídas por ~15 coleções** dentro de `workflowExecutor.js`.
- **Eventos emitidos:** um por workflow concluído (ex.: `ContratoRenovado`, `ContratoCancelado` via `pacienteEstadoAlterado`, `EscalaGerada`) — nomenclatura e granularidade não são 100% uniformes entre workflows (ver observação abaixo).
- **Workflows registrados hoje (`workflowRegistry.js`)[^1]:** `ALTA_PACIENTE`, `APROVACAO_SIMULACAO`, `ATIVACAO_CONTRATO`, `CANCELAMENTO_CONTRATO`, `CONVERSAO_LEAD_EC`, `CONVERSAO_PROPOSTA`, `GERACAO_ESCALA_ALOCACOES`, `GERACAO_ESCALA_PADRAO`, `GERACAO_ESCALA_PLANO`, `GERAR_PROPOSTA_RASCUNHO`, `IMPLANTACAO_PACIENTE`, `INTERNACAO_PACIENTE`, `NOVA_VERSAO_PLANO`, `OBITO_PACIENTE`, `REAJUSTE_CONTRATUAL`, `REATIVACAO_PACIENTE`, `REGISTRO_PAGAMENTO`, `RENOVACAO_CONTRATUAL`, `SOLICITACAO_COBERTURA`, `SUSPENSAO_PACIENTE`.

[^1]: Lista conferida por leitura direta de `workflowRegistry.js`. `CONSOLIDACAO_RECEBIMENTOS` e `GERACAO_CONTRATO` não estão registrados; a geração de escala tem 3 chaves distintas (`GERACAO_ESCALA_ALOCACOES`/`_PADRAO`/`_PLANO`).
- **Observações:** **sem idempotência nativa** — os códigos `WFE044`/`WFE010` estão definidos, mas o guard de execução concorrente depende de cada UI implementar `disabled={saving}`. Um bug conhecido: `renovarContrato`/`encerrarContrato` gravam um campo `data_fim` que **não existe** em `contratos` (o correto é `vigencia_fim`), de modo que a vigência real não é atualizada.

## `escalaEngine`
- **Responsabilidade:** geração em lote de `atendimentos` a partir de plano/escala padrão; resolução de custo de plantão (`resolverCustoPlantao` — prioriza `profissional_clientes` sobre o valor-base da cuidadora).
- **Entradas:** paciente/plano/escala padrão, período a gerar.
- **Saídas:** registros em `atendimentos` com snapshot financeiro já calculado (`custo_total`, `faturamento`, `valor_pago_diurno/noturno`).
- **Dependências:** `escalaShared.js` (funções compartilhadas de cálculo — mesma duplicação de fórmula de faturamento apontada em `financialEngine`), `coverageEngine` (verificação de conflito antes de alocar), `operationalStateEngine` (gate `podeGerarEscala`).
- **Eventos emitidos:** `EscalaGerada` (via `domainEvents`).

## `businessRulesEngine` (BRE)
- **Responsabilidade:** avaliação centralizada de regras de negócio codificadas (`REGRAS_LOCAIS` em `registry.js`) com cache + fallback local, usado por outros motores para validar pré-condições antes de agir.
- **API pública do singleton `bre`:** `avaliar(codigo, contexto, motor)`, `avaliarLista(codigos, contexto, motor)`, `avaliarCategoria(categoria, contexto, motor)`, `simular(codigo, contexto)` (sem logging — pré-validação de UI), `explicar(codigo, contexto)`, `listar()`, `inicializar()` (carrega banco, não obrigatório — opera com fallback local), `status()`, `invalidarCache()`.
- **Entradas:** código da regra (ex. `BR-011`, `BR-026`...`BR-030` — regras de cobrança) + contexto.
- **Saídas:** `BREResult` (`{ permitido, motivo, aplicavel }`).
- **Observações:** as regras de cobrança em `registry.js` (`BR-026` a `BR-030`) são **mais uma** das implementações duplicadas da fórmula de faturamento espalhadas pelo sistema — o BRE valida a regra, mas recalcula a fórmula internamente em vez de delegar ao `financialEngine`.

## `operationalStateEngine` (OSE)
- **Responsabilidade:** gate de estado operacional — decide se uma operação é permitida dado o estado atual da entidade.
 - **Alcance real:** das cinco operações originalmente previstas, `gerar_documento` não existe mais e `faturar`/`pagar`/`encerrar_contrato` não têm nenhum call site. Sobra `gerar_escala` — e mesmo esse **não tem invocação viva**: `podeGerarEscala` está apenas IMPORTADO em `hooks/useGerarEscala.js:17` e nunca é chamado (a geração foi movida para o EscalaEngine e o import ficou para trás). Ou seja: nenhum gate do OSE sobre PACIENTE é executado hoje. A barreira viva de escala é a `BR-012`, que lê `pacientes.status`. O que continua VIVO no OSE é o eixo de ATENDIMENTO: `alterarEstadoAtendimento`, `resolverEstadoAtendimento` e `avaliarPermissao(..., 'cancelamento')`.
- **API pública:** `resolverEstado`, `validarOperacao`, `podeGerarEscala`, `podeFaturar`, `podePagar`, `podeEncerrarContrato`, `alterarEstadoAtendimento`; resolvers de listagem por entidade (`resolverEstadoPaciente/Contrato/Plano/Escala/Atendimento`).
 - `podeGerarDocumento` não faz mais parte da API.
 - `alterarEstadoPaciente` está aposentada: continua exportada, mas RECUSA sempre — não muta e não publica evento. A porta oficial de mudança de estado do paciente é o `workflowEngine`, que escreve `pacientes.status`.
- **Entradas:** registro da entidade (paciente, contrato etc.).
- **Saídas:** `{ permitido, motivo, codigo }`.
- **Collections próprias (catálogo, sem service dedicado):** `estados_paciente`, `estados_contrato`, `estados_plano_assistencial`, `estados_escala`, `estados_atendimento` — acessadas diretamente via `pb.collection()` dentro do próprio motor (permitido pela regra de exempção de Engines).
- **Eventos emitidos:** `atendimentoFinalizado` e `escalaCancelada` — os dois únicos `eventBus.publish` do motor, ambos em `alterarEstadoAtendimento`.
 - O OSE **não** publica `pacienteEstadoAlterado`, `contratoEstadoAlterado`, `planoEstadoAlterado`, `escalaEstadoAlterado` nem `atendimentoEstadoAlterado`: esse modelo de eventos local ao motor não existe mais. `PacienteEstadoAlterado` é publicado pelo `workflowExecutor`.
- **Observações:** `estados_atendimento` não tem nenhum consumidor confirmado em `apps/web/src` além do próprio motor — candidata a "catálogo sem uso real" (ver seção de código morto).

## `coverageEngine` (CE)
- **Responsabilidade:** motor de cobertura inteligente — quem pode cobrir um turno, ranking de candidatas, detecção de conflitos, simulações de ausência/inclusão/redistribuição.
- **API pública do singleton `ce`:** `buscarDisponiveis`, `buscarCobertura`, `validarDisponibilidade`, `validarCompatibilidade` (score ponderado: vínculo ativo 40 / tipo compatível 20 / sexo 15 / especialidade 15 / sem restrições 10), `validarCargaHoraria` (**stub — aguarda campo `carga_horaria_maxima` em profissionais**, sempre retorna "sem limite" hoje), `validarConflitos`, `calcularRanking` (pesos: disponibilidade 30 / compatibilidade 30 / carga horária 15 / plantões 15 / custo 10), `simularCobertura`, `classificarAtendimento`, `calcularCobertura`, `calcularMetricas`, `explicar`, `status()`.
- **Design explícito no cabeçalho do arquivo:** fail-open (nunca lança exceção, sempre retorna `resultadoSucesso/Erro`), fonte única de decisão de cobertura, explainability obrigatória.
- **Eventos consumidos:** `EscalaGerada` (invalidação futura de cache de conflitos — ainda não implementada, comentário `F3` no código), `PacienteEstadoAlterado` (recalcular disponibilidade — também ainda não implementado, mesmo comentário `F3`).
- **Observações:** `validarCargaHoraria` é um stub confirmado por leitura direta do código-fonte (retorna sempre "sem limite" até o campo `carga_horaria_maxima` existir no schema de profissionais) — não é um bug, é uma lacuna documentada no próprio código como trabalho futuro (`F3`).

## `domainEvents` (DomainEventBus)
- **Responsabilidade:** barramento de eventos de domínio fire-and-forget entre motores — desacopla quem publica de quem consome.
- **API pública:** `eventBus.publish(evento)` (nunca deve ser `await`ado, por design), `eventBus.subscribe(tipo, callback)`, `eventBus.clear()`.
- **Factories de evento disponíveis:** Paciente (`pacienteCriado/Atualizado/EstadoAlterado`), Contrato (`contratoCriado/Atualizado/Encerrado`), Escala (`escalaGerada/Cancelada/Alterada`), Documento (`documentoGerado/Aprovado/Cancelado`), Atendimento (`atendimentoCriado/Finalizado`), Financeiro (`pagamentoCriado/Efetuado`, `recebimentoCriado/Efetuado`).
- **Registro central:** `EVENT_REGISTRY` documenta declarativamente quais eventos existem e quem publica/consome cada um — `resumoRegistry()`/`listarEventosPendentes()` permitem auditar cobertura (eventos declarados sem consumidor, ou vice-versa).
- **Observações:** todos os motores registram seus consumidores no bootstrap de `App.jsx` (`ce.registrarConsumidores()`, `wfe.registrarConsumidores()`, `fe.registrarConsumidores()`) — padrão consistente. `CANCELAMENTO_CONTRATO` publica `pacienteEstadoAlterado({ estadoNovo: 'cancelado' })`, mas `'cancelado'` não é um valor presente no catálogo `estados_paciente` nem em `contratos.status` — mistura conceitual entre o estado do Contrato e o estado do Paciente.

---

## Padrões arquiteturais confirmados em todos os motores

1. **Fail-open vs. fail-closed é uma decisão deliberada por motor**, não uma regra universal — `CoverageEngine` e `FinancialEngine`/`WorkflowEngine` (para os passos financeiros/documentais) tendem a fail-open (retornar aviso, não travar o fluxo); `EscalaEngine` tende a fail-closed (bloquear a geração se a regra falhar). Confirmar caso a caso antes de assumir o comportamento de um motor específico.
2. **Nenhum motor lança exceção em sua API pública** — todos retornam um objeto de resultado padronizado (`{ ok, dados }` ou `{ permitido, motivo }`), com `errorCodes.js` próprio por motor (prefixos: `WFE`/`WFW` para Workflow, `CVE`/`CVW` para Coverage, `BR-xxx` para BRE, `OSE` para Operational State, `FE`/`DE` para Financial/Document).
3. **`status()` como contrato universal de diagnóstico** — todo motor expõe essa função para inspeção em runtime (usada por `SystemHealthPage.jsx`/`systemHealthService.js`).
