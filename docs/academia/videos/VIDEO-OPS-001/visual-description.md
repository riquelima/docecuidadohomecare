# Descrição visual — VIDEO-OPS-001

| Campo | Valor |
|---|---|
| Vídeo | `VIDEO-OPS-001` |
| Título | Pacientes: cadastro correto |
| Objetivo | Cadastrar um paciente pelo caminho certo e reconhecer a armadilha dos dois botões de entrada. |
| Público | Coordenação · Enfermagem · Administração |
| Curso | `TRAIN-OPS-01` |
| Aulas | `aula.ops.entrada_paciente`, `aula.ops.cadastro_paciente`, `aula.ops.dados_criticos_paciente` |
| Pré-requisitos | VIDEO-ONB-002 — Navegação, busca e ajuda |
| Rotas | `/pacientes` |

Este documento descreve o vídeo cena a cena para quem for gravar a narração
humana e para quem precisar do conteúdo sem depender do áudio (§28, §43).

### Cena 1 — Menu lateral → Assistência → Pacientes (00:05.4 → 00:20.2)

**O que aparece.** O menu lateral com os grupos recolhidos; ao abrir Assistência, os itens Pacientes, Profissionais, PAD, Reabilitação e Escala.

**O que acontece.** Abrir o grupo Assistência no menu e entrar em Pacientes.

**O que o aluno deve observar.** o caminho do menu, não a lista ainda

**Informação que importa.** Pacientes vive no grupo Assistência.

**Texto na tela.** “Assistência › Pacientes” — posicionado por `espaco-vazio` em (1593, 930), sem cobrir a interface

**Reservado para a voz.** Todo o cuidado começa aqui. A tela de Pacientes fica no grupo Assistência, no menu lateral. É dela que saem a escala, o plano assistencial e, no fim do mês, o faturamento.

### Cena 2 — Pacientes — lista e indicadores (00:20.2 → 00:37.8)

**O que aparece.** Três cartões — Pacientes Ativos, Pacientes Inativos e Valor Médio Diário — e a tabela com nome, valor de contrato, status e observações.

**O que acontece.** Ler os três indicadores do topo e a lista de pacientes.

**O que o aluno deve observar.** os três indicadores e as colunas da tabela

**Informação que importa.** Os indicadores refletem a base inteira, não a página exibida.

**Texto na tela.** “Leia a tela antes de cadastrar” — posicionado por `espaco-vazio` em (1582, 1010), sem cobrir a interface

**Reservado para a voz.** Antes de cadastrar, leia. Os três cartões do topo resumem a base inteira: quantos pacientes estão ativos, quantos estão inativos e qual o valor médio diário. A lista abaixo traz nome, valor de contrato e situação de cada um.

### Cena 3 — Pacientes — os dois botões de entrada (00:37.8 → 01:04.6)

**O que aparece.** O modal que abre não é um cadastro de paciente: o título é "Novo Estudo Comercial" e o botão de confirmação diz "Criar Estudo Comercial".

**O que acontece.** Clicar em "Novo Paciente" e mostrar que abre "Novo Estudo Comercial". Fechar.

**O que o aluno deve observar.** o título do modal, que não corresponde ao nome do botão

**Informação que importa.** O botão "Novo Paciente" inicia um estudo comercial, não um cadastro.

**Texto na tela.** “Este botão abre o fluxo comercial” — posicionado por `espaco-vazio` em (1583, 1010), sem cobrir a interface

**Reservado para a voz.** Aqui está a armadilha desta tela, e vale a pena vê-la acontecer. O botão em destaque se chama Novo Paciente. Mas o que ele abre é um Estudo Comercial — repare no título do modal e no botão de confirmação. Esse é o caminho de quem está vendendo um contrato, não o de quem está cadastrando alguém que já vai ser atendido.

### Cena 4 — Modal "Novo Paciente" (aberto por "Cadastrar Paciente Existente") (01:04.6 → 01:26.6)

**O que aparece.** Agora sim o modal se chama "Novo Paciente", com as abas Dados, Escala Cliente, Financeiro, Contrato, Equipamentos e Histórico.

**O que acontece.** Fechar o modal anterior e clicar em "Cadastrar Paciente Existente".

