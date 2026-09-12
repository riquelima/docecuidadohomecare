# EXERCÍCIOS — Operação (EX-OPS)

| Código / Versão / Data | EX-OPS · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) · Ambiente: homologação |
|---|---|

## EX-OPS-01 — Paciente e Workspace

**Objetivo:** cadastrar corretamente um paciente e ler seu Workspace.
**Pré-requisitos:** trilha ONB.
**Tarefas:** (1) criar paciente com modalidade e dias corretos (briefing do
instrutor); (2) salvar e localizar pela busca; (3) abrir o Workspace e apontar:
KPIs do cabeçalho, painel de alertas do paciente, as 7 abas; (4) clicar em **Nova
Ocorrência** e constatar que o botão **navega para Reabilitação** — não abre
formulário de ocorrência; (5) abrir a aba **Timeline** e constatar que ela está
**vazia** (nenhum ponto do sistema a alimenta para o paciente); (6) dizer onde
gravaria um fato pontual do caso.
**Critérios:** cadastro completo e localizável; leitura correta do Workspace; as
duas constatações verbalizadas sem rodeio; resposta correta em (6) — **Gerar
Documento → "Registro de Intercorrência"** ou observação do atendimento.

## EX-OPS-02 — Gerar escala e editar

**Objetivo:** materializar o período e editar com as 3 checagens humanas.
**Pré-requisitos:** EX-OPS-01 (paciente com modalidade).
**Tarefas:** (1) Gerar Escala do próximo período para o paciente (modo padrão);
(2) verificar na visão Cobertura; (3) adicionar 1 atendimento manual em outro dia,
executando em voz alta as 3 checagens (profissional ativa? paciente ativo? sem
24h em duas casas?); (4) tentar alocar a mesma profissional em conflito e
observar a recusa do sistema; (5) alternar as 4 visões explicando o uso de cada.
**Critérios:** período gerado sem duplicação; conflito recusado e compreendido;
3 checagens verbalizadas; visões explicadas.

## EX-OPS-03 — Cobertura de falta

**Objetivo:** diagnosticar um plantão descoberto e substituir a profissional pelo
caminho que existe na tela.
**Pré-requisitos:** EX-OPS-02. (Instrutor remove a titular de um plantão.)
**Tarefas:** (1) localizar o buraco na visão **Cobertura**, dizendo em que classe
o paciente caiu (Coberto / Parcialmente Coberto / Sem Cobertura / Sem
Configuração); (2) constatar que a visão Cobertura **não tem botão de ação e não
tem linha clicável** — e explicar por que ela serve para diagnosticar; (3) ir à
visão **Lista**, achar a data e acionar o botão **⟳** da célula do turno,
verbalizando o tooltip que aparece ("Substituir diurno" ou "Atribuir diurno");
(4) no modal **"🔄 Substituir Profissional(is)"**, escolher a `Substituta`
executando em voz alta as 3 checagens humanas (ativa? sem conflito no dia/turno?
sem 24h em duas casas?) e **`Salvar Atendimento`**; (5) mostrar a substituta no
turno e **constatar que a aba Timeline não registrou nada**; (6) se o turno estava
vazio, mostrar que o registro ficou como **`titular`** e escrever a troca nas
observações.
**Critérios:** buraco achado sem ajuda; substituição feita pela visão Lista (não
inventando um botão "Solicitar Cobertura"); as 3 checagens verbalizadas; ausência
de timeline e a armadilha do turno vazio identificadas espontaneamente.

## EX-OPS-04 — Eventos de vida e cancelamentos

**Objetivo:** operar os eventos do paciente com efeito correto na escala.
**Pré-requisitos:** EX-OPS-02.
**Tarefas:** (1) cancelar 1 atendimento futuro pelo botão próprio (não excluir);
(2) executar Suspensão do paciente de teste; (3) verificar os atendimentos
futuros cancelados; (4) Reativar; (5) explicar por que NÃO criar atendimento
manual para paciente em óbito (ressalva GL002-OPS-003).
**Critérios:** ações via workflows; efeito na escala verificado; explicação
correta da ressalva.

## EX-OPS-05 — Pendências e Alertas

**Objetivo:** rodar a rotina de vigilância com expectativas corretas.
**Pré-requisitos:** trilha OPS.
**Tarefas:** (1) Gerar Pendências 2× e constatar a ausência de duplicatas; (2)
tratar 1 pendência indicada; (3) na Central de Alertas, filtrar por tipo e
explicar as 3 limitações ativas (não auto-resolve; descoberto isolado não alerta;
contadores >500); (4) dizer qual é a fonte da verdade de cobertura.
**Critérios:** idempotência constatada; pendência tratada; limitações explicadas;
resposta "visão Cobertura" correta.
