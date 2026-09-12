# FLOWS_MASTER — Fluxos de Negócio Reconstruídos

> Documento de conhecimento reconstruído a partir do código-fonte (services, hooks,
> engines, workflows) e dos documentos de arquitetura já produzidos nesta sprint
> (`ARQUITETURA_COMERCIAL.md`, `ARQUITETURA_CONTRATOS.md`, `PLANO_MIGRACAO_COMERCIAL.md`).
> Nenhum arquivo de código foi alterado. Origem: TASK-KNOWLEDGE-001, 2026-07-03.
> **Estado atual do código.** (verificação pontual, não exaustiva): a Seção 5 (Fluxo Documental) e os números da Seção 6 foram confirmados desatualizados e corrigidos/anotados abaixo. **RETRATAÇÃO (C22/C26):** o achado "`calcularAcertosCancelamento` inexistente" é FALSO — o método existe em `financialEngine/index.js` e é efetivamente chamado por Alta, Óbito e Cancelamento de Contrato. Ver as correções nas seções 2 e 4 abaixo. O achado do `data_fim` permanece válido (ver `anexos/CODIGO_MORTO_E_VIOLACOES.md`).

---

## 1. Fluxo Comercial

```
Lead → Proposta (+ itens) → Negociação → Aprovação
 → Conversão (useConverterProposta) → Paciente + Contrato + Config Faturamento
 → [opcional] Plano Assistencial (versão 1)
```

- **Entidades:** `propostas`, `proposta_itens`, `pacientes`, `contratos`, `config_faturamento`, `planos_assistenciais`.
- **Componentes/páginas:** `PropostasPage.jsx` → `PropostaFormModal.jsx` → `PropostaViewModal.jsx` → `PropostaConverterModal.jsx`.
- **Hooks:** `usePropostas.js`, `useConverterProposta.js`.
- **Services:** `proposalsService.js`, `pacientesService.js` (na conversão).
- **Alternativa direta (sem proposta):** `AssistenteImplantacaoPage.jsx` cria Paciente diretamente via `workflowExecutor.js` (`CRIACAO_PACIENTE`), sem passar por Proposta — segundo caminho de entrada para o mesmo destino.
- **Pontos de atenção (achados desta e de sessões anteriores):**
 - `useConverterProposta.js` grava `config_faturamento` de forma independente de `ConfigFinanceiraPage.jsx` — dois pontos de entrada para o mesmo schema (`IMPACT-001`).
 - `contratos` nasce sem versionamento (`versao`) — Fase D do `PLANO_MIGRACAO_COMERCIAL.md` ainda pendente.
 - `workflowExecutor.js` copia campos legados de `pacientes` (`tipo_cobranca`, `valor_contrato_mensal`, `dia_faturamento`, `dia_vencimento`) para dentro do payload de criação de `contratos` (Sprint 9, snapshot de exibição) — um consumidor a mais dos campos legados que qualquer migração futura precisa considerar.

### 1.1 Sub-fluxo: Renovação Contratual
```
Solicitação → validar_reajuste (BRE) → renovar_contrato (OSE) → salvar_reajuste (opcional)
 → atualizar_valor_paciente (opcional) → nova_versao_plano → substituir_plano_anterior
 → publicar_eventos (ContratoRenovado)
```
- **Workflow:** `RENOVACAO_CONTRATUAL` (`workflowExecutor.js`/`workflowDefinitions.js`).
- **Bug confirmado:** o passo `renovar_contrato` grava um campo `data_fim` inexistente em `contratos` — a vigência real não é atualizada (ver `ENGINES_MASTER.md` § WorkflowEngine).

