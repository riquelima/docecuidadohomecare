# TRILHA FINANCEIRO — TRAIN-FIN (módulos 01–05 + guias)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-FIN · 1.0.0 · 21/08/2026 |
| Perfil | financeiro (executa) · admin · coordenacao (leitura) |
| Pré-requisitos | Trilha 00 · leitura da [Jornada Financeira](../../jornadas/financeira-fim-a-fim.md) |
| Avaliação | [AVAL-FIN](../../avaliacoes/AVAL-FIN.md) · [EX-FIN](../../exercicios/EX-FIN.md) · [SIM-C](../../simulacoes/SIM-C_fechamento_competencia.md) |
| Aviso | Regras financeiras críticas NÃO são simplificadas aqui; ressalvas ativas estão marcadas ⚠️ com o contorno oficial |

---

## TRAIN-FIN-01 — Configuração financeira (1h)

**Tela:** `Financeiro → Configuração` (`/financeiro-config`, acesso admin) — abas
**Contratos & Faturamento** · **Competências** · **Centros de Custo**
(SCR-FIN-001).

A configuração é a **regra de cálculo**: de faturamento por **contrato** (base de
cálculo: valor fixo, por plantão, por hora, por diária, por pacote; **ciclo**:
mensal, quinzenal, semanal, por plantão, personalizado, anual; emissão/vencimento;
regime; vigência) e de pagamento por **profissional**. A **Ativação do contrato já
cria** a config de faturamento — o papel do financeiro é **conferir e completar**.

### GUIA-FIN-001 — Checklist da configuração (obrigatório)
1. Abra a config do contrato recém-ativado (aba Contratos & Faturamento).
2. Confira: base de cálculo escolhida **com todos os campos daquela base
 preenchidos**; ciclo compatível com o contrato; dia de emissão/vencimento;
 vigência; `ativo` ligado.
 ⚠️ **GL002-FIN-002:** base `por_hora` sem `valor_hora` **fatura R$ 0,00 em
 silêncio** — este checklist existe por causa disso.
3. Profissional novo? Crie/confira a **config de pagamento** (a Saúde do Sistema
 acusa profissional ativo sem config — check validado em 21/08).
4. Mudança de regra no meio do período (reajuste/aditivo): a competência corrente
 fecha na data de vigência e uma nova abre — nunca duas fórmulas na mesma janela.

## TRAIN-FIN-02 — Competências: o coração do financeiro (2h)

**Telas:** criação na `Configuração → aba Competências` (SCR-FIN-010); operação em
`Financeiro → Competências` (SCR-FIN-002/003/012/013); conferência em
`Financeiro → Conferência` (SCR-FIN-004).

Ciclo validado no sistema real: **criar → Iniciar Apuração → Gerar Snapshot →
Fechar Competência → Gerar Financeiro** (rótulos reais dos botões; cada ação pede
**Confirmar** com aviso do efeito).

### GUIA-FIN-002 — Criar as competências do período
1. `Configuração → aba Competências`: **Tipo** (Faturamento OU Pagamento), rótulo
 (ex.: "Agosto/2026 — Faturamento"), **Início** e **Fim** pelo calendário →
 **Adicionar**. Crie **as duas** (faturamento e pagamento) do período.
 ⚠️ Atenção ao calendário: dias esmaecidos pertencem ao mês vizinho —
 selecionar "31" de julho por engano cria **período invertido**, que o sistema
 hoje **aceita** e apura vazio (TRAINING_BUG-02). Confira o intervalo exibido.
2. A competência nasce **aberta** e aparece em `Financeiro → Competências`.

### GUIA-FIN-003 — Apurar e CONFERIR (o passo que protege a empresa)
1. Na linha da competência: **Iniciar Apuração** → Confirmar. O motor soma os
 atendimentos elegíveis do período (valores por dia); quem não tem contrato
 ativo ou config vigente é **excluído com motivo** ("contrato_inativo",
 "configuracao_invalida") — exclusões aparecem na conferência/snapshot.
2. **Gerar Snapshot** → Confirmar (congela a fotografia v1; pode gerar v2 após
 correções).
3. Abra `Financeiro → Conferência`, selecione a competência e revise: pacientes,
 profissionais, **receita total × valor contratado**, alertas e inconsistências.
 ⚠️ **GL002-FIN-001 (P0)** — contrato de **valor fixo** com atendimentos **fora
 da grade contratada** apura valor divergente (comprovado até +210%).
 **Procedimento de campo obrigatório:** enquanto não corrigido, NUNCA feche uma
 competência de contrato fixo sem comparar o total com o valor contratado; dias
 extras fora da grade → decisão da gestão ANTES do fechamento.
