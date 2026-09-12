# TRAIN-ONB-01 — Primeiro acesso e navegação

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-ONB-01 · 1.0.0 · 21/08/2026 |
| Perfil | Todos · Nível: introdutório · Carga: 45 min |
| Pré-requisitos | Usuário criado pelo administrador (Configurações → Usuários) |
| Vídeos | VIDEO-ONB-001 (login) · VIDEO-ONB-002 (navegação) |
| Telas reais | SCR-ONB-001 · SCR-GES-001 · SCR-ONB-004/005/006 |

## 1. Boas-vindas (MÓDULO 00)

O **Salutis Care OS** é o sistema de gestão da Doce Cuidado Home Care: comercial,
operação assistencial, financeiro, documentos e gestão em uma única plataforma
integrada. A empresa o utiliza para que **cada informação exista uma única vez** e
flua entre as áreas sem redigitação — o contrato aprovado vira operação, a operação
vira faturamento, tudo com rastreabilidade. Princípios de uso: registre no sistema
(o que não está no sistema não aconteceu), use **seu** usuário, e siga os fluxos
oficiais em vez de atalhos (§ TRAIN-ONB-03).

## 2. Login

![Login](../../../../apps/web/public/academia/screenshots/SCR-ONB-001_login.png)

1. Acesse o endereço do sistema e informe **e-mail e senha** pessoais.
2. Aguarde o **desafio de segurança** (verificação anti-robô) concluir.
3. **Entrar**. Você chega ao **Dashboard**.

⚠️ **Sessão expirada (comportamento atual):** se, no meio do uso, todas as telas
passarem a mostrar **zeros/vazio** sem mensagem de erro, sua sessão pode ter
expirado — o sistema hoje não avisa nem redireciona (ressalva GL002-SEC-002).
**Saia (menu do seu nome → Sair) e entre novamente** antes de concluir qualquer
tarefa. Nunca lance dados "no escuro" numa tela zerada.

## 3. Anatomia da tela

![Dashboard](../../../../apps/web/public/academia/screenshots/SCR-GES-001_dashboard_executivo.png)

- **Menu lateral** (esquerda), em 6 grupos: **Comercial** (Leads, Propostas,
 Contratos) · **Documentos** (Novo, Modelos, Gerados, Anexos) · **Assistência**
 (Pacientes, Profissionais, PAD, Reabilitação, Escala) · **Financeiro**
 (Recebimentos, Pagamentos, Adiantamentos, Despesas, Fluxo de Caixa, Competências,
 Conferência, Configuração) · **Gerencial** (Dashboard, Relatórios, Histórico,
 Alertas) · **Administração** (Configurações, Saúde do Sistema, Pendências).
 Você só vê o que o seu perfil permite. A seta `‹` recolhe o menu.
- **Topo**: ícone Início (volta ao Dashboard) · **Smart Header** (faixa central com
 informações rotativas) · lupa (**Busca Global**) · escudo (Saúde) · **sino de
 Alertas** · seu **perfil** (nome, papel, Sair).
- **Rodapé**: versão do sistema e links institucionais.

⚠️ Sobre o Smart Header: os widgets "Recebimentos/Pagamentos **previstos**" mostram,
no comportamento atual, o **realizado dos lançamentos criados hoje** — não uma
previsão (ressalva GL002-SH-001). Para previsão de caixa use **Financeiro → Fluxo de
Caixa**. O sino satura em **"9+"** quando há muitos alertas — o número exato está na
tela **Alertas**.

## 4. Busca Global (Ctrl+K)

![Busca](../../../../apps/web/public/academia/screenshots/SCR-ONB-004_busca_global.png)

Pressione **Ctrl+K** (ou clique na lupa), digite parte do nome — paciente,
profissional, lead, contrato, documento — e navegue direto ao registro. É o caminho
mais rápido para "onde está…?" e também a checagem anti-duplicidade antes de
cadastrar alguém.

## 5. Ajuda contextual

![Ajuda](../../../../apps/web/public/academia/screenshots/SCR-ONB-005_ajuda_contextual.png)

Quase toda tela tem um **"?"** ao lado do título: quando usar a tela, como usar,
fluxo recomendado, erros comuns e boas práticas — escritos para aquela tela
específica. Use antes de chamar o suporte.

## 6. Personalização

![Personalizar](../../../../apps/web/public/academia/screenshots/SCR-ONB-006_personalizar.png)

Em **Configurações → Personalizar** (única aba visível para quem não é
administrador): modo claro/escuro, escala da interface, formato dos botões,
animações. Preferências são **suas** — a identidade visual da empresa (tema global)
é definida pelo administrador. O Smart Header também é configurável (widgets e
mensagens) pelo modal de configuração do próprio header.

## Erros comuns

| Situação | O que fazer |
|---|---|
| Tela permitida abre vazia para o seu perfil | Pode ser divergência conhecida de permissão de leitura (ex.: enfermagem × propostas). Confirme com o administrador antes de supor "não há dados" |
| "Acesso restrito" | A rota não pertence ao seu perfil — peça o acesso correto, nunca a senha de outra pessoa |
| Tudo zerado de repente | Sessão expirada — sair e entrar (ver §2) |
| Duas pessoas editando o mesmo cadastro | O último a salvar **sobrescreve** o outro (sem trava de edição — ressalva GL002-CONC-001). Combine quem edita e recarregue antes de editar |
