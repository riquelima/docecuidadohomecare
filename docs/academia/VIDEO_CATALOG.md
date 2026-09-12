# CATÁLOGO DE VÍDEOS — Academia Salutis Care OS

| Código / Versão / Data | ACAD-VCA-001 · 1.0.0 · 04/09/2026 |
|---|---|
| Estado | **Catálogo decidido** — 94 vídeos, 93 produzíveis, 1 bloqueado por lacuna de produto. 2 produzidos e aprovados nos portões técnicos. |
| Substitui | `docs/treinamento/videos/CATALOGO_VIDEOS.md` (TRAIN-CAT-001 · 1.2.0 · 28/08/2026), que listava **32 vídeos roteirizados** |
| Fonte | decisão trilha a trilha conferida contra o código-fonte (`lib/roles.js`, `lib/academy/catalog/`, `pb_hooks/`, migrations) |
| Ambiente de gravação | ver `ACAD-VCB-001` — VIDEO_CAPTURE_BASELINE.md. Este documento **não repete** o baseline. |

Este documento é a **lista oficial do que vai ser gravado**. Ele não é um plano
de produção (isso é `ACAD-VPM-001`), não é um checklist de pré-produção
(`ACAD-VPC-001`) e não é a matriz de cobertura funcional (`ACAD-MTX-001`). Ele
responde a uma pergunta só, e responde para cada item: **qual vídeo existe, por
que ele existe, o que ele ensina, a quem, em que tela, e quanto dura.**

O catálogo anterior descrevia um acervo de 32 vídeos roteirizados, dos quais
**31 estavam efetivamente referenciados pelo código** (o 32º, `VIDEO-FIM-001`,
era órfão: nenhuma aula o citava, logo ele não existia para o produto) e
**11 estavam classificados `READY_FOR_RECORDING`**. Nenhum deles foi jamais
gravado: a coleção `academia_assets` está vazia. Este documento substitui aquela
lista integralmente — cada um dos 31 vídeos herdados recebeu uma decisão
explícita (manter, regravar, dividir, substituir ou descartar), e 53 vídeos
novos foram acrescentados para cobrir aulas que nunca tiveram cobertura
audiovisual.

> **Dependência de código que ainda não foi cortada.** O teste de integridade
> lê
> `docs/treinamento/videos/CATALOGO_VIDEOS.md` para validar todo `videoCodigo`
> referenciado pelas aulas. Enquanto esse ponteiro não for repontado para este
> arquivo, o catálogo antigo **não pode ser removido do repositório**, mesmo
> estando superado como fonte de decisão. Isso é pendência, não decisão.

---

## 1. Resumo numérico

### 1.1 De onde saímos, onde chegamos

| Medida | Catálogo anterior (TRAIN-CAT-001) | Este catálogo (ACAD-VCA-001) |
|---|---|---|
| Vídeos listados | 32 | 94 |
| Vídeos alcançáveis pelo produto | 31 (`VIDEO-FIM-001` órfão) | 93 produzíveis + 1 bloqueado |
| Vídeos gravados | 0 (`academia_assets` vazia) | 2 (`VIDEO-OPS-001`, `VIDEO-ONB-002`) |
| Prontos para gravação | 11 `READY_FOR_RECORDING` | 94 com decisão, objetivo, público, rotas e cenas |
| Minutos de vídeo | — | **534** somados; **530** produzíveis |

Contexto do conteúdo que estes vídeos servem, apurado no catálogo em código:
**9 trilhas, 32 cursos, 102 aulas** (todas `published`), **9 avaliações com 84
questões**, **26 exercícios**, **659 min de conteúdo de aula** e **38 features**
no `featureRegistry`. Das 102 aulas, **71 declaram `videoCodigo` e 31 não** — e
os `videoCodigo` declarados resolvem hoje para apenas **31 vídeos distintos**.

### 1.2 Por decisão

| Decisão | Vídeos | Minutos | O que significa |
|---|---:|---:|---|
| CRIAR | 53 | 302 | Não existia vídeo nenhum para o assunto. |
| DIVIDIR | 29 | 161 | Um vídeo herdado cobria mais de uma unidade de aprendizagem e vira dois ou mais. |
| REGRAVAR | 9 | 53 | O vídeo herdado é válido em escopo, mas o roteiro contém afirmação refutada pelo código. |
| SUBSTITUIR | 2 | 14 | O vídeo herdado é descartado e reescrito do zero sobre outra tese. |
| BLOQUEADO | 1 | 4 | Decidido, roteirizado e **não gravável** — falta superfície no produto. |
| **Total** | **94** | **534** | |

Nenhum vídeo recebeu decisão MANTER, EXPANDIR, FUNDIR ou DESCARTAR: **nenhum dos
31 vídeos herdados sobrevive intacto**, e nenhum foi abandonado sem substituição.

### 1.3 Por prioridade

| Prioridade | Vídeos | Minutos | Critério |
|---|---:|---:|---|
| P0 | 56 | 330 | Operação irreversível, regra de negócio que governa dinheiro, ou aula sem nenhuma cobertura. |
| P1 | 32 | 171 | Rotina diária com consequência observável. |
| P2 | 6 | 33 | Leitura, vocabulário e telas de consulta. |
| **Total** | **94** | **534** | |

### 1.4 Por trilha

| Trilha | Curso-raiz | Vídeos | Minutos | Aulas sem vídeo |
|---|---|---:|---:|---:|
| Onboarding | TRAIN-ONB | 9 | 45 | 2 |
| Gestão | TRAIN-GES | 7 | 40 | 0 |
| Comercial | TRAIN-COM | 14 | 82 | 1 |
| Operação | TRAIN-OPS | 14 | 73 | 1 |
| Financeiro | TRAIN-FIN | 13 | 84 | 1 |
| Assistencial | TRAIN-ASS | 7 | 42 | 3 |
| RH | TRAIN-RH | 6 | 41 | 3 |
| Documentos | TRAIN-DOC | 13 | 74 | 3 |
| Administração | TRAIN-ADM | 11 | 53 | 1 |
| **Total** | | **94** | **534** | **15** |

### 1.5 O que já saiu da fábrica

| Vídeo | Duração do master | Data de captura | Artefatos |
|---|---:|---|---|
| `VIDEO-OPS-001` | 138,5 s (4.155 quadros) | 04/09/2026 | `docs/academia/videos/VIDEO-OPS-001/` |
| `VIDEO-ONB-002` | 140,9 s (4.228 quadros) | 04/09/2026 | `docs/academia/videos/VIDEO-ONB-002/` |

Os dois masters estão em `apps/web/public/academia/videos/` (`.mp4` + `.vtt`),
gravados contra o commit `1c26c6d` no ambiente isolado `:3111`/`:8191`, a
1920×1080 / 30 fps / H.264 high@4.2. A engine que os produziu vive em
`tools/academia-video/`; hoje ela tem arquivos de cena para quatro vídeos
(`VIDEO-ADM-010`, `VIDEO-FIN-006`, `VIDEO-ONB-002`, `VIDEO-OPS-001`).

> **A coluna `Dur` das tabelas abaixo é alvo de planejamento, não medida.** Os
> dois masters existentes vieram abaixo do alvo (138,5 s e 140,9 s contra 5 min
> planejados em ambos). A reconciliação entre alvo e master medido é feita no
> `qa-report.md` de cada vídeo, e a duração real de cada item só é conhecida
> depois da captura.

---

## 2. O catálogo, trilha a trilha

**Como ler as tabelas.** A ordem das linhas é **pedagógica**, não numérica: o ID
foi atribuído na ordem em que o vídeo entrou no catálogo, e um vídeo criado
depois pode ser pré-requisito de um herdado. `Pri` é a prioridade; `Dur` é a
duração-alvo em minutos; `Curso` e `Aulas` são os identificadores reais do
catálogo em código (`apps/web/src/lib/academy/catalog/cursos/`); `Rotas` são os
caminhos do `App.jsx` que aparecem em quadro. Onde a coluna `Aulas` cita uma
aula marcada **(a criar)**, a aula não existe hoje e precisa ser criada em
código antes da gravação — sem ela o vídeo não tem onde ser exibido.

---

### 2.1 Onboarding — TRAIN-ONB

`trilha.onboarding` · obrigatória para os **8 perfis** · 4 cursos · 11 aulas ·
1 avaliação (`aval.onb`, 10 questões, nota mínima 80, 3 tentativas) · 2 exercícios.

**Resumo pedagógico.** Esta é a única trilha de `cuidador` e de `visualizacao` —
para eles, Dashboard e Academia são o sistema inteiro. O aluno precisa aprender,
nesta ordem: (1) entrar e sair, e ter o reflexo de **recarregar** — não de sair e
entrar — quando a tela vier zerada (`AuthContext.jsx:22-52`, corrigido por
GL-002-R1); (2) o mapa: 6 grupos e 30 itens no perfil `admin`, 4 regiões fixas do
topo, e a regra "o que você enxerga é o seu perfil"; (3) achar e se resolver —
Ctrl+K com o que ele **realmente** devolve (desde o hotfix de ranking,
`GlobalSearchEngine.js:152-192` achata tudo numa lista única de até 20 itens, sem
as 9 categorias que o material antigo prometia), a ajuda "?" das 23 telas com
verbete, e a única personalização universal (Configurar Smart Header, sem RBAC);
(4) a regra de ouro do plantão, filmada como **recusa do servidor**
(`bloqueio-conflito-escala.pb.js` + índices únicos das migrations 177/182); (5)
governança — credencial nominal, LGPD, e o que o sistema registra e o que ele
**não** registra; (6) corrigir sem apagar, contra a família de exclusões físicas.
A esteira (`VIDEO-ONB-003`) vem por último, porque é síntese.

Três regras de produção valem para todos os vídeos desta trilha: **(a)** todo
vídeo declara em tela o perfil com que foi gravado; **(b)** nenhuma cena roda numa
tela fechada à maioria sem que a narração diga isso — e a lista é grande:
`/escala` (2 de 8 perfis), `/configuracoes` (1), `/alertas` (2), `/saude-sistema`
(1), `/documentos-central/anexos` (3), `/relatorios` (3), `/competencias` (3),
`/document-studio` (6); **(c)** onde o comportamento **muda** por perfil em vez de
sumir, isso precisa ser narrado — o sino e o escudo do cabeçalho são renderizados
para os 8 perfis sem nenhum guard (`Header.jsx:325-333`) e navegam para telas que
6 e 7 dos 8 perfis não abrem.

**Bloqueio de conteúdo desta trilha:** quatro das dez questões de `aval.onb`
avaliam comportamento refutado pelo código (`q1`, `q4`, `q7`, `q9`). Gravar sem
reescrevê-las produz um aluno que aprende no vídeo e perde ponto na prova.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-ONB-001 | Primeiro acesso: entrar, sair e o reflexo da sessão | REGRAVAR | P0 | 4 | `curso.onb.navegacao` | `aula.onb.boas_vindas`; `aula.onb.login` | 8 perfis · gravar com `coordenacao` | `/login` `/dashboard` |
| VIDEO-ONB-002 | O mapa do sistema: menu lateral e faixa do topo | DIVIDIR | P0 | 5 | `curso.onb.navegacao` | `aula.onb.navegacao` | 8 perfis · gravar com `admin` (único que vê os 6 grupos e os 30 itens) | `/dashboard` `/alertas` |
| VIDEO-ONB-004 | Busca Global, ajuda contextual e a personalização que é sua | CRIAR | P1 | 5 | `curso.onb.navegacao` | `aula.onb.busca_ajuda` | 8 perfis · gravar com `admin`, declarando o filtro por perfil | `/dashboard` `/pacientes` `/pacientes/:id` |
| VIDEO-ONB-005 | A regra de ouro: 1 plantão = Cuidadora + Data + Turno | CRIAR | P0 | 5 | `curso.onb.conceitos` | `aula.onb.plantao` | 8 perfis · gravar com `coordenacao` (vê os valores financeiros) | `/escala` `/escala?aba=profissional` |
| VIDEO-ONB-006 | Sua credencial: o que você vê, o que você pode e o que fica registrado | CRIAR | P1 | 5 | `curso.onb.governanca` | `aula.onb.credencial` | 8 perfis · exige **dois logins**: `comercial` e `admin` | `/dashboard` `/configuracoes` `/configuracoes?aba=usuarios` `/configuracoes?aba=auditoria` |
| VIDEO-ONB-007 | Dado de paciente: onde ele pode viver e quando ele sai do sistema | CRIAR | P1 | 5 | `curso.onb.governanca` | `aula.onb.lgpd` | 8 perfis · gravar com `admin` ou `coordenacao` | `/pacientes` `/pacientes/:id` `/documentos-central/anexos` `/documentos-central/todos` `/relatorios` |
| VIDEO-ONB-008 | Corrigir sem apagar: os caminhos oficiais e as portas sem volta | CRIAR | P0 | 6 | `curso.onb.governanca` | `aula.onb.rastreabilidade` | 8 perfis · gravar com `admin`; declarar em tela que as 5 rotas são restritas | `/propostas` `/contratos` `/competencias` `/document-studio` `/escala` |
| VIDEO-ONB-003 | Como o Salutis funciona: a esteira e o dado que congela | DIVIDIR | P2 | 6 | `curso.onb.como_funciona` | `aula.onb.esteira` | 8 perfis · gravar com `admin` (o percurso atravessa módulos de permissões diferentes) | `/leads` `/propostas` `/contratos` `/pacientes` `/escala` `/competencias` `/documentos-central/todos` |
| VIDEO-ONB-009 | A Academia por dentro: minha trilha, minha avaliação, meu certificado | **BLOQUEADO** | P1 | 4 | `curso.onb.navegacao` | `aula.onb.academia` **(a criar)** | 8 perfis, com atenção a `cuidador` e `visualizacao` · gravar com perfil restrito | `/academia` `/academia/curso/:cursoId` `/academia/aula/:aulaId` `/academia/avaliacao/:avaliacaoId` `/academia/certificados` |

---

### 2.2 Gestão — TRAIN-GES

`trilha.gestao` · "Gestão — ler o negócio pelos painéis" · 2 cursos · 3 módulos ·
6 aulas (41 min) · 2 exercícios obrigatórios · 1 avaliação de 8 questões.

**Resumo pedagógico.** As 6 aulas da trilha ficam com vídeo; nenhuma fica órfã, e
por isso esta é a única trilha sem entrada em "aulas sem vídeo". O que exige
justificativa aqui não é ausência de vídeo, é **ausência de conteúdo**: a Visão
por área é o maior bloco do Dashboard e não tinha um único vídeo abrindo um
gráfico.

