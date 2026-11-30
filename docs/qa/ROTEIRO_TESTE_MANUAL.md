# Roteiro de teste manual — Salutis Care OS

**Sistema:** Salutis Care OS
**Produção:** https://www.salutiscareos.com.br
**Ambiente local:** http://127.0.0.1:3003
**Data da execução base:** 29 de novembro de 2026
**Escopo:** login e CAPTCHA, sessão, as rotas do sistema, leitura de dados,
formulários, responsivo e integridade de configuração.

---

## Como usar este roteiro

Percorra os blocos na ordem. Cada passo traz **o que fazer**, **o que você deve
ver** e **o que significa quando não acontece**.

Marque cada passo como `OK` ou `FALHOU`. Um passo que falhou vira um bug: anote
o número do passo, o que você viu e o que esperava, na seção
[Reportar um bug](#10-reportar-um-bug).

**Antes de começar**

- Use um navegador de verdade (Chrome, Edge ou Safari), janela normal, não
  anônima. Desligue as extensões: adblocker e extensão de privacidade quebram
  o widget do Cloudflare.
- Cookies e cache limpos: `Cmd+Shift+R` (macOS) ou `Ctrl+Shift+R` (Windows).
- Credenciais: `admin@docecuidado.com.br`. A senha fica com você.

**O que já foi verificado por automação em 29/11/2026**

As 23 rotas abriram com o título correto e **zero erros de console**. O widget
real resolveu token em produção e a Edge Function respondeu `{"valid": true}`.
O roteiro abaixo existe para o que automação não enxerga: conteúdo, coerência
dos dados, ergonomia e o que só um humano nota.

---

## 1. Login e CAPTCHA

### 1.1 A tela de login carrega com o desafio real

**Faça:** abra https://www.salutiscareos.com.br/login

**Você deve ver:** o logo, os campos E-mail e Senha, o widget do Cloudflare
Turnstile e o botão **Entrar**. **Não** deve aparecer a faixa amarela
"CAPTCHA desabilitado — modo desenvolvimento".

![Tela de login com o CAPTCHA resolvido](evidencias/roteiro-teste-manual/01-login-captcha-resolvido.png)

**Se falhar:** com a faixa "CAPTCHA desabilitado" o deploy saiu com
`CAPTCHA_PROVIDER=dummy`. Com o widget em erro vermelho ("Não foi possível
conectar ao site") o domínio não está autorizado no widget do Cloudflare.

### 1.2 O widget resolve sozinho

**Faça:** com a página aberta, espere de 5 a 15 segundos sem tocar em nada.

**Você deve ver:** a caixa do Turnstile virar um selo verde de "verificado".

**Se falhar:** às vezes o widget exige o clique manual em "Confirme que é
humano". Isso é normal e não é bug. Se **nunca** resolver, o hostname não está
na lista de autorizados do widget.

### 1.3 O botão só habilita com o desafio resolvido

**Faça:** abra uma janela anônima nova, entre em /login **sem** preencher nada.

**Você deve ver:** o botão **Entrar** desabilitado (cinza).

**Se falhar:** o botão habilita sem desafio, o gate de segurança não está
sendo aplicado.

### 1.4 Senha errada dá erro, e não derruba a página

**Faça:** preencha com o e-mail correto e uma senha errada (`xpto-123`).

**Você deve ver:** mensagem de erro no formulário. O widget continua resolvido,
o botão volta a habilitar depois do erro, e a URL continua em /login.

**Se falhar:** se a página recarregar, ficar branca, ou travar o navegador, o
erro não está sendo tratado no `catch` do login.

### 1.5 E-mail inexistente não revela que a conta existe

**Faça:** preencha com `naoexiste@docecuidado.com.br` e qualquer senha.

**Você deve ver:** a **mesma** mensagem do passo 1.4. A resposta não pode
dizer "usuário não encontrado" nem "senha incorreta" de forma diferente.

**Se falhar:** vazamento de enumeração de contas.

### 1.6 Login válido entra no sistema

**Faça:** preencha com as credenciais reais.

**Você deve ver:** redirecionar para `/dashboard`, com o painel executivo
carregado. O botão **Entrar** não fica girando.

![Dashboard executivo](evidencias/roteiro-teste-manual/02-dashboard.png)

**Se falhar:** conferir se a Edge Function `captcha-validate` no Supabase
responde `{"valid": true}` (e não `{"valid": false}`).

### 1.7 A sessão sobrevive ao recarregamento

**Faça:** na tela do dashboard, pressione `F5`.

**Você deve ver:** o dashboard de novo, **sem** voltar ao login.

---

## 2. Sessão e proteção de rota

### 2.1 Rota protegida sem sessão redireciona

**Faça:** abra uma janela anônima nova e acesse direto
`https://www.salutiscareos.com.br/pacientes`.

**Você deve ver:** a tela de login. Não um dashboard vazio, não uma tela em
branco.

### 2.2 Rota inexistente não derruba a aplicação

**Faça:** acesse `https://www.salutiscareos.com.br/rota-que-nao-existe-123`.

**Você deve ver:** a página de "não encontrado" do próprio app, com o menu
lateral ainda navegável.

### 2.3 Sair do sistema encerra a sessão

**Faça:** no menu do usuário (canto superior direito), saia da conta.

**Você deve ver:** voltar para /login e o campo E-mail limpo.

### 2.4 Voltar no histórico depois de sair não abre o painel

**Faça:** ainda deslogado, pressione o botão "voltar" do navegador.

**Você deve ver:** a tela de login de novo, **não** o dashboard.

**Se falhar:** a sessão não foi invalidada no logout — qualquer pessoa no mesmo
navegador entra sem credencial.

---

## 3. Navegação — as rotas do sistema

Percorra a lista. Para cada uma: a página abre, o título no navegador bate com a
coluna, o conteúdo principal não fica em branco e o menu lateral continua
funcionando.

| # | Rota | Deve aparecer |
|---|---|---|
| 1 | `/dashboard` | Dashboard Executivo |
| 2 | `/pacientes` | Pacientes |
| 3 | `/cuidadoras` | Profissionais |
| 4 | `/plano-assistencial` | PAD |
| 5 | `/eventos-assistenciais` | Reabilitação |
| 6 | `/escala` | Escala |
| 7 | `/leads` | Leads |
| 8 | `/propostas` | Propostas |
| 9 | `/contratos` | Contratos |
| 10 | `/recebimentos` | Recebimentos |
| 11 | `/pagamentos` | Pagamentos |
| 12 | `/adiantamentos` | Adiantamentos |
| 13 | `/despesas` | Despesas |
| 14 | `/fluxo-caixa` | Fluxo de Caixa |
| 15 | `/competencias` | Competências |
| 16 | `/conferencia-competencia` | Conferência |
| 17 | `/financeiro-config` | Configuração (financeiro) |
| 18 | `/documentos-central` | Painel — Documentos |
| 19 | `/documentos-central/todos` | Documentos gerados |
| 20 | `/documentos-central/anexos` | Anexos |
| 21 | `/document-studio` | Modelos |
| 22 | `/biblioteca-componentes` | Biblioteca de Componentes |
| 23 | `/academia` | Academia |
| 24 | `/academia/certificados` | Certificados |
| 25 | `/academia/admin` | Gestão da Academia |
| 26 | `/historico` | Histórico e Turnover |
| 27 | `/alertas` | Alertas e Notificações |
| 28 | `/relatorios` | Relatórios |
| 29 | `/configuracoes` | Configurações |
| 30 | `/saude-sistema` | Saúde do Sistema |
| 31 | `/pendencias` | Pendências Operacionais |

**Como medir "não ficou em branco":** a área principal precisa ter texto,
tabela ou cartão. Uma lista sem registro é aceitável (base vazia); uma área
totalmente vazia, sem título nem botão, não é.

---

## 4. Módulos — o que exercitar em cada um

### 4.1 Assistência

| Tela | Imagem |
|---|---|
| Pacientes | ![](evidencias/roteiro-teste-manual/03-pacientes.png) |
| Profissionais | ![](evidencias/roteiro-teste-manual/04-profissionais.png) |
| PAD | ![](evidencias/roteiro-teste-manual/05-plano-assistencial.png) |
| Escala | ![](evidencias/roteiro-teste-manual/06-escala.png) |

1. **Busca:** digite o nome de um paciente que exista e confirme que a lista
   filtra enquanto você digita, e que limpar o campo devolve a lista inteira.
2. **Filtro:** abra o painel de filtros, selecione um critério e confirme que
   o resultado muda e que o botão de limpar filtro aparece.
3. **Ordenação:** clique num cabeçalho de coluna. A ordem da lista tem de
   inverter e um indicador visual precisa mostrar qual coluna está ordenada.
4. **Detalhe:** clique numa linha. O painel lateral (ou a página de detalhe)
   abre com os dados do registro, e o botão de fechar volta para a lista.
5. **Paginação:** se houver mais de um lote de resultados, a paginação aparece
   e o contador diz quantos registros existem no total.
6. **Exportar:** se a tela tiver botão de exportar, clique e confirme que o
   arquivo baixa e abre sem erro no formato anunciado.

### 4.2 Comercial

| Tela | Imagem |
|---|---|
| Leads | ![](evidencias/roteiro-teste-manual/07-leads.png) |
| Propostas | ![](evidencias/roteiro-teste-manual/08-propostas.png) |
| Contratos | ![](evidencias/roteiro-teste-manual/09-contratos.png) |

1. **Pipeline de lead:** mova um lead de estágio (arrastar ou pelo menu de
   ações). A mudança persiste ao recarregar a página.
2. **Status de proposta:** abra uma proposta e confirme que o valor total, os
   itens e o status batem com o que a lista mostra.
3. **Contrato:** abra um contrato vigente e confirme que o paciente, o plano e
   a data de vigência correspondem aos outros módulos.

### 4.3 Financeiro

| Tela | Imagem |
|---|---|
| Recebimentos | ![](evidencias/roteiro-teste-manual/10-recebimentos.png) |
| Pagamentos | ![](evidencias/roteiro-teste-manual/11-pagamentos.png) |
| Despesas | ![](evidencias/roteiro-teste-manual/12-despesas.png) |
| Fluxo de Caixa | ![](evidencias/roteiro-teste-manual/13-fluxo-caixa.png) |
| Competências | ![](evidencias/roteiro-teste-manual/14-competencias.png) |

1. **Coerência de valores:** some os recebimentos do mês e compare com o total
   do Fluxo de Caixa. A diferença tem de ser zero ou estar explicada.
2. **Máscara de dinheiro:** todo valor aparece como moeda brasileira
   (`R$ 1.234,56`), nunca `1234.56` nem `$1,234.56`.
3. **Duas casas decimais:** nenhum valor monetário aparece com três casas ou
   mais.
4. **Competência:** o mês de referência é exibido em português ("janeiro de
   2026", "jan/26"), e trocar o mês troca os dados da tabela.
5. **Valores negativos** aparecem com sinal e cor distintos, e não somem.

### 4.4 Documentos

| Tela | Imagem |
|---|---|
| Central | ![](evidencias/roteiro-teste-manual/15-documentos.png) |
| Estúdio | ![](evidencias/roteiro-teste-manual/16-document-studio.png) |

1. **Gerar documento:** crie um documento de teste com um paciente real e um
   modelo da biblioteca. Confirme que o arquivo sai com o nome do paciente e
   que o conteúdo tem os campos preenchidos (sem `{{campo}}` sobrando).
2. **Anexar:** envie um arquivo e confirme que ele aparece na lista de
   anexos do paciente certo.
3. **Componente vazio:** abra um modelo e confira que nenhum bloco ficou em
   branco sem querer.

### 4.5 Gerencial

| Tela | Imagem |
|---|---|
| Academia | ![](evidencias/roteiro-teste-manual/17-academia.png) |
| Relatórios | ![](evidencias/roteiro-teste-manual/18-relatorios.png) |

1. **Relatório:** gere um relatório e confira se os números batem com a tela de
   origem.
2. **Academia:** inscreva uma pessoa em um curso e confirme que ela aparece
   na lista e na escala.

### 4.6 Administração

| Tela | Imagem |
|---|---|
| Configurações | ![](evidencias/roteiro-teste-manual/19-configuracoes.png) |
| Saúde do Sistema | ![](evidencias/roteiro-teste-manual/20-saude-sistema.png) |

1. **Configurações:** mude um ajuste visual (densidade, por exemplo) e
   confirme que persiste após recarregar.
2. **Saúde do Sistema:** nenhum serviço pode aparecer como "fora do ar" ou
   "degradado" que não seja justificável.

---

## 5. Formulários e escrita de dados

Faça esta parte com cuidado: ela grava dados de verdade.

1. **Criar:** abra um formulário de criação em Pacientes, Profissionais ou
   Contratos. Preencha e salve. O registro novo tem que aparecer na lista.
2. **Campo obrigatório:** apague um campo obrigatório e tente salvar. O
   formulário precisa recusar e apontar o campo.
3. **Formato inválido:** em um campo de e-mail, digite `abc` e salve. O
   formulário tem de recusar.
4. **Editar:** edite o registro criado no passo 1 e confirme que a mudança
   aparece na lista.
5. **Excluir:** exclua o registro de teste e confirme que ele some da lista.
6. **Duplo clique:** clique duas vezes em "Salvar" rápido. Não pode criar dois
   registros.

> Registros criados nesta seção devem ser removidos ao final. Não use dados de
> paciente reais em campos de teste.

---

## 6. Celular

Redimensione a janela para 390 × 844 (ou use o modo dispositivo do navegador).

1. **Login no celular** ![](evidencias/roteiro-teste-manual/21-login-mobile.png)
   — o formulário ocupa a tela, o widget cabe inteiro e o botão Entrar fica ao
   alcance do polegar.
2. **Dashboard no celular** ![](evidencias/roteiro-teste-manual/22-dashboard-mobile.png)
   — os cartões empilham em uma coluna, sem rolagem horizontal.
3. **Menu:** o menu lateral vira gaveta. Ela abre, fecha e o item tocado
   navega.
4. **Tabelas:** a tabela vira lista ou ganha rolagem horizontal própria —
   **a página inteira não pode rolar de lado**. Arraste a tela da direita para
   a esquerda: nada deve se mover.
5. **Toque:** todos os botões que o roteiro usa devem ter área tocável de pelo
   menos 44 px.

---

## 7. Integridade de configuração

Verificações rápidas, no terminal, contra produção:

```bash
# os cabecalhos de seguranca estao no ar
curl -sI https://www.salutiscareos.com.br/login | grep -iE "strict-transport|content-security-policy|x-frame"

# o bundle nao carrega nenhuma secret key do Turnstile
curl -s https://www.salutiscareos.com.br/login | grep -o '/assets/index-[A-Za-z0-9_-]*\.js' | head -1
```

O bundle publicado tem de conter a **site key** (24 caracteres) e **nenhuma**
secret key (37 caracteres). Se aparecer um valor `0x4AAAAA...` de 37 caracteres,
é vazamento: rotacione a secret no Cloudflare imediatamente.

---

## 8. O que a automação cobriu em 29/11/2026

| Verificação | Resultado |
|---|---|
| Suíte E2E automatizada | 68/68 passando |
| 31 rotas abrem com o título correto | 31/31 |
| Erros de console por rota | 0 |
| Widget Turnstile resolve token em produção | sim (794 caracteres) |
| `POST /functions/v1/captcha-validate` com token válido | `{"valid": true}` |
| Site key no bundle publicado | `0x4AAAAAAGYylqRpK5jqPCSx` |
| Secret key no bundle publicado | ausente |

O relatório bruto da captura de telas está em
[`evidencias/roteiro-teste-manual/relatorio-console.json`](evidencias/roteiro-teste-manual/relatorio-console.json).

### A suíte automatizada que acompanha este roteiro

```bash
E2E_EMAIL=admin@docecuidado.com.br E2E_SENHA=<senha> npm run test:e2e
```

O runner sobe o próprio front numa porta separada (3011) com
`CAPTCHA_PROVIDER=dummy`, roda a suíte e derruba o servidor. Não é preciso
mudar nada no `.env` nem ter o ambiente aberto.

Por que `dummy`: o Cloudflare Turnstile recusa navegador automatizado. O
caminho com CAPTCHA real está no roteiro acima, rodado à mão.

| Arquivo | Cobre |
|---|---|
| `tests-e2e/autenticacao.test.mjs` | login, senha errada, e-mail inexistente, sessão, rota protegida, rota inexistente, logout |
| `tests-e2e/navegacao.test.mjs` | as 31 rotas: título, conteúdo e erros de console |
| `tests-e2e/modulos.test.mjs` | listas, títulos, busca e filtro de cada módulo |
| `tests-e2e/responsivo.test.mjs` | 390 × 844 sem rolagem horizontal |
| `tests-e2e/integridade.test.mjs` | headers de segurança, robots.txt, captcha falha fechado, secret fora do bundle |

---

## 9. Cobertura que este roteiro NÃO alcança

- Integração real com e-mail (recuperação de senha e avisos de escala).
- Fechamento financeiro do mês e geração de relatório com número oficial.
- Impressão e PDF de contrato com timbre e assinatura digital.
- Permissões por perfil: repita os blocos 4 e 5 com uma conta de coordenação e
  uma de enfermagem e confira que os menus restritos somem.
- Comportamento com muitos registros (a lista com mais de mil linhas).

---

## 10. Reportar um bug

Para cada falha:

1. **Passo** — número e título (ex.: "4.2 — Filtro de pacientes").
2. **O que você fez** — passos exatos, inclusive o dado que digitou.
3. **O que esperava** — o resultado correto.
4. **O que aconteceu** — o que apareceu de fato, com o texto exato da mensagem
   de erro.
5. **Evidência** — print da tela, com o endereço visível na barra.
6. **Ambiente** — navegador e versão, Windows ou macOS, tela do celular se for
   o caso.

Bug de segurança (vazamento de dado, erro de permissão, sessão que não expira)
vai direto para a lista de prioridade máxima: não abre ticket público, avisa
direto.

---

## 11. Referência rápida dos endereços

| O quê | Onde |
|---|---|
| Produção | https://www.salutiscareos.com.br |
| Login | https://www.salutiscareos.com.br/login |
| Local (worktree) | http://127.0.0.1:3003 |
| Função de validação | `https://nuyjnsxqddwknhjbhtcp.supabase.co/functions/v1/captcha-validate` |
| Widget Turnstile | Cloudflare → conta ACME → Turnstile |
| Segredo da Edge Function | Supabase → Edge Functions → `captcha-validate` → Secrets |
