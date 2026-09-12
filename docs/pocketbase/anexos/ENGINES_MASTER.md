# ENGINES_MASTER — Base de Conhecimento dos Motores (Engines)

> Documento de conhecimento gerado por leitura direta de `apps/web/src/lib/*Engine/`.
> Nenhum arquivo de código foi alterado. Origem: TASK-KNOWLEDGE-001, 2026-07-03.
> **Estado atual do código.** Porém `apps/web/src/lib/` tem hoje **22 diretórios/arquivos de engine** (contra os 8 cobertos aqui): `alertEngine`, `atividadeEngine`, `clienteEngine`, `comercialEngine`, `commercialProjectionEngine`, `competenciaEngine`, `configurationEngine`, `dashboardEngine`, `estudoComercialEngine`, `leadEngine`, `pricingEngine`, `propostaVersioningEngine.js`, `simulacaoEngine`, `timelineEngine` não são descritos nesta base — surgiram após 03/07/2026 junto com a expansão do módulo Comercial (Leads/Estudos/Precificação/Competências). Dado o volume da lacuna, **recomenda-se regeneração completa deste documento** para cobrir os motores novos — fora do escopo de uma correção pontual; as 8 seções abaixo foram mantidas e pontualmente corrigidas onde uma divergência factual foi confirmada.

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
- **Funções-chave confirmadas por uso nos hooks:** `calcReceitaBruta`, `calcCustoTotalAtendimentos`, `calcMargemBruta`, `calcMargemMensalPercent`, `calcSaldosAberto`, `calcSaldoPagar`, `calcStatusPagamento`, `calcCustoCuidadora`, `calcFluxoCaixaMes`, `calcAReceberAdiantamento`, `calcSalarioPorShifts`, `calcValorReceber` (`calculator.js` — lê `paciente.tipo_cobranca` diretamente hoje, alvo da Fase 2 do `PLANO_MIGRACAO_COMERCIAL.md`).
- **Dependências:** nenhuma leitura direta a PocketBase confirmada nos módulos centrais — recebe dados já carregados pelos hooks/services chamadores.
- **Eventos emitidos/consumidos:** registrado via `fe.registrarConsumidores()` no bootstrap do `App.jsx` (padrão idêntico aos demais motores) — módulo `events.js` existe mas não foi auditado em detalhe nesta rodada.
- **Observações:** é o motor com **maior número de implementações duplicadas da mesma regra de negócio fora dele mesmo** — a fórmula de faturamento por `tipo_cobranca` está replicada em `escalaShared.js`, `escalaEngine/generator.js`, `AtendimentoFormModal.jsx` e `businessRulesEngine/registry.js` (achado do `IMPACT-001`). `resolver.js` já expõe `resolverAliquotaImposto()` lendo `config_faturamento`, mas sem nenhum chamador até hoje.

## `documentEngine` (DocumentEngine)
- **Responsabilidade:** motor central de geração de documentos — a **regra arquitetural explícita no próprio código-fonte** é "todo documento deve ser gerado exclusivamente por `DocumentEngine.generate()`; nenhum componente de interface pode montar placeholders diretamente".
- **Entradas:** `templateId`, `pacienteId`/`profissionalId`/`contratoId`, `contextosExtras`, `motivo`.
- **Saídas:** registro em `documentos_gerados` com snapshot completo (contexto + conteúdo do template no momento da geração).
- **Máquina de estados própria (8 estados):** `rascunho → gerado → em_revisao → aprovado → pdf_gerado → assinado → arquivado`, mais `cancelado` como terminal alternativo — transições validadas via BRE (`BR-055`, `BR-058`).
- **Dependências:** `documentContextBuilder.js` (monta o contexto genérico), `placeholderResolver.js` (renderiza), `domainEvents` (publica `documentoGerado`), `businessRulesEngine` (valida transição de workflow).
 - **C26 (PD-03):** o gate `operationalStateEngine.podeGerarDocumento` saiu desta lista — a função foi removida do OSE. Não há substituto: nenhum estado do paciente restringe emissão de documento. As barreiras efetivas são as API rules de `documentos_gerados`/`doc_historico`/`documentos_logicos` no servidor.
- **Eventos emitidos:** `DocumentoGerado` (via `eventBus.publish`).
- **Observações:** sub-domínio mais maduro do sistema entre os avaliados nesta base de conhecimento (ver `ARQUITETURA_CONTRATOS.md` §11) — sem lacunas identificadas em `generate()`/versionamento de template.

