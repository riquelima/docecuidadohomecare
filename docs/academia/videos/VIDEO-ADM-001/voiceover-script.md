# Roteiro de voz — VIDEO-ADM-001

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

A voz carrega o **porquê**; a tela já mostra o **como** (§44). Não leia o que
está escrito na tela: complemente. As marcações de tempo vêm da captura real e
podem ser usadas diretamente na sessão de locução.

**Duração do vídeo:** 155.533s.

### Cena 1 — Configurações → Usuários

- **Entra em:** 00:05.4
- **Sai em:** 00:34.2
- **Janela disponível:** 28.8s

**Texto a narrar**

> Todo acesso ao Salutis nasce aqui, na aba Usuários das Configurações. Repare que a lista é nominal: uma linha por pessoa, com nome e e-mail. Isso não é detalhe de layout — é a base de tudo o que vem depois. Se duas pessoas dividem um login, o sistema registra as ações de ambas sob o mesmo nome, e não há como saber quem fez o quê.

**Por que isto importa** (contexto para a locução, não precisa ser lido literalmente)

> A credencial nominal é o que torna a auditoria possível. Login compartilhado é o único vetor de fraude que este produto não consegue distinguir de uso legítimo.

**Erro comum a mencionar**

> Criar um usuário "recepção" ou "coordenação" para a equipe inteira usar.

**Marcação sugerida**

- `00:05.4` → `00:11.9`: Todo acesso ao Salutis nasce aqui, na aba Usuários das Configurações. Repare que a
- `00:11.9` → `00:18.4`: lista é nominal: uma linha por pessoa, com nome e e-mail. Isso não é detalhe de
- `00:18.4` → `00:24.9`: layout — é a base de tudo o que vem depois. Se duas pessoas dividem um login,
- `00:24.9` → `00:31.4`: o sistema registra as ações de ambas sob o mesmo nome, e não há como saber quem fez o
- `00:31.4` → `00:33.0`: quê.

**Pausa.** Ao fim desta cena, deixar 1 a 2 segundos de silêncio antes da próxima fala — a imagem precisa terminar o movimento.

### Cena 2 — Modal "Novo Usuário"

- **Entra em:** 00:34.2
- **Sai em:** 00:59.8
- **Janela disponível:** 25.6s

**Texto a narrar**

> Conte comigo: Nome, CPF, Celular, Cargo, E-mail e Senha. Seis campos com asterisco. E agora repare no de baixo, Perfil de Acesso: ele não tem asterisco, e já vem preenchido com Visualização. Ou seja, o campo que decide o que essa pessoa vai poder fazer no sistema inteiro é justamente o único que o sistema não cobra de você.

**Por que isto importa** (contexto para a locução, não precisa ser lido literalmente)

> O produto tem um default seguro — Visualização é o menor privilégio possível. Mas default seguro só protege quem não mexe; quem mexe sem pensar escolhe o perfil mais alto para "não dar problema depois".

**Marcação sugerida**

- `00:34.2` → `00:40.7`: Conte comigo: Nome, CPF, Celular, Cargo, E-mail e Senha. Seis campos com asterisco.
- `00:40.7` → `00:46.8`: E agora repare no de baixo, Perfil de Acesso: ele não tem asterisco, e já vem
- `00:46.8` → `00:53.1`: preenchido com Visualização. Ou seja, o campo que decide o que essa pessoa vai
- `00:53.1` → `00:59.1`: poder fazer no sistema inteiro é justamente o único que o sistema não cobra
- `00:59.1` → `00:59.8`: de você.

**Pausa.** Ao fim desta cena, deixar 1 a 2 segundos de silêncio antes da próxima fala — a imagem precisa terminar o movimento.

### Cena 3 — Modal "Novo Usuário" — identificação

- **Entra em:** 00:59.8
- **Sai em:** 01:25.9
- **Janela disponível:** 26.1s

**Texto a narrar**

> Preencho os seis. Duas observações práticas. O CPF é o que identifica a pessoa de forma única: dois cadastros com o mesmo CPF são a mesma pessoa duplicada. E o Cargo é texto livre, aparece em relatório e em documento — escreva por extenso, Coordenadora de Enfermagem, e não uma sigla que só a sua equipe entende hoje.

**Erro comum a mencionar**

> Abreviar o cargo e descobrir meses depois que ninguém sabe o que a sigla significava.

**Marcação sugerida**

