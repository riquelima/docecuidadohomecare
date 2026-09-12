# Descrição visual — VIDEO-ADM-001

| Campo | Valor |
|---|---|
| Vídeo | `VIDEO-ADM-001` |
| Título | Criar um usuário com o perfil da função |
| Objetivo | Criar um acesso nominal com o menor privilégio que a função exige, e entender por que o campo mais importante é o único que o sistema não cobra. |
| Público | Administração (perfil admin — a tela é exclusiva dele) |
| Curso | `TRAIN-ADM-01` |
| Aulas | `aula.adm.criar_usuario`, `aula.adm.menor_privilegio` |
| Pré-requisitos | VIDEO-ADM-010 — As oito abas de Configurações |
| Rotas | `/configuracoes` |

Este documento descreve o vídeo cena a cena para quem for gravar a narração
humana e para quem precisar do conteúdo sem depender do áudio (§28, §43).

### Cena 1 — Configurações → Usuários (00:05.4 → 00:34.2)

**O que aparece.** A aba Usuários com a lista de quem tem acesso ao sistema — hoje, apenas o administrador.

**O que acontece.** Abrir Configurações pelo menu e entrar na aba Usuários.

**O que o aluno deve observar.** que a lista é nominal: uma linha por pessoa

**Informação que importa.** Um acesso nasce e é desativado nesta aba.

**Texto na tela.** “Configurações › Usuários” — posicionado por `espaco-vazio` em (1648, 930), sem cobrir a interface

**Reservado para a voz.** Todo acesso ao Salutis nasce aqui, na aba Usuários das Configurações. Repare que a lista é nominal: uma linha por pessoa, com nome e e-mail. Isso não é detalhe de layout — é a base de tudo o que vem depois. Se duas pessoas dividem um login, o sistema registra as ações de ambas sob o mesmo nome, e não há como saber quem fez o quê.

### Cena 2 — Modal "Novo Usuário" (00:34.2 → 00:59.8)

**O que aparece.** Seis campos com asterisco (Nome, CPF, Celular, Cargo, E-mail e Senha) e, abaixo, Perfil de Acesso sem asterisco, já preenchido com "Visualização".

**O que acontece.** Abrir o modal e percorrer os campos.

**O que o aluno deve observar.** os seis asteriscos e a ausência de asterisco no Perfil de Acesso

**Informação que importa.** Seis campos obrigatórios; o perfil não é obrigatório e vem preenchido.

**Texto na tela.** “Seis campos obrigatórios” — posicionado por `espaco-vazio` em (1541, 1010), sem cobrir a interface

**Reservado para a voz.** Conte comigo: Nome, CPF, Celular, Cargo, E-mail e Senha. Seis campos com asterisco. E agora repare no de baixo, Perfil de Acesso: ele não tem asterisco, e já vem preenchido com Visualização. Ou seja, o campo que decide o que essa pessoa vai poder fazer no sistema inteiro é justamente o único que o sistema não cobra de você.

### Cena 3 — Modal "Novo Usuário" — identificação (00:59.8 → 01:25.9)

**O que aparece.** Os seis campos preenchidos, com o cargo descrevendo a função real.

**O que acontece.** Preencher nome, CPF, celular, cargo, e-mail e senha.

**O que o aluno deve observar.** o Cargo escrito por extenso, não abreviado

**Informação que importa.** O Cargo é texto livre e aparece em relatórios — escreva por extenso.

**Texto na tela.** “Cargo por extenso” — posicionado por `espaco-vazio` em (1562, 1010), sem cobrir a interface

**Reservado para a voz.** Preencho os seis. Duas observações práticas. O CPF é o que identifica a pessoa de forma única: dois cadastros com o mesmo CPF são a mesma pessoa duplicada. E o Cargo é texto livre, aparece em relatório e em documento — escreva por extenso, Coordenadora de Enfermagem, e não uma sigla que só a sua equipe entende hoje.

### Cena 4 — Modal "Novo Usuário" — Perfil de Acesso (01:25.9 → 02:00.4)

**O que aparece.** A lista de perfis disponíveis, começando em Visualização.

**O que acontece.** Abrir a lista de perfis e escolher o da função.

**O que o aluno deve observar.** que a escolha do perfil muda o menu inteiro que a pessoa verá

**Informação que importa.** Escolha o perfil pela função real, nunca "por precaução".

**Texto na tela.** “O perfil da função — nunca o maior” — posicionado por `espaco-vazio` em (1505, 1010), sem cobrir a interface

**Reservado para a voz.** Este é o campo que importa. A regra é simples de dizer e difícil de seguir: escolha o perfil da função que a pessoa exerce, nunca o maior perfil por precaução. Dar administrador para quem só precisa lançar plantão não facilita a vida de ninguém — abre a porta para uma alteração de configuração feita sem intenção, num dia corrido, por alguém que nem sabia que podia fazer aquilo. Se depois faltar acesso, o ajuste leva trinta segundos nesta mesma tela.

### Cena 5 — Modal "Novo Usuário" — confirmação (02:00.4 → 02:10.3)

**O que aparece.** O botão Criar Usuário e o fechamento do modal.

**O que acontece.** Clicar em Criar Usuário.

**O que o aluno deve observar.** a confirmação do sistema

**Informação que importa.** O sistema confirma e volta para a lista.

**Texto na tela.** “Criar Usuário” — posicionado por `espaco-vazio` em (1585, 1010), sem cobrir a interface

**Reservado para a voz.** Com tudo preenchido e o perfil escolhido, é só criar.

### Cena 6 — Configurações → Usuários — lista atualizada (02:10.3 → 02:35.5)

**O que aparece.** A nova linha na lista de usuários.

**O que acontece.** Localizar o novo usuário na lista.

**O que o aluno deve observar.** a linha nova, com o perfil escolhido

**Informação que importa.** Criou, apareceu na lista — o acesso existe.

**Texto na tela.** “Confira e comunique” — posicionado por `espaco-vazio` em (1541, 1010), sem cobrir a interface

**Reservado para a voz.** E confira: a pessoa aparece na lista, com o perfil que você escolheu. Falta um passo que não está nesta tela e é o mais esquecido: comunicar a senha por um canal seguro e pedir que ela seja trocada. Este produto não tem recuperação de senha pelo próprio usuário — quem esquece depende de você, nesta mesma tela.
