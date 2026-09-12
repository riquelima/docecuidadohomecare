# Storyboard — VIDEO-ADM-001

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

Os tempos abaixo **não são estimativa**: saem da contagem de quadros da captura
(quadro ÷ 30 fps). Duração final: **155.533s**.

| Cena | Tempo | Tela | Ação | Objetivo | Texto visual | Narração futura |
|---|---|---|---|---|---|---|
| 1 | 00:05.4–00:34.2 | Configurações → Usuários | Abrir Configurações pelo menu e entrar na aba Usuários. | Fixar o caminho e mostrar a lista antes de alterá-la. | 1 — Configurações › Usuários | Todo acesso ao Salutis nasce aqui, na aba Usuários das Configurações. Repare que a lista é nominal: uma linha por pessoa, com nome e e-mail. Isso não é detalhe de layout — é a base de tudo o que vem depois. Se duas pessoas dividem um login, o sistema registra as ações de ambas sob o mesmo nome, e não há como saber quem fez o quê. |
| 2 | 00:34.2–00:59.8 | Modal "Novo Usuário" | Abrir o modal e percorrer os campos. | Mostrar quantos campos o sistema exige — e qual ele não exige. | 2 — Seis obrigatórios | Conte comigo: Nome, CPF, Celular, Cargo, E-mail e Senha. Seis campos com asterisco. E agora repare no de baixo, Perfil de Acesso: ele não tem asterisco, e já vem preenchido com Visualização. Ou seja, o campo que decide o que essa pessoa vai poder fazer no sistema inteiro é justamente o único que o sistema não cobra de você. |
| 3 | 00:59.8–01:25.9 | Modal "Novo Usuário" — identificação | Preencher nome, CPF, celular, cargo, e-mail e senha. | Executar o preenchimento com dados coerentes. | 3 — Cargo por extenso | Preencho os seis. Duas observações práticas. O CPF é o que identifica a pessoa de forma única: dois cadastros com o mesmo CPF são a mesma pessoa duplicada. E o Cargo é texto livre, aparece em relatório e em documento — escreva por extenso, Coordenadora de Enfermagem, e não uma sigla que só a sua equipe entende hoje. |
| 4 | 01:25.9–02:00.4 | Modal "Novo Usuário" — Perfil de Acesso | Abrir a lista de perfis e escolher o da função. | Ensinar a regra do menor privilégio na prática. | 4 — O perfil da função, não o maior | Este é o campo que importa. A regra é simples de dizer e difícil de seguir: escolha o perfil da função que a pessoa exerce, nunca o maior perfil por precaução. Dar administrador para quem só precisa lançar plantão não facilita a vida de ninguém — abre a porta para uma alteração de configuração feita sem intenção, num dia corrido, por alguém que nem sabia que podia fazer aquilo. Se depois faltar acesso, o ajuste leva trinta segundos nesta mesma tela. |
| 5 | 02:00.4–02:10.3 | Modal "Novo Usuário" — confirmação | Clicar em Criar Usuário. | Executar a criação. | 5 — Criar Usuário | Com tudo preenchido e o perfil escolhido, é só criar. |
| 6 | 02:10.3–02:35.5 | Configurações → Usuários — lista atualizada | Localizar o novo usuário na lista. | Fechar o ciclo e apontar o próximo passo do processo. | 6 — Confira e comunique | E confira: a pessoa aparece na lista, com o perfil que você escolheu. Falta um passo que não está nesta tela e é o mais esquecido: comunicar a senha por um canal seguro e pedir que ela seja trocada. Este produto não tem recuperação de senha pelo próprio usuário — quem esquece depende de você, nesta mesma tela. |
