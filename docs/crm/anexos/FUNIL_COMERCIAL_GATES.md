# Validações Progressivas do Funil Comercial

> **STATUS: APROVADO em 2026-07-16 — implementado e homologado ao vivo
> (Gates 1 e 2 confirmados no navegador; Gate 3 revisado por leitura de
> código).**
>
> Versão: 1.0.0 · Criado em: 2026-07-16
>
> Este documento existe para que nenhuma validação do funil comercial seja
> movida de lugar no futuro sem que alguém veja o desenho completo primeiro.
> Antes desta consolidação, a única validação de contato do cliente
> (equivalente ao CL002 do `clienteEngine`) ficava concentrada na Ativação
> do Contrato — a última etapa do funil, várias etapas depois do Lead, que
> aceitava cadastro só com nome. Referenciado por
> `docs/governanca/ADR_INDEX.md` (DEC-011).

---

## 1. Princípio

Cada transição do funil comercial tem **um único Gate**, responsável por
validar **apenas os dados que pertencem à sua própria transição** — nunca
repete a checagem de um Gate anterior. Isso evita duas falhas conhecidas do
desenho antigo:

1. **Validação tardia** — o usuário só descobre um dado faltante muitas
 etapas depois de tê-lo digitado (ou não digitado) pela primeira vez.
2. **Validação duplicada** — a mesma regra checada em dois lugares
 diferentes tende a divergir com o tempo (uma é atualizada, a outra não).

## 2. Tabela dos Gates

| Gate | Transição | O que valida | Bloqueia | Handler |
|---|---|---|---|---|
| Gate 1 | Lead → Proposta | Contato (telefone, WhatsApp ou e-mail — ao menos um) | Sim | `validarContatoLeadWF` (`workflowExecutor.js`), step `validar_contato_lead` em `GERAR_PROPOSTA_RASCUNHO` |
| Gate 2 | Proposta → Contrato | Dados comerciais mínimos (modalidade/`tipo_atendimento`, `valor_mensal`) | Sim | `validarDadosContratuaisWF` (`workflowExecutor.js`), step `validar_dados_contratuais` em `CONVERSAO_PROPOSTA` |
| Gate 3 | Contrato → Ativação | Integridade de Cliente (CL002 e demais regras de `clienteEngine`) — rede de segurança, não ponto principal de descoberta | Sim | `criarClienteDeAtivacaoWF` (`workflowExecutor.js`), dentro de `ATIVACAO_CONTRATO` |
| Gate 4 | Paciente → Configuração Operacional | Cada etapa do Wizard valida a si própria (Modalidade, Escala, PAD) | Sim (por etapa, dentro do Wizard) | `WizardConfiguracaoOperacional.jsx` (`validarModalidade`, `validarEscala`, `validarPlano`) |
| Gate 5 | Configuração Operacional → Operação | Checklist operacional (Modalidade, Escala Padrão, Plano Assistencial vigente, Configuração Financeira) | **Não** — indicador visual apenas | `WorkspaceSidebar.jsx` (alerta "Configuração operacional pendente" + atalho para o Wizard) |

## 3. Detalhamento por Gate

### Gate 1 — Lead → Proposta

**Antes**: um Lead podia ser cadastrado só com nome e avançar por todo o
Kanban comercial (Contato Inicial → Estudo Comercial → Proposta) sem
nenhuma validação de contato.

**Agora**: ao clicar em "Gerar Proposta Rascunho", o workflow
`GERAR_PROPOSTA_RASCUNHO` executa `validarContatoLeadWF` como primeiro
step — exige telefone, WhatsApp ou e-mail (ao menos um). Se faltar, a
geração é cancelada com mensagem orientando a voltar à etapa "Pessoas" do
Lead. **O cadastro mínimo do Lead (só nome) continua permitido** — a
exigência de contato entra só na transição para Proposta, não no
cadastro do Lead em si.

Código de erro: `WFE046`.

### Gate 2 — Proposta → Contrato

**Antes**: `criarContratoRascunhoWF` (via `espelharPropostaNoContrato`)
aceitava `tipo_atendimento` e `valor_mensal` vazios/nulos silenciosamente,
gerando um Contrato Rascunho comercialmente incompleto.

**Agora**: ao converter uma Proposta Aprovada em Contrato, o workflow
`CONVERSAO_PROPOSTA` executa `validarDadosContratuaisWF` — exige
modalidade (`tipo_atendimento`) e valor mensal (`valor_mensal`) definidos
na Proposta. **Não repete a checagem de contato do Gate 1** (isso já foi
resolvido lá atrás, na origem). Se faltar, a conversão é cancelada citando
exatamente o(s) campo(s) ausente(s).