- `00:59.8` → `01:05.7`: Preencho os seis. Duas observações práticas. O CPF é o que identifica a
- `01:05.7` → `01:12.2`: pessoa de forma única: dois cadastros com o mesmo CPF são a mesma pessoa duplicada.
- `01:12.2` → `01:18.4`: E o Cargo é texto livre, aparece em relatório e em documento — escreva por
- `01:18.4` → `01:24.9`: extenso, Coordenadora de Enfermagem, e não uma sigla que só a sua equipe entende
- `01:24.9` → `01:25.9`: hoje.

**Pausa.** Ao fim desta cena, deixar 1 a 2 segundos de silêncio antes da próxima fala — a imagem precisa terminar o movimento.

### Cena 4 — Modal "Novo Usuário" — Perfil de Acesso

- **Entra em:** 01:25.9
- **Sai em:** 02:00.4
- **Janela disponível:** 34.4s

**Texto a narrar**

> Este é o campo que importa. A regra é simples de dizer e difícil de seguir: escolha o perfil da função que a pessoa exerce, nunca o maior perfil por precaução. Dar administrador para quem só precisa lançar plantão não facilita a vida de ninguém — abre a porta para uma alteração de configuração feita sem intenção, num dia corrido, por alguém que nem sabia que podia fazer aquilo. Se depois faltar acesso, o ajuste leva trinta segundos nesta mesma tela.

**Por que isto importa** (contexto para a locução, não precisa ser lido literalmente)

> Menor privilégio não é desconfiança da pessoa: é reduzir a superfície onde um erro honesto vira um problema caro.

**Erro comum a mencionar**

> Dar perfil de administrador "para não travar" e nunca mais revisar.

**Marcação sugerida**

- `01:25.9` → `01:31.7`: Este é o campo que importa. A regra é simples de dizer e difícil de seguir:
- `01:31.7` → `01:37.2`: escolha o perfil da função que a pessoa exerce, nunca o maior perfil por
- `01:37.2` → `01:43.7`: precaução. Dar administrador para quem só precisa lançar plantão não facilita a vida
- `01:43.7` → `01:49.1`: de ninguém — abre a porta para uma alteração de configuração feita sem
- `01:49.1` → `01:55.1`: intenção, num dia corrido, por alguém que nem sabia que podia fazer aquilo. Se
- `01:55.1` → `02:00.4`: depois faltar acesso, o ajuste leva trinta segundos nesta mesma tela.

**Pausa.** Ao fim desta cena, deixar 2 segundos de silêncio antes da próxima fala — a imagem precisa terminar o movimento.

### Cena 5 — Modal "Novo Usuário" — confirmação

- **Entra em:** 02:00.4
- **Sai em:** 02:10.3
- **Janela disponível:** 9.9s

**Texto a narrar**

> Com tudo preenchido e o perfil escolhido, é só criar.

**Marcação sugerida**

- `02:00.4` → `02:06.9`: Com tudo preenchido e o perfil escolhido, é só criar.

**Pausa.** Ao fim desta cena, deixar 1 a 2 segundos de silêncio antes da próxima fala — a imagem precisa terminar o movimento.

### Cena 6 — Configurações → Usuários — lista atualizada

- **Entra em:** 02:10.3
- **Sai em:** 02:35.5
- **Janela disponível:** 25.2s

**Texto a narrar**

> E confira: a pessoa aparece na lista, com o perfil que você escolheu. Falta um passo que não está nesta tela e é o mais esquecido: comunicar a senha por um canal seguro e pedir que ela seja trocada. Este produto não tem recuperação de senha pelo próprio usuário — quem esquece depende de você, nesta mesma tela.

**Por que isto importa** (contexto para a locução, não precisa ser lido literalmente)

> Sem "Esqueci minha senha", o administrador é o único caminho de volta. Quem não avisa isso na entrega recebe o chamado depois.

**Marcação sugerida**

- `02:10.3` → `02:16.8`: E confira: a pessoa aparece na lista, com o perfil que você escolheu. Falta um passo
- `02:16.8` → `02:23.0`: que não está nesta tela e é o mais esquecido: comunicar a senha por um canal
- `02:23.0` → `02:29.5`: seguro e pedir que ela seja trocada. Este produto não tem recuperação de senha pelo
- `02:29.5` → `02:34.9`: próprio usuário — quem esquece depende de você, nesta mesma tela.

**Pausa.** Ao fim desta cena, deixar 2 segundos de silêncio antes da próxima fala — a imagem precisa terminar o movimento.

---

## Encerramento

> Você concluiu a criação de acessos. A próxima aula trata do desligamento.
