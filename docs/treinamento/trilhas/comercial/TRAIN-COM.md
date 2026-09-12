# TRILHA COMERCIAL — TRAIN-COM (módulos 01–04 + guias)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-COM · 1.0.0 · 21/08/2026 |
| Perfil | comercial (executa) · coordenacao (supervisão) · admin |
| Pré-requisitos | Trilha 00 (Onboarding) completa |
| Eixo | [Jornada Comercial fim a fim](../../jornadas/comercial-fim-a-fim.md) |
| Avaliação | [AVAL-COM](../../avaliacoes/AVAL-COM.md) · Exercícios [EX-COM](../../exercicios/EX-COM.md) · [SIM-A](../../simulacoes/SIM-A_novo_cliente.md) |

---

## TRAIN-COM-01 — Leads e funil (1h)

**Objetivo:** registrar toda oportunidade e conduzi-la pelo funil sem perder
histórico. **Telas:** `Comercial → Leads` (SCR-COM-001/002/003).

O funil tem 8 estágios (Novo Lead → Contato Inicial → Estudo Comercial → Proposta
Enviada → Negociação → **Ganho** | Perdido | Cancelado), em Kanban ou Lista, com
KPIs (total, ganhos, perdidos, taxa de conversão) e filtros (status, busca, origem,
temperatura). As transições de negócio são **automáticas** (1ª atividade → Contato
Inicial; criar EC → Estudo Comercial; gerar proposta → Proposta Enviada; ativação
do contrato → Ganho). `Ganho` **congela** o Lead.

### GUIA-COM-001 — Criar um Lead
1. `Comercial → Leads` → **+ Novo Lead**.
2. Antes de salvar: **Ctrl+K** com o nome — evite duplicar quem já é lead/cliente.
3. Preencha: nome de referência (ex.: "Família Souza — dona Marlene"), telefone,
 **origem** e **temperatura** (alimentam o funil), observações da necessidade.
4. **Salvar** → o cartão nasce em "Novo Lead".
 *Erro comum:* origem/temperatura vazias — o funil perde leitura gerencial.

### GUIA-COM-002 — Registrar atividades e follow-ups
1. Clique no cartão do Lead → abas **Detalhes / Follow-ups / Timeline**.
2. Registre cada contato como follow-up/atividade. A **primeira** atividade move o
 Lead para "Contato Inicial" automaticamente.
3. A **Timeline** é a memória auditável — escreva o que combinou, não só "liguei".
4. **Visita Técnica:** o botão **Iniciar Visita Técnica** abre o assistente guiado
 que registra a visita, conduz a avaliação técnica e gera o **Resumo Executivo**
 sem redigitar dados do Lead. Use-o sempre que houver avaliação presencial.
 *Não fazer:* arrastar cartões achando que o arrasto "executa" o negócio; mexer
 em Lead **ganho** (somente leitura); prometer reabertura de Lead **cancelado**
 (hoje é definitivo — decisão de produto pendente; `perdido` reabre).

## TRAIN-COM-02 — Estudo Comercial e Cenários (1h30)

**Objetivo:** transformar a necessidade em números e opções para o cliente.
**Telas:** seção *Estudo Comercial* do Lead (SCR-COM-004) e seção **CENÁRIOS** da
Proposta (SCR-COM-011).

### GUIA-COM-003 — Criar o Estudo Comercial
1. No Lead (estágios Novo/Contato Inicial): botão **Criar Estudo Comercial** — o
 sistema cria o EC com os dados do Lead (workflow oficial) e move o funil.
2. O Lead passa a exibir a seção "Estudo Comercial" com as ações seguintes.
 *Regra estrutural:* **1 EC = 1 proposta ativa** (bloqueado no servidor). Um EC
 com proposta ativa mostra "Abrindo…" em vez de criar outra.

### GUIA-COM-004 — Trabalhar Cenários (dentro da Proposta)
Os cenários vivem na seção **CENÁRIOS** da proposta (Comparar · Novo · Cenário 1…):
1. O **Base** nasce primeiro e nunca é excluído; crie alternativos com **Novo** ou
 duplicando.
2. Em cada cenário: **itens do cenário**, bloco **PRECIFICAÇÃO (motor de
 precificação)** — dias × valor do plantão — e **NEGOCIAÇÃO — desconto e
 impostos**.
3. Cenário comunicado ao cliente (`enviado` em diante) é **imutável**: mudou a
 conversa? **Duplicar/nova versão** (com motivo), nunca editar por cima.
4. Marque o **escolhido pelo cliente** quando a família decidir.
 ⚠️ *Ressalva ativa (A-02):* ao criar nova versão/arquivar cenário, a marca de
 escolhido **não migra sozinha** — **confira visualmente** o cenário marcado
 antes de avançar para o aceite.
 *Invariantes que o sistema garante:* Base único, vencedor único, favorito único
 (favorito é só visual — não decide nada).

## TRAIN-COM-03 — Proposta, negociação e aceite (1h30)

