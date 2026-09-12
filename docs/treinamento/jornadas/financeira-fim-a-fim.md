# JORNADA FINANCEIRA FIM A FIM — Do Contrato ao Caixa

| | |
|---|---|
| **Código / Versão / Data** | TRAIN-JOR-FIN · 1.0.0 · 21/08/2026 |
| **Perfis** | financeiro (executa) · admin · coordenacao (leitura/apoio) |
| **Trilha** | TRAIN-FIN (01–05) · Simulação [SIM-C](../simulacoes/SIM-C_fechamento_competencia.md) |
| **Aviso de precisão** | Esta jornada NÃO simplifica as regras críticas. Onde o sistema tem comportamento com ressalva ativa (certificação GL-002 de 21/08/2026), a ressalva está declarada no passo correspondente |

```
Contrato → Configuração Financeira (regra) → Competência (janela com dono)
→ Apuração (tempo real) → Conferência → Snapshot → Fechamento (trava)
→ Geração Financeira (Recebimento/Pagamento) → Cobrança/Baixa → Fluxo de Caixa
```

> **Os 3 conceitos que evitam 90% dos erros:**
> 1. **Configuração Financeira** diz **como calcular** (base de cálculo, ciclo,
> valores, vigência) — por **contrato** (faturamento) e por **profissional**
> (pagamento).
> 2. **Competência** é a **janela de apuração do período**, sempre de um único
> **tipo** — `faturamento` (receita) ou `pagamento` (repasse às profissionais) —,
> opcionalmente recortada por centro de custo. Ao gerar o financeiro, uma
> competência de faturamento fechada produz **um Recebimento por cliente** do
> período, e uma de pagamento produz **um Pagamento por profissional** (já
> abatendo adiantamentos). *(Granularidade verificada no sistema real em
> 21/08/2026; a evolução para competência por contrato/profissional é desenho
> alvo documentado em `docs/financeiro/ARCHITECTURE.md` §4, ainda não vigente.)*
> 3. **Fechar a Competência trava o VALOR APURADO (snapshot imutável) — não o
> recebimento.** Quitação (`pendente → parcial → recebido/pago`) corre por fora,
> no Recebimento/Pagamento gerado.

---

## Etapa 1 — Origem dos valores: Configuração Financeira

| Item | Conteúdo |
|---|---|
| **Objetivo** | Garantir que cada contrato e cada profissional tenham uma regra vigente e completa |
| **Responsável** | admin (tela) com apoio do financeiro |
| **Tela** | Menu **Financeiro → Configuração** (`/financeiro-config`) |
| **Dados — faturamento (por contrato)** | Base de cálculo (`valor_fixo`, por plantão, por hora…), **ciclo** (mensal, quinzenal, semanal, por plantão, personalizado), valores, `gatilho_data`/`dia_vencimento`, vigência |
| **Dados — pagamento (por profissional)** | Valor por plantão/hora conforme vínculo, vigência |
| **Resultado** | Regra vigente que a Competência vai **consumir** (ela nunca recalcula a regra — consome o resultado do resolvedor) |
| **Validações/observabilidade** | A Ativação do Contrato já cria a config. de faturamento obrigatoriamente (FIN-001 fechado); a **Saúde do Sistema** acusa contrato ativo sem config. e profissional sem config. de pagamento (check corrigido e validado em 21/08) |
| **⚠️ Ressalva ativa (GL002-FIN-002)** | Base `por_hora` **sem** `valor_hora` preenchido fatura **R$ 0,00 em silêncio**. Checklist obrigatório ao salvar: todos os campos da base escolhida preenchidos |
| **Erros comuns** | Alterar config. no meio do período sem entender o efeito: mudança de regra fecha a competência corrente antecipadamente e abre outra sob a nova regra (reajuste/aditivo) — nunca duas fórmulas na mesma competência |

## Etapa 2 — Criar a Competência

