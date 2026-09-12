# ROTEIROS — Financeiro (VIDEO-FIN-001 a 006)

> Convenções: ver ROTEIROS-ONB.md. Este bloco NÃO simplifica regra crítica: as
> ressalvas ⚠️ fazem parte do texto de narração até correção do produto.

---

## VIDEO-FIN-001 — Configuração financeira sem armadilhas (6 min · financeiro/admin · Intermediário)

**Telas:** SCR-FIN-001.

1. **Introdução** — NARRAÇÃO: "Todo valor que o sistema calcula nasce de uma
 configuração. Configuração incompleta é fatura errada em silêncio."
2. **Aprendizado** — As 3 abas da Configuração; checklist da config de faturamento;
 config de pagamento por profissional.
3. **Contexto** — NARRAÇÃO: "A ativação do contrato já cria a configuração de
 faturamento. O papel do financeiro é conferir e completar: base de cálculo,
 ciclo, valores, emissão e vencimento, vigência."
4. **Navegação** — [TELA: Financeiro → Configuração; abas Contratos & Faturamento ·
 Competências · Centros de Custo].
5. **Execução** — [TELA: abrir config de um contrato; percorrer campos] NARRAÇÃO:
 "⚠️ A regra número um desta tela: escolheu uma base de cálculo, preencha TODOS
 os campos daquela base. O comportamento atual com 'por hora' sem o valor da
 hora é faturar zero — sem erro, sem aviso. O checklist existe por isso."
 [TELA: config de pagamento de um profissional] "Cada profissional ativo precisa
 da sua configuração de pagamento — a Saúde do Sistema acusa quem não tem."
6. **Resultado** — Regras completas e vigentes para o período.
7. **Erros comuns** — Mudar regra no meio do período sem entender o efeito
 (a competência corrente fecha na data da mudança e outra abre — nunca duas
 fórmulas na mesma janela).
8. **Encerramento** — "Regras no lugar. Agora, a janela do mês."

## VIDEO-FIN-002 — Criar competências e apurar (6 min · financeiro · Intermediário)

**Telas:** SCR-FIN-010, SCR-FIN-002/003.

1. **Introdução** — NARRAÇÃO: "A competência é a janela do período: um tipo, um
 intervalo, um ciclo de vida."
2. **Aprendizado** — Criar o par faturamento+pagamento; iniciar a apuração; ler
 exclusões.
3. **Contexto** — NARRAÇÃO: "Faturamento apura o que cobrar dos clientes;
 pagamento, o que pagar às profissionais. São competências separadas do mesmo
 período — crie as duas."
4. **Navegação** — [TELA: Configuração → aba Competências: Tipo, rótulo, Início e
 Fim pelo calendário, Adicionar].
5. **Execução** — NARRAÇÃO no calendário: "⚠️ Cuidado com os dias esmaecidos — são
 do mês vizinho. O sistema hoje aceita até período invertido e apura vazio;
 confira o intervalo exibido antes de salvar." [TELA: tela Competências; botão
 Iniciar Apuração → Confirmar] "A apuração soma os atendimentos elegíveis do
 período. Quem não tem contrato ativo ou configuração vigente é excluído — com
 motivo declarado: 'contrato inativo', 'configuração inválida'. Exclusão não é
 erro do sistema: é o sistema recusando faturar sem base."
6. **Resultado** — Competências em apuração com valores em tempo real.
7. **Erros comuns** — Criar só o lado faturamento; períodos sobrepostos.
8. **Encerramento** — "Apurado. Antes de fechar: conferir. Sempre."

## VIDEO-FIN-003 — Conferência antes de fechar (5 min · financeiro · Avançado)

**Telas:** SCR-FIN-004, SCR-FIN-012.

1. **Introdução** — NARRAÇÃO: "Este é o passo que protege a empresa. Fechar sem
 conferir é assinar sem ler."
2. **Aprendizado** — Gerar snapshot; ler a tela de Conferência; o teste do
 contrato de valor fixo.
3. **Contexto** — NARRAÇÃO: "O snapshot é a fotografia imutável do apurado — e o
 fechamento usará o snapshot mais recente. A Conferência mostra a composição:
 pacientes, profissionais, receita, alertas e inconsistências."
4. **Navegação** — [TELA: Gerar Snapshot → Confirmar; Financeiro → Conferência;
 selecionar a competência].
5. **Execução** — NARRAÇÃO sobre a tela: "Dez pacientes, dez profissionais,
 receita total — a pergunta central: este total bate com o contratado? ⚠️ Aqui
 mora a ressalva mais crítica do sistema hoje: em contrato de VALOR FIXO,
 atendimentos fora da grade contratada distorcem a apuração — casos comprovados
 de mais de duzentos por cento. Enquanto não corrigido: nunca feche competência
 de contrato fixo sem comparar total contra contratado; dia extra fora da grade
 é decisão da gestão ANTES do fechamento, não surpresa depois."
6. **Resultado** — Valor validado (ou causa corrigida + novo snapshot).
7. **Erros comuns** — Conferir só o total geral e ignorar exclusões; fechar com
 inconsistência listada "para resolver depois".
8. **Encerramento** — "Conferido. Agora sim: fechar e gerar."

## VIDEO-FIN-004 — Fechar e gerar o financeiro (6 min · financeiro · Avançado)

**Telas:** SCR-FIN-013, SCR-FIN-005.

1. **Introdução** — NARRAÇÃO: "Fechar congela o passado; gerar cria as contas do
 presente."
2. **Aprendizado** — Fechamento; geração idempotente; completar vencimentos;
 reabertura e ajuste.
