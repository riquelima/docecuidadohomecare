# MATRIZ FUNCIONALIDADE × TREINAMENTO (cobertura)

| Código / Versão / Data | TRAIN-COV-001 · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
|---|---|

Garante que **nenhuma funcionalidade crítica fica sem cobertura**. Linhas = grupos
funcionais da [Matriz Mestra](00-auditoria/TRAIN-AUD-002_MATRIZ_MESTRA_FUNCIONALIDADES.md)
(coluna "Treinamento" de lá aponta para cá). Screenshots: arquivos em
screenshots/ (índice com legenda em
screenshots/INDICE_SCREENSHOTS.md).

| Funcionalidade (grupo) | Documentação | Vídeo (roteiro) | Screenshot | Exercício | Avaliação |
|---|---|---|---|---|---|
| Login / sessão / logout | TRAIN-ONB-01 | VIDEO-ONB-001 | SCR-ONB-001 | EX-ONB-01 | AVAL-ONB |
| Navegação: menu, busca global, header, ajuda | TRAIN-ONB-01 | VIDEO-ONB-002 | SCR-GES-001 (tela inicial/menu) · SCR-ONB-004/005 | EX-ONB-01/02 | AVAL-ONB |
| Personalização (tema/conforto, Smart Header) | TRAIN-ONB-01 | VIDEO-ONB-002 | SCR-ONB-006 | EX-ONB-02 | AVAL-ONB |
| Conceitos e arquitetura funcional | TRAIN-ONB-02/04 + Glossário | VIDEO-ONB-003 | diagrama em TRAIN-ONB-04 | — | AVAL-ONB |
| Governança, LGPD, credenciais, auditoria | TRAIN-ONB-03 | — | SCR-ADM-004 | — | AVAL-ONB |
| Dashboard (3 visões, filtros, drill) | TRAIN-GES-01 | VIDEO-GES-001 | SCR-GES-001/002/003 | EX-GES-01 | AVAL-GES |
| Relatórios (3 tipos, preview, exportação) | TRAIN-GES-02 · GUIA-GES-001 | VIDEO-GES-002 | SCR-GES-004/005 | EX-GES-02 | AVAL-GES |
| Histórico | TRAIN-GES-02 | VIDEO-GES-002 | SCR-GES-006 | EX-GES-02 | AVAL-GES |
| Leads: criar, kanban, atividades, transições | TRAIN-COM-01 · GUIA-COM-001/002 | VIDEO-COM-001/002 | SCR-COM-001/002/003 | EX-COM-01 | AVAL-COM |
| Estudo Comercial + precificação | TRAIN-COM-02 · GUIA-COM-003 | VIDEO-COM-003 | SCR-COM-004 | EX-COM-02 | AVAL-COM |
| Cenários Comerciais (Base/alternativos, escolha do cliente) | TRAIN-COM-02 · GUIA-COM-004 | VIDEO-COM-003 | SCR-COM-005 | EX-COM-02 | AVAL-COM |
| Propostas: gerar, enviar, versionar | TRAIN-COM-03 · GUIA-COM-005 | VIDEO-COM-004 | SCR-COM-006/007 | EX-COM-03 | AVAL-COM |
| Aceite com vencedor + conversão | TRAIN-COM-03 · GUIA-COM-006 | VIDEO-COM-005 | SCR-COM-007 | EX-COM-03 | AVAL-COM |
| Contratos: ciclo, aditivos, reajuste/renovação/cancelamento | TRAIN-COM-04 · GUIA-COM-007/009 | VIDEO-COM-006 | SCR-COM-008/009 | EX-COM-04 | AVAL-COM |
| Ativação do contrato | TRAIN-COM-04 · GUIA-COM-008 · Jornada Comercial e7 | VIDEO-COM-006 | SCR-COM-008/009 (diálogo de ativação: captura pendente — ver QA §gaps) | EX-COM-04 · SIM-A | AVAL-COM + prática |
| Pacientes: lista/cadastro | TRAIN-OPS-01 · GUIA-OPS-001 | VIDEO-OPS-001 | SCR-OPS-001/002 | EX-OPS-01 | AVAL-OPS |
| Workspace do Paciente (7 abas) — ⚠️ "Nova Ocorrência" é atalho para Reabilitação; Timeline do paciente nunca recebe eventos | TRAIN-OPS-02 | VIDEO-OPS-002 | SCR-OPS-003/004 | EX-OPS-01 | AVAL-OPS |
| Profissionais: cadastro/ciclo | TRAIN-OPS-03 / TRAIN-RH-01 · GUIA-RH-001 | VIDEO-RH-001 | SCR-OPS-005 | EX-RH-01 | AVAL-OPS/AVAL-RH |
| Escala: 4 visões | TRAIN-OPS-04 | VIDEO-OPS-003 | SCR-OPS-006/007/008/009 | EX-OPS-02 | AVAL-OPS |
| Gerar escala (3 modos) | TRAIN-OPS-04 · GUIA-OPS-003 | VIDEO-OPS-004 | SCR-OPS-010 | EX-OPS-02 | AVAL-OPS |
| Atendimento manual (turnos, substituta) | TRAIN-OPS-04 · GUIA-OPS-004 | VIDEO-OPS-004 | SCR-OPS-011 | EX-OPS-02 | AVAL-OPS |
| Cobertura (visão de diagnóstico) e Substituição manual pela visão Lista — ⚠️ sem ranking, sem modo automático/assistido, sem timeline | TRAIN-OPS-05 · GUIA-OPS-005 | VIDEO-OPS-005 | SCR-OPS-008/011 | EX-OPS-03 · SIM-B | AVAL-OPS + prática |
| Cancelar/encerrar atendimento | TRAIN-OPS-06 · GUIA-OPS-006 | VIDEO-OPS-005 | SCR-OPS-011 | EX-OPS-04 | AVAL-OPS |
| Eventos de vida do paciente (alta/óbito/suspensão/internação/reativação) | TRAIN-OPS-06 · GUIA-OPS-008 | VIDEO-OPS-005 (nota) | SCR-OPS-003 | EX-OPS-04 | AVAL-OPS |
| Pendências | TRAIN-OPS-07 · GUIA-OPS-007 | VIDEO-OPS-006 | SCR-OPS-012 | EX-OPS-05 | AVAL-OPS |
| Central de Alertas (+limitações) | TRAIN-OPS-07 · GUIA-OPS-009 | VIDEO-OPS-006 | SCR-OPS-013 | EX-OPS-05 | AVAL-OPS |
| PAD (versões/vigência) | TRAIN-ASS-01 · GUIA-ASS-001 | VIDEO-ASS-001 | SCR-ASS-001 | EX-ASS-01 | AVAL-ASS |
| Reabilitação (abas Prescrições + Agenda; evento assistencial = prescrição recorrente) — ⚠️ sem evolução/intercorrência | TRAIN-ASS-02 · GUIA-ASS-002 | VIDEO-ASS-001 (nota) | SCR-ASS-002 | EX-ASS-02 | AVAL-ASS |
| Configuração financeira (faturamento/pagamento) | TRAIN-FIN-01 · GUIA-FIN-001 | VIDEO-FIN-001 | SCR-FIN-001 | EX-FIN-01 | AVAL-FIN |
| Competência: criar/apurar | TRAIN-FIN-02 · GUIA-FIN-002/003 | VIDEO-FIN-002 | SCR-FIN-002/003 | EX-FIN-02 · SIM-C | AVAL-FIN + prática |
| Conferência | TRAIN-FIN-02 · GUIA-FIN-003 | VIDEO-FIN-003 | SCR-FIN-004 | EX-FIN-02 · SIM-C | AVAL-FIN |
| Snapshot/fechamento/geração financeira | TRAIN-FIN-02 · GUIA-FIN-004 | VIDEO-FIN-004 | SCR-FIN-003 | EX-FIN-02 · SIM-C | AVAL-FIN |
| Recebimentos (baixa) | TRAIN-FIN-03 · GUIA-FIN-005 | VIDEO-FIN-005 | SCR-FIN-005 | EX-FIN-03 | AVAL-FIN |
| Pagamentos (baixa) | TRAIN-FIN-03 · GUIA-FIN-006 | VIDEO-FIN-005 | SCR-FIN-006 | EX-FIN-03 | AVAL-FIN |
| Adiantamentos | TRAIN-FIN-04 · GUIA-FIN-007 | VIDEO-FIN-005 (nota) | SCR-FIN-007 | EX-FIN-04 | AVAL-FIN |
| Despesas | TRAIN-FIN-04 · GUIA-FIN-008 | VIDEO-FIN-006 (nota) | SCR-FIN-008 | EX-FIN-04 | AVAL-FIN |
| Fluxo de Caixa | TRAIN-FIN-05 | VIDEO-FIN-006 | SCR-FIN-009 | — | AVAL-FIN |
| Central de Documentos: wizard "Novo" | TRAIN-DOC-01 · GUIA-DOC-001 | VIDEO-DOC-001 | SCR-DOC-001/002 | EX-DOC-01 | AVAL-DOC |
| Documentos Gerados | TRAIN-DOC-01 | VIDEO-DOC-002 | SCR-DOC-003 | EX-DOC-01 | AVAL-DOC |
| Anexos (DMS por entidade) | TRAIN-DOC-03 · GUIA-DOC-002 | VIDEO-DOC-002 (nota) | SCR-DOC-004 | EX-RH-02 | AVAL-DOC/AVAL-RH |
| Document Studio (modelos) + Biblioteca | TRAIN-DOC-02 · GUIA-DOC-003 | VIDEO-DOC-003 | SCR-DOC-005/006 | EX-DOC-02 | AVAL-DOC |
| Usuários (criação/perfis) | TRAIN-ADM-01 · GUIA-ADM-001 | VIDEO-ADM-001 | SCR-ADM-001 | EX-ADM-01 | AVAL-ADM |
| Configurações do sistema/perfis/módulos/motor de escalas | TRAIN-ADM-02 · GUIA-ADM-004 | VIDEO-ADM-002 | SCR-ADM-002/003/006 | EX-ADM-02 | AVAL-ADM |
| Auditoria | TRAIN-ADM-03 | VIDEO-ADM-002 (nota) | SCR-ADM-004 | EX-ADM-03 | AVAL-ADM |
| Backup/Restauração | TRAIN-ADM-03 · GUIA-ADM-002 | VIDEO-ADM-003 | SCR-ADM-005 | EX-ADM-03 | AVAL-ADM |
| Saúde do Sistema | TRAIN-ADM-03 · GUIA-ADM-003 | VIDEO-ADM-003 (nota) | SCR-ADM-007 | EX-ADM-03 | AVAL-ADM |
| Jornada completa integrada | TRAIN-FIM-01 · 3 jornadas | VIDEO-FIM-001 | conjunto SIM-A | SIM-A/B/C | Certificação Operacional |

