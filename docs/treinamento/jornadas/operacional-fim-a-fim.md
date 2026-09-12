# JORNADA OPERACIONAL FIM A FIM — Do Paciente ao Encerramento

| | |
|---|---|
| **Código / Versão / Data** | TRAIN-JOR-OPS · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
| **Perfis** | coordenacao (executa) · enfermagem (PAD/Reabilitação) · admin |
| **Trilha** | TRAIN-OPS (01–07) + TRAIN-ASS · Simulação [SIM-A](../simulacoes/SIM-A_novo_cliente.md)/[SIM-B](../simulacoes/SIM-B_cobertura_falta.md) |
| **Regra de ouro (vale para TODA a jornada)** | **1 plantão = Cuidadora + Data + Turno.** O registro `atendimento` é "1 paciente × 1 dia" com até 2 turnos. Vários pacientes atendidos pela mesma cuidadora no mesmo dia/turno continuam sendo 1 plantão da cuidadora. Nunca conte plantões por registros de paciente |

```
Paciente (nasce na Ativação) → PAD → Planejamento → Geração de Escala
→ Execução dos plantões → Cobertura (diagnóstico) → Substituição manual
→ Pendências/Alertas → (Financeiro apura) → Eventos de vida → Encerramento
```

## Etapa 1 — Entrada do paciente

O caminho oficial de entrada é a **Ativação do Contrato** (ver
[Jornada Comercial](comercial-fim-a-fim.md) etapa 7): ela cria Cliente, Paciente, PAD
inicial e Configuração de Faturamento. Cadastro direto em `/pacientes` existe e é
usado para: correções, pacientes de contexto especial e registros administrativos —
**não** para "adiantar" um contrato em andamento (gera duplicidade).

| Item | Conteúdo |
|---|---|
| **Tela** | Menu **Assistência → Pacientes** (`/pacientes`); ficha completa no **Workspace** (`/pacientes/:id`, 7 abas) |
| **Dados críticos** | Modalidade (`tipo_atendimento`: diurno/noturno/24h e carga horária) e **dias da semana** — são eles que dirigem a geração de escala e o faturamento; responsável financeiro; status |
| **Erros comuns** | Modalidade errada → escala e faturamento errados em cascata; ⚠️ trocar responsável financeiro não guarda histórico (CRM-006) — registre em observações |
| **Validações** | Workflow IMPLANTACAO_PACIENTE valida nome/modalidade/valores no fluxo de implantação |

## Etapa 2 — Plano Assistencial (PAD)

| Item | Conteúdo |
|---|---|
| **Objetivo** | Formalizar o plano de cuidado que sustenta a escala |
| **Responsável** | enfermagem/coordenacao |
| **Tela** | Menu **Assistência → PAD** (`/plano-assistencial`) |
| **Ação** | Conferir o PAD criado na ativação; incluir itens; **ativar versão** (vigente). Revisões → **nova versão** (WF NOVA_VERSAO_PLANO); a anterior vira `substituido` |
| **Impactos** | O PAD vigente pode **gerar escala** (modo "por Plano"); substituir PAD de contrato Vigente **gera Aditivo rascunho automático** (formalizar!) |
| **Erros comuns** | Editar plano vigente em vez de criar versão; deixar paciente ativo **sem PAD vigente** (aparece nas Pendências/Saúde) |

## Etapa 3 — Grade padrão / preferências de alocação

| Item | Conteúdo |
|---|---|
| **Objetivo** | Definir quem atende por padrão cada turno do paciente |
| **Tela** | Cadastro do paciente / grade (`escalas_padrao`) e catálogos do Motor de Escalas (Configurações → Motor de Escalas — admin) |
| **Nota** | Sem grade personalizada, a geração usa a **modalidade** como grade (caminho majoritário validado) |

## Etapa 4 — Gerar a Escala

