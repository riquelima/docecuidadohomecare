# Storyboard — VIDEO-OPS-001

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

Os tempos abaixo **não são estimativa**: saem da contagem de quadros da captura
(quadro ÷ 30 fps). Duração final: **170.367s**.

| Cena | Tempo | Tela | Ação | Objetivo | Texto visual | Narração futura |
|---|---|---|---|---|---|---|
| 1 | 00:05.4–00:20.2 | Menu lateral → Assistência → Pacientes | Abrir o grupo Assistência no menu e entrar em Pacientes. | Fixar o caminho de acesso. | 1 — Assistência › Pacientes | Todo o cuidado começa aqui. A tela de Pacientes fica no grupo Assistência, no menu lateral. É dela que saem a escala, o plano assistencial e, no fim do mês, o faturamento. |
| 2 | 00:20.2–00:37.8 | Pacientes — lista e indicadores | Ler os três indicadores do topo e a lista de pacientes. | Entender o que a tela informa antes de alterar qualquer coisa. | 2 — Leia antes de cadastrar | Antes de cadastrar, leia. Os três cartões do topo resumem a base inteira: quantos pacientes estão ativos, quantos estão inativos e qual o valor médio diário. A lista abaixo traz nome, valor de contrato e situação de cada um. |
| 3 | 00:37.8–01:04.6 | Pacientes — os dois botões de entrada | Clicar em "Novo Paciente" e mostrar que abre "Novo Estudo Comercial". Fechar. | Demonstrar, e não apenas avisar, que o botão em destaque leva a outro fluxo. | Atenção — este botão abre o fluxo comercial | Aqui está a armadilha desta tela, e vale a pena vê-la acontecer. O botão em destaque se chama Novo Paciente. Mas o que ele abre é um Estudo Comercial — repare no título do modal e no botão de confirmação. Esse é o caminho de quem está vendendo um contrato, não o de quem está cadastrando alguém que já vai ser atendido. |
| 4 | 01:04.6–01:26.6 | Modal "Novo Paciente" (aberto por "Cadastrar Paciente Existente") | Fechar o modal anterior e clicar em "Cadastrar Paciente Existente". | Mostrar o caminho correto e o formulário real. | 3 — Cadastrar Paciente Existente | O caminho certo é o outro botão: Cadastrar Paciente Existente. E veja o que acontece — o modal que abre se chama, este sim, Novo Paciente. Os nomes estão trocados em relação ao que a gente espera, e é por isso que vale memorizar: para cadastrar, use Cadastrar Paciente Existente. |
| 5 | 01:26.6–01:53.4 | Modal "Novo Paciente" — aba Dados | Preencher nome, CPF, telefone e diagnóstico. | Mostrar quais campos importam e qual é realmente obrigatório. | 4 — Só o nome é obrigatório | Repare no asterisco: o único campo que o sistema exige é o Nome Completo. Todo o resto ele deixa passar. Isso não quer dizer que o resto seja opcional na prática — o diagnóstico orienta a equipe em campo, e o telefone é por onde a coordenação resolve um problema às três da manhã. O sistema não vai cobrar; a operação vai. |
| 6 | 01:53.4–02:20.6 | Modal "Novo Paciente" — aba Escala Cliente | Abrir a aba Escala Cliente e mostrar o tipo de atendimento. | Ligar o cadastro à operação que virá depois. | 5 — O que dirige a escala | Esta aba é a que liga o cadastro à operação. O tipo de atendimento definido aqui é o que o motor de escalas vai usar para gerar os plantões do mês. Doze por trinta e seis diurno gera uma escala; vinte e quatro horas gera outra, com o dobro de turnos. Errar aqui não aparece agora — aparece na escala do mês inteiro. |
| 7 | 02:20.6–02:30.8 | Modal "Novo Paciente" — confirmação | Salvar o cadastro. | Mostrar o ato de salvar e a resposta do sistema. | 6 — Salvar | Com os dados essenciais preenchidos, é só salvar. O sistema confirma e devolve para a lista. |
| 8 | 02:30.8–02:50.4 | Pacientes — lista atualizada | Encontrar o paciente recém-criado na lista e conferir o indicador. | Fechar o ciclo: ação, resultado e verificação. | 7 — Confira o resultado | E aqui está a parte que muita gente pula: conferir. O paciente aparece na lista e o contador de Pacientes Ativos subiu. Se as duas coisas aconteceram, o cadastro está de pé. A partir daqui esse paciente pode receber plano assistencial, escala e contrato. |
