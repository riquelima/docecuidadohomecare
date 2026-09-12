# Descrição visual — VIDEO-ONB-002

| Campo | Valor |
|---|---|
| Vídeo | `VIDEO-ONB-002` |
| Título | Navegação, busca e ajuda |
| Objetivo | Circular pelo Salutis com segurança: encontrar qualquer tela pelo menu, achar qualquer registro pela busca e resolver dúvidas sem sair da página. |
| Público | Todos os perfis |
| Curso | `TRAIN-ONB-01` |
| Aulas | `aula.onb.navegacao`, `aula.onb.busca_ajuda` |
| Pré-requisitos | VIDEO-ONB-001 — Login e primeiro acesso |
| Rotas | `/escala` · `/pacientes` |

Este documento descreve o vídeo cena a cena para quem for gravar a narração
humana e para quem precisar do conteúdo sem depender do áudio (§28, §43).

### Cena 1 — Escala — o shell da aplicação (00:05.4 → 00:32.6)

**O que aparece.** À esquerda o menu escuro com a marca no topo; em cima a faixa do cabeçalho; no centro a tela de trabalho.

**O que acontece.** Percorrer as três regiões fixas: menu lateral, cabeçalho e área de trabalho.

**O que o aluno deve observar.** as três regiões e o fato de que duas delas nunca mudam

**Informação que importa.** Menu e cabeçalho são fixos; só a área central troca.

**Texto na tela.** “Três regiões fixas” — posicionado por `espaco-vazio` em (1599, 1010), sem cobrir a interface

**Reservado para a voz.** O Salutis tem sempre a mesma anatomia. À esquerda, o menu, que é por onde você troca de módulo. Em cima, o cabeçalho, que traz busca, avisos e o seu usuário. No centro, a área de trabalho — a única parte que muda quando você navega. Se você se perder, é porque saiu do centro; o menu e o cabeçalho continuam onde estavam.

### Cena 2 — Menu lateral — grupos e itens (00:32.6 → 00:59.8)

**O que aparece.** Os grupos Comercial, Documentos, Assistência, Financeiro, Gerencial e Administração; ao abrir Assistência, os itens Pacientes, Profissionais, PAD, Reabilitação e Escala.

**O que acontece.** Abrir o grupo Assistência e mostrar seus itens.

**O que o aluno deve observar.** que os grupos abrem e fecham, e que o que você vê depende do seu perfil

**Informação que importa.** O menu é agrupado por área; cada perfil vê um recorte diferente.

**Texto na tela.** “O menu é agrupado por área” — posicionado por `espaco-vazio` em (1595, 1010), sem cobrir a interface

**Reservado para a voz.** O menu não é uma lista solta: ele é agrupado por área de negócio. Comercial, Documentos, Assistência, Financeiro, Gerencial e Administração. Cada grupo abre e fecha com um clique, e o Salutis lembra como você deixou. Uma observação importante: o que aparece aqui depende do seu perfil. Se um colega tem um item que você não tem, não é defeito — é permissão.

### Cena 3 — Cabeçalho — a faixa central (00:59.8 → 01:25.0)

**O que aparece.** A faixa central alternando entre indicadores do dia e avisos operacionais.

**O que acontece.** Observar a faixa central do cabeçalho trocando de conteúdo.

**O que o aluno deve observar.** que o conteúdo troca sozinho

**Informação que importa.** A faixa central rotaciona: é um resumo, não um painel.

**Texto na tela.** “A faixa central rotaciona” — posicionado por `espaco-vazio` em (1566, 1010), sem cobrir a interface

**Reservado para a voz.** Repare no meio do cabeçalho. Aquela faixa não é decoração e não é fixa: ela rotaciona, alternando entre o que entrou e saiu de caixa hoje, o que está previsto e avisos da operação, como pacientes sem cobertura. Ela serve para você perceber um problema de passagem, sem procurar. Para analisar de verdade, o lugar é o Dashboard.

### Cena 4 — Busca global — Ctrl+K (01:25.0 → 01:58.2)

**O que aparece.** O cabeçalho troca de função: a faixa dá lugar a um campo largo de busca, com um chip ESC à direita.

**O que acontece.** Acionar Ctrl+K e digitar o nome de uma paciente.

**O que o aluno deve observar.** o cabeçalho trocando de função e os resultados classificados por tipo

**Informação que importa.** Ctrl+K substitui a faixa por um campo de busca; os resultados vêm rotulados por tipo.

**Texto na tela.** “Ctrl + K” — posicionado por `espaco-vazio` em (1584, 1010), sem cobrir a interface

**Reservado para a voz.** Este é o atalho que mais economiza tempo no dia a dia. Control K, ou a lupa. Veja o que acontece: o cabeçalho troca de função — a faixa some e dá lugar a um campo de busca largo. Digito o nome de uma paciente e o sistema devolve os resultados já classificados por tipo: aqui ela aparece como Paciente e também na Escala, com a profissional alocada. Um Escape fecha e o cabeçalho volta ao que era.

### Cena 5 — Busca global — Comandos Rápidos (01:58.2 → 02:17.0)

**O que aparece.** A seção Comandos Rápidos com atalhos como Novo Paciente e Novo Profissional.

**O que acontece.** Observar a lista de Comandos Rápidos oferecida antes de digitar.

**O que o aluno deve observar.** que a busca também abre ações de cadastro

**Informação que importa.** A mesma caixa que busca também dispara comandos.

**Texto na tela.** “Comandos Rápidos” — posicionado por `espaco-vazio` em (1626, 1010), sem cobrir a interface

**Reservado para a voz.** E tem mais: antes mesmo de você digitar, a caixa oferece Comandos Rápidos. São ações, não resultados — abrir o cadastro de um paciente ou de um profissional direto daqui. Vale o hábito: em vez de procurar o menu, chame o comando.

### Cena 6 — Busca global — resultados classificados (02:17.0 → 02:34.6)

**O que aparece.** Dois resultados para o mesmo nome: um como Paciente e outro como Escala, este trazendo a profissional alocada.

**O que acontece.** Digitar "Aurora" e ler os resultados.

**O que o aluno deve observar.** o mesmo nome devolvido em dois contextos diferentes

**Informação que importa.** A busca é tipada: devolve o registro e onde ele vive.

**Texto na tela.** nenhum

**Reservado para a voz.** Digitando o nome de uma paciente, o sistema devolve os resultados já classificados por tipo: ela aparece como Paciente e também na Escala, com a profissional alocada. Um Escape fecha a busca e o cabeçalho volta ao que era.

### Cena 7 — Ajuda contextual — Guia completo desta tela (02:34.6 → 03:02.2)

**O que aparece.** Um painel com a descrição da tela e as seções Quando usar, Como usar e Fluxo recomendado.

**O que acontece.** Abrir o guia da tela pelo ícone ao lado do título.

**O que o aluno deve observar.** as seções do guia, especialmente o fluxo recomendado

**Informação que importa.** Cada tela tem um guia próprio, escrito para ela.

**Texto na tela.** “Toda tela tem um guia” — posicionado por `espaco-vazio` em (1644, 1010), sem cobrir a interface

**Reservado para a voz.** Por último, a parte que quase ninguém descobre sozinho. Ao lado do título de cada tela existe um ícone de interrogação, e ele abre o guia daquela tela específica. Não é um manual genérico: traz quando usar, como usar e o fluxo recomendado para aquela tela. Antes de abrir um chamado, abra o guia — na maior parte das vezes a resposta está aqui.