| Item | Conteúdo |
|---|---|
| **Objetivo** | Materializar os atendimentos do período (o mês seguinte, tipicamente) |
| **Responsável** | coordenacao |
| **Tela** | Menu **Assistência → Escala** (`/escala`) → **Gerar Escala** |
| **Modos (3, todos reais)** | **Padrão** (grade/modalidade do paciente) · **Alocações** (preferências definidas) · **Por Plano** (a partir do PAD vigente) — WFs GERACAO_ESCALA_* |
| **Ação** | Escolher paciente(s), período, modo → gerar. O gerador **pula duplicados** (período já gerado) e **bloqueia conflitos** de cuidadora |
| **Resultado** | Atendimentos criados por dia com turnos preenchidos; visão **Mensal** mostra o calendário centrado no paciente (☀ diurno / 🌙 noturno) |
| **Validações do sistema** | Gates de paciente/período; conflito de cuidadora bloqueado no cliente **e no servidor** (hook + índice único — OPS-001 fechado); idempotência por (paciente, data) |
| **Erros comuns** | Gerar para paciente com modalidade desatualizada; ⚠️ escalar profissional **inativo** (o sistema aceita — GL002-OPS-002): **conferir status antes**; ⚠️ mesma cuidadora diurno numa casa + noturno noutra é aceito (24h em 2 casas — GL002-OPS-001): evitar por política interna |
| **⚠️ Catálogo** | Variante **24x48** existe no catálogo mas **não gera** atendimentos (OPS-005) — usar 24x24/24h até correção |

## Etapa 5 — Operar o dia a dia (visões e edição pontual)

| Item | Conteúdo |
|---|---|
| **Visões da Escala** | **Tabela** (linhas por atendimento: Data · Paciente · Diurno · Noturno · Cobertura · Status) · **Mensal** (calendário; clique no dia abre todos os pacientes do dia com observações) · **Cobertura** (onde estão os buracos) · **Por profissional** (agenda da cuidadora) |
| **Edição pontual** | Modal do atendimento: trocar cuidadora, marcar substituta (`tipo_*=substituta`), observações |
| **Classificação de cobertura** | **Completa** (todos os turnos esperados cobertos) · **Parcial** · **Sem cobertura** — calculada centralmente (`classificarAtendimento`) |
| **Erros comuns** | Editar atendimento de competência **fechada** (campos financeiros bloqueados pelo servidor — RF-003; é proposital: use Competência de ajuste/reabertura auditada) |

## Etapa 6 — Cobertura e Substituição (falta de profissional)

| Item | Conteúdo |
|---|---|
| **Objetivo** | Nunca deixar plantão descoberto quando alguém falta |
| **Responsável** | coordenacao |
| **Tela 1 — diagnosticar** | `/escala` visão **Cobertura**: classifica os pacientes em **Coberto / Parcialmente Coberto / Sem Cobertura / Sem Configuração** (4 contadores que funcionam como filtro) na tabela *Paciente · Cobertura · Turnos Cobertos / Esperados no Mês*. ⚠️ **Sem botões de ação e com linhas não clicáveis** — ela diagnostica, não age |
| **Tela 2 — agir** | `/escala` visão **Lista** → botão **só de ícone (⟳)** na célula do turno, tooltip **"Substituir diurno"** (ou **"Atribuir diurno"** se o turno estiver vazio) → modal **"🔄 Substituir Profissional(is)"**: `Data *`, `Paciente *`, blocos **☀️ Diurno** e **🌙 Noturno** com **"Titular — <nome> · Custo cadastrado: R$ …"** e o campo **`Substituta`**, Faturamento/Custo/Lucro → **`Salvar Atendimento`** |
| **Como o sistema decide** | **Não decide.** O select `Substituta` é a lista alfabética de **todas as ativas** — ⚠️ sem score, sem ranking, sem filtro de disponibilidade. ⚠️ **Não existe** botão "Solicitar Cobertura", ranking de candidatas nem modo automático/assistido em tela alguma (o motor e o workflow estão prontos no back-end, sem tela que os acione). A decisão e as 3 checagens humanas são suas; **conflito real é recusado pelo servidor** no salvamento |
| **Resultado** | Atendimento atualizado com a substituta no turno e reflexo financeiro pelo custo cadastrado dela. ⚠️ **Sem timeline e sem registro de auditoria** — é UPDATE direto. ⚠️ Se o turno estava **vazio**, o registro é gravado como **`titular`** e não como `substituicao`: o sistema não registra que houve substituição — anote nas observações do atendimento |
| **Erros comuns** | Resolver cobertura "de cabeça" fora do sistema (a escala e o pagamento saem errados); esperar um botão "Solicitar Cobertura" que não existe e perder o dia procurando; ⚠️ **não confie apenas no alerta** de escala descoberta — plantão descoberto **isolado** não alerta (GL002-ALT-001): a fonte da verdade é a **visão Cobertura** conferida diariamente |