### 1.2 Sub-fluxo: Cancelamento/Distrato de Contrato
```
Solicitação → validar_cancelamento (BRE) → calcular_acertos (FinancialEngine, "multas")
 → cancelar_atendimentos (EscalaEngine) → encerrar_contrato (OSE, status=encerrado)
 → arquivar_documentos (DocumentEngine, opcional) → publicar_eventos
```
- **Workflow:** `CANCELAMENTO_CONTRATO`.
- **Lacuna crítica — RETRATADA (C22/C26):** a afirmação de que `fe.calcularAcertosCancelamento` era um método **inexistente** é falsa. Ele existe (`lib/financialEngine/index.js`, função `calcularAcertosCancelamento`) e é chamado. O que é verdade, medido no C26, é outra coisa e mais branda: a função é estritamente SOMENTE LEITURA — lê o contrato e os recebimentos e devolve um resumo que **não é persistido nem lido por ninguém**. Nenhuma multa é gravada; nenhum lançamento financeiro nasce daqui. `contratos.status` não tem valor para "cancelado" (só `ativo`/`suspenso`/`encerrado`) — distrato e encerramento natural são hoje indistinguíveis no dado persistido.

---

## 2. Fluxo Assistencial

```
Contrato → Plano Assistencial (versão vigente) → Itens do Plano
 → Escala Padrão (por paciente) → Geração de Atendimentos (EscalaEngine)
 → [paralelo] Eventos Assistenciais (prescrição) → Agenda (sessões)
```

- **Entidades:** `contratos`, `planos_assistenciais`, `plano_itens`, `escalas_padrao`, `atendimentos`, `eventos_assistenciais`, `agenda_eventos_assistenciais`.
- **Páginas:** `PlanoAssistencialPage.jsx`, `EscalaPage.jsx`, `EventosAssistenciaisPage.jsx`, `AgendaEventosPage.jsx`.
- **Hooks:** `usePlanoAssistencial.js`, `useEscalaPadrao.js`, `useGerarEscala.js`, `useAtendimentos.js`.
- **Engines:** `escalaEngine` (geração), `coverageEngine` (conflitos/disponibilidade), `operationalStateEngine` (gate `podeGerarEscala`), `financialEngine` (snapshot financeiro gravado em cada `atendimento` gerado).
- **Regra de negócio central:** identidade de um plantão = **Cuidadora + Data + Turno**; múltiplos pacientes no mesmo registro não multiplicam a contagem de plantões (regra explícita do projeto, válida também para qualquer relatório/dashboard que agregue `atendimentos`).
- **Ponto de atenção:** `eventos_assistenciais`/`agenda_eventos_assistenciais` formam uma cadeia paralela ("Plano Assistencial → Evento Assistencial → Agenda → Financeiro", conforme o próprio comentário da migration) sem confirmação, nesta rodada, de que `agenda_eventos_assistenciais.valor_cobrado` efetivamente chega a `recebimentos_clientes` — não encontrado nenhum consumidor desse campo em `useRecebimentos.js` ou `financeiroService.js`. Candidato a investigação dedicada (ver seção 8 do inventário de código morto).

---

## 3. Fluxo Operacional (Estados / Ciclo de Vida do Paciente)

```
Implantação (workflow IMPLANTACAO_PACIENTE) → ativo
 → [Internação] → internado → [Reativação] → ativo
 → [Suspensão] → suspenso → [Reativação] → ativo
 → [Alta] → alta (terminal)
 → [Óbito] → obito (terminal)
```

- **Motor:** `workflowEngine` (`workflowExecutor::_transicaoEstadoPaciente`) — é ele que executa implantação, internação, suspensão, alta, óbito e reativação, escrevendo `pacientes.status`, com idempotência e arbitragem de concorrência (C24).
 - **Correção (C23/C26):** esta linha atribuía o ciclo de vida ao `operationalStateEngine`. O OSE nunca escreveu `pacientes.status`; ele lê `estado_operacional`, campo legado congelado. O catálogo administrável (`estados_paciente` etc.) continua existindo, mas hoje só é consultado para validar se o estado-alvo existe.