**Objetivo:** formalizar a oferta, negociar com versões e registrar a decisão do
cliente com rastreabilidade. **Telas:** `Comercial → Propostas` (Kanban por status:
Rascunho, Enviada, Em Negociação, Aprovada, Rejeitada, Expirada, Convertida —
SCR-COM-005/006/007/011).

### GUIA-COM-005 — Gerar a proposta a partir do EC
1. No Lead com EC: **Gerar Proposta Rascunho**.
2. Informe o **valor do plantão** e a **modalidade** (12 Horas Diário, 24 Horas,
 Segunda a Sexta, Segunda a Sábado, Finais de Semana, Dias Personalizados,
 Quantidade Personalizada) e os dias, quando aplicável.
3. **Confirmar e Gerar Proposta** → nasce a **PR-… V1** em *Rascunho* com o valor
 calculado (ex.: R$ 260 × 31 dias = R$ 8.060) e o Lead avança para "Proposta
 Enviada" quando o envio for registrado.
4. Abra a proposta (modo Lista → ✏) para revisar: responsável financeiro, cenários,
 itens, precificação, equipamentos/insumos/implantação.

### GUIA-COM-006 — Negociar, aceitar e converter
1. **Envio**: registre canal/data — a proposta vira `enviada` (auditável).
2. **Mudou a condição comercial** de proposta já comunicada? O sistema cria **nova
 versão** (V2…) e a anterior vira `histórica` — nunca edite por cima.
3. **Aceite**: registre forma/data/quem e o **cenário vencedor**. O sistema grava a
 decisão (`decision_id` imutável), congela o snapshot comercial e arquiva os
 cenários não escolhidos. *Aceite não versiona* — o cliente escolheu algo já
 comunicado.
4. **Converter** → Contrato **rascunho** nasce 100% preenchido do Lead/EC/Proposta.
 O sistema valida modalidade e valor mensal antes.
 *Não fazer:* escolher manualmente status internos (`histórica`,
 `processando_versionamento`); tentar alterar o vencedor depois do aceite (o
 caminho é **Aditivo** — nova decisão).

## TRAIN-COM-04 — Contrato, Aditivos e Ativação (1h30)

**Objetivo:** formalizar, ativar e manter o contrato ao longo da vida. **Telas:**
`Comercial → Contratos` (Kanban: Rascunho, Enviado, Assinado, Vigente, Suspenso,
Encerrado — SCR-COM-008/009).

### GUIA-COM-007 — Ciclo do contrato
1. Revise o **rascunho** (é a única fase de edição livre; rascunho é descartável).
2. Registre **envio** (canal/data) e depois **assinatura** (forma/quem/data).
3. Gere o **documento do contrato** pela Central de Documentos (TRAIN-DOC-01).
 ⚠️ *Ressalvas:* `suspenso` hoje **não tem caminho formal de retorno** a vigente
 (não suspenda sem orientação da gestão); o encerramento **não grava motivo** —
 registre o porquê em observações.

### GUIA-COM-008 — Ativar o contrato (o clique mais importante da trilha)
1. Com o contrato **assinado**: **Ativar**.
2. O sistema executa o workflow oficial: cria **Cliente**, **Paciente**, **PAD
 inicial** e **Configuração de Faturamento**, e congela o Lead como **ganho** —
 tudo ou nada (falhou algo? o sistema reverte e avisa; há reconciliação
 automática de segurança no servidor).
3. Depois da ativação, **confira** (leva 2 min e evita semanas de erro):
 cadastro do paciente (modalidade/dias!), PAD criado, e a **Configuração de
 Faturamento** (base de cálculo, ciclo, valores) em `Financeiro → Configuração`.
 *Não fazer:* cadastrar paciente/cliente manualmente antes de ativar (duplica);
 ativar sem conferir a config financeira criada.

### GUIA-COM-009 — Aditivos, reajuste, renovação, cancelamento
- **Aditivo:** mudança de escopo pós-vigência. Quando o **PAD vigente** de um
 contrato Vigente é substituído, o sistema **gera o aditivo em rascunho
 automaticamente** — formalize com o cliente (enviar/assinar).
- **Reajuste** e **Renovação**: ações próprias na tela de Contratos (workflows
 dedicados). Efeito financeiro: a competência corrente fecha na data da mudança e
 uma nova abre sob a nova regra.
- **Cancelamento/Encerramento**: ação própria; a competência aberta fecha pro-rata;
 nenhuma nova abre. Registre o motivo em observações (ressalva acima).

## O que NÃO fazer (consolidado da trilha)

1. Editar cenário/proposta comunicados por cima (versione).
2. Mexer no vencedor/decisão após o aceite (Aditivo).
3. Cadastrar paciente/cliente por fora da Ativação.
4. Suspender contrato sem orientação (sem retorno formal hoje).
5. Pular a conferência do cenário escolhido (A-02) e da config financeira pós-ativação.
6. Prometer reabertura de Lead cancelado.