Fatos que estruturam a trilha: as três visões consomem o **mesmo payload**
(`dashboardLayouts/index.js:12`; `DashboardPage.jsx:429-431`); **nenhum cartão
navega** (zero `useNavigate` em `DashboardPage.jsx`); o Executivo tem **três**
cartões, não quatro (`executivo.js:50`); a janela padrão é "últimos 6 meses" e o
preset que a representa chama-se literalmente **"Todos os períodos"**
(`usePeriodoFiltro.js:28`). O escopo por perfil é assimétrico e o currículo
declara o perfil errado nos dois cursos, em direções opostas: `/relatorios` e
`/historico` são `admin|financeiro|coordenacao`, `/alertas` é
`admin|coordenacao`, `/fluxo-caixa` é `admin|financeiro` — para `visualizacao` a
trilha inteira se reduz a "Minha Empresa Hoje" com 2 cartões.

A ordem de aprendizagem é: (1) em que visão você está e o que o **seu** perfil
alcança; (2) qual janela está na tela antes de citar qualquer número; (3) ler a
Visão por área; (4) a varredura diária, com o drill-down que existe e com a
discordância documentada entre "Atenção imediata" (lê `dados.alertas`, só
financeiro, obedece ao filtro) e "Fila de Ação" (lê `contarAtivosPorTipo`, todos
os tipos, não obedece ao filtro); (5) os rótulos de dinheiro — e as **três**
leituras de "margem" em duas telas; (6) emitir relatórios sabendo os limites
silenciosos de leitura; (7) o Histórico, com a janela de cada indicador.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-GES-001 | Dashboard: qual visão é a sua — e o que o seu perfil alcança | REGRAVAR | P0 | 6 | `curso.ges.dashboard` | `aula.ges.dashboard_executivo`; `aula.ges.visoes_operacional_hoje` | admin, financeiro, coordenação, visualização · gravado com `admin`, declarado em quadro | `/dashboard` `/dashboard?aba=executivo` `/dashboard?aba=operacional` `/dashboard?aba=empresaHoje` |
| VIDEO-GES-002 | Emitir um relatório sem gerar número errado | DIVIDIR | P0 | 7 | `curso.ges.relatorios` | `aula.ges.emitir_relatorio` | admin, financeiro, coordenação — `visualizacao` não abre `/relatorios` | `/relatorios` |
| VIDEO-GES-003 | O período que você não escolheu | CRIAR | P0 | 5 | `curso.ges.dashboard` | `aula.ges.dashboard_executivo`; `aula.ges.rotina_executiva` | os 4 perfis da trilha (todos veem Filtros e Exportar) | `/dashboard` |
| VIDEO-GES-004 | A leitura de cinco minutos, na ordem certa | CRIAR | P1 | 5 | `curso.ges.dashboard` | `aula.ges.rotina_executiva` | admin e coordenação; financeiro e visualização recebem 4 dos 5 passos | `/dashboard` `/dashboard?aba=operacional` `/alertas?tipo=margem_baixa` |
| VIDEO-GES-005 | Os números de dinheiro: rótulo, regime, janela e tela | CRIAR | P0 | 6 | `curso.ges.dashboard` | `aula.ges.confiabilidade`; `aula.ges.dashboard_executivo` | admin e financeiro somente; coordenação e visualização veem só as cenas 1, 2 e 7 | `/dashboard` `/dashboard?aba=executivo` `/fluxo-caixa` |
| VIDEO-GES-006 | Histórico e Turnover: a janela de cada número | CRIAR | P0 | 6 | `curso.ges.relatorios` | `aula.ges.historico` | admin, financeiro, coordenação — `visualizacao` não abre `/historico` | `/historico` `/historico?aba=pacientes` `/historico?aba=cuidadoras` |
| VIDEO-GES-007 | Visão por área: ler os gráficos sem extrapolar | CRIAR | P1 | 5 | `curso.ges.dashboard` | `aula.ges.dashboard_executivo` | admin e financeiro (5 gráficos financeiros); admin e coordenação no quadro final | `/dashboard?aba=executivo` `/dashboard?aba=operacional` |

---

### 2.3 Comercial — TRAIN-COM

`trilha.comercial` · "Comercial: do lead ao contrato ativado".

**Resumo pedagógico.** É a única trilha que **abre** a esteira: nada existe no
sistema (cliente, paciente, PAD, faturamento) antes de um contrato comercial ser
ativado. Por isso a ordem de aprendizagem não é "conhecer telas", é "conduzir um
registro por uma esteira irreversível sem perder rastro".

O aluno precisa saber, nesta ordem: (1) **ler** o funil de Leads como ele é — 6
colunas, não 8; sem arrasto; e andando por **três** transições automáticas reais
(1ª atividade → Contato Inicial; criar EC → Estudo Comercial; ativar contrato →
Ganho congelado). A inversão mais perigosa da trilha é que arrastar **não** move
o negócio em Leads e **move** em Propostas; (2) cadastrar sem duplicar, sabendo
que o assistente salva desde a Etapa 1 e que Origem/Temperatura moram na Etapa 4,
e que a busca que encontra duplicata é a da própria tela — **não** o Ctrl+K, que
não indexa Leads; (3) conduzir com follow-ups e Timeline, distinguindo Cancelado
(não reabre) de Perdido (reabre); (4) conduzir a avaliação presencial pelo
Assistente (15 telas em 3 fases); (5) criar o Estudo Comercial sabendo que ele
**não tem tela** e que "1 EC = 1 proposta ativa" se manifesta como um botão que
some; (6) gerar a PR-V1 informando "Valor do plantão" e "Tipo de Precificação";
(7) trabalhar cenários sabendo que **duplicar zera a marca** do cenário escolhido
— a armadilha de maior custo do currículo; (8) registrar o envio e versionar sem
destruir histórico; (9) registrar o aceite com `decision_id` imutável; (10) levar
o contrato de Rascunho a Assinado pelo portão real (checklist, pendências, 4
aprovações internas e Workflow Jurídico); (11) **ativar** — o clique que cria seis
coisas de uma vez e congela o Lead — e conferir o que nasceu, porque duas das seis
alimentam o financeiro e o erro só aparece no fechamento da competência; (12)
manter o contrato vivo pelo **único** caminho que existe: o Aditivo. Reajuste,
Renovação, Suspensão e Encerramento **não têm porta na UI** — ensinar o contrário
é fabricar fluxo.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-COM-001 | O funil de Leads na tela real | DIVIDIR | P1 | 5 | `curso.com.leads` | `aula.com.funil_visao` | comercial, coordenação, admin | `/leads` |
| VIDEO-COM-007 | Cadastrar um Lead sem duplicar | CRIAR | P0 | 6 | `curso.com.leads` | `aula.com.criar_lead` | comercial (quem recebe a ligação), coordenação, admin | `/leads` |
| VIDEO-COM-002 | Conduzir o Lead: follow-ups e Timeline | DIVIDIR | P1 | 5 | `curso.com.leads` | `aula.com.followups` | comercial, coordenação | `/leads` |
| VIDEO-COM-008 | Assistente de Avaliação Comercial: a visita técnica de ponta a ponta | CRIAR | P2 | 7 | `curso.com.leads` | `aula.com.visita_tecnica` | comercial e coordenação que fazem avaliação presencial | `/leads` |
| VIDEO-COM-003 | Criar o Estudo Comercial — e a regra 1 EC = 1 proposta ativa | DIVIDIR | P2 | 5 | `curso.com.estudo_cenarios` | `aula.com.criar_ec` | comercial, coordenação | `/leads` `/propostas` |
| VIDEO-COM-004 | Gerar a proposta a partir do Estudo Comercial | REGRAVAR | P1 | 6 | `curso.com.proposta` | `aula.com.gerar_proposta` | comercial | `/leads` `/propostas` |
| VIDEO-COM-009 | Cenários da proposta: comparar, duplicar e precificar | CRIAR | P1 | 7 | `curso.com.estudo_cenarios` | `aula.com.cenarios` | comercial (quem negocia) | `/propostas` |
| VIDEO-COM-010 | A marca do cenário escolhido — e por que ela se perde | CRIAR | P0 | 4 | `curso.com.estudo_cenarios` | `aula.com.cenario_escolhido` | comercial (quem registra a decisão da família) | `/propostas` |
| VIDEO-COM-005 | Registrar o envio e versionar a proposta | REGRAVAR | P1 | 6 | `curso.com.proposta` | `aula.com.envio_versoes`; `aula.com.propostas_visao` | comercial | `/propostas` |
| VIDEO-COM-011 | Aceite com cenário vencedor e conversão em contrato | CRIAR | P0 | 6 | `curso.com.proposta` | `aula.com.aceite_conversao` | comercial, coordenação | `/propostas` `/contratos` |
| VIDEO-COM-012 | Do rascunho à assinatura do contrato | CRIAR | P1 | 7 | `curso.com.contrato_ativacao` | `aula.com.ciclo_contrato` | comercial, coordenação, admin | `/contratos` |
| VIDEO-COM-006 | Ativar o contrato | DIVIDIR | P0 | 5 | `curso.com.contrato_ativacao` | `aula.com.ativar` | comercial e coordenação (é o handoff entre as duas áreas) | `/contratos` |
| VIDEO-COM-013 | Conferência pós-ativação: dois minutos que evitam semanas | CRIAR | P0 | 6 | `curso.com.contrato_ativacao` | `aula.com.conferencia_pos_ativacao` | comercial e coordenação; leitura útil para financeiro | `/contratos` `/pacientes` `/plano-assistencial` `/financeiro-config` `/leads` |
| VIDEO-COM-014 | Aditivo: a única porta para mudar um contrato vigente | CRIAR | P1 | 7 | `curso.com.contrato_ativacao` | `aula.com.aditivos` | comercial e coordenação (responsáveis pela vida do contrato) | `/contratos` `/plano-assistencial` |

---

### 2.4 Operação — TRAIN-OPS

`trilha.operacao` · "Operação: pacientes, escala e cobertura" · 7 cursos · 20 aulas.

**Resumo pedagógico.** Uma espinha só: um caso entra (paciente), é configurado
(modalidade + grade + equipe), vira período materializado (escala), é vigiado
(cobertura, pendências, alertas) e um dia sai (excluir atendimento / inativar
paciente). O público é assimétrico e foi reconferido em `lib/roles.js`:
`/escala`, `/pendencias` e `/alertas` são `admin|coordenacao`; `/cuidadoras` é
`admin|coordenacao|rh`; `/pacientes` abre para 7 perfis; `/eventos-assistenciais`
é `admin|coordenacao|enfermagem`; `/saude-sistema` é **só** `admin`. Logo
TRAIN-OPS-01 e -02 servem à enfermagem; -03 a -07, não. Detalhe que muda o
ensino: "Gerar Pendências" executa exatamente o mesmo `runHealthCheck` da tela
Saúde do Sistema (`PendenciasPage.jsx:576`) — a coordenação aciona o motor de
integridade sem poder ver a tela que o explica.

Duas descobertas de código sustentam a trilha, confirmadas linha a linha:
**(A)** o "sistema não valida nada" acabou —
`bloqueio-atendimento-status-invalido.pb.js:50-71` recusa, na persistência,
atendimento em data futura com paciente ou profissional não-ativo; das três
checagens humanas do material antigo restou **uma** (24h em duas casas).
**(B)** a regra de ouro tem contraexemplo **dentro do produto**:
`EscalaPage.jsx:600-604` incrementa `plantoes` por **slot** preenchido, sem
deduplicar, enquanto `ProfissionalView.jsx:70-92` usa Sets por dia/turno e conta
1 — e "Horas Programadas" herda o erro e multiplica por 12h fixas.

A ordem é: cadastrar sem duplicar → ler o caso no Workspace → concluir a
configuração operacional (o wizard de 5 passos que ninguém ensina) → preparar a
profissional (status, classificação, alocação) → contar plantões pela regra de
ouro → escolher a visão → gerar o período → lançar atendimento pontual → achar o
buraco (Cobertura) → tapá-lo (⟳ na visão Lista) → tirar coisas da operação (são
**cinco** ações destrutivas, não duas) → rodar a vigilância em duas telas.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-OPS-001 | Cadastrar o paciente sem duplicar | REGRAVAR | P1 | 5 | `TRAIN-OPS-01` | `aula.ops.entrada_paciente`; `aula.ops.cadastro_paciente`; `aula.ops.dados_criticos_paciente` | coordenação, enfermagem e admin | `/pacientes` |
| VIDEO-OPS-002 | Workspace do Paciente: ler o caso em trinta segundos | REGRAVAR | P0 | 6 | `TRAIN-OPS-02` | `aula.ops.workspace_anatomia`; `aula.ops.workspace_abas`; `aula.ops.ocorrencias_timeline` | coordenação, enfermagem e admin | `/pacientes` `/pacientes/:id` `/eventos-assistenciais` |
| VIDEO-OPS-007 | Concluir a configuração do paciente | CRIAR | P0 | 5 | `TRAIN-OPS-02` | `aula.ops.configuracao_operacional` **(a criar)** | coordenação e admin (o passo Escala e Equipe alimenta a Escala) | `/pacientes/:id` `/escala` |
| VIDEO-OPS-011 | Antes de escalar: status, classificação e alocação da profissional | CRIAR | P0 | 6 | `TRAIN-OPS-03` | `aula.ops.profissionais_operacao`; `aula.ops.agenda_profissional` | coordenação e admin; o RH também abre `/cuidadoras` | `/cuidadoras` `/escala` |
| VIDEO-OPS-003 | A regra de ouro do plantão — e o KPI que não a obedece | DIVIDIR | P0 | 5 | `TRAIN-OPS-04` | `aula.ops.regra_do_plantao`; `aula.ops.escala_kpis` | coordenação e admin (enfermagem não acessa `/escala`) | `/escala` |
| VIDEO-OPS-008 | As quatro visões da Escala | CRIAR | P1 | 5 | `TRAIN-OPS-04` | `aula.ops.escala_visoes` | coordenação e admin | `/escala` |
| VIDEO-OPS-004 | Gerar a escala do período | DIVIDIR | P0 | 5 | `TRAIN-OPS-04` | `aula.ops.gerar_escala` | coordenação e admin | `/escala` |
| VIDEO-OPS-009 | Atendimento manual: o que o servidor recusa e o que ainda passa | CRIAR | P0 | 5 | `TRAIN-OPS-04` | `aula.ops.atendimento_manual` | coordenação e admin | `/escala` |
| VIDEO-OPS-005 | A rotina diária da Cobertura | DIVIDIR | P0 | 4 | `TRAIN-OPS-05` | `aula.ops.rotina_cobertura` | coordenação e admin | `/escala` `/alertas` |
| VIDEO-OPS-010 | Substituir profissional: o ⟳ e a armadilha do turno vazio | CRIAR | P0 | 6 | `TRAIN-OPS-05` | `aula.ops.solicitar_cobertura` | coordenação e admin | `/escala` |
| VIDEO-OPS-012 | Excluir atendimento: a única saída da Escala, e ela é irreversível | CRIAR | P0 | 5 | `TRAIN-OPS-06` | `aula.ops.cancelar_encerrar` | coordenação e admin | `/escala` |
| VIDEO-OPS-013 | Inativar paciente: o que ele faz, o que ele não faz | CRIAR | P0 | 6 | `TRAIN-OPS-06` | `aula.ops.eventos_vida_paciente` | coordenação e admin | `/pacientes` `/pacientes/:id` `/escala` |
| VIDEO-OPS-006 | Rotina de Pendências: a fila diária de qualidade de dados | DIVIDIR | P1 | 4 | `TRAIN-OPS-07` | `aula.ops.pendencias` | coordenação e admin (Saúde do Sistema é só de admin) | `/pendencias` |
| VIDEO-OPS-014 | Central de Alertas: o que ela vê, o que ela nunca vai ver | CRIAR | P0 | 6 | `TRAIN-OPS-07` | `aula.ops.alertas` | coordenação e admin | `/alertas` `/escala` |

