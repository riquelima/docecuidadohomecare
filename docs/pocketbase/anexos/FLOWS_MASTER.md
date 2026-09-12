# FLOWS_MASTER — Fluxos de Negócio Reconstruídos

> Documento de conhecimento reconstruído a partir do código-fonte (services, hooks,
> engines, workflows). Nenhum arquivo de código foi alterado para produzi-lo.
> As descrições refletem o código lido no momento da escrita e podem ficar para trás; a Seção 5
> (Fluxo Documental) e os números da Seção 6 já trazem correções anotadas.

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
- **Pontos de atenção:**
 - `useConverterProposta.js` grava `config_faturamento` de forma independente de `ConfigFinanceiraPage.jsx` — dois pontos de entrada para o mesmo schema.
 - `contratos` nasce sem versionamento (`versao`); o versionamento do contrato continua pendente.
 - `workflowExecutor.js` copia campos legados de `pacientes` (`tipo_cobranca`, `valor_contrato_mensal`, `dia_faturamento`, `dia_vencimento`) para dentro do payload de criação de `contratos`, como snapshot de exibição — um consumidor a mais dos campos legados que qualquer migração futura precisa considerar.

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
- **Lacuna crítica:** `fe.calcularAcertosCancelamento` existe (`lib/financialEngine/index.js`) e é chamado por Alta, Óbito e Cancelamento de Contrato. O problema é outro: a função é estritamente SOMENTE LEITURA — lê o contrato e os recebimentos e devolve um resumo que **não é persistido nem lido por ninguém**. Nenhuma multa é gravada; nenhum lançamento financeiro nasce daqui. `contratos.status` não tem valor para "cancelado" (só `ativo`/`suspenso`/`encerrado`) — distrato e encerramento natural são hoje indistinguíveis no dado persistido.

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
- **Ponto de atenção:** `eventos_assistenciais`/`agenda_eventos_assistenciais` formam uma cadeia paralela ("Plano Assistencial → Evento Assistencial → Agenda → Financeiro", conforme o próprio comentário da migration) sem que se saiba se `agenda_eventos_assistenciais.valor_cobrado` chega de fato a `recebimentos_clientes` — não há consumidor desse campo em `useRecebimentos.js` nem em `financeiroService.js`.

---

## 3. Fluxo Operacional (Estados / Ciclo de Vida do Paciente)

```
Implantação (workflow IMPLANTACAO_PACIENTE) → ativo
 → [Internação] → internado → [Reativação] → ativo
 → [Suspensão] → suspenso → [Reativação] → ativo
 → [Alta] → alta (terminal)
 → [Óbito] → obito (terminal)
```

- **Motor:** `workflowEngine` (`workflowExecutor::_transicaoEstadoPaciente`) — é ele que executa implantação, internação, suspensão, alta, óbito e reativação, escrevendo `pacientes.status`, com idempotência e arbitragem de concorrência.
 - O ciclo de vida **não** é do `operationalStateEngine`: o OSE não escreve `pacientes.status`; ele lê `estado_operacional`, campo legado congelado. O catálogo administrável (`estados_paciente` etc.) continua existindo, mas hoje só é consultado para validar se o estado-alvo existe.
- **Gate de operações:** o OSE expõe `podeGerarEscala`, `podeFaturar`, `podePagar` e `podeEncerrarContrato`, que consultam as flags `permite_*` do catálogo. **Nenhum dos quatro tem invocação viva** — `podeGerarEscala` está só importado em `hooks/useGerarEscala.js:17`, nunca chamado; os outros três não têm nem import. `podeGerarDocumento` não existe mais.
- **Workflows envolvidos:** `INTERNACAO_PACIENTE`, `REATIVACAO_PACIENTE`, `SUSPENSAO_PACIENTE`, `ALTA_PACIENTE`, `OBITO_PACIENTE` — Alta e Óbito também acionam `calcularAcertosCancelamento` no FinancialEngine.
 - O método roda, mas é somente leitura — seu resultado (`_acertosObito`/`_consolidacaoAlta`) não é persistido nem consumido. **Alta e Óbito NÃO geram faturamento:** escrevem em `pacientes`, `paciente_transicao_estado`, `atendimentos` e `contratos`, e em nenhuma collection financeira. O único efeito financeiro do cancelamento em cascata é SUBTRATIVO e por pull — o atendimento cancelado deixa de ser elegível quando alguém roda a apuração da Competência.

---

## 4. Fluxo Financeiro

### 4.1 Recebimento (Cliente)
```
Atendimentos do mês (com snapshot faturamento) → useRecebimentos.consolidarMes()
 → financialEngine.calcReceitaBruta() → recebimentos_clientes (valor_receber, total_recebido)
```
- Hoje **não passa** por `contrato_id`/`config_faturamento`/`competencias` — lê `paciente_id` + campos legados diretamente. Ligar o motor de cálculo à regra de faturamento do contrato é a lacuna central deste fluxo.

