# TRILHA OPERAÇÃO — TRAIN-OPS (módulos 01–07 + guias)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-OPS · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
| Perfil | coordenacao (executa) · admin |
| Pré-requisitos | Trilha 00 (Onboarding) |
| Eixo | [Jornada Operacional fim a fim](../../jornadas/operacional-fim-a-fim.md) |
| Avaliação | [AVAL-OPS](../../avaliacoes/AVAL-OPS.md) · [EX-OPS](../../exercicios/EX-OPS.md) · [SIM-A/SIM-B](../../simulacoes/) |
| Regra de ouro | **1 plantão = Cuidadora + Data + Turno** — nunca contar por registros de pacientes |

---

## TRAIN-OPS-01 — Pacientes (45 min)

**Telas:** `Assistência → Pacientes` (SCR-OPS-001/002).

A entrada **oficial** de paciente é a Ativação do Contrato (trilha Comercial). O
cadastro direto serve a correções e casos administrativos.

### GUIA-OPS-001 — Cadastrar/editar paciente
1. `Assistência → Pacientes` → **Novo Paciente** (ou ✏ na linha).
2. Capriche nos campos que dirigem tudo: **modalidade (tipo de atendimento)** e
 **dias da semana**, status, responsável financeiro, endereço/contato,
 diagnóstico/observações clínicas relevantes.
3. Salvar → confirme na lista (busca por nome).
 ⚠️ Trocar o responsável financeiro **não guarda histórico** (ressalva CRM-006):
 registre a troca em observações com data.
 *Não fazer:* cadastrar aqui um paciente cujo contrato está em andamento no
 comercial (a Ativação criará o registro certo).

## TRAIN-OPS-02 — Workspace do Paciente (45 min)

**Tela:** clique no paciente → `/pacientes/:id` (SCR-OPS-003/004).

O Workspace é o prontuário operacional: cabeçalho com **KPIs** (receita do mês,
margem, próxima supervisão, próximo faturamento, escala de hoje), ações rápidas
(**Editar · Configurar Atendimento · Nova Ocorrência · Gerar Documento**), painel
de **Alertas do paciente** (ex.: "falta escala padrão/plano assistencial", com
atalho *Concluir configuração*) e 7 abas: **Resumo, Assistencial, Operacional,
Comercial, Financeiro, Documentos, Timeline**.

⚠️ **Duas leituras erradas para desfazer agora:**
- **"Nova Ocorrência" não abre formulário de ocorrência.** O botão existe, mas é
 **atalho de navegação** para a tela **Reabilitação** (`/eventos-assistenciais`).
 Não há formulário nem cadastro de "ocorrência" em tela alguma do sistema.
- **A aba Timeline do paciente nunca recebe eventos.** Nenhum ponto do sistema
 escreve timeline para o paciente: ela fica vazia mesmo com o caso inteiro
 operando. Nunca prometa a ninguém que "está registrado na timeline".

**Onde gravar, então, um fato pontual do caso:** **Gerar Documento → "Registro de
Intercorrência"** (documento oficial, versionado, que fica na aba Documentos) ou a
**observação do atendimento** do dia, na Escala.

Uso diário recomendado: abriu um caso? Workspace primeiro — Resumo (escala padrão,
PAD, últimos atendimentos), depois a aba do assunto.

## TRAIN-OPS-03 — Profissionais na operação (30 min)

**Tela:** `Assistência → Profissionais` (SCR-OPS-005). Cadastro completo na
[trilha RH](../rh/TRAIN-RH.md); para a operação importa: **status** (só escale
ativos — ⚠️ o sistema aceita escalar inativo: a checagem é sua), profissão/
classificação (diurna/noturna/folguista/plantonista), e a agenda individual
(Escala → visão **Por Profissional**).

## TRAIN-OPS-04 — Escala: visões, geração e edição (1h30)