| Item | Conteúdo |
|---|---|
| **Tela de criação** | Menu **Financeiro → Configuração** (`/financeiro-config`) → aba **Competências** (a tela `/competencias` é onde a competência criada é **operada**: apurar, conferir, fechar, gerar) |
| **Ação** | Criar competência informando **tipo** (`faturamento` ou `pagamento`), `data_inicio`/`data_fim` do período e, se usado, o centro de custo |
| **Resultado** | Competência **`aberta`** — aceita atendimentos livremente e **recalcula em tempo real** |
| **Estados** | `aberta → em_apuracao → fechada` (reabertura excepcional volta a `em_apuracao`, com motivo obrigatório, auditada) |
| **Erros comuns** | Criar duas competências sobrepostas do mesmo tipo/período; criar só o lado faturamento e esquecer a competência de **pagamento** do mesmo período |

## Etapa 3 — Apuração

| Item | Conteúdo |
|---|---|
| **O que acontece** | O motor soma, por atendimento elegível do período, o valor de faturamento diário resolvido pela regra (config + modalidade/grade do paciente) |
| **Ação do usuário** | Acompanhar o valor apurado na tela de Competências; ao atingir `data_fim`, a janela entra em `em_apuracao` (carência para lançamentos tardios) |
| **⚠️ RESSALVA CRÍTICA — GL002-FIN-001 (P0, aberta)** | Em contrato de **valor fixo** (mensal/quinzenal), se existirem atendimentos **fora da grade contratada** (dias além do que a modalidade prevê), a apuração **diverge do contratado** — para mais (até +210%) ou para menos. Exemplo comprovado: contrato fixo R$ 7.500/mês, modalidade fins de semana, atendido em 31 dias → apura R$ 23.250. **Procedimento de campo obrigatório enquanto não corrigido:** (1) atendimentos SEMPRE criados pelos caminhos oficiais; (2) qualquer dia extra fora da grade tratado ANTES da apuração com a gestão; (3) **CONFERIR SEMPRE** (etapa 4) o total contra o valor contratado ANTES de fechar |
| **Validação natural** | Soma dos itens = valor apurado; contrato fixo dentro da grade fecha exatamente no valor contratado (comprovado) |

## Etapa 4 — Conferência (obrigatória na prática)

| Item | Conteúdo |
|---|---|
| **Tela** | Menu **Financeiro → Conferência** (`/conferencia-competencia`) — somente leitura |
| **Ação** | Abrir a competência → revisar composição: quantidade de plantões, valor por atendimento, total × **valor contratado** |
| **Critério de aprovação** | Total compatível com o contrato/regra; sem atendimentos estranhos ao período; sem valores zerados |
| **Se divergir** | NÃO fechar. Corrigir a causa (atendimento indevido, config incompleta, dia fora de grade) e reapurar |

## Etapa 5 — Snapshot e Fechamento

| Item | Conteúdo |
|---|---|
| **Ação** | Gerar **snapshot** (v1, v2… se preciso reconferir) → **Fechar** a competência |
| **O que o fechamento garante** | Valor apurado **imutável**; os campos financeiros dos atendimentos incluídos ficam **bloqueados no servidor** (hook RF-003 — nem API direta altera); gates de estado impedem fechar sem snapshot (erros claros `CF_SVC005` etc.) |
| **Reabertura** | Excepcional, auditada, motivo obrigatório; volta a `em_apuracao` (nunca a `aberta`) |
| **Atendimento atrasado pós-fechamento** | **Não** reabrir por rotina: entra em **competência de ajuste** vinculada, refletida no ciclo seguinte |

## Etapa 6 — Geração Financeira

| Item | Conteúdo |
|---|---|
| **Ação** | Na competência **fechada** → **Gerar lançamentos financeiros** (a confirmação da tela avisa: "a partir do Snapshot mais recente. Operação idempotente — não duplica se já gerado") |
| **Resultado** | Competência de **faturamento** → **um Recebimento por cliente** do período (`recebimentos_clientes`); de **pagamento** → **um Pagamento por profissional** (`pagamentos_cuidadoras`), **já descontando adiantamentos** do período. Rodar de novo **não duplica** (idempotente, certificado) |
| **⚠️ Ressalva ativa (GL002-FIN-003)** | O recebimento gerado hoje sai **sem `data_vencimento` e sem vínculo de contrato**. **Procedimento:** abrir o recebimento recém-gerado e completar vencimento (e conferir dados) imediatamente — sem vencimento, o alerta de "vencido" dispara **no mesmo dia** (GL002-ALT-002) e o sinal de inadimplência vira ruído |
| **Rastreabilidade** | Σ recebimentos do período = snapshot congelado (reconciliação matemática comprovada na certificação) |

