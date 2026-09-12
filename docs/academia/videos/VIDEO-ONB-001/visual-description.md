# Descrição visual — VIDEO-ONB-001

| Campo | Valor |
|---|---|
| Vídeo | `VIDEO-ONB-001` |
| Título | Primeiro acesso: entrar, sair e o reflexo da sessão |
| Objetivo | Entrar com a própria credencial, reconhecer o que a tela de login oferece — e o que ela não oferece — e adquirir o reflexo de recarregar antes de lançar dado. |
| Público | Todos os oito perfis (trilha obrigatória) |
| Curso | `TRAIN-ONB-01` |
| Aulas | `aula.onb.boas_vindas`, `aula.onb.login` |
| Pré-requisitos | — |
| Rotas | `/login` · `/dashboard` |

Este documento descreve o vídeo cena a cena para quem for gravar a narração
humana e para quem precisar do conteúdo sem depender do áudio (§28, §43).

### Cena 1 — /login — a porta de entrada (00:05.4 → 00:37.8)

**O que aparece.** Dois campos — E-mail e Senha —, um botão para mostrar a senha e o botão Entrar, desabilitado enquanto os campos estiverem vazios.

**O que acontece.** Ler a tela de login antes de digitar.

**O que o aluno deve observar.** que não existe link de "Esqueci minha senha"

**Informação que importa.** Não há recuperação de senha pelo próprio usuário.

**Texto na tela.** “Não existe “Esqueci minha senha”” — posicionado por `espaco-vazio` em (1562, 1010), sem cobrir a interface

**Reservado para a voz.** Esta é a porta de entrada do Salutis. Dois campos, e-mail e senha, e o botão Entrar — que só acende quando os dois estiverem preenchidos. E agora o mais importante desta tela, que é justamente o que não está nela: não existe link de esqueci minha senha. Se você perder a sua, quem devolve o acesso é o administrador, nesta mesma empresa. Guarde isso agora, porque é a informação que ninguém procura antes de precisar.

### Cena 2 — /login — autenticação (00:37.8 → 01:08.6)

**O que aparece.** Os campos sendo preenchidos e o botão Entrar habilitando.

**O que acontece.** Preencher e-mail e senha e entrar.

**O que o aluno deve observar.** o botão habilitando quando o segundo campo é preenchido

**Informação que importa.** A credencial é nominal: um login por pessoa.

**Texto na tela.** “Sua credencial é sua” — posicionado por `espaco-vazio` em (1613, 1010), sem cobrir a interface

**Reservado para a voz.** Preencho o e-mail e a senha, e repare que o botão Entrar acende assim que o segundo campo recebe conteúdo. Uma regra que vale para o sistema inteiro: esta credencial é sua e de mais ninguém. Tudo o que for feito com ela fica registrado no seu nome, e emprestar o login para um colega resolver uma urgência é a única coisa que o sistema não consegue distinguir de você mesma trabalhando.

### Cena 3 — /dashboard — o primeiro quadro depois de entrar (01:08.6 → 01:37.0)

**O que aparece.** O sistema montado, com o nome e o perfil da pessoa no canto superior direito.

**O que acontece.** Observar o sistema montado: menu, cabeçalho e área de trabalho.

**O que o aluno deve observar.** o nome e o perfil no canto superior direito

**Informação que importa.** O canto superior direito confirma quem você é e com que perfil.

**Texto na tela.** “Confirme quem você é” — posicionado por `espaco-vazio` em (1574, 930), sem cobrir a interface

**Reservado para a voz.** E aqui está o sistema. O primeiro hábito que vale a pena criar: olhar o canto superior direito. Ali está o seu nome e o seu perfil de acesso. É esse perfil que decide o que aparece no menu à esquerda — e é por isso que a sua tela pode ser diferente da tela do colega ao lado sem que nenhuma das duas esteja errada.

### Cena 4 — /dashboard — o reflexo da sessão (01:37.0 → 02:13.8)

**O que aparece.** A tela normal — a cena é sobre o que fazer quando ela vier diferente.

**O que acontece.** Explicar o comportamento da sessão expirada.

**O que o aluno deve observar.** nada muda em quadro: esta cena é uma instrução

**Informação que importa.** Tela vazia sem motivo? Recarregue antes de lançar qualquer coisa.

**Texto na tela.** “Tela vazia? Recarregue antes de lançar” — posicionado por `espaco-vazio` em (1494, 210), sem cobrir a interface

**Reservado para a voz.** Um último ponto, e é o que mais evita retrabalho. A sua sessão tem prazo. Se ela vencer enquanto você está trabalhando, o sistema não avisa na hora: as telas simplesmente começam a vir vazias, sem erro nenhum. O reflexo certo é este — tela vazia sem motivo, recarregue a página antes de lançar qualquer coisa. Se a sessão tiver caído, o Salutis devolve você para o login. Se não tiver, os dados aparecem. Nos dois casos você evita registrar informação numa sessão que já não existe.