- **Gate de operações:** o OSE expõe `podeGerarEscala`, `podeFaturar`, `podePagar` e `podeEncerrarContrato`, que consultam as flags `permite_*` do catálogo. Medido no C23/C26: **nenhum dos quatro tem invocação viva** — `podeGerarEscala` está só importado em `hooks/useGerarEscala.js:17`, nunca chamado; os outros três não têm nem import. `podeGerarDocumento` foi removida no C26 (PD-03).
- **Workflows envolvidos:** `INTERNACAO_PACIENTE`, `REATIVACAO_PACIENTE`, `SUSPENSAO_PACIENTE`, `ALTA_PACIENTE`, `OBITO_PACIENTE` — Alta e Óbito também acionam `calcularAcertosCancelamento` no FinancialEngine.
 - **Correção (C22/C26):** o método existe e roda, mas é somente leitura — seu resultado (`_acertosObito`/`_consolidacaoAlta`) não é persistido nem consumido. **Alta e Óbito NÃO geram faturamento** (PD-04): medido no C26, escrevem em `pacientes`, `paciente_transicao_estado`, `atendimentos` e `contratos`, e em nenhuma collection financeira. O único efeito financeiro do cancelamento em cascata é SUBTRATIVO e por pull — o atendimento cancelado deixa de ser elegível quando alguém roda a apuração da Competência.

---

## 4. Fluxo Financeiro

### 4.1 Recebimento (Cliente)
```
Atendimentos do mês (com snapshot faturamento) → useRecebimentos.consolidarMes()
 → financialEngine.calcReceitaBruta() → recebimentos_clientes (valor_receber, total_recebido)
```
- Hoje **não passa** por `contrato_id`/`config_faturamento`/`competencias` — lê `paciente_id` + campos legados diretamente. Este é o alvo central da Fase 2 do `PLANO_MIGRACAO_COMERCIAL.md`.

### 4.2 Pagamento (Profissional)
```
Atendimentos do mês (snapshot valor_pago_diurno/noturno) → usePagamentos
 → financialEngine.calcSaldoPagar()/calcCustoCuidadora() → pagamentos_cuidadoras
 → historico_pagamentos (lançamento individual, workflow REGISTRO_PAGAMENTO)
```
- Fonte oficial de valor histórico é sempre o snapshot do Atendimento (`DEC-004`), nunca o cadastro atual da cuidadora — já corrigido nesta sprint para `useAdiantamentos.js` (`BUG-004`); `usePagamentos.js` segue o mesmo princípio.

### 4.3 Adiantamento
```
Lançamento manual (AdiantamentoFormModal) → adiantamentos
 → useAdiantamentos.calculateSalarioAtendimentos() (usa snapshot do Atendimento)
 → descontado no fechamento do pagamento do mês
```

### 4.4 Despesas / Fluxo de Caixa
```
despesas (lançamento manual, recorrência opcional)
 + recebimentos + pagamentos + adiantamentos
 → useFluxoCaixa.calcFluxoCaixaMes() → FluxoCaixaPage.jsx / DashboardPage.jsx
```

### 4.5 Config Faturamento / Config Pagamento (estado atual: desconectados do cálculo real)
```
config_faturamento (contrato_id, vigência) ──X── (sem consumidor) ──X── calcValorReceber()
config_pagamento (profissional_id, vigência) ──X── (consumo não confirmado) ──X── cálculo de pagamento
```
- Ambas as coleções têm schema maduro e versionado por vigência, seguindo o mesmo padrão de `planos_assistenciais`, mas **não são a fonte real usada pelos cálculos hoje** — `pacientes`/`cuidadoras` continuam sendo a fonte de fato. `config_faturamento` já recebeu o backfill da Fase 1 (`TASK-101`, migration `026`), mas o motor de cálculo ainda não foi migrado para lê-la (Fase 2, ainda não executada).

---

## 5. Fluxo Documental

> **[DESATUALIZADO — confirmado 04/08/2026]** O fluxo abaixo descreve o caminho
> documental **legado**, hoje superado pela Central de Documentos/Document Studio
> (SDP). Confirmado por leitura direta do código: `useTemplates.js` não existe
> mais (nem o service `templatesService.js`); `pages/DocumentosPage.jsx` foi movida
> para `pages/_to_delete/`, sem rota; `GestaoDocumentosPage.jsx` não tem mais rota
> própria (`/gestao-documentos` é hoje um redirect permanente para
> `/documentos-central`, ver `ROUTES_MASTER.md`). O fluxo real atual passa por
> `DocumentCenterPainelPage.jsx`/`DocumentCenterPage.jsx`/`DocumentStudioPage.jsx`
> e pelas coleções `sdp_templates`/`sdp_template_versoes`/`componentes_documentais*`,
> não documentado nesta base — **recomenda-se reescrever esta seção a partir do
> código atual**, fora do escopo de uma correção pontual. O diagrama abaixo é
> preservado como registro histórico do fluxo pré-SDP (ainda pode refletir como
> `documentos_gerados`/`doc_historico` funcionam internamente).

