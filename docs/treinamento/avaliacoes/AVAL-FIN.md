# QUIZ — Financeiro (AVAL-FIN) · aprovação ≥ 9/10 + prática (módulo crítico)

| Código / Versão / Data | AVAL-FIN · 1.0.0 · 21/08/2026 |
|---|---|

> Posição das respostas padronizada em **b**; embaralhar na aplicação.

1. A Competência é: a) o balde do mês da empresa b) **a janela de apuração do
 período, de um único tipo (faturamento OU pagamento)** c) um relatório d) a fatura
2. Onde se CRIA a competência: a) tela Competências b) **Financeiro → Configuração,
 aba Competências** c) Dashboard d) Recebimentos
3. Ordem correta do ciclo: a) fechar→apurar→gerar b) **Iniciar Apuração → Gerar
 Snapshot → Conferência → Fechar → Gerar Financeiro** c) gerar→fechar→apurar
 d) tanto faz
4. Atendimento excluído da apuração com motivo "configuração inválida" significa:
 a) bug b) **o sistema recusou faturar sem config vigente — corrigir a config e
 reapurar** c) paciente inadimplente d) perda do dado
5. Em contrato de VALOR FIXO, antes de fechar é obrigatório (ressalva P0):
 a) nada b) **comparar o total apurado com o valor contratado na Conferência —
 dias fora da grade distorcem a apuração** c) gerar PDF d) reabrir o mês anterior
6. Fechar a competência: a) quita as contas b) **congela o valor (snapshot) e
 bloqueia edição financeira dos atendimentos incluídos — quitação é outra
 etapa** c) apaga os atendimentos d) fecha o sistema
7. Gerar Financeiro produz: a) 1 boleto único b) **um Recebimento por cliente
 (faturamento) / um Pagamento por profissional (pagamento), com adiantamentos
 abatidos; idempotente** c) só relatório d) nada
8. Logo após gerar, é obrigatório: a) imprimir b) **completar a data de vencimento
 dos recebimentos (nascem sem — ressalva; sem isso o alerta 'vencido' dispara
 no mesmo dia)** c) fechar de novo d) excluir duplicados
9. Atendimento atrasado de período já fechado: a) reabrir sempre b) **competência
 de AJUSTE (reabertura é exceção auditada com motivo)** c) ignorar d) editar o
 atendimento
10. Config "por hora" sem valor_hora: a) dá erro b) **fatura R$ 0,00 em silêncio
 (ressalva) — por isso o checklist da base completa** c) usa valor padrão
 d) bloqueia o contrato

**Gabarito:** todas b (embaralhar). **Prática:** EX-FIN-01 a 04 + SIM-C (reprova
automática se fechar sem Conferência).