## `workflowEngine` (WFE)
- **Responsabilidade:** orquestrador central de fluxos multi-etapa (`workflowExecutor.js`, ~1700 linhas) — cada workflow é uma sequência de passos (`workflowDefinitions.js`) associados a um `motor` + `handler`, com suporte a `condicao`, `rollback` e `opcional` por passo.
- **Entradas:** `workflowId` + `ctx` (contexto com IDs e dados do formulário chamador).
- **Saídas:** efeitos colaterais nas coleções envolvidas (contratos, pacientes, atendimentos, planos_assistenciais, reajustes_contratos etc.), conforme os handlers de cada passo.
- **Dependências (lazy import):** `businessRulesEngine`, `escalaEngine`, `coverageEngine`, `financialEngine`, `documentEngine`, `operationalStateEngine`, `domainEvents` — **~50 chamadas diretas a `pb.collection()` distribuídas por ~15 coleções** dentro de `workflowExecutor.js` (achado de auditoria de sessão anterior, `AUD-003`).
- **Eventos emitidos:** um por workflow concluído (ex.: `ContratoRenovado`, `ContratoCancelado` via `pacienteEstadoAlterado`, `EscalaGerada`) — nomenclatura e granularidade não são 100% uniformes entre workflows (ver observação abaixo).
- **Workflows registrados hoje (`workflowRegistry.js`)[^1]:** `ALTA_PACIENTE`, `APROVACAO_SIMULACAO`, `ATIVACAO_CONTRATO`, `CANCELAMENTO_CONTRATO`, `CONVERSAO_LEAD_EC`, `CONVERSAO_PROPOSTA`, `GERACAO_ESCALA_ALOCACOES`, `GERACAO_ESCALA_PADRAO`, `GERACAO_ESCALA_PLANO`, `GERAR_PROPOSTA_RASCUNHO`, `IMPLANTACAO_PACIENTE`, `INTERNACAO_PACIENTE`, `NOVA_VERSAO_PLANO`, `OBITO_PACIENTE`, `REAJUSTE_CONTRATUAL`, `REATIVACAO_PACIENTE`, `REGISTRO_PAGAMENTO`, `RENOVACAO_CONTRATUAL`, `SOLICITACAO_COBERTURA`, `SUSPENSAO_PACIENTE`.

[^1]: **Revalidado 04/08/2026:** lista corrigida por leitura direta de `workflowRegistry.js`. Removidos `CONSOLIDACAO_RECEBIMENTOS` e `GERACAO_CONTRATO` (não estão mais registrados) e `GERACAO_ESCALA_*` foi expandido para as 3 chaves reais (`GERACAO_ESCALA_ALOCACOES`/`_PADRAO`/`_PLANO`). Adicionados 4 workflows novos: `APROVACAO_SIMULACAO`, `ATIVACAO_CONTRATO`, `CONVERSAO_LEAD_EC`, `GERAR_PROPOSTA_RASCUNHO`.
- **Observações:** **sem idempotência nativa** — código `WFE044`/`WFE010` definidos mas guard de execução concorrente depende de cada UI implementar `disabled={saving}` (achado `TD-001`). Dois bugs confirmados por leitura de código nesta rodada: (1) `renovarContrato`/`encerrarContrato` gravam um campo `data_fim` que **não existe** em `contratos` (o correto é `vigencia_fim`); (2) `calcularAcertosCancelamento` chama `fe.calcularAcertosCancelamento?.()` — **método inexistente em `financialEngine`** — nenhuma multa é calculada em nenhum cancelamento/alta/óbito hoje, apesar do workflow reportar sucesso (ver `ARQUITETURA_CONTRATOS.md` §7 para detalhe completo).

## `escalaEngine`
- **Responsabilidade:** geração em lote de `atendimentos` a partir de plano/escala padrão; resolução de custo de plantão (`resolverCustoPlantao` — prioriza `profissional_clientes` sobre o valor-base da cuidadora).
- **Entradas:** paciente/plano/escala padrão, período a gerar.
- **Saídas:** registros em `atendimentos` com snapshot financeiro já calculado (`custo_total`, `faturamento`, `valor_pago_diurno/noturno`).
- **Dependências:** `escalaShared.js` (funções compartilhadas de cálculo — mesma duplicação de fórmula de faturamento apontada em `financialEngine`), `coverageEngine` (verificação de conflito antes de alocar), `operationalStateEngine` (gate `podeGerarEscala`).
- **Eventos emitidos:** `EscalaGerada` (via `domainEvents`).

## `businessRulesEngine` (BRE)
- **Responsabilidade:** avaliação centralizada de regras de negócio codificadas (`REGRAS_LOCAIS` em `registry.js`) com cache + fallback local, usado por outros motores para validar pré-condições antes de agir.
- **API pública do singleton `bre`:** `avaliar(codigo, contexto, motor)`, `avaliarLista(codigos, contexto, motor)`, `avaliarCategoria(categoria, contexto, motor)`, `simular(codigo, contexto)` (sem logging — pré-validação de UI), `explicar(codigo, contexto)`, `listar()`, `inicializar()` (carrega banco, não obrigatório — opera com fallback local), `status()`, `invalidarCache()`.
- **Entradas:** código da regra (ex. `BR-011`, `BR-026`...`BR-030` — regras de cobrança já catalogadas no `IMPACT-001`) + contexto.
- **Saídas:** `BREResult` (`{ permitido, motivo, aplicavel }`).
- **Observações:** as regras de cobrança em `registry.js` (`BR-026` a `BR-030`) são **mais uma** das seis implementações duplicadas da fórmula de faturamento identificadas no `IMPACT-001` — o BRE valida a regra, mas recalcula a fórmula internamente em vez de delegar ao `financialEngine`.

