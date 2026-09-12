# Descrição visual — VIDEO-FIN-006

| Campo | Valor |
|---|---|
| Vídeo | `VIDEO-FIN-006` |
| Título | Despesas: categorizar é o que faz o relatório valer |
| Objetivo | Lançar uma despesa operacional com categoria correta e entender por que a categoria — e não o valor — é o campo que decide a qualidade do relatório. |
| Público | Financeiro · Administração |
| Curso | `TRAIN-FIN-04` |
| Aulas | `aula.fin.despesas` |
| Pré-requisitos | VIDEO-ONB-002 — Navegação, busca e ajuda |
| Rotas | `/despesas` |

Este documento descreve o vídeo cena a cena para quem for gravar a narração
humana e para quem precisar do conteúdo sem depender do áudio (§28, §43).

### Cena 1 — Despesas Operacionais (00:05.4 → 00:33.4)

**O que aparece.** A tabela com data, categoria, descrição, forma de pagamento e valor; acima dela, o filtro de categoria e o seletor de mês.

**O que acontece.** Ler a lista do mês e os dois filtros do topo.

**O que o aluno deve observar.** o seletor de mês — a lista é sempre de um mês só

**Informação que importa.** A tela mostra um mês por vez; não há intervalo livre de datas.

**Texto na tela.** “Um mês por vez” — posicionado por `espaco-vazio` em (1568, 1010), sem cobrir a interface

**Reservado para a voz.** Esta é a tela de Despesas Operacionais. Ela registra o que a empresa gasta para existir: aluguel, energia, uniforme, material. Repare no topo: você escolhe a categoria e escolhe o mês. Não existe intervalo livre de datas aqui — a leitura é sempre de um mês por vez. Se você procura uma despesa e não acha, a primeira coisa a conferir é o mês selecionado.

### Cena 2 — Modal "Nova Despesa" (00:33.4 → 01:04.6)

**O que aparece.** Seis campos: Data, Categoria, Descrição, Valor, Forma de Pagamento e Observações. Quatro deles com asterisco.

**O que acontece.** Abrir o modal e percorrer os seis campos.

**O que o aluno deve observar.** os quatro asteriscos e a ausência de qualquer campo de repetição

**Informação que importa.** Quatro campos obrigatórios: Data, Categoria, Descrição e Valor.

**Texto na tela.** “Quatro campos obrigatórios” — posicionado por `espaco-vazio` em (1620, 1010), sem cobrir a interface

**Reservado para a voz.** O formulário é curto e direto. Data, Categoria, Descrição e Valor são obrigatórios; forma de pagamento e observações são opcionais. E vale registrar o que este modal não tem: não existe campo de repetição, de parcelamento ou de recorrência. Uma despesa que se repete todo mês é lançada mês a mês, ou controlada fora do sistema. Isso não é um detalhe — é uma decisão de processo que a sua equipe precisa tomar.

### Cena 3 — Modal "Nova Despesa" — a categoria (01:04.6 → 01:37.4)

**O que aparece.** A lista fechada de categorias — aluguel, energia, materiais, manutenção, impostos, entre outras.

**O que acontece.** Abrir a lista de categorias e escolher uma.

**O que o aluno deve observar.** que a categoria é escolhida de uma lista fechada, não digitada

**Informação que importa.** A categoria vem de lista fechada e é o que agrupa o relatório.

**Texto na tela.** “A categoria decide o relatório” — posicionado por `espaco-vazio` em (1570, 1010), sem cobrir a interface

**Reservado para a voz.** Este é o campo que mais importa, e quase nunca é o que recebe mais atenção. A categoria vem de uma lista fechada — você não digita, você escolhe. E é por ela que o relatório vai somar. Uma despesa de manutenção lançada como "outros" não some do sistema: ela some da análise. No fim do trimestre, quando alguém perguntar quanto se gastou com manutenção, a resposta vai estar errada por causa de um clique apressado aqui.

### Cena 4 — Modal "Nova Despesa" — preenchimento e salvamento (01:37.4 → 01:55.8)

**O que aparece.** Os campos preenchidos e o botão Salvar.

**O que acontece.** Preencher descrição e valor e salvar.

**O que o aluno deve observar.** a descrição específica, não genérica

**Informação que importa.** A descrição é o que identifica a despesa daqui a seis meses.

**Texto na tela.** “Descrição específica” — posicionado por `espaco-vazio` em (1534, 1010), sem cobrir a interface

**Reservado para a voz.** Preencho a descrição e o valor. Uma dica sobre a descrição: escreva o que você gostaria de ler daqui a seis meses. "Manutenção" não ajuda ninguém; "manutenção do veículo de apoio" responde a pergunta antes que ela seja feita. E salvo.

### Cena 5 — Despesas Operacionais — lista atualizada (01:55.8 → 02:09.0)

**O que aparece.** A nova linha na tabela do mês corrente.

**O que acontece.** Localizar a despesa recém-lançada na lista.

**O que o aluno deve observar.** a linha nova, com a categoria escolhida

**Informação que importa.** Lançou, apareceu na lista do mês — está feito.

**Texto na tela.** “Confira na lista” — posicionado por `espaco-vazio` em (1641, 1010), sem cobrir a interface

**Reservado para a voz.** E confira. A despesa aparece na lista do mês, com a categoria que você escolheu. Esse é o hábito que fecha o ciclo: lançou, viu na tela, terminou.