Código de erro: `WFE047`.

### Gate 3 — Contrato → Ativação (defesa de integridade)

**Mantido propositalmente** como estava (CL002 e demais regras de
`clienteEngine`), mas com papel redefinido: deixa de ser o ponto principal
onde o usuário descobre que faltam dados (isso agora é responsabilidade do
Gate 1) e passa a ser uma **rede de segurança** — protege o sistema caso
algum fluxo tenha contornado os Gates anteriores (ex.: Lead cadastrado
antes desta mudança, importação, script, chamada direta de API). A
mensagem de erro foi reforçada para orientar a correção na origem (o Lead),
não apenas relatar a falha.

### Gate 4 — Paciente → Configuração Operacional

Sem alteração. O `WizardConfiguracaoOperacional.jsx` já valida cada uma
das suas próprias etapas (Modalidade, Escala/Equipe, Plano Assistencial) —
Financeiro é só confirmação (o registro já nasce pronto na Ativação) e
Documentos não tem validação obrigatória.

### Gate 5 — Configuração Operacional → Operação (indicador não-bloqueante)

**Decisão arquitetural preservada explicitamente**: a arquitetura da jornada
do Paciente (`docs/pacientes/ARCHITECTURE.md`, v0.2.0, aprovada 2026-07-14)
já havia rejeitado formalmente a criação de
um novo status de Paciente (`implantacao`/"Implantação Pendente") ou de
uma collection própria para gatear Escala/operação. Essa decisão **não foi
revertida** por este documento — `ATIVACAO_CONTRATO` e a geração de Escala
continuam byte-a-byte iguais, sem nenhuma trava nova.

O que existe é só um **indicador visual, não-bloqueante**, na barra
"Alertas" do Workspace do Paciente (`WorkspaceSidebar.jsx`), agregando:

- Modalidade de atendimento (`paciente.tipo_atendimento`)
- Escala Padrão (existência de registro em `escalas_padrao`)
- Plano Assistencial vigente (`planos_assistenciais.status = "vigente"`)
- Configuração Financeira (existência de `config_faturamento` para o
 Contrato — só cobre o caso raro de não ter sido criada na Ativação,
 já que ela nasce automaticamente)

Quando qualquer um desses estiver faltando, aparece "Configuração
operacional pendente: falta X, Y" com um atalho ("Concluir configuração")
que abre o Wizard de Configuração Operacional — sem bloquear nada.

**Documentos ficou de fora deste checklist, deliberadamente**: o schema de
anexos (`useDocumentosArquivos.TIPOS_DOCUMENTO_ANEXO`) não tem hoje nenhum
conceito de "documento obrigatório por modalidade/paciente". Fabricar um
proxy (ex.: "tem pelo menos 1 anexo") daria falso positivo/negativo — um
paciente pode legitimamente não precisar de nenhum documento anexado, e
outro pode ter 1 anexo irrelevante e ainda assim faltar o RG. Fica
registrado aqui como pendência real de modelagem, não implementado até
existir uma definição de quais documentos são obrigatórios em quais
circunstâncias.

## 4. Pendências conhecidas

- **Indicador de Documentos no Gate 5**: depende de uma modelagem futura
 de "documento obrigatório" (provavelmente por modalidade de atendimento)
 no schema de anexos. Não fabricado — ver §3, Gate 5.
- **Erro "cenário escolhido não pertence a esta negociação (Estudo
 Comercial divergente)"**: encontrado durante a homologação ao vivo dos
 Gates 1/2 ao tentar aprovar uma segunda Proposta de teste. É um problema
 pré-existente do fluxo de aceite de Proposta, não relacionado a este
 desenho de Gates — não investigado nem corrigido aqui.

## 5. Referências

- `docs/pacientes/ARCHITECTURE.md` (decisão preservada pelo Gate 5)
- `docs/governanca/ADR_INDEX.md` / `docs/governanca/DECISIONS.md` (DEC-011)
- `apps/web/src/lib/workflowEngine/workflowDefinitions.js` (steps dos
 Gates 1 e 2)
- `apps/web/src/lib/workflowEngine/workflowExecutor.js` (handlers dos
 Gates 1, 2 e 3)
- `apps/web/src/lib/clienteEngine/errorCodes.js` (CL002, Gate 3)
- `apps/web/src/components/WizardConfiguracaoOperacional.jsx` (Gate 4)
- `apps/web/src/pages/pacienteWorkspace/WorkspaceSidebar.jsx` (Gate 5)