### 4.2 Pagamento (Profissional)
```
Atendimentos do mês (snapshot valor_pago_diurno/noturno) → usePagamentos
 → financialEngine.calcSaldoPagar()/calcCustoCuidadora() → pagamentos_cuidadoras
 → historico_pagamentos (lançamento individual, workflow REGISTRO_PAGAMENTO)
```
- Fonte oficial de valor histórico é sempre o snapshot do Atendimento (`DEC-004`), nunca o cadastro atual da cuidadora — `useAdiantamentos.js` e `usePagamentos.js` seguem esse princípio.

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
- Ambas as coleções têm schema maduro e versionado por vigência, seguindo o mesmo padrão de `planos_assistenciais`, mas **não são a fonte real usada pelos cálculos hoje** — `pacientes`/`cuidadoras` continuam sendo a fonte de fato. `config_faturamento` já recebeu backfill (migration `026`), mas o motor de cálculo ainda não lê essa coleção.

---

## 5. Fluxo Documental

> **[DESATUALIZADO]** O fluxo abaixo descreve o caminho documental **legado**, hoje
> superado pela Central de Documentos/Document Studio (SDP). No código atual
> `useTemplates.js` não existe mais (nem o service `templatesService.js`);
> `pages/DocumentosPage.jsx` foi movida para `pages/_to_delete/`, sem rota;
> `GestaoDocumentosPage.jsx` não tem mais rota própria (`/gestao-documentos` é hoje um
> redirect permanente para `/documentos-central`, ver
> [ROUTES_MASTER.md](ROUTES_MASTER.md)). O fluxo real passa por
> `DocumentCenterPainelPage.jsx`/`DocumentCenterPage.jsx`/`DocumentStudioPage.jsx`
> e pelas coleções `sdp_templates`/`sdp_template_versoes`/`componentes_documentais*`,
> que esta base não descreve — esta seção precisa ser reescrita a partir do código
> atual. O diagrama abaixo é preservado como registro do fluxo pré-SDP (ainda reflete
> como `documentos_gerados`/`doc_historico` funcionam internamente).

```
Template (templates, versionado) → DocumentEngine.buildContexto()
 (via documentContextBuilder.js — resolve namespaces: paciente, contrato, responsavel_financeiro etc.)
 → DocumentEngine.render() (placeholderResolver.js) → DocumentEngine.generate()
 → documentos_gerados (snapshot completo: conteúdo + contexto + template no momento da geração)
 → doc_historico (auditoria de cada transição)
 → workflow interno: rascunho → gerado → em_revisao → aprovado → pdf_gerado → assinado → arquivado
```
- **Workflow que envolve este motor:** `GERACAO_CONTRATO` (WF-013) — casca fina em torno de `DocumentEngine.generate()`, sem lacunas identificadas.
- **Gate de operação:** NÃO EXISTE. `operationalStateEngine.podeGerarDocumento()` não faz parte da API e não tem substituto — nenhum estado do paciente restringe a emissão de documento. A autorização real do caminho documental é por papel, nas API rules de `documentos_gerados`/`doc_historico`/`documentos_logicos`.
- **Páginas/hooks:** `GestaoDocumentosPage.jsx`, `DocumentosPage.jsx` (documentos do profissional, fluxo diferente), `useDocGerados.js`, `useTemplates.js`, `useContratoDocumentos.js`.
- **Integração com Cancelamento de Contrato:** `arquivar_documentos` (workflow `CANCELAMENTO_CONTRATO`) arquiva por `paciente_id`, não por `contrato_id` — arquiva todos os documentos do paciente, não só os do contrato cancelado — risco que cresce no dia em que um paciente puder ter múltiplos contratos concorrentes.

---

## 6. Mapa de dependências entre camadas (visão consolidada)

```
Pages (38)[^2]
 │
 ▼
Components (200, incl. modais de formulário — excl. components/ui/)[^2]
 │
 ▼
Hooks (41 hooks de domínio/utilitários, excl. _to_delete/)[^2]
 │
 ▼
Services (61 — DAL, único ponto de contato com PocketBase para Pages/Components)[^2]
 │ ▲
 ▼ │ (lazy import, sem circularidade)
PocketBase (70 collections de aplicação)[^2] ◄──── Engines (22 diretórios/arquivos
 ▲ sob apps/web/src/lib/*Engine*)[^2]
 │ (acesso direto — única exceção
 │ permitida à regra de DAL)
 └───────────────────────────────────┘
```

[^2]: Contagens obtidas por contagem direta no filesystem e no banco, não por leitura
do conteúdo de cada arquivo. Elas mudam a cada camada nova: confira no código antes
de apoiar uma decisão nelas. O detalhamento por camada está em cada anexo `*_MASTER`.

Regra confirmada por leitura de código em todos os services: **Pages e Components nunca
chamam `pb.collection()` diretamente** — sempre via Hook → Service. **Engines são a
única camada que acessa PocketBase diretamente**, quando precisam (ex.:
`operationalStateEngine` lendo os catálogos `estados_*`, `workflowExecutor.js` com
~50 chamadas diretas distribuídas por ~15 coleções). Essa segunda via de acesso é uma
exceção arquitetural documentada, não uma violação — mas concentra risco:
qualquer alteração de schema precisa ser conferida também dentro dos Engines, não só
nos Services.