## Etapa 7 — Ocorrências operacionais do atendimento

Cancelar atendimento (WF CANCELAMENTO_ATENDIMENTO) e encerrar/finalizar
(WF ENCERRAMENTO_ATENDIMENTO) — ambos com registro em timeline **do atendimento** e
regras do OperationalStateEngine (finalizado não reabre).

⚠️ **Não confunda com "ocorrência do paciente" — ela não existe.** Não há
formulário nem cadastro de ocorrência em tela alguma, e a **aba Timeline do
paciente nunca recebe eventos**. O botão **"Nova Ocorrência"** do Workspace é
**atalho de navegação** para a tela **Reabilitação** (`/eventos-assistenciais`).
Fato pontual que precisa ficar registrado: **Gerar Documento → "Registro de
Intercorrência"**, ou a observação do atendimento.

Prescrição recorrente de cuidado especializado: **Assistência → Reabilitação**
(abas **Prescrições** e **Agenda**).

## Etapa 8 — Acompanhamento: Pendências, Alertas e Saúde

| Ferramenta | O que é (real) | Como usar no dia a dia |
|---|---|---|
| **Pendências** (`/pendencias`) | Motor idempotente que detecta problemas de dados/operação (ex.: recebimento com valor zero, profissional inativo em atendimento futuro) com deduplicação | Rodar/revisar diariamente; tratar cada pendência; é confiável e não duplica |
| **Central de Alertas** (`/alertas`) | Alertas gerados por 6 hooks (escala sem cobertura, recebimento vencido, pagamento pendente, margem baixa, adiantamento, despesa recorrente) | Usar como **apoio**; ⚠️ limitações ativas: alerta de escala só dispara com o registro **inteiro** vazio; alertas **não se resolvem sozinhos** quando a causa é resolvida (higienizar manualmente); contadores erram acima de 500 ativos |
| **Saúde do Sistema** (`/saude-sistema`, admin) | 17 checks de integridade de dados | Rotina semanal do admin; não monitora infraestrutura |

## Etapa 9 — Faturamento (ponte para o Financeiro)

Os plantões executados são a **matéria-prima** da apuração: a
[Jornada Financeira](financeira-fim-a-fim.md) cria a Competência do período, apura em
cima dos atendimentos, confere, fecha (snapshot) e gera Recebimentos/Pagamentos.
**Disciplina operacional que protege o financeiro:** todo atendimento criado pelos
caminhos oficiais (geração/modal) já nasce com o valor de faturamento diário gravado —
nunca criar atendimento por fora (importação/manual sem valores).

## Etapa 10 — Eventos de vida e Encerramento

| Evento | Como fazer | O que o sistema faz |
|---|---|---|
| **Internação** | Workspace do paciente → Internação (WF INTERNACAO_PACIENTE) | Status `internado`; atendimentos futuros do período tratados conforme workflow |
| **Suspensão** | WF SUSPENSAO_PACIENTE | `suspenso` + cancela atendimentos futuros |
| **Alta** | WF ALTA_PACIENTE | `alta` + cancela atendimentos futuros (OPS-002 fechado) |
| **Óbito** | WF OBITO_PACIENTE | `obito` + cancela atendimentos futuros |
| **Reativação** | WF REATIVACAO_PACIENTE | volta a `ativo` |

⚠️ **Depois** de um óbito/alta, o sistema ainda **aceita** criação manual de
atendimento futuro para o paciente (GL002-OPS-003, sem bloqueio server-side) — **não
faça**; o cancelamento automático cobre os já existentes, não impede novos manuais.
Encerramento do contrato: ver Jornada Comercial (pós-jornada) — a Competência corrente
fecha pro-rata e nenhuma nova abre.

## O que NÃO fazer (resumo)

1. **Não** contar plantões por registros de pacientes (regra de ouro).
2. **Não** escalar profissional inativo nem paciente encerrado/óbito (o sistema não bloqueia tudo — a responsabilidade é do operador).
3. **Não** resolver falta/cobertura fora do sistema.
4. **Não** editar valores de atendimento de competência fechada (bloqueado; usar o caminho de ajuste).
5. **Não** depender só de alertas para cobertura — visão Cobertura diária.
6. **Não** usar a variante 24x48 do catálogo até correção.
