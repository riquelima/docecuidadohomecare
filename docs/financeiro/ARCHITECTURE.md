# Arquitetura do Modulo Financeiro - Salutis Care OS

> **Documento mestre.** Nenhum conteudo foi removido, apenas reorganizado sob secoes `##` abaixo.

## Sumario

1. [Motor de Calculo - FinancialEngine (implementado)](#1-motor-de-calculo--financialengine-implementado) - a partir de `FINANCIAL_ENGINE.md`
2. [Proposta Original de Reestruturacao](#2-proposta-original-de-reestruturacao) - a partir de `ARQUITETURA_FINANCEIRO.md`
3. [Matriz Financeira - Dimensoes das Regras de Cobranca e Pagamento](#3-matriz-financeira--dimensoes-das-regras-de-cobranca-e-pagamento) - a partir de `MATRIZ_FINANCEIRA_DOCE_CUIDADO.md`
4. [Arquitetura Definitiva do Modulo de Competencias](#4-arquitetura-definitiva-do-modulo-de-competencias) - a partir de `EPIC-FIN-001_ARQUITETURA_COMPETENCIAS.md` (documento que substitui, na pratica, o modelo de "lotes financeiros" da proposta original pelo modelo de Competencia com dono - contrato ou profissional)
5. [Historico de Implementacao (Competencias)](#5-historico-de-implementacao-competencias) - epicos e tarefas que executaram esta arquitetura, movidos para `anexos/`
6. [Documentos Financeiros Gerados](#6-documentos-financeiros-gerados) - Fatura, Recibo, Relatorio Financeiro, movidos para `anexos/`

---

## 1. Motor de Calculo - FinancialEngine (implementado)

> Fonte: `FINANCIAL_ENGINE.md` (Sprint F1, 27/06/2026). Este e o unico bloco desta
> arquitetura que descreve codigo **ja implementado e em producao** - os demais
> blocos descrevem propostas/arquitetura-alvo para o subsistema de Competencias.

**Versão:** 1.0.0
**Data:** 27/06/2026
**Módulo:** `apps/web/src/lib/financialEngine/`

---

### 1. OBJETIVO

Centralizar toda a lógica financeira do sistema em um único motor auditável, explicável e livre de duplicações.

**Antes da Sprint F1:** 33 fórmulas financeiras distribuídas por 9 hooks, 6 pages e 3 libs. 5 duplicações confirmadas. Lógica de negócio dentro de componentes de UI.

**Depois da Sprint F1:** 1 motor central (`FinancialEngine`) com 27 funções puras. Zero duplicações novas. Hooks delegam ao motor. Domain Events publicados.

---

### 2. ESTRUTURA DE ARQUIVOS

```
financialEngine/
│
├── errorCodes.js — Leaf node. Códigos FE001-FE031, resultadoSucesso/Erro, helpers (toNum, safeDivide...)
├── logger.js — Leaf node. Logger [FinancialEngine] centralizado
│
├── calculator.js — Fórmulas financeiras puras (zero I/O). 27 funções.
├── validator.js — Validadores de entrada para operações financeiras
│
├── projection.js — Simulações em memória (reajuste, novo paciente, encerramento...)
├── explainer.js — Cadeia de raciocínio (explicar() com passos auditáveis)
├── events.js — Publicação/consumo de Domain Events via DomainEventBus (lazy import)
├── resolver.js — Acesso a dados PocketBase com cache TTL 5 min (lazy import)
│
└── index.js — Singleton `fe` + API pública + re-exports
```

#### Grafo de dependências (sem ciclo)

```
errorCodes (leaf) ← logger (leaf)
 ← calculator ← validator
 ← projection ← explainer ← events ← resolver
 ← index
```

---

### 3. API PÚBLICA

#### Singleton

```js
import { fe } from '@/lib/financialEngine';
// ou
import fe from '@/lib/financialEngine';
```

#### Métodos

| Método | Retorna | FIN-IDs migrados |
|---|---|---|
| `fe.calcularReceita(atendimentos)` | resultadoSucesso com receitaBruta, custoTotal, margemBruta | FIN-001, FIN-002, FIN-003 |
| `fe.calcularReceitaPaciente(paciente, atendimentos, diasMes)` | resultadoSucesso com valorReceber, descricao | FIN-012 a FIN-017 |
| `fe.calcularPagamento(cuidadora, adiantado, pago)` | resultadoSucesso com custoUnitario, saldo, status | FIN-009, FIN-010, FIN-011 |
| `fe.calcularSaldoPagamento(total, adiantado, pago)` | resultadoSucesso com saldo, status | FIN-010, FIN-011 |
| `fe.calcularCompetencia(atendimentos, despesas, aliquota)` | resultadoSucesso com KPIs completos + EBITDA | FIN-001 a FIN-006 |
| `fe.calcularFluxoCaixa(rec, pag, adiant, desp, mes, label)` | resultadoSucesso com entradas/saídas/saldo | FIN-018 a FIN-024 |
| `fe.calcularFluxoAcumulado(serie)` | Array com acumulado | FIN-025 |
| `fe.calcularMargem(receita, custo)` | resultadoSucesso com valor, percentual | FIN-003, FIN-004 |
| `fe.calcularMargemPaciente(faturamento, custo)` | resultadoSucesso | FIN-029 |
| `fe.calcularMargemCuidadora(faturamentoGerado, custo)` | resultadoSucesso | FIN-030, FIN-031 |
| `fe.calcularLucro(margem, despesas, receita)` | resultadoSucesso com valor, percentual | FIN-005, FIN-006 |
| `fe.calcularEBITDA(receita, custo, despAdmin)` | resultadoSucesso com ebitda, % | NOVO |
| `fe.simular(cenario, params)` | resultadoSucesso — resultado apenas em memória | NOVO |
| `fe.projetar(receitaBase, meses, taxa)` | resultadoSucesso com série projetada | NOVO |
| `fe.explicar(operacao, contexto)` | resultadoSucesso com cadeia de passos | NOVO |
| `fe.status()` | Diagnóstico do motor | — |

#### Estrutura de resultado padrão

```js
{
 sucesso: boolean,
 operacao: string, // nome do método
 valor: number | null, // valor principal
 detalhes: Object, // campos auxiliares
 observacoes: [{ codigo, mensagem }],
 erro: { codigo, mensagem } | null,
}
```

---

### 4. CATÁLOGO DE FÓRMULAS — 27 FUNÇÕES PURAS

#### calculator.js

| Função | Fórmula | FIN-ID |
|---|---|---|
| `calcReceitaBruta(atendimentos)` | `Σ atendimento.faturamento` | FIN-001 |
| `calcCustoTotalAtendimentos(atendimentos)` | `Σ atendimento.custo_total` | FIN-002 |
| `calcValorReceber(paciente, atendimentos, diasMes)` | Switch por tipo_cobranca | FIN-012 a FIN-017 |
| `calcCustoCuidadora(cuidadora)` | `(valor_plantao ?? valor_diario) × (1 + encargos%)` | FIN-009 |
| `calcSaldoPagar(total, adiantado, pago)` | `max(0, total - adiantado - pago)` | FIN-010 |
| `calcStatusPagamento(saldo, pago)` | `pendente/parcial/pago` | FIN-011 |
| `calcAReceberAdiantamento(salario, adiantamento)` | `salario - adiantamento` | FIN-026 |
| `calcSalarioPorShifts(shifts, valorDiario)` | `shifts × valorDiario` | FIN-027 |
| `calcMargemBruta(receita, custo)` | `{ valor: rec-cust, percentual: v/rec×100 }` | FIN-003, FIN-004 |
| `calcLucroLiquido(margem, despesas, receita)` | `{ valor: mg-desp, percentual }` | FIN-005, FIN-006 |
| `calcEBITDA(receita, custo, despAdmin)` | `(rec-cust) - despAdmin` | NOVO |
| `calcImpostosEstimados(receita, aliquota)` | `receita × (aliq/100)`, fallback 15% | FIN-028 |
| `calcFluxoCaixaMes(rec, pag, adiant, desp, mes, label)` | Entradas/saídas/saldo | FIN-018 a FIN-024 |
| `calcFluxoCaixaAcumulado(serie)` | Reducer acumulado | FIN-025 |
| `calcSaldosAberto(recebPend, pagPend)` | `{ totalAReceber, totalAPagar }` | FIN-007, FIN-008 |
| `calcMargemPorPaciente(faturamento, custo)` | `{ margem, margemPercent, lucro }` | FIN-029 |
| `calcMargemPorCuidadora(faturamentoGerado, custo)` | `{ margem, margemPercent, lucro }` | FIN-030, FIN-031 |
| `calcIndicadoresReceita(receita, nPac, nAtend)` | `{ ticketMedio, receitaPorAtendimento }` | FIN-033, FIN-034 |
| `calcMargemMensalPercent(receita, custo)` | `(rec-cust)/rec×100` | FIN-032 |
| `calcKPIsPeriodo(atendimentos, despesas, aliquota)` | Todos os KPIs do período | Agregado |

> `calculator.js` hoje exporta 5 funções adicionais de resolução de custo de plantão/vínculo não listadas nesta tabela — `custoDoVinculo`, `resolverCustoPlantao`, `resolverCustoPlantaoDetalhado`, `acharVinculo`, `resolverVinculoAtivo`. Omissão objetiva do catálogo (a contagem "27 funções puras" do §1 acima não bate com as ~25 hoje exportadas por `calculator.js` somando as desta tabela + as 5 citadas).

---

### 5. INTEGRAÇÕES

#### Hooks que delegam ao FinancialEngine

| Hook | Fórmulas antes | Fórmulas após |
|---|---|---|
| `useFinancialMetrics` | inline: receitaBruta, custoTotal, margem%, saldos | `calcReceitaBruta`, `calcCustoTotalAtendimentos`, `calcMargemBruta`, `calcSaldosAberto` |
| `useFinancialAnalysis` | inline: calculateKPIs, getMonthlyData, getPatientAnalysis, getCaregiverAnalysis, getCostDistribution | Todas as fórmulas delegadas ao calculator |
| `useFluxoCaixa` | inline: entradas, saídas, saldo por mês | `calcFluxoCaixaMes` |
| `usePagamentos` | inline: calculateStatus, calculateSaldoPagar | `calcStatusPagamento`, `calcSaldoPagar` |
| `useAdiantamentos` | inline: shifts × valorDiario, a_receber | `calcSalarioPorShifts`, `calcAReceberAdiantamento` |

#### Domain Events integrados

**Publicados pelo FinancialEngine:**

| Evento | Quando | Método |
|---|---|---|
| `CompetenciaAtualizada` | Após `consolidarMes` em `useRecebimentos` | `fe.publicarCompetenciaAtualizada()` |
| `RecebimentoEfetuado` | Após `registrarRecebimento` em `useRecebimentos` | `fe.publicarFluxoAtualizado()` |
| `PagamentoCriado` | Após `createPagamento` em `usePagamentos` | `fe.publicarReceitaAtualizada()` |

**Consumidos (registrar via `fe.inicializar()`):**

`EscalaGerada`, `PagamentoEfetuado`, `RecebimentoEfetuado`

---

### 6. PROJEÇÕES E SIMULAÇÕES

```js
// Reajuste de contrato de 10%
const resultado = fe.simular('reajuste', {
 paciente,
 percentual: 10,
 atendimentos: atendimentosReferencia,
});
// resultado.detalhes: { valorAtual, valorReajustado, impactoMensal, impactoAnual }

// Novo paciente
fe.simular('novo_paciente', { config: configPaciente, diasMes: 30, custoMedioCuidadora: 150 });

// Encerramento
fe.simular('encerramento', { paciente, atendimentos });

// Alteração de escala
fe.simular('alteracao_escala', { paciente, plantoesMes: 30, novosPlantoesM: 25 });

// Alteração de custo de cuidadora
fe.simular('alteracao_custo', { cuidadora, novoValorBase: 200, plantoesMes: 30 });
```

---

### 7. EXPLAINABILITY

```js
// Cadeia de raciocínio: receita prevista de um paciente
const exp = fe.explicar('receita_prevista', {
 paciente,
 atendimentos,
 competencia: '06/2026',
 diasMes: 30,
});

// exp.detalhes.cadeia = [
// { passo: 1, label: 'Receita Prevista', descricao: '...' },
// { passo: 2, label: 'Competência 06/2026', descricao: '...' },
// { passo: 3, label: 'Paciente: João Silva', descricao: '...' },
// { passo: 4, label: '31 atendimento(s) no mês', descricao: '30 com cobertura' },
// { passo: 5, label: 'Tipo de cobrança: mensal', descricao: 'Mensalidade fixa' },
// { passo: 6, label: 'Resultado', valor: 5000 },
// ]

// Custo de cuidadora
fe.explicar('custo_cuidadora', { cuidadora, plantoesMes: 30 });

// Margem do período
fe.explicar('margem', { atendimentos, despesasTotal: 1200, competencia: '06/2026' });

// Fluxo de caixa
fe.explicar('fluxo_caixa', { fluxoMes: fluxoObj, competencia: '06/2026' });
```

---

### 8. LOGGER

Formato de log do FinancialEngine:

```
[FinancialEngine] | calcularReceita | resultado=SUCCESS | valor=45000 | tempo=2ms | competencia=06/2026 | paciente=abc123 | 2026-06-27T12:00:00.000Z
[FinancialEngine] | SIMULACAO:reajuste_contrato | resultado=+10% | tempo=0ms | percentual=10 | 2026-06-27T...
[FinancialEngine] | EVENTO:CompetenciaAtualizada | campos=[mes,totalPacientes,...] | 2026-06-27T...
[FinancialEngine] | ERRO | op=calcularReceita | mensagem=... | 2026-06-27T...
```

---

### 9. RETROCOMPATIBILIDADE

Nenhuma interface pública dos hooks foi alterada. Os callers existentes não precisam de mudança:

- `useFinancialMetrics` → retorna a mesma estrutura `{ metrics, rawData, loading, error, refresh }`
- `useFinancialAnalysis` → retorna as mesmas funções `{ calculateKPIs, getMonthlyData,... }`
- `useFluxoCaixa` → retorna `{ getFluxoCaixaMensal }` sem alteração de assinatura
- `usePagamentos` → `calculateStatus` e `calculateSaldoPagar` têm assinaturas idênticas
- `useAdiantamentos` → `saveAdiantamento` persiste o mesmo campo `a_receber`

---

### 10. COMO ADICIONAR UM NOVO CÁLCULO

1. Identificar a fórmula e atribuir um ID (ex: FIN-035)
2. Adicionar função pura em `calculator.js`
3. Adicionar validação em `validator.js` se necessário
4. Expor no método da classe em `index.js`
5. Adicionar re-export no `export {}` ao final de `index.js`
6. Atualizar `FINANCIAL_AUDIT.md` e este documento

---

### 11. SELF REVIEW — HOMOLOGAÇÃO F1

| Pergunta | Resposta | Evidência |
|---|---|---|
| Quantos cálculos migrados? | **33 fórmulas identificadas / 27 funções no motor** | `grep -c "export const calc" calculator.js` → 20 + helpers |
| Quantos permanecem fora? | **Zero fórmulas de negócio fora do motor** | Audit grep mostra zero `.reduce.*faturamento` nos hooks |
| Existe cálculo duplicado? | **Não** | V-001 a V-005 eliminadas |
| Existe regra hardcoded? | **Não** — alíquota de imposto usa `resolverAliquotaImposto()` com fallback documentado | FIN-028 usa `calcImpostosEstimados(receita, aliquota)` |
| Existe dependência circular? | **Não** | `grep escalaEngine/businessRulesEngine/operationalStateEngine calculator.js index.js validator.js` → 0 matches |
| O Dashboard depende do FinancialEngine? | **Sim (via hooks)** | hooks delegam ao motor; pages usam hooks |
| Todos os cálculos são explicáveis? | **Sim** | `fe.explicar()` implementado para 4 operações |
| O FE consome Domain Events? | **Sim** | `registrarConsumidores()` em `events.js`; 3 eventos consumidos |
| O FE publica Domain Events? | **Sim** | `CompetenciaAtualizada`, `RecebimentoEfetuado`, `PagamentoCriado` publicados |
| Resultados idênticos aos anteriores? | **Sim** | Fórmulas transcritas literalmente + `toNum()` para robustez |

---

## 2. Proposta Original de Reestruturacao

> Fonte: `ARQUITETURA_FINANCEIRO.md` (22/06/2026). Documento de proposta -
> diagnosticou o modelo entao vigente (`recebimentos_clientes`/`pagamentos_cuidadoras`
> por string de mes) e propos um modelo de `competencias` + `lotes_financeiros` +
> `faturamentos`/`pagamentos` com itens. **Nota de evolucao:** o modelo de dados
> efetivamente adotado nas fases seguintes (ver Secao 4) manteve o conceito central de
> `competencias`, mas evoluiu a granularidade (competencia com dono - 1 contrato ou 1
> profissional - em vez de lote agrupador) diferente do proposto aqui em "Lotes"
> (Secao 2.3 abaixo). Mantido na integra para contexto historico do diagnostico e das
> limitacoes identificadas, que continuam validas.

> Documento de **proposta para aprovação**. Nada foi implementado. Objetivo: estrutura
> profissional, desacoplada e escalável para 1.000+ pacientes, 500+ profissionais e
> vários anos de histórico, suportando todos os modelos reais de faturamento (clientes)
> e pagamento (profissionais).

---

### 1. Diagnóstico Atual

#### Como funciona hoje

O financeiro hoje se apoia em quatro coleções e em **recálculo sob demanda**:

- **`recebimentos_clientes`** — um registro por `paciente_id` + `mes` (string `"MM/yyyy"`). Campos populados: `valor_receber`, `total_recebido`, `saldo_receber`, `total_plantoes`, `descricao`, `tipo_cobranca`, `status`, `data_vencimento`. Há ainda colunas legadas `valor_faturado`/`valor_recebido` (sempre 0 — débito técnico já identificado).
- **`pagamentos_cuidadoras`** — um registro por `cuidadora_id` + `mes`. Campos: `total_atendimentos`, `total_adiantado`, `total_pago`, `saldo_pagar`, `status`.
- **`adiantamentos`** — `cuidadora_id`, `valor_adiantamento`, `data`.
- **`despesas`** — `data`, `valor` (custos operacionais gerais).

A consolidação é feita por funções `consolidarMes(mes)` (em `useRecebimentos.js` e em `PagamentosPage.jsx`) que, a cada execução, **varrem os atendimentos do mês** e recriam/atualizam os registros. O valor por plantão já é **snapshotado no atendimento** (`valor_pago_diurno`, `valor_pago_noturno`, `custo_total`, `faturamento`, `lucro`) e, desde a evolução recente, resolvido pela **alocação** (`profissional_clientes`) — então o histórico já é preservado no atendimento.

#### Limitações encontradas

1. **"Competência" = mês civil em string.** `mes = "MM/yyyy"` não representa ciclos reais como **20/05 a 19/06**, nem quinzenas, semanas ou ciclos personalizados. Não ordena cronologicamente e exige filtros por OR de chaves.
2. **Emissão e vencimento acoplados ao mês.** Não há separação clara entre competência (período de apuração), data de emissão e data de vencimento.
3. **Recebimento e Pagamento não são modelos independentes.** Hoje ambos giram em torno de "mês"; não dá para faturar o cliente mensalmente (20–19) e pagar a profissional semanalmente, de forma desacoplada.
4. **Recálculo em tempo real.** `consolidarMes` reprocessa atendimentos a cada uso. Com 1.000 pacientes × anos, isso não escala e fica caro nos dashboards.
5. **Sem lote, sem workflow.** Não existe conferência → aprovação → fechamento. Não há "fatura emitida" imutável; reconsolidar pode sobrescrever dados.
6. **Modelos de cobrança/pagamento limitados.** Tipos ficam em campos soltos do paciente (`tipo_cobranca`, `valor_contrato_mensal`, etc.) e da cuidadora; pagamento "toda sexta", "quinzenal por plantão", "fixo mensal independente de plantões" não têm estrutura própria.
7. **Colunas duplicadas** em `recebimentos_clientes` (débito técnico).

#### Riscos futuros

- **Integridade do histórico** ao reconsolidar (sobrescrita de períodos já fechados).
- **Performance** de dashboards/relatórios que recalculam ao abrir.
- **Inconsistência** entre o que foi cobrado/pago e o que os atendimentos dizem, se a regra mudar.
- **Auditoria**: hoje não há trilha de quem gerou/aprovou/fechou um lote.

---

### 2. Modelo de Dados Proposto

Princípio central: **gerar registros financeiros persistidos** (faturas e pagamentos com itens), organizados por **competência** e agrupados em **lotes**. O atendimento continua sendo a **fonte da verdade do valor** (snapshot). Recebimentos e Pagamentos são **dois subsistemas independentes** que só compartilham o conceito de competência e a leitura dos atendimentos.

#### 2.1 Configurações (regras, versionadas por vigência)

**`config_faturamento`** (regra de cobrança do cliente)

| Campo | Tipo | Observação |
|---|---|---|
| paciente_id | relation | cliente |
| tipo | select | `mensal_fixo`, `mensal_por_plantao`, `quinzenal_por_plantao`, `semanal_por_plantao`, `ciclo_personalizado`, `valor_fixo` |
| ciclo | select | `mensal`, `quinzenal`, `semanal`, `personalizado` |
| dia_inicio_ciclo | number | ex.: 20 (competência 20→19) |
| dia_fim_ciclo | number | ex.: 19 |
| dia_emissao | number | dia de emissão da fatura |
| dia_vencimento | number | dia de vencimento |
| valor_fixo | number | quando aplicável |
| vigencia_inicio / vigencia_fim | date | versiona a regra sem perder histórico |
| ativo | bool | |

**`config_pagamento`** (regra de pagamento da profissional)

| Campo | Tipo | Observação |
|---|---|---|
| profissional_id | relation | |
| tipo | select | `mensal_fixo`, `mensal_por_plantao`, `quinzenal_por_plantao`, `semanal_por_plantao`, `por_plantao`, `dia_fixo_semana`, `personalizado` |
| periodicidade | select | `mensal`, `quinzenal`, `semanal`, `por_plantao` |
| dia_pagamento | number/select | dia do mês OU dia da semana (ex.: sexta) |
| forma_calculo | select | `por_plantao_realizado`, `valor_fixo` |
| valor_fixo | number | quando aplicável |
| vigencia_inicio / vigencia_fim | date | |
| ativo | bool | |

> Valores por paciente continuam na **alocação** (`profissional_clientes`): a `config_pagamento` define *quando e como* paga; a alocação define *quanto* por paciente/turno.

#### 2.2 Competências

**`competencias`** — janela de apuração, independente para faturamento e pagamento.

| Campo | Tipo | Observação |
|---|---|---|
| tipo | select | `faturamento` ou `pagamento` |
| label | text | ex.: "20/05–19/06", "Semana 23/2026" |
| data_inicio / data_fim | date | janela real |
| status | select | `aberta`, `fechada` |

#### 2.3 Lotes

**`lotes_financeiros`** — agrupam faturas/pagamentos para conferência e fechamento.

| Campo | Tipo | Observação |
|---|---|---|
| tipo | select | `faturamento` / `pagamento` |
| competencia_id | relation | |
| status | select | `rascunho`, `conferencia`, `aprovado`, `fechado`, `cancelado` |
| data_geracao | date | |
| total_bruto / total_liquido | number | totais consolidados |
| gerado_por / aprovado_por | text/relation | auditoria |
| observacoes | text | |

#### 2.4 Faturamentos (Recebimentos) — evolui `recebimentos_clientes`

**`faturamentos`**

| Campo | Tipo | Observação |
|---|---|---|
| lote_id | relation | |
| competencia_id | relation | |
| paciente_id | relation | |
| config_snapshot | json | regra aplicada no momento (tipo, ciclo, vencimento) |
| valor_total | number | apurado |
| valor_recebido / saldo | number | |
| situacao | select | `prevista`, `emitida`, `recebida`, `parcial`, `cancelada` |
| data_emissao / data_vencimento | date | |
| historico | json | trilha de alterações |

**`faturamento_itens`** — uma linha por atendimento considerado (escalável, evita recálculo).

| Campo | Tipo | Observação |
|---|---|---|
| faturamento_id | relation | |
| atendimento_id | relation | |
| valor_aplicado | number | **snapshot** do faturamento do atendimento |

#### 2.5 Pagamentos (Profissionais) — evolui `pagamentos_cuidadoras`

**`pagamentos`**

| Campo | Tipo | Observação |
|---|---|---|
| lote_id | relation | |
| competencia_id | relation | |
| profissional_id | relation | |
| config_snapshot | json | regra aplicada |
| valor_total | number | soma dos itens |
| total_adiantado | number | descontos |
| valor_liquido / valor_pago / saldo | number | |
| situacao | select | `prevista`, `aprovada`, `paga`, `parcial`, `cancelada` |
| data_pagamento | date | |
| historico | json | |

**`pagamento_itens`** — uma linha por turno/atendimento pago.

| Campo | Tipo | Observação |
|---|---|---|
| pagamento_id | relation | |
| atendimento_id | relation | |
| turno | select | diurno/noturno |
| vinculo_id | relation | alocação que originou o valor |
| valor_aplicado | number | **snapshot** (`valor_pago_*` do atendimento) |

#### 2.6 Relacionamentos (resumo)

```
paciente 1─N config_faturamento (versão por vigência)
profissional 1─N config_pagamento (versão por vigência)
competencia 1─N lotes_financeiros
lote 1─N faturamentos faturamento 1─N faturamento_itens ─1 atendimento
lote 1─N pagamentos pagamento 1─N pagamento_itens ─1 atendimento
atendimento (fonte do valor — snapshot) ◄── itens apontam para ele
profissional_clientes (alocação) define o VALOR por paciente/turno
```

---

### 3. Fluxo Operacional

#### Recebimentos (clientes)
1. A `config_faturamento` do cliente define a competência (ex.: João 20/05–19/06, vencimento 25).
2. Gera-se um **lote de faturamento** para a competência.
3. Para cada paciente ativo no período: coletam-se os **atendimentos da competência**; cria-se um `faturamento` + `faturamento_itens` (snapshot dos valores).
4. **Conferência** → **Aprovação** → **Emissão** (define emissão/vencimento) → registro de **recebimentos** → **Fechamento** (lote imutável).

#### Pagamentos (profissionais)
1. A `config_pagamento` define a periodicidade (Maria toda sexta; Ana quinzenal; Patrícia fixo mensal).
2. Gera-se um **lote de pagamento** por competência (semanal/quinzenal/mensal — independente do faturamento).
3. Para cada profissional: coletam-se os atendimentos da competência (por alocação/turno); cria-se `pagamento` + `pagamento_itens` (snapshot); descontam-se **adiantamentos**.
4. Conferência → Aprovação → Pagamento → Fechamento.

#### Competências
Janelas separadas para faturamento e pagamento. Permitem 20–19 mensal para o cliente e semanal para a profissional **ao mesmo tempo**, sem acoplamento.

#### Lotes
Unidade de trabalho e auditoria: conferir, aprovar, fechar e manter histórico. Lote fechado não é reprocessado — garante imutabilidade do histórico.

---

### 4. Impactos no Sistema

- **Escalas / Atendimentos**: nenhuma mudança de regra; passam a ser **somente leitura** para o financeiro, via snapshots já existentes. A alocação segue como fonte do valor.
- **Financeiro**: substitui `consolidarMes` (string de mês, recálculo) por **geração por competência + lote** com registros persistidos e workflow de status.
- **Relatórios / Dashboard**: passam a **ler dados persistidos** (faturas/pagamentos), não recalcular — muito mais rápido em escala. O Fluxo de Caixa lê faturamentos/pagamentos por competência.
- **IA futura**: competências e lotes estruturados habilitam previsão de caixa, detecção de divergência (atendimento sem fatura, fatura sem recebimento), e fechamento assistido.
- **Migração**: `recebimentos_clientes`/`pagamentos_cuidadoras` permanecem; novos dados nascem nas coleções novas; back-fill converte o histórico mensal em competências mensais.

---

### 5. Roadmap de Implementação (em fases)

- **Fase 0 — Saneamento**: remover colunas duplicadas de `recebimentos_clientes`; consolidar nomenclatura. Baixo risco, prepara o terreno.
- **Fase 1 — Competências + Configurações**: criar `competencias`, `config_faturamento`, `config_pagamento` e as telas de configuração no Paciente e na Profissional. Sem mudar o cálculo ainda.
- **Fase 2 — Recebimentos por competência**: `lotes_financeiros` + `faturamentos` + `faturamento_itens`; geração por competência lendo atendimentos; tela de lote (conferência/aprovação/fechamento).
- **Fase 3 — Pagamentos por competência**: `pagamentos` + `pagamento_itens` com periodicidades reais (semanal/quinzenal/mensal/por plantão/dia fixo); desconto de adiantamentos; tela de lote.
- **Fase 4 — Workflow e telas**: status completo (rascunho→conferência→aprovado→fechado), auditoria (quem gerou/aprovou), e telas de Competências e Lotes.
- **Fase 5 — Leitura persistida + migração**: Dashboard/Relatórios/Fluxo de Caixa lendo as novas coleções; back-fill do histórico; desativar `consolidarMes` antigo.

#### Telas necessárias
Configuração de Faturamento (ficha do Paciente) · Configuração de Pagamento (ficha da Profissional) · Competências (gestão) · Lotes (geração/conferência/aprovação/fechamento) · Faturamentos (lista/detalhe) · Pagamentos (lista/detalhe) · Dashboard Financeiro (lendo persistido).

#### Estratégia de migração
Aditiva e sem apagar dados: criar coleções novas vazias → back-fill do histórico mensal como competências mensais (faturas/pagamentos + itens a partir dos atendimentos snapshotados) → rodar em paralelo ao modelo antigo até validar → só então desligar o `consolidarMes` legado.

---

## 3. Matriz Financeira - Dimensoes das Regras de Cobranca e Pagamento

> Fonte: `MATRIZ_FINANCEIRA_DOCE_CUIDADO.md` (22/06/2026). Documento de analise - base para `config_faturamento`/`config_pagamento` e para a priorizacao em `BACKLOG.md`.

> Consolidação das regras reais (engenharia reversa da agenda, ver `MAPA_REGRAS_FINANCEIRAS.md`)
> **+ novas possibilidades** de ciclos, dias e formas. Documento de **análise** — nada implementado.
> Complementa `ARQUITETURA_FINANCEIRO.md`.

---

### 1. Princípio: modelo ortogonal (não uma lista fixa de "tipos")

A agenda mostra dezenas de combinações ("mensal fixo", "avulso por plantão", "quinzenal por 4 ciclos", "5º dia útil"…). Em vez de criar uma lista rígida de tipos monolíticos, a matriz decompõe cada regra em **5 dimensões independentes**. Qualquer modelo — atual ou futuro — é uma **combinação** dessas dimensões. Isso é o que torna o ERP preparado para "novas possibilidades" sem reescrever o modelo.

| Dimensão | O que define | Valores |
|---|---|---|
| **A. Base de cálculo** | de onde sai o valor | `valor_fixo`, `por_plantao`, `por_hora`, `por_diaria`, `por_pacote_fechado` |
| **B. Ciclo / periodicidade** | de quanto em quanto tempo | `mensal`, `quinzenal`, `semanal`, `por_plantao` (avulso), `personalizado`, `anual` |
| **C. Gatilho de data** | quando dispara | `dia_do_mes`, `dia_da_semana`, `nesimo_dia_util`, `fim_ciclo_mais_offset`, `na_realizacao` |
| **D. Competência × vencimento** | janela apurada vs quando vence/paga | `mesmo_ciclo`, `mes_subsequente`, `offset_dias`, `data_fixa` |
| **E. Regime** | momento do fluxo | `antecipado`, `vencido` |

Cada **Configuração de Faturamento** (cliente) e **Configuração de Pagamento** (profissional) é uma tupla `(A, B, C, D, E)` + parâmetros (valor_fixo, dia, percentuais). A **competência** é entidade própria; o **valor por plantão/turno** vem da **alocação**; o valor realizado fica **snapshotado no atendimento**.

---

### 2. Matriz financeira completa (dimensões × valores)

```
BASE (A): valor_fixo | por_plantao | por_hora | por_diaria | por_pacote_fechado
CICLO (B): mensal | quinzenal | semanal | por_plantao | personalizado | anual
GATILHO (C): dia_do_mes(n) | dia_da_semana(seg..dom) | nesimo_dia_util(n)
 | fim_ciclo_mais_offset(dias) | na_realizacao
COMPETÊNCIA(D): mesmo_ciclo | mes_subsequente | offset_dias(n) | data_fixa
REGIME (E): antecipado | vencido
PARÂMETROS: valor_fixo, dia_inicio_ciclo, dia_fim_ciclo, dia_emissao, dia_vencimento,
 entrada_percentual, pro_rata_inicio(bool), num_ciclos, considera_feriado(bool)
```

Validação: as regras da agenda são todas tuplas válidas desta matriz (seção 3 e 4). Novas formas (ex.: por hora, pacote fechado, antecipado) já cabem sem mudar a estrutura.

---

### 3. Modelos de RECEBIMENTO agrupados

| Código | Nome | A (base) | B (ciclo) | Observação / caso real |
|---|---|---|---|---|
| REC-01 | Mensal fixo | valor_fixo | mensal | "R$ 3.500 Seg-Sex"; independe de plantões |
| REC-02 | Mensal por plantão | por_plantao | mensal | "seguir escala" (João/Florença) |
| REC-03 | Quinzenal por plantão | por_plantao | quinzenal | Patricia (por N ciclos) |
| REC-04 | Semanal por plantão | por_plantao | semanal | Claudia e Paula/Cely |
| REC-05 | Avulso por plantão | por_plantao | por_plantao | "Avulso R$ 200/plantão, 24h" (Eduardo) |
| REC-06 | Ciclo contratual (20→19) | valor_fixo ou por_plantao | personalizado | "mês fechado, vence dia 05 do mês seguinte" (Vera) |
| REC-07 | Por hora *(novo)* | por_hora | mensal/quinzenal | horas contratadas × valor_hora |
| REC-08 | Pacote fechado *(novo)* | por_pacote_fechado | personalizado | valor total por período/contrato |

#### 4. Modelos de PAGAMENTO agrupados

| Código | Nome | A (base) | B (ciclo) | C (gatilho) | Caso real |
|---|---|---|---|---|---|
| PAG-01 | Mensal fixo | valor_fixo | mensal | dia_do_mes | "R$ 2.600 fixo" (Margareth) |
| PAG-02 | Mensal por plantão | por_plantao | mensal | dia_do_mes | "por plantão - ver planilha" |
| PAG-03 | Quinzenal | por_plantao/valor_fixo | quinzenal | dia_do_mes/dia_semana | "R$ 1.500 quinzenal" (Catarina) |
| PAG-04 | Semanal (dia fixo) | valor_fixo/por_plantao | semanal | dia_da_semana | "R$ 280 toda segunda" (Tatiana) |
| PAG-05 | Por plantão (avulso) | por_plantao | por_plantao | na_realizacao | pago a cada plantão |
| PAG-06 | N-ésimo dia útil | por_plantao | mensal | nesimo_dia_util | "5º dia útil" (Analia/Geraldo) |
| PAG-07 | Personalizado / misto | combinado | personalizado | combinado | "Maiara dia 30 + Marina fim de semana" |
| PAG-08 | Por hora *(novo)* | por_hora | mensal | dia_do_mes | técnicos/enfermagem por hora |

> Em PAG, o **valor por paciente/turno** vem da **alocação** (`profissional_clientes`); a config define **quando e como** paga.

#### 5. DESPESAS / OBRIGAÇÕES da empresa (categoria à parte)

| Código | Tipo | Exemplo | Periodicidade |
|---|---|---|---|
| DESP-01 | Conta fixa | TIM (déb. automático), Hapvida, Contabilidade | mensal, dia fixo |
| DESP-02 | Imposto | DARF INSS Pró-Labore, DAS/SIMPLES | mensal, dia 20 |
| DESP-03 | Obrigação anual | Coren-SP, DEFIS | anual |

Não dependem de cliente nem profissional; exigem **centro de custo** e flag de **débito automático**.

---

### 6. Exceções identificadas

1. **Primeiro ciclo diferenciado** — entrada de 50% + pró-rata até a data de início do ciclo regular. → `entrada_percentual`, `pro_rata_inicio`.
2. **Competência ≠ vencimento** — apura mês fechado, vence no mês subsequente (dia 05). → dimensão D `mes_subsequente`.
3. **N-ésimo dia útil** — depende de calendário de feriados. → `nesimo_dia_util` + `considera_feriado`.
4. **Número fixo de ciclos** — contrato quinzenal "por 4 ciclos". → `num_ciclos`.
5. **Valor por turno** — diurno/noturno/24h com valores distintos. → resolvido na alocação.
6. **Multi-profissional no mesmo paciente, regras distintas** — Maiara (mensal) + Marina (fim de semana). → múltiplas alocações + múltiplas configs.
7. **Multi-contrato no mesmo cliente** — cliente pode ter mais de um contrato/competência simultâneos. → `config_faturamento` N por paciente.
8. **Adiantamentos** — descontados do pagamento da competência. → já existe `adiantamentos`; entra como item de dedução no pagamento.
9. **Reajuste de valores** — versionar regra por vigência (não sobrescrever histórico). → `vigencia_inicio/fim`.
10. **Feriados / dias não úteis** — afetam gatilho de pagamento e contagem de plantões.

---

### 7. Padronizações sugeridas

1. **Decompor "tipo" em dimensões ortogonais** (A–E) em vez de uma lista fixa — evita explosão de tipos e suporta novas formas.
2. **Competência como entidade** (data_inicio/data_fim/status), separada de emissão e vencimento.
3. **Valor sempre snapshotado no atendimento**; configs e alocações só definem a regra/valor vigente.
4. **Nomenclatura canônica de enums** (em snake_case, estável para API/IA) — ver seção 8.
5. **Status financeiro canônico e único** para faturas e pagamentos: `prevista → conferida → aprovada → emitida/paga → parcial → quitada → cancelada`. Lotes: `rascunho → conferencia → aprovado → fechado → cancelado`.
6. **Campo `origem`** em todo registro financeiro (`manual`, `automatico`, `ia`, `importacao`, `agenda_google`, `migracao`) — rastreabilidade e IA.
7. **Calendário de feriados** compartilhado para `nesimo_dia_util` e contagem de plantões.
8. **Centro de custo** transversal (cliente, profissional, despesa) para relatórios e rateio.
9. **Reajuste por vigência** (nunca editar regra passada; cria-se nova versão).

---

### 8. Tipos financeiros que o ERP deverá suportar (definição canônica)

**`base_calculo`**: `valor_fixo` · `por_plantao` · `por_hora` · `por_diaria` · `por_pacote_fechado`
**`ciclo`**: `mensal` · `quinzenal` · `semanal` · `por_plantao` · `personalizado` · `anual`
**`gatilho_data`**: `dia_do_mes` · `dia_da_semana` · `nesimo_dia_util` · `fim_ciclo_mais_offset` · `na_realizacao`
**`competencia_vencimento`**: `mesmo_ciclo` · `mes_subsequente` · `offset_dias` · `data_fixa`
**`regime`**: `antecipado` · `vencido`
**`status_documento`** (fatura/pagamento): `prevista` · `conferida` · `aprovada` · `emitida` · `paga` · `parcial` · `quitada` · `cancelada`
**`status_lote`**: `rascunho` · `conferencia` · `aprovado` · `fechado` · `cancelado`
**`tipo_competencia`**: `faturamento` · `pagamento`
**`categoria_despesa`**: `conta_fixa` · `imposto` · `obrigacao_anual` · `outros`
**`origem`**: `manual` · `automatico` · `ia` · `importacao` · `agenda_google` · `migracao`

#### Cobertura (real × novo)
- **Cobre 100% dos casos da agenda**: REC-01..06, PAG-01..07, DESP-01..03 (seções 3–5).
- **Preparado para o futuro sem mudar estrutura**: por hora (REC-07/PAG-08), pacote fechado (REC-08), regime antecipado, reajuste por vigência, calendário de feriados, IA via `origem`.

---

### 9. Próximo passo sugerido
Esta matriz é a base para a **Fase 1** já aprovada (competências + `config_faturamento` + `config_pagamento`), agora com os enums canônicos definidos e a categoria de **despesas/obrigações** incorporada. Nada será implementado até sua aprovação desta matriz.

---

## 4. Arquitetura Definitiva do Modulo de Competencias

> Fonte: `EPIC-FIN-001_ARQUITETURA_COMPETENCIAS.md` (03/07/2026). Documento de
> arquitetura mais recente e mais completo do modulo - baseado em leitura direta do
> codigo ja existente (`competencias`, `financeiroAdapter`, `comercialEngine`) - e que
> a implementacao efetivamente seguiu (ver Secao 5, Historico de Implementacao). E a
> referencia **definitiva** para o modelo de Competencias: substitui o conceito de
> "lote financeiro" agrupador (Secao 2 acima) pelo de Competencia com dono unico
> (1 contrato, para faturamento; 1 profissional, para pagamento).

> **Documento de arquitetura — nenhum código, migration, schema ou tela foi alterado
> para produzi-lo.** Baseado em leitura direta do código atual (migrations do
> PocketBase, `financeiroService.js`, `useRecebimentos.js`, `usePagamentos.js`,
> `workflowDefinitions.js`, `financialEngine/*`, `ConfigFinanceiraPage.jsx`,
> `RecebimentosPage.jsx`, `PagamentosPage.jsx`) e na arquitetura já aprovada e
> implementada de `comercialEngine`/`financeiroAdapter` (TASK-COMERCIAL-001/002,
> TASK-FIN-001 a 006).
>
> **Origem:** EPIC-FIN-001. **Data:** 2026-07-03.

---

### 0. Achado que orienta todo o resto do documento

A collection `competencias` **já existe no banco** (migration
`1781321013_006_created_competencias.js`, Fase 1 — 19/06/2026), com campos
`tipo` (`faturamento`|`pagamento`), `data_inicio`/`data_fim`, `status`
(`aberta`|`em_apuracao`|`fechada`) e `centro_custo_id`. Mas ela é **órfã**: existe
uma tela de CRUD manual (`ConfigFinanceiraPage.jsx`, aba "Competências") que cria e
lista registros, e **nenhum outro lugar do sistema lê essa collection**.

O que hoje efetivamente orquestra "fechamento de mês" é outra coisa, paralela e
desconectada: os workflows `CONSOLIDACAO_RECEBIMENTOS` e o par
`REGISTRO_PAGAMENTO`/`usePagamentos.consolidarCompetencia()` recalculam, sob
demanda (botão "Consolidar Mês"), a partir de um filtro de texto solto
(`mes`, formato `MM/YYYY`) comparado contra `atendimentos.data` em memória — sem
nunca gravar ou consultar a collection `competencias`. Não existe hoje nenhum
campo de vínculo entre `atendimentos` e uma competência, nenhum snapshot
imutável, e nenhuma trava que impeça um "mês fechado" de mudar de valor se
atendimentos anteriores forem editados depois.

Este documento define a arquitetura que formaliza e conecta o que já existe —
não cria um conceito do zero, mas dá à collection `competencias` (já
existente e já com o schema quase certo) o papel de fonte única de verdade que
falta, e substitui o padrão hoje usado (texto solto `mes` recalculado sempre em
tempo real) por um modelo de janela de apuração com estado, dono e snapshot.

---

### 1. O que é uma Competência na arquitetura alvo

Competência é a **janela de apuração** que transforma "atendimentos realizados
num período" em "um valor apurado, com dono e status" — a peça que faltava entre
Configuração Financeira (que diz **como calcular**) e Recebimento/Pagamento
(que dizem **quanto falta receber/pagar**).

Ela não substitui nem duplica nada que já existe:

- **Contrato** e **Configuração Financeira** (`comercialEngine`/
 `financeiroAdapter`) continuam sendo a fonte de **quem** e **como**
 (base_calculo/ciclo/gatilho_data/valor). Competência não recalcula essa
 regra — ela **consome** o resultado já resolvido por `financeiroAdapter`
 (faturamento) e, no lado de pagamento, pelo equivalente ainda a construir
 para `config_pagamento` (ver §9.4).
- **Atendimentos** continuam sendo o fato operacional bruto.
- **Recebimento**/**Pagamento** continuam sendo o registro de quitação
 (quanto já entrou/saiu, por qual meio, quando).

Competência é o elo no meio: **um período fechável, com dono (1 contrato, para
faturamento; 1 profissional, para pagamento), que determina quais atendimentos
contam para aquele ciclo e congela o valor apurado quando fecha.**

#### Granularidade — a decisão mais importante deste documento

Hoje a tela de Recebimentos/Pagamentos trata "o mês" como um balde único e
global (`mes = "07/2026"`, igual para todo mundo). Isso está estruturalmente
errado em relação ao que `config_faturamento`/`config_pagamento` já permitem:
cada contrato tem seu próprio `ciclo` (mensal, quinzenal, semanal, por_plantao,
personalizado) e seu próprio `gatilho_data`/`dia_vencimento`. Um contrato
quinzenal e um mensal não fecham na mesma data — não podem compartilhar a
mesma Competência.

**Decisão:** Competência é granular **por contrato** (tipo=faturamento) ou
**por profissional** (tipo=pagamento) — nunca um balde único por mês para a
empresa inteira. Um mês civil normal vai gerar dezenas de Competências em
paralelo (uma por contrato/profissional cujo ciclo está correndo), não uma só.
`centro_custo_id` (já existe no schema) continua útil como dimensão de
agrupamento/relatório, mas não é o que define os limites da janela.

Isso implica uma evolução de schema (fora do escopo desta tarefa, só
apontada): `competencias` precisaria ganhar `contrato_id` (relation, quando
`tipo=faturamento`) e `profissional_id` (relation → cuidadoras, quando
`tipo=pagamento`) — hoje só existe `centro_custo_id`, insuficiente para essa
granularidade.

---

### 2. Diagrama completo

#### 2.1 Cadeia de domínio (visão estática)

```
┌─────────────┐ ┌──────────────────────┐ ┌───────────────────┐
│ Contrato │────▶│ Configuração │────▶│ COMPETÊNCIA │
│ (1 cliente, │ │ Financeira │ │ (nova âncora) │
│ N contratos)│ │ (config_faturamento / │ │ tipo: faturamento │
│ │ │ config_pagamento) │ │ | pagamento │
└─────────────┘ └──────────────────────┘ │ dono: contrato_id │
 ▲ │ ou profissional_id│
 comercialEngine / financeiroAdapter │ período: data_inicio│
 (faturamento) — já implementado │ /data_fim │
 [equivalente p/ pagamento — a construir] │ status: aberta → │
 │ em_apuracao → │
 │ fechada │
 └─────────┬──────────┘
 │
 filtra/absorve │ ao fechar:
 atendimentos do │ snapshot
 período do dono ▼ imutável
┌───────────────┐ ┌───────────────────┐
│ Atendimentos │───────────────────────────────────▶│ Recebimento │
│ (fato bruto, │ (tempo real enquanto aberta; │ (recebimentos_ │
│ paciente + │ snapshot após fechar) │ clientes) │
│ cuidadora + │ │ │
│ data+turno) │ │ Pagamento │
└───────────────┘ │ (pagamentos_ │
 │ cuidadoras) │
 └─────────┬──────────┘
 │
 ┌─────────▼──────────┐
 │ Dashboard / │
 │ Fluxo de Caixa │
 │ (histórico = lê │
 │ snapshot fechado; │
 │ mês corrente = lê │
 │ competência aberta)│
 └────────────────────┘
```

#### 2.2 Estados da Competência (visão dinâmica)

```
 (chega a data_inicio (usuário/Financeiro
 do ciclo do contrato/ confirma fechamento,
 profissional — abertura OU job automático após
 automática via workflow, data_fim + carência)
 ou 1º atendimento lançado
 sem competência aberta —
 fallback de segurança)
 │ │
 ▼ ▼
 ( * )────────────▶ ABERTA ─────────────▶ EM_APURAÇÃO ─────────▶ FECHADA
 │ (data_fim atingida, │ │
 │ inicia carência de │ │
 │ conferência) │ │
 │ │ │
 │ aceita atendimentos │ │ reabertura
 │ livremente, recalcula │ │ excepcional,
 │ em tempo real │ │ auditada,
 │ │ │ motivo
 │ ainda aceita atendimentos ▼ │ obrigatório
 │ (grace period), recalcula snapshot │
 │ em tempo real gravado, │
 │ gera │
 │ Recebimento/│
 │ Pagamento │
 └─────────────────────────────────────────────◀┘
 (reabre para
 EM_APURAÇÃO,
 nunca para
 ABERTA)
```

---

### 3. Fluxo completo (Contrato → Pagamento)

1. **Contrato** é criado/atualizado (`comercialEngine.criarContratoCompleto`/
 `atualizarContratoCompleto` — já implementado).
2. **Configuração Financeira** vigente é definida junto (mesmo fluxo,
 `config_faturamento`) — define `ciclo`/`base_calculo`/`gatilho_data`.
3. **Abertura de Competência** (novo): quando o `ciclo` da config indica que um
 novo período começa (ex.: dia 1 de cada mês para ciclo mensal; dia da
 quinzena para ciclo quinzenal), um workflow (novo, `ABERTURA_COMPETENCIA`)
 cria a Competência (`tipo=faturamento`, `contrato_id`, `data_inicio`/
 `data_fim` derivados do ciclo, `status=aberta`). Um fallback de segurança
 cria a competência sob demanda se o primeiro atendimento do período chegar
 antes do job rodar.
4. **Atendimentos** são lançados/gerados (Escala → `gerarAtendimentos`, já
 migrado para `financeiroAdapter` em TASK-FIN-005). Enquanto a Competência
 do período está `aberta`/`em_apuracao`, o valor apurado é **recalculado em
 tempo real** a cada atendimento novo/alterado — mesmo cálculo que
 `financeiroAdapter`/`escalaShared.faturamentoDiarioPaciente` já produzem
 hoje, só que agora acumulado sob a Competência em vez de um filtro de mês
 solto.
5. Ao atingir `data_fim`, a Competência passa para `em_apuracao` (ainda
 aceita lançamentos tardios, dentro de uma carência configurável) e depois,
 por ação manual (Financeiro) ou automática (job, após a carência), é
 **fechada**: workflow (novo, `FECHAMENTO_COMPETENCIA`) grava um **snapshot
 imutável** (valor total apurado + composição que originou o valor) e
 dispara a geração do **Recebimento** (reaproveitando
 `CONSOLIDACAO_RECEBIMENTOS`, adaptado para operar por Competência em vez de
 por filtro de mês) ou do **Pagamento** (equivalente em lote do que
 `usePagamentos.consolidarCompetencia` já faz manualmente hoje).
6. **Recebimento**/**Pagamento** seguem seu próprio ciclo de vida de quitação
 (`pendente` → `parcial` → `recebido`/`pago`), **independente** do status da
 Competência — fechar a Competência trava o **valor apurado**, não o
 **recebimento do valor**.
7. **Dashboard**/**Fluxo de Caixa** consultam: para meses passados, o snapshot
 das Competências fechadas (rápido, imutável, auditável); para o mês
 corrente, a Competência aberta (cálculo ao vivo, como hoje).

---

### 4. Modelo de entidades

#### 4.1 `competencias` (evolução do que já existe)

| Campo | Já existe? | Descrição |
|---|---|---|
| `tipo` | Sim | `faturamento` \| `pagamento` |
| `data_inicio` / `data_fim` | Sim | Limites do período apurado |
| `status` | Sim | `aberta` \| `em_apuracao` \| `fechada` |
| `centro_custo_id` | Sim | Dimensão de agrupamento/relatório (mantém) |
| `label`, `origem`, `criado_por`, `observacoes` | Sim | Sem mudança |
| `contrato_id` | **Proposto** | Relation → `contratos`, obrigatório quando `tipo=faturamento`. Define o dono/granularidade (§1). |
| `profissional_id` | **Proposto** | Relation → `cuidadoras`, obrigatório quando `tipo=pagamento`. |
| `snapshot_valor_total` | **Proposto** | Number — gravado só no fechamento, nunca recalculado depois. |
| `snapshot_qtd_atendimentos` | **Proposto** | Number — contagem congelada, para auditoria/conferência. |
| `snapshot_gerado_em` | **Proposto** | Datetime — quando o snapshot foi tirado. |
| `fechada_por` | **Proposto** | Text/relation → usuário — quem confirmou o fechamento (ou "sistema" se automático). |
| `competencia_ajuste_de_id` | **Proposto** | Relation → `competencias` (self), preenchido só em competências de ajuste (§8, caso "atendimento após fechamento"). |

Nenhum desses campos "propostos" é criado nesta tarefa — ficam registrados aqui
como o alvo para a próxima epic de implementação.

#### 4.2 Relações com o restante do domínio

- `contratos` 1 —— N `competencias` (tipo=faturamento): um contrato acumula uma
 Competência por período, ao longo do tempo.
- `cuidadoras` 1 —— N `competencias` (tipo=pagamento): idem, por profissional.
- `competencias` 1 —— 1 `recebimentos_clientes` (por período): cada Competência
 de faturamento fechada gera exatamente um registro de recebimento.
- `competencias` 1 —— 1 `pagamentos_cuidadoras` (por período): idem, pagamento.
- `atendimentos` N —— 1 `competencias`: **hoje não existe** esse vínculo
 (`atendimentos` só tem o campo `data`). Evolução proposta: `atendimentos`
 ganha `competencia_faturamento_id` e `competencia_pagamento_id` (relations),
 preenchidos no momento da criação/geração do atendimento — substituindo o
 recorte por intervalo de data em tempo de consulta que `CONSOLIDACAO_
 RECEBIMENTOS`/`consolidarCompetencia` fazem hoje.
- `recebimentos_clientes.mes` / `pagamentos_cuidadoras.mes` (texto livre,
 `MM/YYYY`): evolução proposta — substituídos por `competencia_id` (relation),
 mantendo `mes` como campo derivado/apenas de exibição, se necessário, para
 não quebrar telas existentes sem migração de dado.

---

### 5. Estados e transições (tabela objetiva)

| De | Para | Gatilho | Efeito colateral |
|---|---|---|---|
| *(inexistente)* | `aberta` | Início do ciclo (job `ABERTURA_COMPETENCIA`) OU 1º atendimento sem competência aberta correspondente (fallback) | Cria o registro; associa `contrato_id`/`profissional_id` |
| `aberta` | `em_apuracao` | `data_fim` atingida | Inicia janela de carência para lançamentos tardios; passa a sinalizar (não bloquear) pendências |
| `em_apuracao` | `fechada` | Confirmação manual (Financeiro/Admin) OU automática após N dias de carência | Grava snapshot (`snapshot_valor_total`, `snapshot_qtd_atendimentos`, `snapshot_gerado_em`); dispara geração de Recebimento/Pagamento; publica evento `CompetenciaFechada` |
| `fechada` | `em_apuracao` | Reabertura excepcional (Financeiro/Admin, motivo obrigatório em `observacoes`) | Publica evento `CompetenciaReaberta`; snapshot antigo é preservado/versionado até novo fechamento (detalhe de implementação futura) |

Não existem outras transições (não há caminho de volta para `aberta`, nem
"pular" `em_apuracao`). Isso mantém o modelo simples e auditável: toda
competência sempre passa pela janela de conferência antes de fechar.

RBAC: já existe (migration `1782000002_019_rbac_roles_and_rules.js`)
restringindo escrita/exclusão de `competencias` a `admin`+`financeiro` —
arquitetura alvo mantém essa regra e a estende às transições de estado (abrir/
fechar/reabrir são todas escritas na mesma collection).

---

### 6. Regras de negócio

1. **Uma Competência sempre tem exatamente um dono**: um `contrato_id` (se
 faturamento) ou um `profissional_id` (se pagamento) — nunca os dois, nunca
 nenhum.
2. **Um atendimento pertence a no máximo uma Competência de cada tipo**: uma de
 faturamento (via o contrato do paciente) e uma de pagamento (via o
 profissional que realizou o turno) — nunca é contado duas vezes na mesma
 Competência, nunca falta em ambas ao mesmo tempo.
3. **Enquanto `aberta`/`em_apuracao`, o valor é sempre recalculado em tempo
 real** — nunca lido de um snapshot ainda inexistente.
4. **Uma vez `fechada`, o valor apurado (`snapshot_valor_total`) é imutável**
 até uma reabertura explícita e auditada — nenhum processo automático pode
 alterá-lo silenciosamente.
5. **Reajuste de contrato, aditivo ou troca de configuração financeira**: a
 Competência corrente (se `aberta`/`em_apuracao`) é **fechada
 antecipadamente** na data de vigência da mudança, e uma nova Competência é
 aberta já sob a configuração nova. Nunca existem duas fórmulas diferentes
 apuradas dentro da mesma Competência.
6. **Cancelamento/encerramento de contrato**: a Competência aberta é fechada
 (pro-rata, na data de encerramento); nenhuma nova Competência é aberta para
 aquele contrato depois. Atendimentos porventura lançados após o
 encerramento não geram cobrança automática (exigem tratamento manual,
 fora do fluxo padrão).
7. **Troca de cuidador**: não afeta a Competência de faturamento (é dimensão
 do contrato/paciente, não do profissional). Do lado do pagamento, é
 tratamento natural do modelo: cada profissional tem sua própria Competência
 de pagamento; a cuidadora substituída é remunerada apenas pelos turnos que
 efetivamente cobriu antes da troca, e a nova cuidadora entra na apuração de
 sua própria Competência a partir de quando passou a atender.
8. **Atendimento lançado após o fechamento** (política padrão): **não** reabre
 automaticamente a Competência fechada. É atribuído a uma **Competência de
 ajuste** (`competencia_ajuste_de_id` apontando para a fechada original),
 apurado e refletido no próximo ciclo de Recebimento/Pagamento em aberto.
 Reabertura manual da Competência original continua disponível como
 caminho excepcional, quando o ajuste precisa mesmo alterar o período já
 fechado (ex.: erro de lançamento, não atraso operacional comum).
9. **Fechar uma Competência não implica quitação**: `status` da Competência
 (apuração) e `status` de `recebimentos_clientes`/`pagamentos_cuidadoras`
 (quitação: `pendente`/`parcial`/`recebido`/`pago`) são independentes. Uma
 Competência fechada pode gerar um Recebimento que fica `pendente` por
 semanas — isso é normal e esperado.
10. **Toda criação/transição de Competência passa por uma função única** (o
 equivalente, para Competências, do que `comercialEngine.
 criarContratoCompleto`/`sincronizarContrato` já são para Contrato) —
 nunca um `INSERT`/`UPDATE` direto espalhado em telas ou hooks, para evitar
 reproduzir a fragmentação que motivou TASK-COMERCIAL-002.

---

### 7. Respostas diretas às 9 perguntas

1. **O que é uma Competência?** — A janela de apuração que liga Configuração
 Financeira a Recebimento/Pagamento, com dono (contrato ou profissional),
 período e estado de vida próprios (§1).
2. **Quem cria uma Competência?** — Primariamente um workflow automático
 (`ABERTURA_COMPETENCIA`, novo), disparado pelo início do ciclo da
 config vigente; secundariamente, criação manual excepcional pelo
 Financeiro, sempre através de uma função única de criação (regra 10).
3. **Quando ela nasce?** — No início do período do ciclo (mensal/quinzenal/
 semanal/etc.) do contrato/profissional; ou, como fallback de segurança, no
 momento do primeiro atendimento lançado sem competência aberta
 correspondente.
4. **Quando ela é fechada?** — Ao final do período + carência de conferência
 (`em_apuracao`), por confirmação manual do Financeiro ou automaticamente
 após a carência — nunca antes da carência, exceto nos fechamentos
 antecipados da regra 5/6 (reajuste, aditivo, cancelamento).
5. **Quem pode recalcular?** — Enquanto aberta/em_apuracao: qualquer
 lançamento de atendimento recalcula automaticamente. Fechada: só após
 reabertura explícita por Financeiro/Admin, com motivo obrigatório
 (RBAC já restringe escrita a esses papéis).
6. **Quando deixa de aceitar atendimentos?** — No instante em que o status
 passa a `fechada`. Antes disso (aberta ou em_apuracao) sempre aceita.
7. **Snapshot ou tempo real?** — Híbrido: tempo real enquanto aberta/
 em_apuracao (precisa refletir lançamentos ainda em curso); snapshot
 imutável obrigatório no momento do fechamento (resolve a fragilidade atual,
 onde "Consolidar Mês" pode mudar de valor silenciosamente se rodado de
 novo).
8. **Casos especiais** — Ver regras 5 a 8 acima (reajuste/aditivo/troca de
 config → fecha antecipado e abre nova; cancelamento → fecha, sem nova;
 troca de cuidador → natural, por ser por profissional; atendimento após
 fechamento → competência de ajuste, sem reabrir automaticamente).
9. **Relação com Recebimentos/Pagamentos/Dashboard/Fluxo de Caixa** — 1:1 por
 período (1 Competência fechada gera 1 Recebimento ou 1 Pagamento);
 Dashboard/Fluxo de Caixa devem passar a ler o snapshot das Competências
 fechadas para histórico (rápido, auditável, imutável) e só calcular ao
 vivo para a Competência ainda aberta (mês corrente) — separando claramente
 "fechado/confiável" de "em andamento/estimado" (§9.3).

---

### 8. O que esta arquitetura evita repetir

O padrão de fragmentação que motivou TASK-COMERCIAL-001/002 (3 pontos
duplicando criação de Contrato+Config) tem um equivalente aqui, ainda maior:
hoje `RecebimentosPage`/`useRecebimentos` e `PagamentosPage`/`usePagamentos`
já implementam, cada um à sua moda, a mesma ideia de "recorta atendimentos por
mês e soma" — sem uma Competência formal por trás. Sem essa fundação, uma
eventual "Fase 2" do financeiro replicaria o mesmo recorte de datas em mais um
lugar (ex.: um futuro Fluxo de Caixa dedicado). O valor central desta epic é
parar essa replicação **antes** dela crescer mais um andar.

---

### 9. Observações e pré-requisitos para a implementação (fora do escopo desta tarefa)

9.1. **Nenhuma migration foi criada.** Os campos "propostos" no §4.1 são o
alvo, não uma alteração já feita.

9.2. **Workflows novos necessários** (design, não implementados):
`ABERTURA_COMPETENCIA`, `FECHAMENTO_COMPETENCIA`, `REABERTURA_COMPETENCIA`.
`CONSOLIDACAO_RECEBIMENTOS` (já existe) precisaria ser adaptado para operar
sobre uma Competência específica em vez de um filtro de mês solto;
`usePagamentos.consolidarCompetencia` (hoje lógica de hook, fora de Workflow)
deveria virar um workflow equivalente ao `CONSOLIDACAO_RECEBIMENTOS`, pelo
mesmo motivo que `REGISTRO_PAGAMENTO`/`CONSOLIDACAO_RECEBIMENTOS` já são
Workflow e não lógica solta em hook.

9.3. **Dashboard/Fluxo de Caixa** hoje recalculam tudo ad-hoc em memória
(`useFinancialAnalysis`, filtragem client-side por `monthFilter`) — migrá-los
para ler snapshots de Competências fechadas é uma migração de consumidor
separada, no mesmo espírito das já feitas para `financeiroAdapter`
(TASK-FIN-005/006), e só faz sentido depois que Competências passarem a
existir de fato como fonte confiável.

9.4. **Lacuna do lado Pagamento**: `financeiroAdapter`/`comercialEngine`
resolvem hoje só o lado Contrato/Paciente (`config_faturamento`). Não existe
equivalente para `config_pagamento`/profissional — `usePagamentos.
consolidarCompetencia` lê `config_pagamento` de forma ad-hoc, sem engine
dedicada. Antes (ou junto) da implementação de Competências de tipo
`pagamento`, recomenda-se um EPIC equivalente ao do lado Comercial
(`comercialEngine`) para o lado Profissional, evitando que a nova Competência
de pagamento precise reimplementar essa resolução do zero.

9.5. Registro formal em `DECISIONS.md`/`AUDITS.md`/`MODULE_STATUS.md` não foi
feito nesta tarefa (é documentação de arquitetura, não decisão de sprint
fechada) — recomenda-se abrir um `DEC-005` quando a implementação for
aprovada, referenciando este documento.

---

## 5. Historico de Implementacao (Competencias)

Os documentos abaixo executaram, fase a fase, a arquitetura descrita na Secao 4.
Cada um cobre um assunto/fase proprios (infraestrutura, entidade, apuracao,
snapshot, fechamento, geracao de recebimentos/pagamentos, migracao do fluxo de
caixa, conferencia e operacao completa) - por isso nao foram fundidos no texto
acima, e sim preservados na integra em `anexos/`, referenciados aqui:

| Documento | Fase / Assunto |
|---|---|
| anexos/EPIC-FIN-002_INFRAESTRUTURA_COMPETENCIAS.md | Preparacao de infraestrutura (schema, bloqueios estruturais) |
| anexos/EPIC-FIN-003_ENTIDADE_COMPETENCIA_FASE1.md | Fase 1 - identidade e ciclo de vida da entidade Competencia |
| anexos/TASK-FIN-021_RESOLVER_PERTENCIMENTO_COMPETENCIA.md | Fase 2 - resolucao de pertencimento de atendimentos |
| anexos/TASK-FIN-022_APURACAO_FINANCEIRA_COMPETENCIA.md | Fase 3 - apuracao financeira em memoria |
| anexos/TASK-FIN-023-PREP_CONSOLIDACAO_FORMULA_FATURAMENTO.md | Pre-requisito da Fase 4 - fonte unica da formula de faturamento |
| anexos/TASK-FIN-023_SNAPSHOT_COMPETENCIA.md | Fase 4 - snapshot imutavel da Competencia |
| anexos/TASK-FIN-024_FECHAMENTO_COMPETENCIA.md | Fase 5 - fechamento oficial da Competencia |
| anexos/TASK-FIN-025_GERACAO_RECEBIMENTOS_PAGAMENTOS.md | Fase 6 - geracao de Recebimentos/Pagamentos |
| anexos/TASK-FIN-026_MIGRACAO_FLUXO_CAIXA.md | Fase 7 - migracao do Fluxo de Caixa para Competencias |
| anexos/EPIC-FIN-004_CONFERENCIA_FINANCEIRA_COMPETENCIA.md | Tela de conferencia financeira (somente leitura) |
| anexos/EPIC-COMP-001_OPERACAO_COMPETENCIA.md | Camada de operacao/UI completa sobre a arquitetura de Competencias |

## 6. Documentos Financeiros Gerados

Especificacoes curtas dos documentos/artefatos financeiros gerados pelo sistema -
cada um e um assunto proprio (documento distinto), por isso preservados
individualmente em `anexos/` em vez de fundidos nesta arquitetura:

| Documento | Artefato |
|---|---|
| [anexos/FATURA.md](anexos/FATURA.md) | Fatura (cobranca ao cliente) |
| [anexos/RECIBO.md](anexos/RECIBO.md) | Recibo (comprovacao de recebimento) |
| anexos/RELATORIO_FINANCEIRO.md | Relatorio Financeiro (consolidacao gerencial) |