## `operationalStateEngine` (OSE)
- **Responsabilidade:** gate de estado operacional — decide se uma operação é permitida dado o estado atual da entidade.
 - **Alcance real (medido no C23/C25/C26):** das cinco operações originalmente previstas, `gerar_documento` foi REMOVIDA (C26, PD-03) e `faturar`/`pagar`/`encerrar_contrato` nunca tiveram nenhum call site. Sobra `gerar_escala` — e mesmo esse **não tem invocação viva**: `podeGerarEscala` está apenas IMPORTADO em `hooks/useGerarEscala.js:17` e nunca é chamado (o refactor W1.1 moveu a geração para o EscalaEngine e deixou o import para trás). Ou seja: nenhum gate do OSE sobre PACIENTE é executado hoje. A barreira viva de escala é a BR-012, que lê `pacientes.status`. O que continua VIVO no OSE é o eixo de ATENDIMENTO: `alterarEstadoAtendimento`, `resolverEstadoAtendimento` e `avaliarPermissao(..., 'cancelamento')`.
- **API pública:** `resolverEstado`, `validarOperacao`, `podeGerarEscala`, `podeFaturar`, `podePagar`, `podeEncerrarContrato`, `alterarEstadoAtendimento`; resolvers de listagem por entidade (`resolverEstadoPaciente/Contrato/Plano/Escala/Atendimento`).
 - `podeGerarDocumento` foi REMOVIDA no C26 (PD-03).
 - `alterarEstadoPaciente` foi APOSENTADA no C25: continua exportada, mas RECUSA sempre — não muta e não publica evento. A porta oficial de mudança de estado do paciente é o `workflowEngine`, que escreve `pacientes.status`.
- **Entradas:** registro da entidade (paciente, contrato etc.).
- **Saídas:** `{ permitido, motivo, codigo }`.
- **Collections próprias (catálogo, sem service dedicado):** `estados_paciente`, `estados_contrato`, `estados_plano_assistencial`, `estados_escala`, `estados_atendimento` — acessadas diretamente via `pb.collection()` dentro do próprio motor (permitido pela regra de exempção de Engines).
- **Eventos emitidos:** `atendimentoFinalizado` e `escalaCancelada` — os dois únicos `eventBus.publish` do motor, ambos em `alterarEstadoAtendimento`.
 - **Correção (C25/C26):** a lista anterior (`pacienteEstadoAlterado`, `contratoEstadoAlterado`, `planoEstadoAlterado`, `escalaEstadoAlterado`, `atendimentoEstadoAlterado`) descrevia um modelo de eventos LOCAL ao OSE que foi removido no ADR-LIFECYCLE-001 e nunca teve consumidor. `PacienteEstadoAlterado` hoje é publicado pelo `workflowExecutor`, não pelo OSE.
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
- **Observações:** todos os motores registram seus consumidores no bootstrap de `App.jsx` (`ce.registrarConsumidores()`, `wfe.registrarConsumidores()`, `fe.registrarConsumidores()`) — padrão consistente. `CANCELAMENTO_CONTRATO` publica `pacienteEstadoAlterado({ estadoNovo: 'cancelado' })`, mas `'cancelado'` não é um valor presente no catálogo `estados_paciente` nem em `contratos.status` — mistura conceitual entre o estado do Contrato e o estado do Paciente (achado de `ARQUITETURA_CONTRATOS.md` §3, repetido aqui por ser também um achado de arquitetura de eventos).

---

## Padrões arquiteturais confirmados em todos os motores

1. **Fail-open vs. fail-closed é uma decisão deliberada por motor**, não uma regra universal — `CoverageEngine` e `FinancialEngine`/`WorkflowEngine` (para os passos financeiros/documentais) tendem a fail-open (retornar aviso, não travar o fluxo); `EscalaEngine` tende a fail-closed (bloquear a geração se a regra falhar). Confirmar caso a caso antes de assumir o comportamento de um motor específico.
2. **Nenhum motor lança exceção em sua API pública** — todos retornam um objeto de resultado padronizado (`{ ok, dados }` ou `{ permitido, motivo }`), com `errorCodes.js` próprio por motor (prefixos: `WFE`/`WFW` para Workflow, `CVE`/`CVW` para Coverage, `BR-xxx` para BRE, `OSE` para Operational State, `FE`/`DE` para Financial/Document).
3. **`status()` como contrato universal de diagnóstico** — todo motor expõe essa função para inspeção em runtime (usada por `SystemHealthPage.jsx`/`systemHealthService.js`).
