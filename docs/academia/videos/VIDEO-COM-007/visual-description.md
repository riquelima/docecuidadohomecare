# Descrição visual — VIDEO-COM-007

| Campo | Valor |
|---|---|
| Vídeo | `VIDEO-COM-007` |
| Título | Cadastrar um Lead sem duplicar |
| Objetivo | Registrar uma oportunidade nova sem criar uma segunda ficha para uma família que já está no funil. |
| Público | Comercial · Coordenação · Administração |
| Curso | `TRAIN-COM-01` |
| Aulas | `aula.com.criar_lead` |
| Pré-requisitos | VIDEO-ONB-002 — O mapa do sistema |
| Rotas | `/leads` |

Este documento descreve o vídeo cena a cena para quem for gravar a narração
humana e para quem precisar do conteúdo sem depender do áudio (§28, §43).

### Cena 1 — Leads — o funil em Kanban (00:05.4 → 00:33.4)

**O que aparece.** O funil em colunas, com os leads distribuídos por estágio, e o alternador entre Kanban e Lista.

**O que acontece.** Ler o funil e as duas visões disponíveis.

**O que o aluno deve observar.** as colunas do funil e o alternador Kanban / Lista

**Informação que importa.** Esta é a porta de entrada oficial da jornada comercial.

**Texto na tela.** “A porta de entrada do comercial” — posicionado por `espaco-vazio` em (1595, 930), sem cobrir a interface

**Reservado para a voz.** Esta é a tela de Leads, e a própria descrição dela diz o que ela é: a porta de entrada oficial da jornada comercial. Toda negociação do Salutis começa aqui e caminha para a direita, coluna a coluna, até virar contrato. Você pode ver o funil em Kanban, que é esta visão de colunas, ou em Lista, quando precisar comparar muitos leads de uma vez.

### Cena 2 — Leads — procurar antes de cadastrar (00:33.4 → 01:08.2)

**O que aparece.** A busca global aberta, devolvendo os leads que casam com o nome procurado.

**O que acontece.** Usar a busca global para verificar se a família já existe.

**O que o aluno deve observar.** o resultado da busca antes de qualquer cadastro

**Informação que importa.** Procure sempre antes de cadastrar.

**Texto na tela.** “Procure ANTES de cadastrar” — posicionado por `espaco-vazio` em (1579, 1010), sem cobrir a interface

**Reservado para a voz.** E antes de qualquer coisa, o gesto que este vídeo existe para ensinar: procure. Control K, o nome da família, e veja se ela já está na base. Parece perda de tempo e é o oposto disso. Um lead duplicado não é um registro a mais na lista — ele vira dois estudos comerciais, duas propostas, e chega no contrato como se fossem duas negociações diferentes com a mesma família. Desfazer isso depois custa muito mais que os dez segundos desta busca.

### Cena 3 — Assistente "Novo Lead" — Etapa 1 de 4 (01:08.2 → 01:33.0)

**O que aparece.** O assistente com barra de progresso — Etapa 1 de 4, 25% — e as quatro etapas nomeadas: Pessoas, Local, Avaliação e Comercial.

**O que acontece.** Abrir o assistente e reconhecer as quatro etapas.

**O que o aluno deve observar.** a barra de progresso e os nomes das quatro etapas

**Informação que importa.** O cadastro é um assistente de quatro etapas, não um formulário único.

**Texto na tela.** “Quatro etapas, não um formulário” — posicionado por `espaco-vazio` em (1584, 1010), sem cobrir a interface

**Reservado para a voz.** O cadastro não é um formulário longo: é um assistente de quatro etapas. Pessoas, Local, Avaliação e Comercial. A barra de cima mostra onde você está, e você pode avançar e voltar sem perder o que já preencheu. Isso importa na prática: numa ligação, você raramente tem tudo de uma vez. Comece pelo que sabe e avance.

### Cena 4 — Assistente — Etapa 1, Pessoas (01:33.0 → 02:07.4)

**O que aparece.** As opções de origem — Paciente, Familiar, Médico, Hospital, Empresa, ILPI, Outro — e os campos Nome do Contato, Telefone, WhatsApp e E-mail.

**O que acontece.** Escolher a origem do contato e preencher o nome.

**O que o aluno deve observar.** que só "Nome do Contato" tem asterisco

**Informação que importa.** Só o Nome do Contato é obrigatório; a origem orienta a abordagem.

**Texto na tela.** “Quem procurou a empresa” — posicionado por `espaco-vazio` em (1594, 1010), sem cobrir a interface

**Reservado para a voz.** A primeira etapa responde uma pergunta simples: quem procurou a empresa. Um familiar, o próprio paciente, um médico, um hospital, uma ILPI. Isso não é estatística — muda a conversa inteira. Quem liga por um pai é uma abordagem; um hospital dando alta amanhã é outra, com outra urgência. E repare no asterisco: só o Nome do Contato é obrigatório. Telefone e e-mail o sistema deixa passar, mas sem eles não existe follow-up, e sem follow-up o lead morre nesta coluna.

### Cena 5 — Assistente — percorrendo as etapas (02:07.4 → 02:26.2)

**O que aparece.** A barra de progresso avançando conforme o botão Próximo é usado.

**O que acontece.** Avançar pelas etapas até chegar ao fim.

**O que o aluno deve observar.** a barra avançando e o botão Voltar sempre disponível

**Informação que importa.** Próximo avança; Voltar não perde o que já foi preenchido.

**Texto na tela.** “Avance com o que você tem” — posicionado por `espaco-vazio` em (1625, 1010), sem cobrir a interface

**Reservado para a voz.** Avanço com Próximo. Local recebe o endereço, Avaliação recebe o quadro clínico e Comercial recebe a expectativa de valor e a origem da oportunidade. Preencha o que tiver em mãos — o que faltar você completa depois, abrindo o cartão no funil.

### Cena 6 — Assistente — Cadastrar Lead (02:26.2 → 02:38.6)

**O que aparece.** O botão Cadastrar Lead e o fechamento do assistente.

**O que acontece.** Concluir o cadastro.

**O que o aluno deve observar.** o botão de conclusão, distinto do Próximo

**Informação que importa.** Cadastrar Lead conclui; Próximo apenas avança.

**Texto na tela.** “Cadastrar Lead” — posicionado por `espaco-vazio` em (1569, 1010), sem cobrir a interface

**Reservado para a voz.** E concluo com Cadastrar Lead. Repare que este botão é diferente do Próximo: Próximo avança de etapa, Cadastrar Lead encerra o assistente e cria o registro.

### Cena 7 — Leads — o funil com o lead novo (02:38.6 → 02:59.5)

**O que aparece.** O novo cartão na primeira coluna do funil.

**O que acontece.** Localizar o lead recém-criado no funil.

**O que o aluno deve observar.** o cartão novo, na coluna de entrada

**Informação que importa.** O lead nasce na primeira coluna e precisa ser conduzido.

**Texto na tela.** “Ele nasce parado” — posicionado por `espaco-vazio` em (1610, 1010), sem cobrir a interface

**Reservado para a voz.** E confira: o lead aparece no funil, na coluna de entrada. Uma última coisa, que é o assunto da próxima aula: ele nasce parado. Nenhum lead anda sozinho pelo funil. Sem um follow-up agendado, esse cartão vai continuar exatamente aqui na semana que vem, e na outra.