**Tela:** `Assistência → Escala` (SCR-OPS-006..011). KPIs do topo: turnos
previstos/cobertos/descobertos, % cobertura, total de atendimentos, profissionais
escalados, horas, **plantões programados**. Períodos: Dia/Mês/Ano/60/90/120/
personalizado. Visões: **Lista** (uma linha por atendimento: Data · Paciente ·
Diurno · Noturno · Cobertura · Status) · **Calendário** (centrado no paciente,
☀/🌙; clique no dia = todos os pacientes do dia com observações) · **Cobertura**
(onde estão os buracos) · **Por Profissional** (agenda individual).

### GUIA-OPS-003 — Gerar a escala do período
1. **Gerar Escala** → escolha paciente(s), período e **modo**: grade padrão /
 alocações / **a partir do PAD**.
2. Confirme. O gerador **pula** o que já existe (sem duplicar) e **bloqueia
 conflito** de profissional (mesma pessoa, mesmo dia/turno — recusado também no
 servidor).
3. Confira na visão **Cobertura** o resultado.
 ⚠️ Variante **24x48** do catálogo não gera atendimentos (OPS-005) — use 24
 horas/24x24 até correção. ⚠️ Exportação Excel ignora o filtro de período
 (OPS-006) — confira o arquivo.

### GUIA-OPS-004 — Atendimento manual
1. **Adicionar Atendimento** (ou ✏ na linha): paciente, data, profissional
 **diurna** e/ou **noturna**, vínculo **titular/substituta**, observações.
2. Salvar. Conflito de agenda é recusado com mensagem clara ("já está escalada…").
 ⚠️ O sistema **aceita**: profissional inativa; paciente em alta/óbito (novo
 lançamento manual); mesma pessoa diurno numa casa + noturno noutra (24h em duas
 casas). São as três checagens humanas obrigatórias antes de salvar.
3. Atendimento de competência **fechada**: os campos financeiros são bloqueados
 pelo servidor — é proposital (correção via financeiro: ajuste/reabertura).

## TRAIN-OPS-05 — Cobertura e substituição (1h)

⚠️ **Comece pelo que NÃO existe.** Não há botão **"Solicitar Cobertura"**, nem
ranking de candidatas em 5 dimensões, nem escolha entre candidatas, nem modo
automático/assistido, nem configuração da empresa para isso — **em tela alguma**.
O motor de cobertura e o workflow existem e estão certificados **no back-end**, mas
**nenhuma tela os aciona** (◐ na Matriz Mestra). Quem esperar esse fluxo vai
procurar um botão que não está lá.

**O que existe são duas visões com papéis diferentes:** a visão **Cobertura**
*diagnostica*; a visão **Lista** *age*.

### GUIA-OPS-005 — Diagnosticar cobertura e substituir profissional
1. **Diagnosticar — visão Cobertura.** `Assistência → Escala` → visão
 **Cobertura**. Ela classifica cada paciente em **Coberto**, **Parcialmente
 Coberto**, **Sem Cobertura** e **Sem Configuração** (os 4 contadores do topo
 funcionam como filtro) e lista a tabela *Paciente | Cobertura | Turnos Cobertos
 / Esperados no Mês*.
 ⚠️ Esta visão **não tem botões de ação e as linhas não são clicáveis**: ela
 serve para DIAGNOSTICAR, não para agir. Anote paciente e dia — a ação é na
 visão Lista.
2. **Agir — visão Lista.** Volte para a visão **Lista** e ache a linha do paciente
 na data. Na célula do turno há um botão **só de ícone (⟳)**: o tooltip diz
 **"Substituir diurno"** quando há titular, ou **"Atribuir diurno"** quando o
 turno está vazio (o mesmo vale para o noturno).
3. **Modal "🔄 Substituir Profissional(is)".** Traz `Data *`, `Paciente *`, o bloco
 **☀️ Diurno** com **"Titular — <nome> · Custo cadastrado: R$ …"** e o campo
 **`Substituta`**, o bloco **🌙 Noturno** idêntico, os campos de
 Faturamento / Custo / Lucro, e os botões `Cancelar` e **`Salvar Atendimento`**.