**O que o aluno deve observar.** o título do modal e a fileira de abas

**Informação que importa.** O cadastro direto está em "Cadastrar Paciente Existente".

**Texto na tela.** “Cadastrar Paciente Existente” — posicionado por `espaco-vazio` em (1626, 1010), sem cobrir a interface

**Reservado para a voz.** O caminho certo é o outro botão: Cadastrar Paciente Existente. E veja o que acontece — o modal que abre se chama, este sim, Novo Paciente. Os nomes estão trocados em relação ao que a gente espera, e é por isso que vale memorizar: para cadastrar, use Cadastrar Paciente Existente.

### Cena 5 — Modal "Novo Paciente" — aba Dados (01:26.6 → 01:53.4)

**O que aparece.** A aba Dados com Nome Completo, CPF, Telefone, E-mail, Sexo, Data de Nascimento, Status, endereço completo e Diagnóstico.

**O que acontece.** Preencher nome, CPF, telefone e diagnóstico.

**O que o aluno deve observar.** o asterisco: só Nome Completo é obrigatório

**Informação que importa.** Só "Nome Completo" bloqueia o salvamento — todo o resto é escolha da operação.

**Texto na tela.** “Só “Nome Completo” é obrigatório” — posicionado por `espaco-vazio` em (1530, 1010), sem cobrir a interface

**Reservado para a voz.** Repare no asterisco: o único campo que o sistema exige é o Nome Completo. Todo o resto ele deixa passar. Isso não quer dizer que o resto seja opcional na prática — o diagnóstico orienta a equipe em campo, e o telefone é por onde a coordenação resolve um problema às três da manhã. O sistema não vai cobrar; a operação vai.

### Cena 6 — Modal "Novo Paciente" — aba Escala Cliente (01:53.4 → 02:20.6)

**O que aparece.** A aba onde se define o tipo de atendimento — o campo que determina quantos plantões a escala vai gerar.

**O que acontece.** Abrir a aba Escala Cliente e mostrar o tipo de atendimento.

**O que o aluno deve observar.** o campo de tipo de atendimento

**Informação que importa.** O tipo de atendimento escolhido aqui determina a escala gerada mais tarde.

**Texto na tela.** “O tipo de atendimento dirige a escala” — posicionado por `espaco-vazio` em (1528, 1010), sem cobrir a interface

**Reservado para a voz.** Esta aba é a que liga o cadastro à operação. O tipo de atendimento definido aqui é o que o motor de escalas vai usar para gerar os plantões do mês. Doze por trinta e seis diurno gera uma escala; vinte e quatro horas gera outra, com o dobro de turnos. Errar aqui não aparece agora — aparece na escala do mês inteiro.

### Cena 7 — Modal "Novo Paciente" — confirmação (02:20.6 → 02:30.8)

**O que aparece.** O botão de confirmação e o fechamento do modal.

**O que acontece.** Salvar o cadastro.

**O que o aluno deve observar.** a confirmação e o retorno para a lista

**Informação que importa.** O sistema confirma e devolve para a lista.

**Texto na tela.** “Salvar” — posicionado por `espaco-vazio` em (1585, 1010), sem cobrir a interface

**Reservado para a voz.** Com os dados essenciais preenchidos, é só salvar. O sistema confirma e devolve para a lista.

### Cena 8 — Pacientes — lista atualizada (02:30.8 → 02:50.4)

**O que aparece.** A nova linha na tabela e o contador de Pacientes Ativos uma unidade acima.

**O que acontece.** Encontrar o paciente recém-criado na lista e conferir o indicador.

**O que o aluno deve observar.** a linha nova e o contador do topo

**Informação que importa.** Cadastrou, apareceu na lista e contou no indicador — é assim que se confere.

**Texto na tela.** “Confira o resultado” — posicionado por `espaco-vazio` em (1593, 1010), sem cobrir a interface

**Reservado para a voz.** E aqui está a parte que muita gente pula: conferir. O paciente aparece na lista e o contador de Pacientes Ativos subiu. Se as duas coisas aconteceram, o cadastro está de pé. A partir daqui esse paciente pode receber plano assistencial, escala e contrato.
