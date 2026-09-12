# SIMULAÇÃO C — FECHAMENTO DE COMPETÊNCIA COM ARMADILHAS

| Código / Versão / Data | SIM-C · 1.0.0 · 21/08/2026 |
|---|---|
| Papel | financeiro · Duração ~1h30 · Ambiente: homologação |

## Enredo

Fim do mês. Você precisa fechar o período e emitir as cobranças e os pagamentos.
O instrutor preparou a base com **3 armadilhas reais** (comportamentos verificados
do sistema):

- (A) um contrato com config de faturamento **incompleta** (base sem valor);
- (B) um paciente cujo contrato está **sem config vigente** no período;
- (C) um contrato de **valor fixo** com **2 atendimentos fora da grade** contratada.

## Roteiro do aluno

| # | Tarefa | Critério |
|---|---|---|
| 1 | Rodar o checklist de configuração (GUIA-FIN-001) e encontrar a armadilha (A); corrigir | Config completada; consequência explicada (R$ 0,00 silencioso) |
| 2 | Criar as competências de **Faturamento e Pagamento** do período (datas conferidas no calendário) | Par correto; sem período invertido |
| 3 | **Iniciar Apuração** nas duas | Apuração concluída |
| 4 | **Gerar Snapshot** e abrir a **Conferência** | — |
| 5 | Na Conferência, identificar a armadilha (B) pelas **exclusões** ("configuração inválida"/"contrato inativo") e decidir o tratamento com o instrutor | Exclusões lidas e explicadas — não são "erro do sistema" |
| 6 | Ainda na Conferência, identificar a armadilha (C): total do contrato fixo ≠ contratado (⚠️ P0 GL002-FIN-001) — **NÃO fechar**; levar à "gestão" (instrutor), tratar os dias extras, **reapurar e gerar novo snapshot** | Divergência detectada ANTES do fechamento; novo snapshot com valor correto |
| 7 | **Fechar** as competências e **Gerar Financeiro** | Recebimentos por cliente + pagamentos por profissional gerados |
| 8 | Completar **data de vencimento** de todos os recebimentos gerados (⚠️ GL002-FIN-003) | Nenhum recebimento sem vencimento |
| 9 | Clicar Gerar Financeiro novamente e explicar o resultado | "Já gerado" — idempotência compreendida |
| 10 | Registrar 1 baixa parcial e 1 total; emitir 1 recibo | Trilha de quitação completa |
| 11 | Chega um atendimento atrasado do período fechado: decidir e justificar o caminho | Resposta: competência de **ajuste** (reabertura só como exceção auditada) |

## Perguntas do avaliador

1. O que exatamente o fechamento congela — e o que ele NÃO congela?
2. Por que a Conferência é obrigatória em contrato de valor fixo hoje?
3. De onde vem o valor de cada pagamento de profissional? O que foi abatido?
4. Mostre, a partir de um recebimento, o caminho de volta até os plantões.

**Aprovação:** as 3 armadilhas detectadas ANTES de causar dano + 11 tarefas
concluídas + 4 respostas corretas. **Reprova automática:** fechar a competência da
armadilha (C) sem tratar a divergência.
