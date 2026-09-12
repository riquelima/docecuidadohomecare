# EXERCÍCIOS — Financeiro (EX-FIN)

| Código / Versão / Data | EX-FIN · 1.0.0 · 21/08/2026 · Ambiente: homologação |
|---|---|

## EX-FIN-01 — Checklist de configuração

**Objetivo:** garantir regras completas antes de qualquer apuração.
**Pré-requisitos:** trilha ONB; contrato ativado disponível.
**Tarefas:** (1) abrir a config de faturamento do contrato indicado e percorrer o
checklist (base completa, ciclo, vencimento, vigência, ativo); (2) identificar o
erro plantado pelo instrutor (ex.: base por_hora sem valor_hora) e corrigi-lo;
(3) conferir a config de pagamento de 2 profissionais.
**Critérios:** erro encontrado e corrigido; candidato explica a consequência do
campo faltante (R$ 0,00 silencioso — GL002-FIN-002).

## EX-FIN-02 — Ciclo completo da competência

**Objetivo:** executar criar → apurar → conferir → fechar → gerar, com as
conferências obrigatórias.
**Pré-requisitos:** EX-FIN-01; atendimentos no período.
**Tarefas:** (1) criar competências de Faturamento E Pagamento do período
(conferindo as datas no calendário); (2) Iniciar Apuração nas duas; (3) Gerar
Snapshot; (4) na Conferência: anotar pacientes/profissionais/receita e listar as
exclusões com motivo; comparar total × contratado; (5) Fechar; (6) Gerar
Financeiro; (7) completar a data de vencimento dos recebimentos gerados; (8)
tentar Gerar Financeiro de novo e explicar o resultado (idempotência).
**Critérios:** par de competências correto; conferência documentada; vencimentos
completados; explicação correta de exclusões e idempotência. **Reprova
automática:** fechar sem passar pela Conferência.

## EX-FIN-03 — Quitação

**Objetivo:** registrar baixas com rastro.
**Pré-requisitos:** EX-FIN-02.
**Tarefas:** (1) baixa parcial em 1 recebimento (50%); (2) completar a baixa; (3)
registrar o pagamento de 1 profissional conferindo o valor gerado; (4) emitir o
recibo pela Central de Documentos.
**Critérios:** status evoluiu pendente→parcial→recebido; pagamento pago; recibo
gerado e arquivado.

## EX-FIN-04 — Adiantamento e despesa

**Objetivo:** operar adiantamentos e despesas com efeito correto.
**Pré-requisitos:** EX-FIN-02 (período seguinte aberto).
**Tarefas:** (1) lançar adiantamento para 1 profissional; (2) no ciclo do período,
verificar o abatimento na geração do pagamento; (3) lançar 1 despesa recorrente e
localizar o alerta correspondente; (4) ler o Fluxo de Caixa do período e apontar
entradas × saídas.
**Critérios:** abatimento comprovado; despesa recorrente com alerta; leitura de
caixa correta (sem usar o ticker do topo).