---

### 2.5 Financeiro — TRAIN-FIN

`trilha.financeiro` · 18 aulas cobertas por 13 vídeos.

**Resumo pedagógico.** O aluno é o operador `financeiro` e o `admin` que o cobre.
Dos 6 vídeos herdados, **nenhum sobrevive intacto**.

A ordem é: **(1) ler a cadeia de resolução do valor** —
`financeiroAdapter.resolverParaPaciente` decide entre contrato `vigente` +
`config_faturamento` ativa e o **fallback legado** dos campos do paciente, e
`BASES_SEM_REPRESENTACAO_LEGADO` (`por_plantao`/`por_hora`/`por_pacote_fechado`)
**sempre** cai no legado; no legado `resolverLegado` devolve `contrato:null,
config:null`, logo todo paciente legado gera recebimento **sem `contrato_id` e
sem `data_vencimento`**. **(2)** saber que o valor do **pagamento** nasce nas
Alocações e no `valor_plantao`/`valor_diario` do cadastro
(`competenciaResolver:157-165`), nunca em `config_pagamento`. **(3)** criar o par
de competências do período — e saber que o perfil `financeiro` **não pode fazer
isso**: a criação só existe em `/financeiro-config` (`roles.js:55`, admin-only).
**(4)** apurar e ler as seis exclusões. **(5)** congelar (versão + hash) e
conferir as nove inconsistências em quatro severidades. **(6)** fechar sabendo o
que a trava alcança (13 campos, só UPDATE) e o que **não** alcança. **(7)** gerar
financeiro: idempotência, supersessão e o bloqueio CG_SVC015. **(8)** quitar sem
destruir saldo — campo vazio baixa o saldo inteiro, e valor **maior** que o saldo
é aceito com `Math.max(0, novoSaldo)` engolindo a diferença. **(9)** lançar
adiantamento, sabendo do limite de **um por profissional por semana**
(`AdiantamentoFormModal:118`), regra que não está em nenhum material. **(10)**
manter despesas por categoria. **(11)** ler o caixa.

Correção de RBAC que reescreve o público de quatro vídeos: `/escala` é
`admin|coordenacao` — o perfil `financeiro` **não abre** a tela onde nasce o fato
que ele apura, nem `/cuidadoras`, onde nasce o preço.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-FIN-001 | De onde vem cada real: a cadeia de resolução do faturamento | REGRAVAR | P0 | 8 | `curso.fin.configuracao` | `aula.fin.config_visao`; `aula.fin.checklist_config` | financeiro (lê o resultado), admin (opera) · gravar como `admin` | `/financeiro-config` `/financeiro-config?aba=contratos` `/pacientes` `/saude-sistema` |
| VIDEO-FIN-007 | A regra de pagamento da profissional: Alocações e aba Pagamento | CRIAR | P0 | 7 | `curso.fin.configuracao` | `aula.fin.checklist_config`; `aula.fin.config_pagamento_vigencia` | admin, coordenação e rh operam; financeiro só lê (não abre `/cuidadoras`) | `/cuidadoras` `/competencias` |
| VIDEO-FIN-002 | Criar o par de competências do período | DIVIDIR | P0 | 6 | `curso.fin.competencias` | `aula.fin.competencia_conceito`; `aula.fin.criar_competencia` | admin executa; financeiro assiste e opera a partir de `/competencias` | `/financeiro-config?aba=competencias` `/competencias` |
| VIDEO-FIN-008 | Iniciar Apuração e ler as seis exclusões | CRIAR | P0 | 7 | `curso.fin.competencias` | `aula.fin.iniciar_apuracao` | financeiro e admin operam; coordenação em somente leitura | `/competencias` `/conferencia-competencia` |
| VIDEO-FIN-009 | Gerar Snapshot: a fotografia que o fechamento vai usar | CRIAR | P1 | 5 | `curso.fin.competencias` | `aula.fin.snapshot` | financeiro e admin | `/competencias` |
| VIDEO-FIN-003 | Conferência: as nove inconsistências e a decisão de fechar | SUBSTITUIR | P0 | 8 | `curso.fin.competencias` | `aula.fin.conferencia` | financeiro e admin decidem; coordenação consulta | `/conferencia-competencia` `/competencias` |
| VIDEO-FIN-004 | Fechar Competência: os seis portões e o que a trava NÃO alcança | DIVIDIR | P0 | 7 | `curso.fin.competencias` | `aula.fin.fechar` | financeiro e admin fecham; as cenas em `/escala` são gravadas com `coordenacao` | `/competencias` `/escala` |
| VIDEO-FIN-010 | Gerar Financeiro: idempotência, supersessão e o vencimento que às vezes não vem | CRIAR | P0 | 7 | `curso.fin.competencias` | `aula.fin.gerar_financeiro` | financeiro e admin | `/competencias` `/recebimentos` `/pagamentos` |
| VIDEO-FIN-011 | Depois de fechar: reabrir, cancelar, excluir — e os três caminhos que não existem | CRIAR | P1 | 6 | `curso.fin.competencias` | `aula.fin.excecoes` | financeiro e admin | `/competencias` |
| VIDEO-FIN-005 | Baixar recebimentos e pagar profissionais sem destruir saldo | DIVIDIR | P0 | 7 | `curso.fin.recebimentos_pagamentos` | `aula.fin.recebimentos`; `aula.fin.pagamentos` | financeiro e admin operam; coordenação lê `/recebimentos` e `/pagamentos` | `/recebimentos` `/pagamentos` `/documentos-central` |
| VIDEO-FIN-012 | Adiantamento: um por semana, abatido por competência | CRIAR | P1 | 5 | `curso.fin.adiantamentos_despesas` | `aula.fin.adiantamentos` | financeiro e admin apenas — coordenação não abre `/adiantamentos` | `/adiantamentos` `/pagamentos` |
| VIDEO-FIN-006 | Despesas por categoria — e o alerta que tem nome, tem filtro e nunca dispara | DIVIDIR | P2 | 5 | `curso.fin.adiantamentos_despesas` | `aula.fin.despesas` | financeiro e admin apenas — coordenação não abre `/despesas` | `/despesas` `/alertas` |
| VIDEO-FIN-013 | Ler o caixa: quatro recortes que não se somam | CRIAR | P2 | 6 | `curso.fin.fluxo_caixa` | `aula.fin.fluxo_caixa`; `aula.fin.visoes_complementares` | financeiro e admin — coordenação não abre `/fluxo-caixa` | `/fluxo-caixa` `/historico` `/dashboard` |

---

### 2.6 Assistencial — TRAIN-ASS

`trilha.assistencial` · perfis `enfermagem`, `coordenacao`, `admin` · 2 cursos
published (TRAIN-ASS-01 PAD · 3 aulas · 18 min; TRAIN-ASS-02 Reabilitação ·
3 aulas · 17 min) · 6 aulas · 35 min · 1 avaliação (`aval.ass`, 8 questões, nota
mínima 75) · 2 exercícios obrigatórios. Hoje há **um único vídeo**
(`VIDEO-ASS-001`), que tenta cobrir quatro unidades em 6 minutos.

**Resumo pedagógico.** A descoberta central da trilha é que **só itens de
natureza `modalidade_assistencial` viram escala** (`workflowExecutor.js:900`) —
um PAD vigente contendo apenas Serviços e Recursos passa na verificação da Saúde
do Sistema e mesmo assim faz a geração de escala falhar. Em torno disso: a
armadilha Duplicar × Nova versão × Editar-a-vigente (o Resumo tem um botão
"Editar plano" que abre a **vigente** em edição, `PlanoResumoModal.jsx:60`); o
número de ícones da linha varia com o status (rascunho 7, vigente 6, encerrado
5); "Nova versão" opera sobre o **contrato**, não sobre a linha clicada; e o PAD
que nasce da Ativação pode nascer **vazio** (`criarPlanoDeAtivacaoWF`, itens em
modo fail-open). Na Reabilitação: os cinco cards do topo mostram 0 ao abrir
porque o filtro Status nasce em "Agendado"; o desfecho da sessão é
**irreversível** (os três botões só existem em `isAgendado`); e "Falta do
Profissional" **não é registrável** — o modal e o card existem sem gatilho.

A ordem é: (1) ler o plano vigente e distinguir o que vira escala do que é
documento clínico; (2) evoluir por versões pelo caminho seguro Duplicar → Editar
→ Ativar; (3) reconhecer o aditivo em rascunho; (4) prescrever reabilitação como
regra recorrente; (5) operar a Agenda; (6) decidir onde cada registro vive
(quatro destinos, não dois); (7) reconhecer as portas sem volta antes de
atravessá-las.

**Bloqueio de conteúdo:** `aval.ass.q8` está refutada e `aval.ass.q2` redige a
resposta certa com o nome do botão que **não** passa por ativação. Publicar
`VIDEO-ASS-002` e `VIDEO-ASS-005` sem corrigir a prova reprova quem assistiu.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-ASS-001 | PAD: o plano que comanda a escala | DIVIDIR | P0 | 5 | `curso.ass.pad` | `aula.ass.pad_conceito` | enfermagem, coordenação, admin — cenas 6 e 7 demonstradas por coordenação | `/plano-assistencial` `/escala` `/pacientes/:id` |
| VIDEO-ASS-002 | Evoluir o PAD: Duplicar, editar, Ativar | CRIAR | P0 | 8 | `curso.ass.pad` | `aula.ass.pad_versao` | enfermagem, coordenação, admin | `/plano-assistencial` `/pacientes/:id` |
| VIDEO-ASS-003 | Substituí o PAD: o aditivo em rascunho | CRIAR | P1 | 5 | `curso.ass.pad` | `aula.ass.pad_aditivo` | coordenação e admin executam; enfermagem assiste (não acessa `/contratos`) | `/plano-assistencial` `/contratos` |
| VIDEO-ASS-004 | Prescrever reabilitação: a regra que se repete | CRIAR | P0 | 6 | `curso.ass.reabilitacao` | `aula.ass.eventos` | enfermagem, coordenação, admin | `/eventos-assistenciais` |
| VIDEO-ASS-005 | Agenda: agendar a sessão e registrar o que aconteceu | CRIAR | P0 | 7 | `curso.ass.reabilitacao` | `aula.ass.agenda` | enfermagem, coordenação, admin | `/eventos-assistenciais` `/eventos-assistenciais?aba=agenda` |
| VIDEO-ASS-006 | Regra, sessão ou fato solto: onde cada registro vive | CRIAR | P1 | 5 | `curso.ass.reabilitacao` | `aula.ass.evento_vs_ocorrencia` | enfermagem, coordenação, admin (a linha da Escala só é executável por admin/coordenação) | `/pacientes/:id` `/eventos-assistenciais` |
| VIDEO-ASS-007 | O que não volta: excluir, encerrar e registrar sem desfazer | CRIAR | P0 | 6 | `curso.ass.reabilitacao` | `aula.ass.destrutivas` **(a criar)** | enfermagem e admin executam (ASS_DEL = admin + enfermagem); coordenação assiste | `/plano-assistencial` `/eventos-assistenciais` `/eventos-assistenciais?aba=agenda` |

---

### 2.7 RH — TRAIN-RH

`trilha.rh` · "RH — cadastro, dossiê e ciclo do profissional" · perfis `rh`,
`coordenacao`, `admin` · 2 cursos · 1 módulo cada · 6 aulas · 38 min.

**Resumo pedagógico.** O RH **não tem módulo próprio**: `menuConfig.js` não tem
grupo RH, e a rota `/documentos` foi removida em 23/07/2026. Ele opera duas telas
de outros módulos (`/cuidadoras` e `/documentos-central/*`) e produz dado crítico
cujas consequências não pode ver — `ROUTE_ROLES` **não** dá a `rh` `/escala`,
`/alertas`, `/pendencias`, `/saude-sistema`, `/financeiro-config`, `/historico`,
`/relatorios` nem `/plano-assistencial`. A ordem dos grupos na Sidebar do perfil
`rh`, de cima para baixo, é **Documentos → Assistência → Gerencial** (Comercial,
Financeiro e Administração ficam vazios e somem): toda cena de abertura precisa
respeitar essa ordem.

A correção pedagógica de fundo é que a assimetria não é só "produzir sem
enxergar": em **três** pontos o RH produz um estado que **nenhuma tela do sistema
desfaz** — `config_pagamento` não tem controle de desativação nem de exclusão em
lugar nenhum; excluir profissional **não é recusado pelo banco** (as relations de
`atendimentos` para `cuidadoras` são declaradas sem `cascadeDelete`, e
`profissional_clientes` traz `cascadeDelete:false` explícito, então a exclusão
passa e limpa o nome da pessoa do histórico); e a importação via Excel não tem
confirmação, transação nem desfazer.