## Etapa 7 — Cobrança, baixa e pagamento

| Item | Conteúdo |
|---|---|
| **Telas** | **Financeiro → Recebimentos** (`/recebimentos`) e **Pagamentos** (`/pagamentos`) |
| **Ação** | Registrar recebimentos do cliente (total/parcial) até `recebido`; registrar pagamento das profissionais (WF REGISTRO_PAGAMENTO) até `pago`; **Adiantamentos** (`/adiantamentos`) são lançados e considerados no acerto |
| **Regra** | Quitação é independente do status da competência — competência fechada com recebimento `pendente` por semanas é **normal** |
| **Documentos** | Recibo/comprovante via Central de Documentos |
| **Erros comuns** | Dar baixa sem conferir valor parcial; esquecer adiantamento concedido (a tela de adiantamentos + alerta de "adiantamento lançado" apoiam) |

## Etapa 8 — Acompanhamento: Fluxo de Caixa, Despesas, Histórico e Dashboard

| Tela | Uso |
|---|---|
| **Despesas** (`/despesas`) | Obrigações da empresa (categorias, recorrência — alerta de recorrente ativo) |
| **Fluxo de Caixa** (`/fluxo-caixa`) | Entradas × saídas consolidadas (lê competências/lançamentos — migrado TASK-FIN-026) |
| **Histórico** (`/historico`) | Entradas/saídas por mês, por paciente/profissional, Top 5 por plantões — ⚠️ soma "ativos+inativos" pode não bater com o total (estados extras não exibidos — GL002-UX-002) |
| **Dashboard** | Margem operacional do período, competências em apuração, contratos ativos (valores validados contra o banco na certificação) |
| **⚠️ Smart Header** | Widgets "Recebimentos/Pagamentos **previstos**" mostram na verdade o **realizado criado hoje** (GL002-SH-001) — não usar para previsão; a fonte é Fluxo de Caixa/Recebimentos |

## Exceções e correções (sem quebrar rastreabilidade)

| Situação | Caminho correto |
|---|---|
| Valor divergente detectado APÓS fechar | Reabertura excepcional auditada (motivo) → corrigir → reapurar → refechar; ou competência de ajuste, conforme orientação da gestão |
| Reajuste/aditivo no meio do período | O sistema fecha a competência corrente na data de vigência e abre nova sob a nova regra — conferir as duas |
| Troca de cuidadora no período | Nada a fazer no faturamento (a receita é do cliente/contrato); no pagamento, a geração cria um lançamento por profissional — a substituta recebe pelos turnos que ela cobriu |
| Contrato encerrado no meio do período | Competência fecha pro-rata na data; atendimento lançado depois do encerramento NÃO cobra automático (tratamento manual) |
| Pagamento/cobrança duplicados | Por desenho não ocorrem pela geração (idempotente + índices únicos); se lançamento manual duplicar, tratar por estorno/ajuste — nunca editar o histórico |

## O que NÃO fazer (resumo)

1. **Não** fechar competência sem passar pela **Conferência** (mitigação oficial do P0).
2. **Não** deixar config. financeira incompleta (por_hora sem valor_hora = R$ 0,00 silencioso).
3. **Não** editar valores de atendimentos de competência fechada (bloqueado no servidor — e é assim que deve ser).
4. **Não** gerar financeiro e esquecer de completar o **vencimento** do recebimento.
5. **Não** usar os widgets "previstos" do header como previsão de caixa.
6. **Não** apagar/recriar lançamentos para "consertar" — reabertura auditada ou ajuste.