4. **A escolha é sua, não do sistema.** O select `Substituta` é a **lista
 alfabética de todas as profissionais ativas** — ⚠️ **sem score, sem ranking e
 sem filtro de disponibilidade**. Antes de salvar, as mesmas checagens humanas do
 GUIA-OPS-004: ela está **ativa**? **não tem conflito** no mesmo dia/turno? **não
 fica 24h em duas casas**? Conflito real é recusado pelo servidor no salvamento —
 se recusar, troque a candidata, não insista.
5. **`Salvar Atendimento`** grava a troca.
 ⚠️ **A substituição feita pela tela não gera timeline nem registro de
 auditoria** — é um UPDATE direto no atendimento. O único rastro será o que você
 escrever nas observações.
 ⚠️ **Armadilha do turno vazio:** se o turno estava **sem ninguém**, o registro é
 gravado como **`titular`** — não como `substituicao`. O sistema não registra que
 houve substituição. Quando isso importar (conversa com a família, conferência de
 pagamento), escreva a troca nas observações do atendimento.
 ⚠️ Não confie no alerta para achar buracos: plantão descoberto isolado **não
 alerta** (GL002-ALT-001). Rotina diária: abrir a visão **Cobertura**.

## TRAIN-OPS-06 — Eventos de vida e cancelamentos (1h)

### GUIA-OPS-006 — Cancelar / encerrar atendimento
Ações do próprio atendimento (workflows com timeline): **Cancelar** (não realizado)
e **Encerrar/Finalizar** (realizado e fechado — não reabre). Use os botões — não
apague registros.

### GUIA-OPS-008 — Alta, óbito, suspensão, internação, reativação
1. No Workspace do paciente, acione o evento correspondente (workflows dedicados).
2. O sistema muda o status e **cancela os atendimentos futuros** do paciente.
3. Reativação retorna o paciente a ativo (e a escala volta a ser gerável).
 ⚠️ Depois de alta/óbito o sistema ainda **aceita** lançamento manual de novo
 atendimento futuro (GL002-OPS-003) — não faça; e verifique a visão Cobertura
 após o evento (vagas deixadas pela pessoa que saiu).
 Encerramento do contrato: trilha Comercial (GUIA-COM-009) — financeiro fecha
 pro-rata.

## TRAIN-OPS-07 — Pendências e Alertas (45 min)

**Telas:** `Administração → Pendências` · `Gerencial → Alertas` (SCR-OPS-012/013).

### GUIA-OPS-007 — Rotina de Pendências
1. Abra **Pendências** → **Gerar Pendências** (pode rodar à vontade: é idempotente,
 não duplica).
2. Trate cada item (ex.: "recebimento com valor zero", "profissional inativo em
 atendimento futuro") — é a sua fila de qualidade de dados.

### GUIA-OPS-009 — Ler a Central de Alertas do jeito certo
Origens reais: escala sem cobertura (registro com os DOIS turnos vazios),
recebimento vencido, pagamento pendente, margem baixa, adiantamento lançado,
despesa recorrente. ⚠️ Limitações atuais que você precisa saber: alertas **não se
resolvem sozinhos** quando a causa é resolvida (higienize ao tratar); recebimento
**sem data de vencimento** nasce "vencido" (complete o vencimento ao gerar o
financeiro); contadores por tipo erram acima de 500 ativos; o sino satura em "9+".
Alertas são **apoio**; as fontes de verdade operacionais são **Escala → Cobertura**
e **Pendências**.

## O que NÃO fazer (consolidado)

1. Contar plantões por registros de pacientes.
2. Escalar profissional inativa / paciente encerrado (o sistema não bloqueia tudo).
3. Resolver falta fora do fluxo de Cobertura.
4. Usar 24x48 do catálogo (não gera) — 24h/24x24.
5. Editar valores de atendimento de competência fechada (bloqueado — via financeiro).
6. Depender do sino/alertas para cobertura diária.
7. Apagar atendimentos em vez de Cancelar/Encerrar pelos botões.