A ordem é: (1) cadastrar em dois tempos — quatro campos travam com uma única
mensagem genérica, e as abas Alocações/Pagamento só existem com
`initialData?.id`; (2) tornar pagável — Alocação é a fonte primária do custo, com
o Valor Plantão do cadastro como rede; (3) conduzir o ciclo — cinco status, com o
servidor bloqueando escalar não-ativo em data **estritamente futura** e o wizard
de documentos listando só ativos, mas o autocomplete de Anexos **não** filtrando
por status; (4) montar e manter o dossiê; (5) emitir os oito documentos de RH;
(6) importar em lote sem destruir a base.

**Bloqueio de entrega:** hoje apenas `aula.rh.cadastrar` e `aula.rh.status_ciclo`
declaram `videoCodigo`, e **ambas apontam para `VIDEO-RH-001`**. Esta grade exige
editar `apps/web/src/lib/academy/catalog/cursos/rh.js` antes de gravar.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-RH-001 | Cadastrar um profissional que salva na primeira tentativa | DIVIDIR | P0 | 7 | `curso.rh.profissional` | `aula.rh.cadastrar` | rh executa · coordenação · admin — Básico | `/cuidadoras` |
| VIDEO-RH-002 | O profissional pagável: as abas Alocações e Pagamento | CRIAR | P0 | 7 | `curso.rh.profissional` | `aula.rh.config_pagamento` | rh executa · coordenação · admin — Básico/Intermediário | `/cuidadoras` `/saude-sistema` |
| VIDEO-RH-003 | Status e desligamento: a ordem que evita o retrabalho | CRIAR | P0 | 8 | `curso.rh.profissional` | `aula.rh.status_ciclo` | rh executa · coordenação · admin — Intermediário | `/cuidadoras` `/documentos-central?gerar=1` `/documentos-central/anexos` `/escala` `/saude-sistema` |
| VIDEO-RH-004 | O dossiê do profissional: anexar, versionar e não perder | DIVIDIR | P1 | 7 | `curso.rh.documentos` | `aula.rh.anexos` | rh executa · coordenação · admin — Básico | `/documentos-central/anexos` |
| VIDEO-RH-005 | Os oito documentos de RH: a origem Profissional | CRIAR | P1 | 7 | `curso.rh.documentos` | `aula.rh.gerar_documento`; `aula.rh.lgpd` | rh executa · coordenação · admin — Intermediário | `/documentos-central?gerar=1` `/documentos-central/todos` `/documentos-central/anexos` |
| VIDEO-RH-006 | Importar profissionais via Excel sem sujar a base | CRIAR | P1 | 5 | `curso.rh.profissional` | `aula.rh.importacao` **(a criar)** | rh executa · coordenação · admin — Intermediário | `/cuidadoras` |

---

### 2.8 Documentos — TRAIN-DOC

`trilha.documentos` · transversal aos **6 perfis documentais** (`admin`,
`coordenacao`, `rh`, `financeiro`, `comercial`, `enfermagem`).

**Resumo pedagógico.** Quatro gestos, nesta ordem.

**(0) Escolher a porta.** O menu Documentos tem quatro itens **só** para
`admin`/`coordenacao`/`rh`: `Sidebar.jsx:511-520` filtra por `podeAcessar` e
`ROUTE_ROLES['/documentos-central/anexos']` é `['admin','coordenacao','rh']` —
`financeiro`, `comercial` e `enfermagem` veem **três**. Metade do público da
trilha nunca verá a quarta porta que o material descreve.

**(1) Gerar.** O wizard tem **seis** origens (três ocultadas por RBAC), e a
origem Financeiro **inverte** a ordem (Tipo de Documento antes do Registro). Não
há preview — o próprio wizard escreve isso em tela — exceto nos 2 modelos Premium
de Proposta. E a deduplicação da origem Contrato é **janelada**:
`buscarDocumentoExistente` olha só os 5 documentos mais recentes e casa por
`template_nome_snapshot`, então acima de 5 documentos, ou depois de um rename do
modelo, a regeração **duplica** — com a mesma mensagem de sucesso. O comportamento
é não-determinístico para o operador; a única verificação confiável é a data/hora
em Gerados.

**(2) Arquivar e consultar.** Um documento excluído em Gerados **continua
localizável** (filtro Tipo = "Excluído", que é um Select sobre os 9 estados do
workflow, não sobre tipos de documento). O que não existe é o botão de restaurar:
`restaurarDocumento` não tem nenhum consumidor `.jsx`. A lição correta é "você
consegue ver o que excluiu — o que você não consegue é trazer de volta sozinho".

**(3) Os anexos** — o bloco de maior risco, por três achados: a exclusão de anexo
é **física e irreversível** (o oposto exato da exclusão de Gerados, na tela ao
lado); a Data de Validade é um campo **escrito-e-cego** (sem coluna, sem filtro,
sem exibição, sem alerta); e a "Nova Versão" — que o material manda usar para
renovar documento vencido — **descarta em silêncio** a validade e as observações
editadas, nascendo com a validade velha.

