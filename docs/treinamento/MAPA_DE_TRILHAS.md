# MAPA DE TRILHAS — por perfil real do sistema

| Código / Versão / Data | TRAIN-MAP-001 · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
|---|---|

As trilhas espelham os **8 perfis reais** (`lib/permissions.js` — ver
[TRAIN-AUD-003](00-auditoria/TRAIN-AUD-003_PERFIS_E_PERMISSOES.md)). Nenhuma trilha
artificial foi criada. **Todo colaborador começa pelo Onboarding (TRAIN-ONB)**;
depois cursa a(s) trilha(s) do seu perfil. A trilha Documentos é transversal (6 perfis
têm acesso documental).

## Trilha 00 — Onboarding (obrigatória para todos)

| Módulo | Conteúdo | Material |
|---|---|---|
| TRAIN-ONB-01 | Primeiro acesso e navegação: login, menu, Busca Global (Ctrl+K), Smart Header, sino de alertas, ajuda "?", tema/personalização | [trilhas/00-onboarding/TRAIN-ONB-01_navegacao.md](trilhas/00-onboarding/TRAIN-ONB-01_navegacao.md) · VIDEO-ONB-001/002 |
| TRAIN-ONB-02 | Conceitos fundamentais: paciente, cliente, responsável, profissional/cuidadora, plantão (**Cuidadora+Data+Turno**), atendimento, escala, contrato, competência, documento, pendência/alerta | [TRAIN-ONB-02_conceitos.md](trilhas/00-onboarding/TRAIN-ONB-02_conceitos.md) + [Glossário](glossario/GLOSSARIO.md) |
| TRAIN-ONB-03 | Governança e segurança: perfis e menor privilégio, credencial pessoal, LGPD e dados de pacientes, rastreabilidade/auditoria, sessão expirada | [TRAIN-ONB-03_governanca_seguranca.md](trilhas/00-onboarding/TRAIN-ONB-03_governanca_seguranca.md) |
| TRAIN-ONB-04 | Como o Salutis funciona: Comercial → Contrato → Ativação → Operação → Financeiro → Documentos → Gestão (o dado flui por cópia congelada) | [TRAIN-ONB-04_como_funciona.md](trilhas/00-onboarding/TRAIN-ONB-04_como_funciona.md) · VIDEO-ONB-003 |

## Trilha 01 — Gestão (admin, visualizacao; direção)

Visão integrada do negócio: Dashboard (3 visões), indicadores, acompanhamento
comercial/operacional/financeiro, Relatórios e Histórico, leitura de alertas.
Módulos: **TRAIN-GES-01** (Dashboard) · **TRAIN-GES-02** (Relatórios e Histórico).
Pré-requisito: Onboarding. Complemento recomendado p/ direção: jornadas fim a fim (leitura).

## Trilha 02 — Comercial (comercial; coordenacao como supervisão)

Pipeline completo: **TRAIN-COM-01** Leads e funil · **TRAIN-COM-02** Estudo Comercial
e Cenários · **TRAIN-COM-03** Propostas, negociação e aceite · **TRAIN-COM-04**
Contratos, aditivos e **Ativação**. Eixo: [Jornada Comercial](jornadas/comercial-fim-a-fim.md) · SIM-A.

## Trilha 03 — Operação (coordenacao)

**TRAIN-OPS-01** Pacientes · **TRAIN-OPS-02** Workspace do Paciente ·
**TRAIN-OPS-03** Profissionais (visão operação) · **TRAIN-OPS-04** Escala: visões e
geração · **TRAIN-OPS-05** Cobertura (diagnóstico) e substituição manual — ⚠️ sem
ranking e sem modo automático em tela · **TRAIN-OPS-06** Eventos de vida
e cancelamentos · **TRAIN-OPS-07** Pendências e Alertas.
Eixo: [Jornada Operacional](jornadas/operacional-fim-a-fim.md) · SIM-A/SIM-B.

## Trilha 04 — Financeiro (financeiro)

**TRAIN-FIN-01** Configuração financeira · **TRAIN-FIN-02** Competências: apurar,
conferir, fechar, gerar · **TRAIN-FIN-03** Recebimentos e Pagamentos ·
**TRAIN-FIN-04** Adiantamentos e Despesas · **TRAIN-FIN-05** Fluxo de Caixa.
Eixo: [Jornada Financeira](jornadas/financeira-fim-a-fim.md) · SIM-C.

## Trilha 05 — Assistencial (enfermagem)

**TRAIN-ASS-01** PAD: elaboração, vigência e versões · **TRAIN-ASS-02** Reabilitação
(abas **Prescrições** e **Agenda**). Pré-requisito: TRAIN-OPS-01/02 (leitura).

## Trilha 06 — RH (rh)

**TRAIN-RH-01** Cadastro e ciclo do profissional · **TRAIN-RH-02** Documentos do
profissional (Anexos + modelos RH no Studio).

## Trilha 07 — Documentos (transversal: admin, coordenacao, rh, financeiro, comercial, enfermagem)

**TRAIN-DOC-01** Gerar documentos (wizard "Novo" + Gerados) · **TRAIN-DOC-02**
Modelos: Document Studio e Biblioteca de Componentes (capacidades por perfil) ·
**TRAIN-DOC-03** Anexos (arquivos por entidade).

## Trilha 08 — Administração (admin)

**TRAIN-ADM-01** Usuários e perfis · **TRAIN-ADM-02** Configurações do sistema
(empresa/tema global/perfis/módulos/motor de escalas) · **TRAIN-ADM-03** Auditoria,
Backup/Restauração e Saúde do Sistema.

## Módulo Final (todas as trilhas)

**TRAIN-FIM-01** — Jornada completa de operação real:
[SIM-A Novo Cliente](simulacoes/SIM-A_novo_cliente.md) executada de ponta a ponta
(as etapas do perfil do aluno com execução real; as demais acompanhadas).

## Perfis com nota especial

- **cuidador (Profissional)**: hoje acessa apenas o Dashboard — recebe somente
 TRAIN-ONB-01/02/03. O módulo próprio do profissional está planejado, não
 implementado (não treinar como disponível).
- **visualizacao**: Onboarding + TRAIN-GES (somente leitura; telas de
 propostas/planos podem abrir vazias por divergência de API conhecida — ver
 TRAIN-AUD-003 §4).