3. **Contexto** — NARRAÇÃO: "Fechada a competência, o valor está travado — e os
 atendimentos incluídos ficam protegidos no servidor contra edição financeira.
 Corrigir depois tem dois caminhos oficiais: reabertura auditada com motivo, ou
 competência de ajuste para atrasados."
4. **Navegação** — [TELA: Fechar Competência → Confirmar (ler o aviso do diálogo);
 Gerar Financeiro → Confirmar].
5. **Execução** — NARRAÇÃO: "A geração cria um recebimento por cliente — e, na
 competência de pagamento, um pagamento por profissional, já abatendo
 adiantamentos. É idempotente: clicar de novo não duplica." [TELA: Recebimentos
 com os lançamentos novos] "⚠️ Ressalva ativa: os recebimentos nascem sem data
 de vencimento. Complete o vencimento imediatamente — sem isso, o alerta de
 'vencido' dispara no mesmo dia e o sinal de inadimplência vira ruído."
6. **Resultado** — Período congelado; contas a receber/pagar criadas e datadas.
7. **Erros comuns** — Reabrir por rotina (é exceção); "acertar" valores apagando
 lançamentos (nunca — ajuste/estorno).
8. **Encerramento** — "Contas na rua. Próximo: o ciclo de quitação."

## VIDEO-FIN-005 — Recebimentos, pagamentos e adiantamentos (6 min · financeiro · Intermediário)

**Telas:** SCR-FIN-005/006/007.

1. **Introdução** — NARRAÇÃO: "Quitação é ritmo do mundo real: parcial, total,
 atraso — tudo registrado."
2. **Aprendizado** — Baixas de recebimento; pagamento de profissionais; papel do
 adiantamento.
3. **Contexto** — NARRAÇÃO: "O status da competência e o da quitação são
 independentes: competência fechada com recebimento pendente por semanas é
 normal — o que não pode é quitação sem registro."
4. **Navegação** — [TELA: Recebimentos; filtros; um lançamento aberto].
5. **Execução** — [TELA: registrar recebimento parcial → status parcial → depois
 total → recebido] NARRAÇÃO: "Baixa parcial existe e deve ser usada — o saldo
 fica visível." [TELA: Pagamentos; valor por profissional] "No pagamento,
 confira o valor gerado: turnos vezes valores, menos adiantamentos do período —
 o abatimento é automático." [TELA: Adiantamentos] "Adiantou? Lance aqui no dia
 em que aconteceu — é o que garante o abatimento e o alerta."
6. **Resultado** — Contas quitadas com trilha completa; recibos pela Central de
 Documentos.
7. **Erros comuns** — Pagar por fora um valor divergente sem tratar a competência;
 esquecer adiantamento não lançado.
8. **Encerramento** — "Ciclo fechado. Falta a visão de conjunto."

## VIDEO-FIN-006 — Fluxo de caixa e despesas (4 min · financeiro · Básico)

**Telas:** SCR-FIN-008/009.

1. **Introdução** — NARRAÇÃO: "Entradas, saídas e o que sobra — sem planilha
 paralela."
2. **Aprendizado** — Ler o Fluxo de Caixa; lançar despesas; controlar por fora as
 despesas que se repetem.
3. **Contexto** — NARRAÇÃO: "O Fluxo lê o modelo de competências: histórico
 fechado é número confiável; mês corrente é estimativa em andamento."
4. **Navegação** — [TELA: Financeiro → Despesas, que abre como **"Despesas
 Operacionais"**; **`Nova Despesa`** → **percorrer o modal inteiro, de cima a
 baixo, sem sair dele**: `Data *`, `Categoria *` (lista agrupada por natureza de
 custo), `Descrição *`, `Valor (R$) *`, `Forma de Pagamento` e `Observações`]
 ⚠️ NARRAÇÃO: "São seis campos, e é aqui que este vídeo se separa do que você
 talvez tenha ouvido: **não existe marcação de recorrência**. Não é permissão, não
 é campo escondido atrás de um clique — ele não está na tela. Despesa fixa não se
 repete sozinha, não gera lembrete e não gera alerta."
 [TELA: Financeiro → Fluxo de Caixa; apontar que **não há seletor de período** e
 que o subtítulo declara os **últimos 6 meses**].
5. **Execução** — NARRAÇÃO: "Sem recorrência na tela, o controle das despesas fixas
 é seu, por fora: mantenha a lista — aluguel, contador, telefonia — num checklist
 do fechamento e lance uma a uma, todo mês, conferindo contra ela. Padronize a
 descrição — 'Aluguel — 09/2026', 'Aluguel — 10/2026' —, porque é ela que permite
 achar o lançamento do mês anterior e ver se o deste mês saiu. E não lance o ano
 inteiro adiantado para 'não esquecer': a Data define a competência, e doze
 lançamentos futuros distorcem o caixa de todos os meses seguintes. No Fluxo de
 Caixa, leia os KPIs sabendo o recorte de cada um: Entradas, Saídas e Saldo são do
 **mês atual**; A Receber / A Pagar é **geral**; e a série do gráfico é a dos seis
 meses — nenhum deles acompanha o outro. ⚠️ E lembre: para previsão, esta tela —
 não os widgets 'previstos' do topo, que hoje mostram o realizado do dia."
6. **Resultado** — Leitura de caixa em um lugar só, e as despesas fixas conferidas
 contra uma lista que vive fora do sistema.
7. **Erros comuns** — Despesas fora do sistema ("depois eu lanço"); ⚠️ contar que o
 sistema lembre da despesa fixa — sem campo de recorrência, ausência de lançamento
 é indistinguível de despesa que não existiu, e a margem do mês sai melhor do que
 é; procurar o filtro de período do Fluxo de Caixa.
8. **Encerramento** — "Financeiro completo. Reveja a jornada inteira no vídeo de
 integração."