**(4) Manter a base** — Studio e Biblioteca, só para `admin`/`coordenacao`/`rh`.
Duas crenças falsas a desfazer ("publicar disponibiliza no Novo" e "editar um
componente altera todos os modelos") e uma porta de mão única sem confirmação
(Arquivar). E o botão "Novo Modelo" cria um código que **nunca** estará na Matriz
Central: escolhido pela origem Em branco, estoura o mesmo erro técnico dos 6
templates `piloto-*`.

Nesta trilha há **três** operações irreversíveis, não duas: excluir documento
gerado (soft, sem volta na tela), arquivar modelo (sem confirmação, sem volta) e
excluir anexo (física, definitiva). Cada uma ganha vídeo próprio, por mandato.

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-DOC-012 | Central de Documentos: qual das quatro portas é a sua | CRIAR | P0 | 4 | `curso.doc.gerar` | `aula.doc.central` | os 6 perfis documentais | `/documentos-central?gerar=1` `/documentos-central` `/documentos-central/todos` `/documentos-central/anexos` `/document-studio` |
| VIDEO-DOC-001 | Gerar um documento oficial a partir de um Contrato | REGRAVAR | P0 | 7 | `curso.doc.gerar` | `aula.doc.wizard` | admin, coordenação, comercial executam; os 6 perfis como leitura | `/documentos-central?gerar=1` `/documentos-central/todos` |
| VIDEO-DOC-004 | Escolher a origem certa: as seis origens do Gerar Documento | CRIAR | P0 | 6 | `curso.doc.gerar` | `aula.doc.wizard`; `aula.doc.processos` | os 6 perfis, com ênfase em rh, enfermagem, financeiro e comercial | `/documentos-central?gerar=1` |
| VIDEO-DOC-011 | Quando o wizard recusa: documento em branco e geração bloqueada | CRIAR | P1 | 5 | `curso.doc.gerar` | `aula.doc.wizard` | os 6 perfis; a cena do Recibo interessa a financeiro/admin/coordenação | `/documentos-central?gerar=1` |
| VIDEO-DOC-002 | Gerados: localizar, visualizar e exportar sem enganar o destinatário | DIVIDIR | P0 | 6 | `curso.doc.gerar` | `aula.doc.gerados` | os 6 perfis documentais | `/documentos-central/todos` |
| VIDEO-DOC-005 | Excluir em Gerados: some da lista, não some do banco — e não volta pela tela | CRIAR | P1 | 5 | `curso.doc.gerar` | `aula.doc.gerados` | os 6 perfis que acessam `/documentos-central/todos` | `/documentos-central/todos` |
| VIDEO-DOC-006 | Anexar corretamente: o vínculo, o tipo e o título que ninguém mais corrige | DIVIDIR | P0 | 7 | `curso.doc.anexos` | `aula.doc.anexar` | admin, coordenação, rh | `/documentos-central/anexos` |
| VIDEO-DOC-007 | Nova versão e ciclo de vida do anexo: o que o sistema guarda e o que ele descarta | CRIAR | P1 | 6 | `curso.doc.anexos` | `aula.doc.anexar` | admin, coordenação, rh (únicos com escrita em `documentos_arquivos`) | `/documentos-central/anexos` |
| VIDEO-DOC-013 | Excluir um anexo: a única exclusão que apaga de verdade | CRIAR | P0 | 4 | `curso.doc.anexos` | `aula.doc.anexar` | admin, coordenação, rh | `/documentos-central/anexos` `/documentos-central/todos` |
| VIDEO-DOC-008 | O dossiê do paciente e a porta que dá para o Cliente | DIVIDIR | P1 | 6 | `curso.doc.anexos` | `aula.doc.dossie_lgpd` | os 6 perfis — **único** vídeo de anexos acessível a financeiro, comercial e enfermagem | `/pacientes` `/documentos-central/anexos` |
| VIDEO-DOC-009 | Modelos: o que o seu perfil pode fazer nesta tela | CRIAR | P2 | 4 | `curso.doc.modelos` | `aula.doc.capacidades` | os 6 perfis, em especial financeiro, comercial e enfermagem (só consulta) | `/document-studio` |
| VIDEO-DOC-003 | Manter um modelo com governança: salvar, publicar e a porta de mão única | DIVIDIR | P0 | 8 | `curso.doc.modelos` | `aula.doc.manter_modelos` | admin, coordenação, rh (gestão completa em `capacidadesModelos`) | `/document-studio` `/documentos-central?gerar=1` |
| VIDEO-DOC-010 | Biblioteca de Componentes: o bloco é copiado, não é linkado | SUBSTITUIR | P1 | 6 | `curso.doc.modelos` | `aula.doc.biblioteca` | admin, coordenação, rh | `/biblioteca-componentes` `/document-studio` `/contratos` |

---

### 2.9 Administração — TRAIN-ADM

`trilha.administracao` · governança do sistema · perfil `admin` exclusivo ·
3 cursos · 11 aulas · 70 min de aula. Os 3 vídeos herdados cobrem 17 minutos, e
nenhum deles pode ser gravado como está.

**Resumo pedagógico.** O aluno desta trilha é o único perfil **sem ninguém acima
dele** para barrar um erro: ele concede e revoga acesso, muda parâmetros que
valem para a empresa inteira e opera as ações sem volta do produto. A trilha vive
em duas rotas exclusivas de admin — `/configuracoes` (8 abas, `roles.js:54`) e
`/saude-sistema` (`roles.js:56`).

Quatro correções mudam o que se ensina: **(a)** a aula de abertura carrega três
afirmações refutadas na mesma tabela (Usuários "ativar/desativar contas";
Perfis "permissões, módulos e comportamentos por papel"; Módulos "ligar e
desligar módulos da instalação") — nenhuma das três existe; **(b)** "o servidor
recusa quem tenta elevar o próprio papel" é verdade só para **não**-administradores:
`seguranca-role-guard.pb.js` autoriza `ehAdmin` a mudar qualquer role, inclusive
o próprio, e o lápis está habilitado na linha "(você)" — o administrador pode se
rebaixar e perder `/configuracoes` para sempre, sem caminho de volta pela UI;
**(c)** "aposentar = desmarcar Ativo" **não é seguro**: o Resolver carrega os
catálogos com `filter: 'ativo = true'`, e desmarcar um tipo **em uso** faz a
próxima geração cair no catálogo estático congelado dos 12 códigos oficiais,
descartando silenciosamente dias e turnos — ou devolvendo `{dias:[], turnos:[]}` e
uma escala vazia; **(d)** o alcance de dois catálogos está invertido: `Regras de
Escala` e `Tipos de Escala` são **CRUD sem consumidor** — `resolverRegras` nunca
é chamada em `apps/web/src`, e `listarTiposEscala` só é alcançada por uma flag que
nenhum dos três consumidores passa. O ensino correto é o oposto do antigo: mexer
ali não muda escala nenhuma, e o perigo é o administrador passar um dia
construindo regras que não valem nada.

O catálogo isola **cinco** operações irreversíveis: autobloqueio do admin,
exclusão de usuário, exclusão/inativação de catálogo do Motor, Restaurar (que
**mescla**) e Formatar Sistema (palavra-chave `ZERAR`).

| ID | Título | Decisão | Pri | Dur | Curso | Aulas | Público | Rotas |
|---|---|---|---|---:|---|---|---|---|
| VIDEO-ADM-010 | As oito abas de Configurações: o mapa da administração | CRIAR | P1 | 3 | `curso.adm.usuarios` | `aula.adm.configuracoes_visao_geral` | admin — primeiro vídeo da trilha, pré-requisito de todos os outros | `/configuracoes?aba=usuarios` `/configuracoes?aba=motor_escalas` `/saude-sistema` `/pendencias` |
| VIDEO-ADM-001 | Criar um usuário com o perfil da função | REGRAVAR | P0 | 5 | `curso.adm.usuarios` | `aula.adm.criar_usuario`; `aula.adm.menor_privilegio` | admin — único perfil que abre `/configuracoes` | `/configuracoes?aba=usuarios` `/configuracoes?aba=auditoria` |
| VIDEO-ADM-004 | Desligamento: revogar acesso sem apagar autoria — e sem se trancar do lado de fora | CRIAR | P0 | 7 | `curso.adm.usuarios` | `aula.adm.desligamento_papel` | admin, sobretudo quem responde por desligamentos junto com o RH | `/configuracoes?aba=usuarios` `/configuracoes?aba=auditoria` |
| VIDEO-ADM-002 | Aba Sistema: a identidade que sai nos documentos | DIVIDIR | P1 | 5 | `curso.adm.configuracoes` | `aula.adm.aba_sistema` | admin | `/configuracoes?aba=config_sistema` `/configuracoes?aba=personalizar` |
| VIDEO-ADM-005 | Perfis e Módulos: o que essas duas abas realmente fazem | CRIAR | P0 | 4 | `curso.adm.configuracoes` | `aula.adm.perfis_modulos` | admin, sobretudo quem atende chamados internos de acesso | `/configuracoes?aba=config_perfis` `/configuracoes?aba=config_modulos` `/configuracoes?aba=usuarios` |
| VIDEO-ADM-006 | Motor de Escalas: medir o raio de impacto antes de mexer | DIVIDIR | P0 | 6 | `curso.adm.configuracoes` | `aula.adm.motor_escalas` | admin, normalmente junto com a coordenação, que sofre o efeito | `/configuracoes?aba=motor_escalas` |
| VIDEO-ADM-012 | Tipos de Escala e Regras: o catálogo que não comanda nada | DIVIDIR | P1 | 4 | `curso.adm.configuracoes` | `aula.adm.motor_escalas` | admin, com a coordenação convidada | `/configuracoes?aba=motor_escalas` |
| VIDEO-ADM-003 | Auditoria: o que ela prova e o que ela não prova | DIVIDIR | P0 | 4 | `curso.adm.governanca` | `aula.adm.auditoria` | admin — rotina periódica de governança, não só depois de incidente | `/configuracoes?aba=config_sistema` `/configuracoes?aba=auditoria` |
| VIDEO-ADM-007 | Backup: gerar e saber o que o arquivo guarda | DIVIDIR | P0 | 5 | `curso.adm.governanca` | `aula.adm.backup` | admin — rotina semanal e obrigatória antes de operação de risco | `/configuracoes?aba=backup` |
| VIDEO-ADM-008 | Restaurar e Formatar: as duas operações sem volta | DIVIDIR | P0 | 5 | `curso.adm.governanca` | `aula.adm.backup` | admin — operação de janela combinada, nunca improvisada | `/configuracoes?aba=backup` |
| VIDEO-ADM-009 | Saúde do Sistema: 17 verificações de dados, lidas por severidade | DIVIDIR | P0 | 5 | `curso.adm.governanca` | `aula.adm.saude_sistema` | admin — rotina semanal e depois de grandes movimentações | `/saude-sistema` `/pacientes` `/plano-assistencial` `/escala` |

---

## 3. Aulas sem vídeo, por decisão

Quinze blocos de conteúdo ficam **deliberadamente** sem vídeo. Nenhum é omissão:
cada um tem classe e motivo. As classes são: `TEXTO_BASTA` (vocabulário
definicional que o vídeo só narraria), `COBERTA_POR_OUTRO_VIDEO` (a demonstração
já existe em outro item deste catálogo), `CONCEITUAL` (enunciado que o produto
não deixa ver em cena) e `PRODUCT_GAP` (a tela que provaria o ponto não é
acessível ao público da aula, ou não produz o efeito).

| Trilha | Aula (ou bloco) | Classe | Motivo — e a correção de texto que ela exige |
|---|---|---|---|
| Onboarding | `aula.onb.pessoas` — Paciente, cliente e profissional | TEXTO_BASTA | Vocabulário definicional; cada conceito tem vídeo mais profundo na trilha da área (COM-006, RH-001, OPS-002/006). **Correção obrigatória:** o texto afirma que cliente e paciente "nascem oficialmente na Ativação — não se cadastra por fora", e `/pacientes` tem dois caminhos explícitos de cadastro direto (Cadastrar Paciente Existente e Importar via Excel). Reescrever para "o caminho oficial para um contrato em andamento é a Ativação; os cadastros diretos existem para migração de base". |
| Onboarding | `aula.onb.ciclo_documentos` — Contrato, competência, documento e pendência | TEXTO_BASTA | São quatro definições, cada uma com vídeo dedicado na trilha da área; três já aparecem em tela em `VIDEO-ONB-003` e `VIDEO-ONB-008`. **Ressalva:** a contraposição "pendências confiáveis × alertas com limitações" envelhece mal — citar a limitação concreta (o card "Documentos dos Profissionais" nunca sai de zero). |
| Comercial | `aula.com.propostas_visao` — A tela de Propostas | COBERTA_POR_OUTRO_VIDEO | Metade é vocabulário puro (os sete status do Kanban), que uma tabela ensina melhor e não envelhece; a outra metade é comportamental (aqui arrastar **executa** a transição) e é filmada dentro do `VIDEO-COM-005`, cenas 1, 5 e 6. **Correção obrigatória:** o bloco NÃO_FAZER adverte contra escolher status que a UI não oferece em lugar nenhum, e deixa sem aviso o risco real — mudar o Status pelo formulário e pular o aceite. |
| Operação | `aula.ops.nao_fazer_consolidado` | COBERTA_POR_OUTRO_VIDEO | Revisão consolidada cujos oito itens já são demonstrados em cena por outros vídeos desta trilha (OPS-003, 004, 005, 009, 010, 012, 013, 014). Lista de recusas é melhor em texto: é consultável e imprimível. **Correção obrigatória:** o item 4 manda "usar 24 horas ou 24x48", e `24x48` **não existe** como modalidade (o código oficial é `24_horas`, `modalidadeAtendimento.js:9`). |
| Financeiro | `aula.fin.nao_fazer_consolidado` | COBERTA_POR_OUTRO_VIDEO | Recapitulação dos sete erros críticos, cada um demonstrado ao vivo em FIN-001/002/003/004/010/011/013. **Não pode ser publicada como está: cinco dos sete itens estão factualmente errados hoje** (GL002-FIN-001 e -002 corrigidos; "completar o vencimento" é ação impossível; "competência de ajuste" não existe; GL002-SH-001 corrigido). Sobrevivem intactos apenas TRAINING_BUG-02 e a proibição de editar atendimento de competência fechada — este com a ressalva de que a trava não cobre exclusão. |
| Assistencial | `aula.ass.eventos` — bloco ALERTA de cobertura GL-002 | TEXTO_BASTA | Nota interna de governança de auditoria com validade datada: em vídeo envelhece mal, não instrui ação e transmite insegurança sobre uma tela que funciona. Fica no texto da aula, fora do roteiro. |
| Assistencial | `aula.ass.pad_versao` — item "não deixe paciente ativo sem PAD vigente" | PRODUCT_GAP | A verificação real é por **contrato**, não por paciente (`systemHealthService.js:268`), e as duas telas citadas são inacessíveis ao público principal (`/pendencias` é admin+coordenação; `/saude-sistema` é admin). A consequência que o aluno **pode** ver — a escala travando — está no `VIDEO-ASS-001`, cena 7. |
| Assistencial | `aula.ass.pad_conceito` — "existe uma só versão vigente por paciente" | CONCEITUAL | A invariante é garantida por índice único parcial no banco (`idx_pa_contrato_vigente_unique`, migration 180) e a UI reordena as operações para nunca violá-la: não existe cena em que o aluno veja a regra sendo aplicada, só o resultado — que já está no `VIDEO-ASS-002`, cena 5. **Corrigir a redação de "por paciente" para "por contrato".** |
| RH | `aula.rh.lgpd` — metade de conduta (os 4 passos, o NÃO FAZER e a citação final) | CONCEITUAL | A metade acionável (Termo LGPD e Termo de Confidencialidade como documentos emissíveis) vai para o `VIDEO-RH-005`. A metade de conduta não tem superfície demonstrável para `rh`: `/historico` e a aba Auditoria são as únicas telas que registrariam acesso, e nenhuma é acessível a esse perfil. Filmar "não salve no WhatsApp" produziria encenação, não demonstração. Fica como texto, com remissão de 20 s dentro do RH-005. |
| RH | `aula.rh.anexos` — bloco sobre o card "Documentos dos Profissionais" | PRODUCT_GAP | Não é filmável pelo aluno de RH: o perfil não acessa `/alertas`, e mesmo para quem acessa o cartão fica permanentemente em zero — os rótulos `documento_vencido`/`documento_a_vencer` existem desde GL-003, o produtor não. O `VIDEO-RH-004` narra o fato em uma frase (cena 7) e não abre a tela. |
| RH | `aula.rh.cadastrar` — bloco NÃO FAZER sobre exclusão de profissional com histórico | COBERTA_POR_OUTRO_VIDEO | Migra para o `VIDEO-RH-003`, cena 10, onde há contexto (a pessoa acabou de ser desligada). **Correção obrigatória:** ao contrário do que a aula sugere, o banco **não** recusa a exclusão. |
| Documentos | `aula.doc.processos` | COBERTA_POR_OUTRO_VIDEO | A pergunta que ela faz ("qual documento para qual momento") é, no produto real, "qual **origem** do wizard" — escolha que só se aprende vendo o Select aberto. Absorvida pelo `VIDEO-DOC-004`, que corrige de quebra os dois erros da tabela (o caminho do contrato não é a aba Documentos, e faltam as linhas Profissional e Financeiro). |
| Documentos | `aula.doc.central` | COBERTA_POR_OUTRO_VIDEO | Passa a ter vídeo próprio (`VIDEO-DOC-012`). Registrada aqui para deixar explícito que a omissão foi identificada, não silenciada: a tabela da aula afirma que Gerados guarda documentos "cada um com código único" (não existe campo de código) e ensina "quatro itens" de menu, quando três perfis veem três. |
| Documentos | `aula.doc.capacidades` | COBERTA_POR_OUTRO_VIDEO | Coberta pelo `VIDEO-DOC-009`. Registrada porque a tabela desta aula é o **único** conteúdo da trilha que confere byte a byte com o código (`capacidadesModelos`, `roles.js:258-268`): o vídeo existe pela **forma** (o produto não desabilita, ele não renderiza), não por erro de conteúdo. |
| Administração | `aula.adm.nao_fazer_consolidado` — "O que NÃO fazer na administração" | COBERTA_POR_OUTRO_VIDEO | Não introduz tela, caminho nem gesto novo: recapitula recusas já demonstradas em ADM-001, ADM-004, ADM-006, ADM-008 e ADM-009. **Condição:** o item 2 ("Excluir usuários com histórico — desative") manda fazer algo que não existe e vira "revogue trocando a senha e rebaixando o perfil"; e faltam dois itens que os vídeos demonstram — nunca editar a própria linha na aba Usuários, e nunca alterar o campo `Código` de um Tipo de Atendimento em uso. |

---

## 4. Bloqueado por lacuna de produto

### 4.1 O vídeo bloqueado

| Vídeo | Trilha | Dur | Por que está bloqueado |
|---|---|---:|---|
| `VIDEO-ONB-009` — A Academia por dentro: minha trilha, minha avaliação, meu certificado | Onboarding | 4 | Decidido, roteirizado e **não gravável hoje**. |

O bloqueio não é "falta a aula". É estrutural e tem três camadas:

1. **Não existe Feature ID de Academia.** Nenhum dos 38 IDs do `featureRegistry.js`
 aponta para uma rota `/academia`.
2. **Não existe verbete de ajuda.** `lib/helpContent.js` não tem entrada para
 `/academia`, e como o `HelpTitleButton` só monta com verbete **ou** aula
 mapeada por Feature ID, o botão "?" **não é renderizado em nenhuma tela da
 Academia**. A única área liberada aos 8 perfis é a única sem ajuda em
 contexto — e é onde `cuidador` e `visualizacao` passam metade do tempo de uso.
3. **Não existe a aula que hospedaria o vídeo.** `aula.onb.academia` precisa ser
 criada em TRAIN-ONB-01, junto com a feature `shell.academia`.

Enquanto as três camadas não forem fechadas, o vídeo permanece BLOQUEADO. Ele
conta no catálogo (94) e **não** conta nos minutos produzíveis (530).

### 4.2 Gaps transversais — aparecem em mais de uma trilha

Onze lacunas foram encontradas por mais de uma trilha. Estão listadas uma vez só.

- **DELETE de atendimento não é bloqueado por hook nenhum, nem depois do
 fechamento.** `bloqueio-atendimento-pos-fechamento.pb.js` registra apenas
 `onRecordUpdateRequest`, e o próprio cabeçalho do arquivo (linhas 110-113)
 declara a exclusão fora de escopo. O sistema **proíbe alterar** um atendimento
 de competência fechada e **permite excluí-lo**, individualmente ou em lote pelo
 botão "Excluir N registros" (`EscalaPage.jsx:714`), sem motivo e sem timeline.
 É a única inconsistência de proteção do produto. *(Onboarding, Operação, Financeiro)*
- **Os cinco eventos de vida do paciente não têm ponto de entrada.** Alta, Óbito,
 Suspensão, Internação e Reativação existem no back-end (migration 175,
 `WFE_STATUS_MAP`) e o Select de status oferece só Ativo/Inativo
 (`PacienteFormModal.jsx:268-271`); `INTERNACAO` e `REATIVACAO` nem mapeamento
 têm. Só é ensinável por negação. *(Onboarding, Gestão, Operação)*
- **A aba Timeline do paciente nunca recebe evento.** Nenhum ponto do sistema
 grava `timeline_events` com `entity_type='paciente'`; a Atividade Recente da
 barra lateral lê a mesma fonte. Estado permanente: "Nenhum evento registrado
 ainda para este paciente." *(Onboarding, Operação, Assistencial)*
- **Não existem "Cancelar" nem "Encerrar" atendimento em tela alguma.**
 `CANCELAMENTO_ATENDIMENTO` e `ENCERRAMENTO_ATENDIMENTO` estão no
 `workflowRegistry` sem acionador. A única saída oferecida é justamente a que
 destrói o registro. *(Onboarding, Operação)*
- **O card "Documentos dos Profissionais" da Central de Alertas nunca sai de
 zero.** `useAlertas.js:56-66` não inclui `documento_cuidadora` na contagem e
 nenhum dos seis hooks de alerta grava os tipos `documento_vencido` /
 `documento_a_vencer` — os rótulos existem desde GL-003, o produtor não.
 *(Onboarding, Operação, RH, Documentos)*
- **O alerta de Despesa Recorrente tem rótulo e filtro e não tem origem.**
 `tiposAlerta.js:42-45` e `AlertasPage.jsx:310-324` o oferecem entre os 9 tipos,
 mas o modal Nova Despesa não expõe `recorrente` nem
 `dia_vencimento_recorrente`, e não há card no resumo. Filtrar por ele devolve
 lista vazia permanentemente. *(Operação, Financeiro)*
- **`/fluxo-caixa` não tem seletor de período.** Janela fixa nos últimos 6 meses,
 sem controle de filtro, com três recortes diferentes convivendo na mesma tela.
 *(Gestão, Financeiro)*
- **A Auditoria não cobre o CRUD de usuários.** `logAudit` tem 6 chamadores,
 todos em `ConfiguracoesPage.jsx`; `usuariosService.js` não importa o
 `auditService`; não há `pb_hook` de auditoria sobre `users`. A origem "Usuário"
 existe no filtro e volta sempre vazia. *(Onboarding, Administração)*
- **O `GerarDocumentoModal` não recebe o paciente do Workspace.** A assinatura
 nem aceita a prop (`GerarDocumentoModal.jsx:129`) e `WorkspaceActionBar.jsx:111`
 o abre sem ela: o operador precisa reselecionar o paciente estando dentro do
 Workspace dele. *(Operação, Assistencial)*
- **Assinatura digital com validade jurídica não implementada (DOC-001).** O
 bloco de assinatura do documento gerado é apenas visual, e o PDF é rasterizado
 (DOC-004). Qualquer promessa de documento "assinado" pelo sistema é falsa.
 *(RH, Documentos)*
- **`24x48` não existe como modalidade.** O vocabulário oficial tem 12 códigos
 (`modalidadeAtendimento.js:7-20`); "24x48" só aparece como tipo de **repetição**
 na BR-004 do `businessRulesEngine`, campo que o gerador nunca lê — e como opção
 do Select de Tipo de Repetição no Motor de Escalas. *(Operação, Administração)*

### 4.3 Gaps por trilha

#### Onboarding

- Exclusão física sem motivo e sem trilha em **treze telas de produção**: Escala (individual e em lote), Contratos (qualquer status, inclusive vigente), Propostas, Leads, PAD, Adiantamentos, Despesas, Alertas, Anexos, Competências, Configuração Financeira (3 pontos) e Motor de Escalas. Nenhuma registra motivo, escreve timeline ou chama `logAudit`. Só "Formatar Sistema" tem fricção real.
- As três features do shell declaram `rotas: []` — `shell.navegacao`, `shell.busca_global` e `shell.smart_header` não resolvem por `featuresDaRota`, então o bloco "Aprender esta funcionalidade" **jamais** oferece as aulas do Onboarding em tela alguma. E `acesso.login` aponta para `/login`, que não tem painel de ajuda.
- O sino e o escudo do cabeçalho não têm RBAC: `Header.jsx:325-333` os renderiza para os 8 perfis e eles navegam para `/saude-sistema` (1 de 8) e `/alertas` (2 de 8). Para a maioria, o clique termina em "Acesso restrito".
- O rótulo "Novo Paciente" aparece em dois lugares e em nenhum dos dois cadastra paciente: o comando do Ctrl+K navega para `/pacientes`, e o botão da tela abre o modal "Novo Estudo Comercial". O cadastro direto chama-se "Cadastrar Paciente Existente".
- Não existe personalização de tema nem de escala da interface fora de `/configuracoes` (só `admin`). A única personalização universal é "Configurar Smart Header", no cartão de perfil, sem RBAC — e nenhum roteiro do catálogo a ensinava.
- Não existe recuperação nem troca de senha pelo próprio usuário: a tela de login não tem "Esqueci minha senha" e o `MeuPerfilModal` não edita e-mail nem senha. Toda a política de senha depende de um canal humano que o produto não expõe.
- A Busca Global é estruturalmente vazia para `cuidador`: os Providers são gated por módulo e esse perfil tem todos em NONE — o Ctrl+K dele devolve apenas Dashboard, Academia e Certificados.
- `AVAL-ONB` tem quatro questões avaliadas sobre comportamento refutado pelo código (`q1`, `q4`, `q7`, `q9`). É gap de catálogo, não de produto, e **bloqueia a publicação** dos vídeos.
- (Também aplicável aqui: os gaps transversais de exclusão pós-fechamento, eventos de vida, Timeline, Cancelar/Encerrar, card de documentos e Auditoria de usuários.)

#### Gestão

- `data_saida` do paciente **não é escrito por nenhuma tela**: lido em três pontos de `HistoricoPage.jsx` (:138,:156,:260), sem um único escritor em `apps/web`. A série "Saídas" é permanentemente zero e todo paciente aparece como "Em andamento".
- Registro com status fora de ativo/inativo é rotulado "Inativo" pelo fallback do `StatusBadge` (`HistoricoPage.jsx:69-75`) sem ser contado no cartão "Pacientes Inativos" — não reproduzível pelo cadastro normal.
- Os relatórios **truncam em silêncio**: Resumo Mensal lê no máximo 5.000 atendimentos do mês, Operacional por Paciente e Extrato por Profissional leem 200, adiantamentos 50. Nenhum avisa ao atingir o limite.
- O Top 5 do Histórico lê `atendSvc.listar(30000)` sem filtro de data e a lista de pacientes tem teto de 1.500 — as duas truncam em silêncio acima desses volumes.
- A coluna "Valor Salário" do Extrato recalcula pelo cadastro-base de hoje (`RelatorioPreview.jsx:328`) enquanto o cartão "Salário Bruto" usa o snapshot do plantão: tabela e cartão do mesmo documento não fecham, sem nota explicando.
- "Margem Operacional" do relatório Operacional por Paciente é faturamento menos custo (`calculator.js:473-477`) — margem **bruta** com o nome da operacional. O mesmo rótulo significa coisas diferentes no relatório e no Dashboard.
- "Lucro Líquido" do Resumo Mensal aplica **15% fixos** de imposto estimado, sempre, porque a alíquota nunca é passada (`calculator.js:451-458`). A tela não pergunta o regime tributário e não sinaliza a estimativa no documento.
- "Saldo Final" do Extrato tem piso em zero (`calcSaldoPagar`): "nada a pagar" e "adiantou-se mais do que se deve" produzem o mesmo R$ 0,00, sem distinção visual.
- Os Selects de pessoa em `/relatorios` listam **somente ativos** (`RelatoriosPage.jsx:54-55`): inativar torna impossível emitir o relatório dela, inclusive retroativo.
- A exportação do Dashboard emite os **29 indicadores completos** — receita, margens, valor pago, despesas — independentemente do layout e do perfil, inclusive para quem vê 2 cartões. Não há recorte por permissão.
- "Exportação em PDF" existe no menu, desabilitada, com o title "em breve" (`DashboardPage.jsx:995-998`).
- Os filtros "Status" e "Origem" do Dashboard são texto livre, porque o mesmo valor é aplicado a quatro entidades: erro de grafia não gera erro, gera zero (registrado no código como GL-004).
- O preset padrão do seletor de período chama-se **"Todos os períodos"** e significa "últimos 6 meses" (`usePeriodoFiltro.js:28`). O rótulo contradiz o comportamento.
- "Atenção imediata" e "Fila de Ação" leem fontes diferentes (`dados.alertas`, só financeiro e filtrado × `contarAtivosPorTipo`, todos os tipos e sem filtro) e podem exibir números conflitantes na mesma tela, por construção.
- O escudo e o sino saturam em "9+" e só assumem duas cores em runtime — verde com zero, vermelho acima; o âmbar declarado nos tokens é inalcançável.
- Recebimentos só nascem da geração financeira de uma Competência fechada com snapshot válido: não existe botão de criar recebimento em `/recebimentos`. Massa de demonstração exige percorrer o ciclo ou semear por API.
- **Currículo:** `curso.ges.dashboard` declara `['admin','visualizacao']`, excluindo financeiro e coordenação, que são os donos do Executivo e do Operacional; `curso.ges.relatorios` declara `visualizacao`, que `roles.js` impede de abrir `/relatorios` e `/historico`. Os dois cursos estão com o público errado, em direções opostas.
- **Currículo:** o gabarito de `aval.ges.q7` dá como correta "Navega ao módulo de origem (drill-down)" para o clique num cartão — comportamento que não existe. As tarefas 1 e 3 e o critério 3 de `ex.ges.01` são insatisfazíveis pelo mesmo motivo.
- **Captura:** `SCR-GES-002` e `SCR-GES-003` não seriam regerados hoje — procura `getByRole('tab')` e a página não tem nenhum `role='tab'`; o helper engole a exceção em silêncio.
- **Ambiente de gravação (bloqueio de publicação):** a base migrada carrega marca, CNPJ e assinaturas digitalizadas nominais de um cliente real via `organization_settings`. Qualquer quadro que enquadre a Sidebar, a Identidade da Empresa ou o cabeçalho de um relatório publica dado identificável de terceiro.
- **Ambiente de gravação:** remover o banner "AMBIENTE DE TESTE" do DOM não remove o `padding-top` de 28px do body (`index.css:509`) — é preciso remover também o atributo `data-app-env`, senão toda captura sai deslocada.

#### Comercial

- **Estudo Comercial sem tela:** não existe rota, página nem listagem. O EC vive como card dentro do modal do Lead, e o próprio código admite o buraco (`LeadViewModal.jsx:349-352`, toast que promete uma navegação que não acontece). Nenhum roteiro pode mandar "abrir o Estudo Comercial".
- **Sem atalho do Lead para a Proposta:** o `LeadViewModal` só renderiza "Abrir Proposta" se o container passar `onAbrirProposta`, e a `LeadsPage` não passa. O operador vê o número numa caixa de texto e precisa filtrar manualmente em Propostas.
- **A Busca Global não indexa Leads:** `globalSearch/providers/index.js:36-46` registra nove provedores e nenhum de Leads. A checagem de duplicidade pelo Ctrl+K que a aula manda fazer é impossível — e não há bloqueio de servidor contra lead duplicado.
- **Nova versão de cenário sem gatilho:** `cenarioService.criarNovaVersaoCenario` — a única operação que exige **motivo** e preserva a marca "escolhido pelo cliente" — não é chamada por nenhum componente. O menu oferece só Duplicar e Novo em branco.
- **Favorito de cenário sem gatilho:** a estrela é renderizada mas "Marcar favorito" saiu do menu em 21/08/2026; `arquivarCenario` e `renomearCenario` estão na mesma situação.
- **Reajuste contratual sem porta:** `ReajusteFormModal.jsx` existe, está completo e tem **zero consumidores**. O workflow `REAJUSTE_CONTRATUAL` é inalcançável pela interface; o único caminho real é um Aditivo com motivo "Reajuste de Valor".
- **Renovação contratual sem porta:** `RENOVACAO_CONTRATUAL` está no registry e não aparece em nenhum dos 11 call sites de `wfe.executar` na UI. O que existe com esse nome é um **modelo de documento**.
- **Suspensão e encerramento de contrato sem porta:** `PROXIMA_TRANSICAO_MANUAL` tem duas entradas (rascunho→enviado, enviado→assinado) e nada mais escreve `suspenso` ou `encerrado`. As colunas "Suspenso" e "Encerrado" existem no Kanban e nunca podem receber um cartão.
- **O Lead nunca ocupa "Proposta Enviada" nem "Negociação":** dos 8 estados, só três transições disparam de fato. O step que movia para `proposta_enviada` pertence a um workflow DEPRECATED desde 13/07/2026. O Kanban esconde essas duas colunas — o produto é coerente, a documentação é que promete oito.
- **Aviso de ativação incompleto:** o diálogo e o toast prometem "Cliente, Paciente e PAD", mas `ATIVACAO_CONTRATO` tem **seis** etapas obrigatórias com rollback. As duas omitidas — Configuração de Faturamento e Competência inicial — são exatamente as que ligam o comercial ao financeiro.
- **Congelamento do Lead é etapa opcional:** dentro da ativação, `congelar_lead` tem `opcional:true` e `rollback:null`. Se falhar, a ativação reporta sucesso e o Lead permanece editável fora de Ganho.

#### Operação

- **Lacuna de catálogo que impede publicar o `VIDEO-OPS-007`:** o wizard "Configuração Operacional" (5 passos, `WizardConfiguracaoOperacional.jsx:201-205`) existe e funciona, e **nenhuma aula o ensina**. Como `videoCodigo` é 1:1 por aula, o vídeo não tem onde ser exibido. É preciso criar `aula.ops.configuracao_operacional` em `mod.ops.workspace` **antes** de gravar.
- **Inativar paciente não cancela atendimentos futuros:** `confirmarInativar` chama `pacientesSvc.atualizar(id, {status:'inativo'})` e nada mais; o handler `cancelarAtendimentosFuturos` existe só em workflows inalcançáveis. A limpeza da escala é manual, atendimento por atendimento.
- **A substituição de profissional é um UPDATE direto**, sem timeline e sem auditoria — e os quatro campos criados pela migration 172 exatamente para isso (`workflow_id`, `origem_execucao`, `executado_por`, `executado_em`) não são preenchidos pelo modal.
- **Turno vazio grava como "titular":** atribuir alguém a um turno vazio não registra que houve substituição (`AtendimentoFormModal.jsx:108` e `:338`). O produto perde a distinção justamente no caso em que ela mais importa.
- **Não existe "Solicitar Cobertura", ranking de candidatas nem modo automático:** o motor de ranking (`coverageEngine/ranking.js:20-30`) está no bundle do front-end e é **código morto**; no servidor há um agente que grava recomendações sem tela.
- **KPI "Próxima Supervisão" é a string fixa `—`** (`WorkspaceKpiStrip.jsx:93`): não existe collection nem serviço de supervisões. E "Complexidade: —" no card Plano Assistencial porque `ResumoTab.jsx:113` lê `dados.plano.complexidade` e o campo real é `grau_complexidade`.
- **O KPI "Plantões Programados" não deduplica** por Cuidadora+Data+Turno (`EscalaPage.jsx:600-604`) e contradiz a visão Por Profissional, que deduplica; "Horas Programadas" herda o erro e multiplica por 12h fixas. As duas telas dão números diferentes para o mesmo período.
- **A exportação da Escala ignora o filtro de período:** `handleExport` chama `atendSvc.listar(500)` sem filtro de data e usa as datas só para nomear o arquivo. O nome mente e o conteúdo é truncado em 500.
- **Vocabulário inconsistente:** "plantões" significa slot de turno na Lista e plantão deduplicado na Por Profissional. Duas ressalvas oficiais da Academia foram escritas sobre esse desalinhamento e ambas erram por causa dele.
- **O alerta de escala sem cobertura só nasce com os dois turnos vazios:** plantão descoberto isolado e paciente ativo sem nenhum atendimento não geram alerta. E nenhum alerta se resolve sozinho quando a causa é resolvida.
- **Gap de acesso não catalogado:** "Gerar Pendências" executa as mesmas 17 verificações da Saúde do Sistema (`PendenciasPage.jsx:576`), mas `/saude-sistema` é exclusiva de `admin` e `/pendencias` é `admin|coordenacao`. A coordenação aciona o motor de integridade sem poder ver a tela que o explica.
- **O select de status da visão Cobertura tem rótulo enganoso:** o placeholder diz "Todos os pacientes" e as opções são os quatro status de cobertura (`CoberturaView.jsx:188-191`).

#### Financeiro

- **O formulário "Novo contrato + regra de faturamento" de `/financeiro-config` não cria contrato:** `ConfigFinanceiraPage.jsx:214/:313` mandam `status: 'ativo'`, valor removido do enum pela migration 056. Resultado: "Erro ao salvar contrato." sem explicação.
- **Não existe abrir nem editar uma configuração de faturamento** em tela nenhuma: `/financeiro-config` oferece apenas criar (quebrado) e excluir.
- **O formulário de `config_faturamento` só tem campo de valor para `valor_fixo`:** para `por_hora`, `por_plantao`, `por_diaria` e `por_pacote` não existe onde informar valor — por isso essas bases dependem obrigatoriamente do cadastro legado do paciente.
- **Não existe caminho de UI para escopar uma competência a um centro de custo:** o filtro existe em `/competencias`, o campo não existe no formulário de criação.
- **O perfil `financeiro` não consegue criar competências:** a criação só existe em `/financeiro-config` (admin-only) e `CompetenciasPage.jsx` não tem ação de criar. O operador depende de um admin para abrir o próprio mês.
- **O perfil `financeiro` não abre `/escala` nem `/cuidadoras`** — as duas telas onde nascem, respectivamente, o fato e o preço do que ele apura.
- **O grupo Financeiro do menu não é homogêneo:** `coordenacao` está nos perfis do curso e não abre `/adiantamentos`, `/despesas` nem `/fluxo-caixa`.
- **A configuração de pagamento da profissional não tem campo de vigência:** `savePagamento` faz UPDATE in place e `vigencia_inicio` só é gravada na criação, com a data de hoje. Reajuste retroativo ou futuro é impossível pela UI.
- **`/recebimentos` e `/pagamentos` não têm campo de data nem de forma de pagamento na baixa:** a coluna de ação é um input de valor e um botão. O material que manda "registrar com data e forma" descreve uma tela que não existe.
- **`/recebimentos` não exibe a data de vencimento em coluna nenhuma** (`RecebimentosPage.jsx:337-359`), embora ela seja calculada e gravada.
- **Valor de baixa maior que o saldo é aceito sem aviso:** `Math.max(0, novoSaldo)` grampeia o saldo em zero e o total recebido/pago fica acima do faturado (`useRecebimentos.js:38-55`).
- **Não existe editar, excluir nem estornar recebimento ou pagamento pela UI.** Uma baixa errada só se corrige por reabertura + nova geração — rota bloqueada por CG_SVC015 justamente quando já houve movimentação.
- **"Competência de ajuste" não existe:** `TIPOS_COMPETENCIA` tem apenas faturamento e pagamento, e não há vínculo entre competências. `aula.fin.excecoes` ensina esse caminho como oficial.
- **Não existe fechamento pro-rata automático por encerramento de contrato:** o pró-rata existe no cálculo, mas depende de alguém criar a competência com as datas certas — e essa pessoa é o admin.
- **Recebimento de paciente em fallback legado nasce sem `contrato_id` e sem `data_vencimento`.** Como `por_plantao`, `por_hora` e `por_pacote_fechado` sempre caem no legado, o resíduo de GL002-FIN-003 cobre toda essa fatia da carteira.
- **A correção de GL002-FIN-001 é condicional:** `faturamentoFixoNoPeriodo` devolve `null` quando o valor do ciclo é zero, a grade é desconhecida ou o período não contém dia de grade — e a apuração volta a acumular por atendimento, o comportamento inflacionário antigo.
- A tarefa 5 do `EX-FIN-04` ("confirmar que despesa recorrente não está entre os seis tipos do filtro") é hoje insatisfazível: são **nove** tipos e Despesa Recorrente é um deles.
- **A exclusão em `/financeiro-config` não tem a guarda `possuiVinculos`** que `/competencias` aplica; quando o banco barra, a tela devolve "Erro ao excluir." sem dizer por quê.
- **Só é possível lançar um adiantamento por profissional por semana** (`AdiantamentoFormModal.jsx:114-121`) — regra ausente de toda aula, roteiro e exercício.
- **A prévia do modal de adiantamento é semanal, o abatimento real é por competência:** o número que o operador vê ao lançar não é o que vai ser descontado.
- **O cadastro exige `valor_plantao` mas aceita "0,00"**, que passa na validação e falha na elegibilidade (`> 0` em `competenciaResolver/index.js:164`).
- **Recebimentos e pagamentos não podem ser semeados como atalho de gravação:** a geração da Competência é o único escritor no app. A massa de FIN-005, FIN-010 e FIN-012 exige rodar o ciclo completo.

#### Assistencial

- **"Falta do Profissional" não é registrável por nenhuma tela:** `abrirAcao(s, 'falta_profissional')` não é chamado em lugar nenhum. A linha agendada oferece três ações; o modal e o card existem sem gatilho, e o card lê 0 permanentemente.
- **O desfecho de uma sessão é irreversível pela UI:** os três botões só existem em `isAgendado` e o modal "Editar Sessão" não tem campo Status. Marcou errado, só excluindo e recriando — perdendo a evolução escrita.
- **A prescrição não gera sessões:** `frequencia_qtd`/`frequencia_periodo` são texto descritivo e nenhuma rotina os converte em agenda. Cada sessão é lançada à mão.
- **O aditivo automático não se identifica como automático:** `ORIGEM_ADITIVO` e o texto "Gerado automaticamente pelo sistema" ficam gravados e não são renderizados em nenhuma tela.
- **Não existe entidade "ocorrência" em collection nenhuma**, e "Nova Ocorrência" é `navigate('/eventos-assistenciais')` sem querystring, embora a tela de destino saiba receber `?paciente_id=`.
- **O formulário do PAD exibe um texto obsoleto que contradiz o produto:** "a geração de escala/alocações a partir do plano será habilitada em fase posterior (PA-3)" (`PlanoForm.jsx:273`) — enquanto a geração pelo PAD existe e funciona. Remover antes de gravar o ASS-002.
- **Nenhuma ação destrutiva desta trilha grava motivo, autor ou timeline**, e nenhuma tem hook de bloqueio: excluir PAD (disponível até na versão vigente), encerrar programa, excluir prescrição (cascata para todas as sessões), excluir sessão.
- **Excluir um PAD deixa prescrições órfãs em silêncio:** `plano_itens` tem `cascadeDelete:true` (migration 008) mas `eventos_assistenciais.plano_id` tem `cascadeDelete:false` (migration 011:90-95).
- **Botões de excluir visíveis para quem o servidor recusa:** as rotas são abertas a admin/coordenação/enfermagem, mas as API rules do grupo assistencial definem `ASS_DEL = admin + enfermagem` (migration 019:262). Coordenação abre o diálogo, confirma e leva erro do servidor.
- **A Saúde do Sistema não detecta o erro central da trilha:** `checkPlanosVigentesSemItens` conta **qualquer** `plano_item`, então um PAD vigente só com Serviços e Recursos passa na verificação e mesmo assim faz a geração falhar. Não há verificação por natureza.
- **Os Selects "Contrato" e "PAD" do modal de prescrição não são filtrados pelo paciente escolhido** e nada valida a combinação: é possível vincular a prescrição de um paciente ao plano de outro sem aviso.
- **O modal de prescrição exige apenas Paciente, Tipo e Título:** salva sem frequência e sem vigência. O status "Cancelado" não tem botão na linha — só existe no Select do modo edição.
- **O PAD criado pela Ativação pode nascer sem nenhum item:** `criarPlanoDeAtivacaoWF` copia o cabeçalho da Avaliação Técnica mas os itens vêm de `proposta_itens` em bloco fail-open. Contrato sem `proposta_id`, ou falha ali, produz plano vigente e vazio — e a escala trava.
- **"Nova versão" não age sobre a linha clicada:** `PlanoAssistencialPage.jsx:147` passa só `p.contrato_id` e o workflow busca a vigente do contrato. Clicar numa versão substituída versiona a vigente do mesmo jeito.
- **`realizarSessao` grava `data_realizacao` com a data do clique**, não a da sessão (`eventosAssistenciaisService.js:254`). Registro feito com atraso guarda a data errada.
- **A aba Agenda tem estado de busca textual que nenhum input alimenta** (`AgendaEventosPage.jsx:304`) — filtro morto que ainda participa de `hasFilter`.
- **Restrição do catálogo:** `videoCodigo` é escalar (`schema.js:113/128`) — uma aula referencia **um** vídeo. Um sétimo vídeo exige uma sétima aula, senão fica órfão como o `VIDEO-FIM-001`. É pré-requisito bloqueante do `VIDEO-ASS-007`.
- **Contradição ativa entre a avaliação e o produto:** `aval.ass.q8` dá como correta uma afirmação refutada por `AgendaEventosPage.jsx:348`, e `aval.ass.q2` redige a resposta certa com o nome do botão que publica **sem** ativação.

#### RH

- **`config_pagamento` não pode ser desativada nem excluída por nenhuma tela:** o campo `ativo` entra no payload de `savePagamento` mas não tem controle na interface. O check `cuidadoras_inativas_com_config_ativa` da Saúde do Sistema acusa um estado que o produto não oferece caminho para corrigir.
- **Excluir um profissional não é recusado pelo banco:** `atendimentos.cuidadora_diurno_id`/`cuidadora_noturno_id` são relations sem `cascadeDelete` e `profissional_clientes.profissional_id` traz `cascadeDelete:false` explícito — a exclusão passa e a referência é limpa do histórico. O toast promete uma proteção que praticamente não dispara.
- **A importação via Excel não tem confirmação, transação nem desfazer:** `create` em laço, uma linha por vez; falha no meio deixa base parcial; linhas sem Nome são contadas como "ignorados" sem dizer quais; não há checagem de duplicidade por nome, CPF ou qualquer chave.
- **O mapa de colunas da importação envia "Escala" e "Tipo de Contrato" para o mesmo campo `tipo_contrato`**, e o modelo Excel gerado pela própria tela traz as duas colunas: um "12x36" na coluna Escala vira o Tipo de Contrato.
- **A importação grava `telefone` e `email`, campos que o formulário de cadastro não renderiza** (ele usa `contato`): o contato importado existe no banco, alimenta o catálogo de placeholders documentais, e não pode ser visto nem corrigido na ficha.
- **Placeholders da origem Profissional apontando para campos inexistentes:** `PROFISSIONAL.COREN` → `cuidadoras.coren` e `PROFISSIONAL.FUNCAO` → `cuidadoras.funcao` (o formulário usa `tipo_conselho`/`numero_conselho` e `profissao`); `PROFISSIONAL.TELEFONE` → campo que o formulário nunca escreve.
- **"Função do Profissional" é campo manual obrigatório em 6 dos 8 modelos de RH**, sem reaproveitar a Profissão do cadastro: a mesma pessoa pode sair com cargos diferentes em dois documentos oficiais.
- **Não existe atalho de `/cuidadoras` para o dossiê:** a ação "Gerenciar Anexos" prevista no comentário do `anexosService` não existe. O dossiê só se alcança por dois filtros na tela de Anexos, e o filtro "Registro" é busca por substring.
- **O campo "Valor fixo (R$)" da aba Pagamento é revelado pela Base de Cálculo**, mas existe um Select "Forma de Cálculo" com a mesma opção que não revela campo nenhum e não dá erro — configuração silenciosamente incompleta.
- **Férias e Afastado existem como status mas não têm período:** nenhuma data de início, de retorno, nenhum retorno automático, nenhum lembrete.
- **Inativar um profissional não varre os atendimentos futuros já lançados:** o servidor bloqueia escrita nova, e a única varredura do que já existe é um cartão da Saúde do Sistema — tela que o RH não abre.
- **A Data de Validade de um anexo não gera alerta, não bloqueia nada, não muda a apresentação da linha e não é filtrável.**
- **Anexo, modo "Nova Versão": Tipo de Documento e Título ficam desabilitados.** Um título errado na v1 não é corrigível por versionamento.
- **Anexo: o `accept` do campo de arquivo é PDF, JPEG, PNG, WEBP, DOC e DOCX.** Arquivos HEIC (padrão de foto em iPhone) não são selecionáveis e não produzem mensagem alguma.
- **Anexo: depois de "Assinado" ou "Vigente" a transição para "Cancelado" deixa de existir** — o único caminho é "Arquivado". Nenhum material registra esse ponto sem volta.
- **A aba Pagamento declara na própria tela** que "a geração automática de pagamentos virá em fase seguinte": a configuração existe e é lida, mas não emite pagamento.
- **Não existe grupo de checks de RH na Saúde do Sistema** — o comentário de `ALL_CHECKS` lista "rh" como grupo futuro, explicitamente não implementado.
- **Gap de catálogo bloqueante para a entrega:** hoje só `aula.rh.cadastrar` e `aula.rh.status_ciclo` têm `videoCodigo`, ambas apontando para `VIDEO-RH-001`. É preciso editar `cursos/rh.js`: repontar `aula.rh.status_ciclo` para `VIDEO-RH-003`, acrescentar `videoCodigo` às quatro aulas sem ele e **criar `aula.rh.importacao`** para hospedar o `VIDEO-RH-006`.
- **Dívida de conteúdo a corrigir junto:** a ressalva GL002-OPS-002 ("o sistema aceita escalar profissional com status inativo") está desatualizada desde o hook de 26/08/2026 e continua replicada em `featureRegistry.js` e em dois blocos ALERTA de `catalog/cursos/operacional.js`.

#### Documentos

- **Não existe código de documento:** `documentos_gerados` não tem campo de código (migration 020) e a busca de Gerados é por título. "Anote o código TIPO-AAAA-NNNNN" está errado na `aula.doc.wizard`, na `aula.doc.central`, na `aula.doc.gerados` e na tarefa 4 do `EX-DOC-01`.
- **Não existe restaurar documento excluído na UI:** `restaurar` e `restaurarDocumento` não têm nenhum consumidor `.jsx`. O documento é localizável (filtro Tipo = Excluído) e não é recuperável pelo operador.
- **Não existe desarquivar modelo:** `atualizar` e `publicar` recusam arquivado, e não há função de desarquivamento em lugar nenhum. Arquivar é terminal e dispara **sem diálogo de confirmação**.
- **Não existe consulta de impacto de componente:** `templatesQueReferenciam` existe na API e não é chamada por nenhum `.jsx`. "Identifique quem usa o bloco antes de mudá-lo" é inexecutável.
- **Não existe inserção de componente no editor de modelos:** `TemplateEditorPanel.jsx` não referencia Biblioteca nem Componente; o único ponto de inserção é o Editor Contratual.
- **Inserir componente copia o HTML, sem vínculo:** corrigir a cláusula na origem não corrige nada já inserido, e não há como descobrir o que ficou errado.
- **Nova versão de anexo descarta a validade e as observações editadas:** o formulário exibe os campos editáveis, mas `novaVersao` copia `data_validade`/`observacoes` da versão anterior. O caso de uso que o próprio material manda usar — renovar documento vencido — falha em silêncio.
- **Não existe editar anexo:** `atualizarMetadados` não tem consumidor de UI. Vínculo, tipo e título errados só se corrigem excluindo — e a exclusão é física.
- **Exclusão de anexo é física e irreversível:** sem soft delete, sem estado "excluido" no enum, sem restaurar — a semântica **oposta** do botão de mesmo nome em Gerados, na tela ao lado.
- **Seis templates `piloto-*` publicados sem mapper**, e o defeito é reproduzível por qualquer admin: "Novo Modelo" cria código novo, a origem Em branco lista `templatesAtivos` cru e chama `obterMapper`, que lança mensagem técnica crua em toast e Alert.
- **Publicar não disponibiliza no Novo:** a disponibilidade por origem vem do cruzamento com a Matriz Central em código, não do estado publicado. A cena "publicar e ver o modelo aparecer no wizard" e a tarefa correspondente do `EX-DOC-02` são ingraváveis.
- **A deduplicação da origem Contrato é janelada e frágil:** `buscarDocumentoExistente` olha só os 5 documentos mais recentes e casa por `template_nome_snapshot`. Acima de 5, ou depois de um rename, a mesma ação duplica — com a mesma mensagem de sucesso.
- **Não existe duplicar modelo:** o modal "Novo Modelo" pede Nome, Código, Categoria e título da primeira seção. A tarefa 1 do `EX-DOC-02` é metade impossível.
- **Gerados não muda estado de documento:** a tela só exibe o status; o `DocumentoViewer` com as transições é aberto do Workspace, do contrato, do Lead e do Cliente.
- **O filtro "Tipo" da Central não filtra tipo:** é um Select sobre os 9 estados do workflow. Nome enganoso — e é o único caminho para reencontrar um documento excluído.
- **A rota `/documentos-central` ("Painel") existe sem porta de entrada:** nenhum item de menu aponta para ela. O screenshot `SCR-DOC-001_central_painel.png` da `aula.doc.central` mostra uma tela que o aluno não alcança pelo menu.
- **`/biblioteca-componentes` não tem item de menu** (`emMenu: false`): só se chega pelo botão "Biblioteca" dentro do Studio, e só para quem gerencia.
- **Descompasso de RBAC no próprio catálogo:** `curso.doc.anexos` declara os 6 perfis, e `ROUTE_ROLES['/documentos-central/anexos']` é `['admin','coordenacao','rh']`. Financeiro, comercial e enfermagem só alcançam anexos pela aba Documentos do Workspace, em leitura.
- **Não há preview antes de gerar, e o produto assume:** a etapa Confirmação imprime isso em tela. Exceção: os 2 modelos Premium de Proposta.
- **Sem `organization_settings.logo_documentos` a geração falha** (`LogoDocumentalAusenteError`). É pré-condição de ambiente para **toda** cena de geração desta trilha.

#### Administração

- **Não existe desativação, suspensão ou bloqueio de conta de usuário:** a coluna Ações tem só lápis e lixeira, o `UserFormModal` não tem campo de status, e o login é `authWithPassword` puro. A única revogação possível é trocar a senha e rebaixar o perfil — e a aula, o `EX-ADM-01` e a questão `aval.adm.q2` ensinam e avaliam um gesto inexistente.
- **Um administrador pode rebaixar o próprio perfil e perder o acesso de forma irreversível pela UI:** `seguranca-role-guard.pb.js` autoriza a mudança sempre que o solicitante é admin, sem comparar alvo e solicitante; o lápis da linha "(você)" está habilitado. Como `/configuracoes` é exclusiva de admin, a recuperação só existe pelo painel de superusuário do PocketBase. A explicação de `aval.adm.q3` afirma o contrário.
- **A Auditoria não registra as três operações mais destrutivas do produto:** alterações nos catálogos do Motor de Escalas, a geração e a restauração de backup, e a execução do Formatar Sistema. Nem a execução da Saúde do Sistema.
- **A Auditoria grava `valor_anterior` e `valor_novo` e nunca os exibe:** a tabela tem 5 colunas e não há linha expansível. A aula, `aval.adm.q8` e o `EX-ADM-03` pedem para ler na tela algo que não está na tela.
- **Permissões não são editáveis em tela nenhuma:** `PERMISSIONS` e `ROUTE_ROLES` são `Object.freeze` sem escritor em runtime. A aba Perfis, cujo nome sugere o contrário, oferece só página inicial e sidebar por papel.
- **A aba Módulos não liga nem desliga módulo algum:** `handleResetModule`/`handleResetAllModules` redefinem preferências de tabela **do usuário logado** e de mais ninguém.
- **O catálogo "Regras de Escala" tem CRUD completo e nenhum consumidor:** `resolverRegras` não é chamada em lugar nenhum de `apps/web/src` fora do próprio engine, e `min_profissionais`/`max_profissionais`/`cobertura_obrigatoria` não são lidos por nada. Cadastrar regra não altera a geração.
- **O catálogo "Tipos de Escala" também não é consumido pela geração:** `listarTiposEscala` só é alcançada por `useEscalaCatalogos({ carregarEscalas: true })`, e os três consumidores do hook chamam sem essa flag.
- **Desmarcar "Ativo" num Tipo de Atendimento em uso não é uma aposentadoria segura:** o Resolver filtra `ativo = true`, e a próxima geração cai no catálogo estático congelado dos 12 códigos oficiais — descartando dias e turnos configurados na tela — ou devolve `{dias:[], turnos:[]}` e a escala sai vazia. Sem erro, sem alerta, sem confirmação.
- **O campo "Código" de um item de catálogo é livremente editável na edição**, e os pacientes referenciam o tipo por esse código: renomeá-lo órfã todos os pacientes vinculados em silêncio, e zera o próprio contador de impacto do rodapé.
- **O backup não carrega senhas nem os binários dos arquivos enviados** — inclusive o acervo de vídeo da Academia. Restaurar `users` numa base vazia falha registro a registro, porque o PocketBase exige senha na criação.
- **A geração de backup engole erro de coleção e grava lista vazia:** uma coleção que falhou some do total sem aviso, e a mensagem de sucesso aparece igual.
- **Não existe agendamento automático de backup**, nem na tela nem em `pb_hooks`. O backup só acontece quando alguém clica, e o clique não é auditado.
- **"Formatar Sistema" não apaga tudo:** 11 dos 58 módulos têm `reset:false` — `users`, `tipos_atendimento`, `tipos_escala`, `turnos`, `regras_escala`, `regras_negocio` e os cinco motores de estado. A "restauração limpa" prometida pelo banner é parcial.
- **A mesma operação destrutiva tem três nomes na interface:** o banner manda usar "Zerar Sistema"; o card, o botão e o diálogo chamam-se "Formatar Sistema"; a palavra-chave de confirmação é `ZERAR`. Não existe botão "Zerar Sistema" na tela.
- **O aviso da seção Identidade da Empresa declara que "Sidebar, Header e favicon" são identidade fixa:** Sidebar e Header conferem; **favicon não é aplicado em lugar nenhum** — não há `rel="icon"` dinâmico e o link estático de `index.html:5` aponta para `/vite.svg`, arquivo ausente do repositório.
- **A Saúde do Sistema não integra com a Central de Pendências:** nenhum dos 17 achados tem `route: '/pendencias'`. O passo da aula que manda "tratar pelo caminho de Pendências" não tem caminho na UI.
- **A Saúde do Sistema não persiste resultado nem histórico:** sair da página descarta os achados, e não há registro de que a verificação foi executada.
- **O total de 17 verificações não é exibido em tela nenhuma**, e os comentários do próprio serviço ainda dizem 16. Não existe cena possível em que o operador conte 17 na interface.
- **A ressalva SAU-003/SAU-004 ("subconta acima de 500 registros") está obsoleta:** `_fetchAllPages` pagina até 200 mil registros em 24 chamadas. Resta um único teto real — `pacientes` em `getList(1, 1500)` no check de pacientes ativos sem contrato. O material está mais desatualizado que o produto.
- **A tabela da aba Usuários não tem paginação nem estado vazio** (comentário explícito em `ConfiguracoesPage.jsx:299-300`): numa base sem usuários a área fica em branco, sem mensagem.
- **O guard de escalonamento de papel não produz nenhum sinal na interface:** só `console.log`/`console.error` no servidor. Uma tentativa bloqueada é invisível para o administrador.
- **O menu declara `roleVariants: { gerencial: … }` para `/configuracoes`**, e "gerencial" não existe em `ROLES`: é código morto.
- **O seed de gravação escreve em `logo_documentos` um placeholder "DEMO · Home Care"** quando o campo está vazio. Qualquer vídeo que exiba documento gerado contra uma base recém-semeada ensinaria um cabeçalho falso — e a verificação por contagem de registros não detecta isso.

---

## 5. Rastreabilidade

### 5.1 A cadeia

Um vídeo deste catálogo não é um arquivo solto. Ele só existe para o aluno se
cinco elos estiverem ligados, nesta ordem:

```
VÍDEO ──► AULA ──► CURSO ──► TRILHA ──► PERFIL
 │
 └──► FEATURE (Feature ID) ──► ROTA REAL
 │
 └──► CRITÉRIO (questão de avaliação · tarefa de exercício)
```

| Elo | Onde vive | Regra que o mantém honesto |
|---|---|---|
| VÍDEO → AULA | `aula.videoCodigo` (string **escalar**, `catalog/schema.js:113/128`) | Uma aula referencia **um** vídeo. Vídeo que nenhuma aula referencia **não existe para o produto**: `videosReferenciados` (`catalog/index.js:249`) deriva de `AULAS.map(a => a.videoCodigo)`, e o `PlayerVideo` só monta sob `{aula.videoCodigo && …}`. Foi assim que o `VIDEO-FIM-001` ficou órfão. |
| AULA → CURSO → TRILHA | `catalog/cursos/*.js`, `catalog/trilhas.js` | Todo curso publicado pertence a uma trilha, e toda aula pertence a um curso resolvível. Conteúdo inalcançável não existe. |
| TRILHA → PERFIL | `trilha.perfis` × `lib/roles.js` (`ROUTE_ROLES`) | A trilha declara os perfis; o `roles.js` decide quem abre a rota. **É aqui que a maior parte dos erros de currículo aparece** — quatro cursos deste catálogo declaram perfis que o RBAC não deixa entrar na tela. |
| AULA → FEATURE | `aula.features[]` × `featureRegistry.js` (38 IDs) | O Feature ID é a chave estável (`dominio.funcionalidade`); a rota é apenas um **atributo** dele e pode mudar. É o Feature ID que alimenta a ajuda contextual ("Aprender esta funcionalidade") e a detecção de conteúdo desatualizado. |
| FEATURE → CRITÉRIO | `catalog/avaliacoes.js` (9 avaliações, 84 questões) e `catalog/exercicios.js` (26 exercícios) | Questão e exercício também citam Feature IDs. É por esse elo que se detecta o pior defeito possível: **um vídeo que contradiz a prova**. |

### 5.2 Como conferir

**1 — Rodar o teste de integridade.** É a única checagem mecânica da cadeia:

```
apps/web/src/lib/academy/__tests__/catalog.integrity.test.js
```

Ele já cobre, entre outras coisas: toda feature citada por aula, questão ou
exercício existe no `featureRegistry`; todo `avaliacaoId` e `exercicioId`
resolvem; todo curso publicado pertence a uma trilha; nenhum id se repete nem
colide entre tipos; toda questão tem a alternativa correta entre as suas
alternativas; cada um dos 8 perfis tem ao menos uma trilha; e **todo
`videoCodigo` referenciado existe no catálogo de vídeos em Markdown**.

**2 — Reler o ponteiro do teste de mídia.** Hoje ele aponta para
`docs/treinamento/videos/CATALOGO_VIDEOS.md` (linha 28 do teste). Este documento
substitui aquele como fonte de decisão, mas **o ponteiro ainda não foi
repontado** — enquanto isso não acontecer, o arquivo antigo não pode sair do
repositório e este aqui não é validado por teste nenhum. É a pendência mais
barata de fechar e a mais fácil de esquecer.

**3 — Regerar a matriz funcional.** A `ACAD-MTX-001`
([MATRIZ_RASTREABILIDADE.md](MATRIZ_RASTREABILIDADE.md)) cruza `featureRegistry`
com o catálogo e lista, por Feature ID, quais aulas, avaliações, exercícios e
vídeos a cobrem:

```
node tools/train-shots/gerar-matriz.mjs
```

Uma linha sem aula é conteúdo faltando; uma aula sem Feature ID é conteúdo órfão.

**4 — Conferir a proveniência de cada vídeo produzido.** Cada vídeo entregue tem
uma pasta em `docs/academia/videos/<ID>/` com `script.md`, `storyboard.md`,
`visual-description.md`, `voiceover-script.md`, `capture-manifest.json`,
`provenance.json`, `captions.vtt`, `poster.png`, `screenshots/` e `qa-report.md`.
O `provenance.json` amarra o master a um commit de produto, a um build, a um
ambiente e a uma versão de massa — é ele que permite responder "contra qual
versão do sistema este vídeo foi gravado" sem depender de memória. Os portões
técnicos que o `qa-report.md` registra estão implementados em
; qualquer FAIL impede `READY_FOR_PUBLICATION`,
e o que não pode ser medido por máquina é declarado como revisão humana
**pendente**, nunca como aprovado.

### 5.3 Onde a cadeia está quebrada hoje

Três rupturas conhecidas, todas de catálogo e todas bloqueantes para os vídeos
que dependem delas:

| Ruptura | Vídeo afetado | O que precisa acontecer antes da gravação |
|---|---|---|
| Não existe `aula.onb.academia`, nem Feature ID de Academia, nem verbete de ajuda para `/academia` | `VIDEO-ONB-009` (BLOQUEADO) | Criar a aula em TRAIN-ONB-01, a feature `shell.academia` e o verbete em `helpContent.js` |
| Não existe `aula.ops.configuracao_operacional` | `VIDEO-OPS-007` | Criar a aula em `mod.ops.workspace` |
| Não existe `aula.ass.destrutivas`; e em `cursos/rh.js` só duas aulas têm `videoCodigo`, ambas apontando para `VIDEO-RH-001` | `VIDEO-ASS-007`, `VIDEO-RH-002` a `VIDEO-RH-006` | Criar `aula.ass.destrutivas` e `aula.rh.importacao`; repontar `aula.rh.status_ciclo` para `VIDEO-RH-003`; acrescentar `videoCodigo` às quatro aulas de RH sem ele |

Além disso, **o player ainda não exibe legenda**: o componente `PlayerVideo` não
tem elemento `<track>`. Os dois masters já produzidos têm `captions.vtt` ao lado
do `.mp4` em `apps/web/public/academia/videos/`, e nenhum aluno as vê hoje.