## Onde cada ressalva ativa (GL-002) está declarada — para retirada quando corrigida

| Ressalva | Materiais que a citam (atualizar quando o bug fechar) |
|---|---|
| GL002-FIN-001 (P0, contrato fixo × fora da grade) | Jornada Financeira e3/e4 · TRAIN-FIN-02 · GUIA-FIN-003 · VIDEO-FIN-003 · SIM-C · FAQ |
| GL002-FIN-002 (por_hora → R$ 0,00) | Jornada Financeira e1 · TRAIN-FIN-01 · GUIA-FIN-001 · FAQ |
| GL002-FIN-003 (recebimento sem vencimento) | Jornada Financeira e6 · TRAIN-FIN-02 · GUIA-FIN-004 · VIDEO-FIN-004 |
| GL002-SEC-002 (sessão vira "sem dados") | TRAIN-ONB-01/03 · FAQ |
| GL002-ALT-001/002/003/004 (alertas) | TRAIN-OPS-07 · GUIA-OPS-009 · Jornada Operacional e8 · FAQ |
| GL002-SAU-001/003/004 (saúde) | TRAIN-ADM-03 · GUIA-ADM-003 |
| GL002-OPS-002/003 (inativo escalável; óbito aceita futuro) | TRAIN-OPS-04/06 · GUIA-OPS-004/008 · Jornada Operacional |
| GL002-SH-001/002 (widgets header) | TRAIN-ONB-01 · Jornada Financeira e8 |
| GL002-CONC-001 (lost update em edição simultânea) | TRAIN-ONB-03 (boas práticas) |
| GL002-UX-002/003 (histórico; wizard sem preview) | TRAIN-GES-02 · TRAIN-DOC-01 |
| A-02 (escolha do cliente × nova versão de cenário) | TRAIN-COM-02 · GUIA-COM-004 · Jornada Comercial e3 |
| OPS-005 (24x48 não gera) | TRAIN-ADM-02 · GUIA-ADM-004 · Jornada Operacional e4 |
| OPS-006 (exportação ignora período) | TRAIN-OPS-04 (nota) |
| CRM-002/003/004 (suspenso sem retorno; cancelado sem reabertura; sem motivo de encerramento) | TRAIN-COM-01/04 · Jornada Comercial |
| **ACAD-CONT-001** (UI de cobertura: sem botão "Solicitar Cobertura", sem ranking de candidatas, sem modo automático/assistido; substituição é UPDATE direto sem timeline/auditoria; turno vazio grava como `titular`) | TRAIN-OPS-05 · GUIA-OPS-005 · Jornada Operacional e6 · EX-OPS-03 · AVAL-OPS 7/11/12 · SIM-A e13 · SIM-B (inteira) · GUIA_RAPIDO · FAQ 12 · Glossário · VIDEO-OPS-005 · VIDEO-FIM-001 |
| **ACAD-CONT-002** (não existe formulário/collection de "ocorrência"; "Nova Ocorrência" é atalho de navegação para `/eventos-assistenciais`; timeline de `entity_type='paciente'` nunca é escrita) | TRAIN-OPS-02 · TRAIN-ONB-02 §10 · TRAIN-ASS-02 · Jornada Operacional e7 · EX-OPS-01 · EX-ASS-02 · AVAL-OPS 13 · AVAL-ASS 7 · SIM-B t5/t9 · GUIA_RAPIDO · Glossário · VIDEO-OPS-002 · INDICE_SCREENSHOTS (SCR-OPS-004) |
| **ACAD-CONT-003** (Reabilitação: abas reais `Prescrições`/`Agenda`; evento assistencial = regra recorrente de prescrição, sem campo de evolução/intercorrência; "modelos de objetivo de atendimento" pertencem a `/leads`) | TRAIN-ASS-02 · GUIA-ASS-002 · EX-ASS-02 · AVAL-ASS 6/9 · Jornada Operacional e7 · Glossário · MAPA_DE_TRILHAS · VIDEO-ASS-001 · INDICE_SCREENSHOTS (SCR-ASS-002) · QA §gaps |