4. Divergiu? Corrija a causa (atendimento indevido, config incompleta) e **reapure/
 gere novo snapshot**. Só então avance.

### GUIA-FIN-004 — Fechar e gerar o financeiro
1. **Fechar Competência** → Confirmar ("usa o Snapshot mais recente; só reabre via
 Reabertura"). O valor congela e os atendimentos incluídos ficam **bloqueados no
 servidor** para edição financeira.
2. **Gerar Financeiro** → Confirmar ("a partir do Snapshot mais recente; operação
 idempotente — não duplica"). Resultado: faturamento → **um Recebimento por
 cliente**; pagamento → **um Pagamento por profissional** (adiantamentos do
 período **já abatidos**).
3. ⚠️ **GL002-FIN-003:** os recebimentos gerados saem **sem data de vencimento**
 (e sem vínculo de contrato). **Imediatamente após gerar**, abra cada
 recebimento e complete o vencimento — sem isso o alerta de "vencido" dispara no
 mesmo dia e o sinal de inadimplência vira ruído.
4. Casos excepcionais: **Reabrir** (volta a "em apuração", motivo obrigatório,
 auditado — nunca volta a "aberta"); atendimento atrasado pós-fechamento →
 **competência de ajuste** (não reabra por rotina); **Cancelar/Excluir** só
 existem sem vínculos (o sistema explica no diálogo).

## TRAIN-FIN-03 — Recebimentos e Pagamentos (1h)

**Telas:** `Financeiro → Recebimentos` / `Pagamentos` (SCR-FIN-005/006).

### GUIA-FIN-005 — Baixar recebimentos
1. Localize o lançamento (mês/cliente) → registre o recebimento (total ou
 **parcial**) com data e forma.
2. Status evolui `pendente → parcial → recebido`. Recibo: gere pela Central de
 Documentos.
3. Vencidos aparecem na Central de Alertas (desde que o vencimento esteja
 preenchido — ver GUIA-FIN-004 §3).

### GUIA-FIN-006 — Pagar profissionais
1. `Pagamentos`: confira o valor gerado por profissional (turnos × valores, com
 adiantamentos abatidos — a origem é o snapshot da competência de pagamento).
2. Registre o pagamento (workflow oficial) com data/forma → `pago`.
 *Não fazer:* pagar "por fora" de valores divergentes sem antes tratar a
 competência (ajuste/reabertura) — o histórico congelado é a sua proteção.

## TRAIN-FIN-04 — Adiantamentos e Despesas (45 min)

### GUIA-FIN-007 — Adiantamentos (`/adiantamentos`, SCR-FIN-007)
Lance o adiantamento do profissional com valor e data. Ele gera alerta próprio e é
**abatido automaticamente** na geração do pagamento do período. Confira o abatimento
na tela de Pagamentos antes de pagar.

### GUIA-FIN-008 — Despesas (`/despesas`, SCR-FIN-008)
Lance despesas por categoria; marque **recorrência** quando aplicável (o sistema
alerta despesas recorrentes). Despesas compõem o Fluxo de Caixa e a margem.

## TRAIN-FIN-05 — Fluxo de Caixa (30 min)

**Tela:** `Financeiro → Fluxo de Caixa` (SCR-FIN-009): entradas × saídas do
período, alimentado pelo modelo de competências (histórico = fechado/confiável;
corrente = em andamento). Use-o (e não os widgets "previstos" do topo — ressalva
GL002-SH-001) para leitura de caixa. Visões complementares: `Gerencial →
Histórico` (por mês/paciente/profissional; ⚠️ soma "ativos+inativos" pode não
bater com o total — GL002-UX-002) e Dashboard (margem operacional do período).

## O que NÃO fazer (consolidado — módulo crítico)

1. Fechar competência **sem** passar pela Conferência (mitigação oficial do P0).
2. Deixar base de cálculo com campo faltando (R$ 0,00 silencioso).
3. Esquecer de completar o **vencimento** dos recebimentos gerados.
4. Reabrir competência por rotina (reabertura é exceção auditada; atraso → ajuste).
5. Editar atendimento de competência fechada "para acertar valor" (bloqueado; use o caminho oficial).
6. Confiar nos widgets "previstos" do header para previsão de caixa.
7. Criar competência com período invertido/sobreposto (o sistema não valida a ordem das datas hoje — confira o intervalo).