```
Template (templates, versionado) → DocumentEngine.buildContexto()
 (via documentContextBuilder.js — resolve namespaces: paciente, contrato, responsavel_financeiro etc.)
 → DocumentEngine.render() (placeholderResolver.js) → DocumentEngine.generate()
 → documentos_gerados (snapshot completo: conteúdo + contexto + template no momento da geração)
 → doc_historico (auditoria de cada transição)
 → workflow interno: rascunho → gerado → em_revisao → aprovado → pdf_gerado → assinado → arquivado
```
- **Workflow que envolve este motor:** `GERACAO_CONTRATO` (WF-013) — casca fina em torno de `DocumentEngine.generate()`, sem lacunas identificadas.
- **Gate de operação:** NÃO EXISTE MAIS. `operationalStateEngine.podeGerarDocumento()` foi removida no C26 (PD-03) e não foi substituída — nenhum estado do paciente restringe a emissão de documento. A autorização real do caminho documental é por papel, nas API rules de `documentos_gerados`/`doc_historico`/`documentos_logicos`.
- **Páginas/hooks:** `GestaoDocumentosPage.jsx`, `DocumentosPage.jsx` (documentos do profissional, fluxo diferente), `useDocGerados.js`, `useTemplates.js`, `useContratoDocumentos.js`.
- **Integração com Cancelamento de Contrato:** `arquivar_documentos` (workflow `CANCELAMENTO_CONTRATO`) arquiva por `paciente_id`, não por `contrato_id` — arquiva todos os documentos do paciente, não só os do contrato cancelado (risco identificado em `ARQUITETURA_CONTRATOS.md` §7, cresce relevância quando a Fase D permitir múltiplos contratos concorrentes por paciente).

---

## 6. Mapa de dependências entre camadas (visão consolidada)

```
Pages (40)[^2]
 │
 ▼
Components (185+, incl. modais de formulário — excl. components/ui/ e testes)[^2]
 │
 ▼
Hooks (37 hooks de domínio/utilitários, excl. _to_delete/)[^2]
 │
 ▼
Services (56 — DAL, único ponto de contato com PocketBase para Pages/Components)[^2]
 │ ▲
 ▼ │ (lazy import, sem circularidade)
PocketBase (70 collections de aplicação)[^2] ◄──── Engines (22 diretórios/arquivos
 ▲ sob apps/web/src/lib/*Engine*)[^2]
 │ (acesso direto — única exceção
 │ permitida à regra de DAL)
 └───────────────────────────────────┘
```

[^2]: **Contagens revalidadas 04/08/2026** por contagem direta no filesystem/banco
(não por auditoria de conteúdo) — os números de 03/07/2026 (Pages 29, Components 49,
Hooks 25+2, Services 14, Engines 8, Collections ≈42) ficaram bem abaixo do estado
atual do código. Ver pendência de regeneração completa em cada `*_MASTER.md`
individual para o detalhamento por camada.

Regra confirmada por leitura de código em todos os services: **Pages e Components nunca
chamam `pb.collection()` diretamente** — sempre via Hook → Service. **Engines são a
única camada que acessa PocketBase diretamente**, quando precisam (ex.:
`operationalStateEngine` lendo os catálogos `estados_*`, `workflowExecutor.js` com
~50 chamadas diretas distribuídas por ~15 coleções). Essa segunda via de acesso é uma
exceção arquitetural documentada (Sprint A0.3), não uma violação — mas concentra risco:
qualquer alteração de schema precisa ser conferida também dentro dos Engines, não só
nos Services.
