# MATRIZ DE RASTREABILIDADE — Funcionalidade → Conteúdo da Academia

| Código / Versão / Data | ACAD-MTX-001 · 1.0.0 · 28/08/2026 |
|---|---|

Gerada **a partir do código**, não escrita à mão: a fonte é o cruzamento entre
`lib/academy/featureRegistry.js` (as funcionalidades reais do produto) e o catálogo
em `lib/academy/catalog/` (o conteúdo). Regenerar com
`node tools/train-shots/gerar-matriz.mjs`.

**Como ler:** cada linha é uma funcionalidade REAL do sistema, identificada por um
Feature ID estável. As colunas dizem onde o aluno aprende aquilo e como isso é
verificado. Uma linha sem aula seria conteúdo faltando; uma aula sem Feature ID
seria conteúdo órfão — o teste de integridade do catálogo falha nos dois casos.

**Cobertura desta versão: 38 de 38 funcionalidades com conteúdo (100%).**

| Feature ID | Funcionalidade | Módulo | Rota real | Situação | Ressalvas abertas | Trilha | Aulas | Avaliação | Exercício | Vídeo | Telas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `acesso.login` | Login e sessão | Acesso | `/login` | Com ressalva | GL002-SEC-002 | TRAIN-ONB | 1 | aval.onb | ex.onb.01 | VIDEO-ONB-001 | 1 |
| `shell.navegacao` | Navegação e menu | Plataforma | `—` | Validada | — | TRAIN-ONB | 2 | aval.onb | — | VIDEO-ONB-001 VIDEO-ONB-002 | 1 |
| `shell.busca_global` | Busca Global (Ctrl+K) | Plataforma | `—` | Validada | — | TRAIN-ONB | 1 | aval.onb | ex.onb.02 | VIDEO-ONB-002 | 2 |
| `shell.smart_header` | Smart Header | Plataforma | `—` | Com ressalva | GL002-SH-001 GL002-SH-002 | TRAIN-ONB TRAIN-GES | 2 | aval.onb aval.ges | — | VIDEO-ONB-002 | 1 |
| `crm.leads` | Leads e funil comercial | Comercial | `/leads` | Com ressalva | CRM-003 | TRAIN-COM | 5 | aval.com | ex.com.01 ex.com.02 | VIDEO-COM-001 VIDEO-COM-002 VIDEO-COM-003 | 4 |
| `crm.estudo_comercial` | Estudo Comercial e Cenários | Comercial | `/leads` | Com ressalva | A-02 | TRAIN-COM | 4 | aval.com | ex.com.02 ex.com.03 | VIDEO-COM-003 VIDEO-COM-004 | 4 |
| `crm.propostas` | Propostas | Comercial | `/propostas` | Validada | — | TRAIN-ONB TRAIN-COM | 7 | aval.onb aval.com | ex.com.02 ex.com.03 | VIDEO-COM-003 VIDEO-COM-004 VIDEO-COM-005 | 4 |
| `crm.contratos` | Contratos | Comercial | `/contratos` | Com ressalva | CRM-002 CRM-004 | TRAIN-ONB TRAIN-COM TRAIN-FIN TRAIN-ASS | 7 | aval.onb aval.com aval.fin aval.ass | ex.com.03 ex.com.04 ex.ass.01 | VIDEO-COM-005 VIDEO-COM-006 VIDEO-ASS-001 | 2 |
| `crm.ativacao` | Ativação do Contrato | Comercial | `/contratos` | Validada | — | TRAIN-ONB TRAIN-COM TRAIN-FIN | 4 | aval.onb aval.com aval.fin | ex.com.04 ex.fin.01 | VIDEO-ONB-003 VIDEO-COM-006 VIDEO-FIN-001 | 2 |
| `operacao.pacientes` | Pacientes | Assistência | `/pacientes` | Com ressalva | CRM-006 | TRAIN-ONB TRAIN-OPS | 5 | aval.onb aval.ops | ex.ops.01 | VIDEO-OPS-001 | 2 |
| `operacao.workspace_paciente` | Workspace do Paciente | Assistência | `/pacientes/:id` | Com ressalva | ACAD-CONT-002 | TRAIN-OPS TRAIN-ASS TRAIN-DOC | 7 | aval.ops aval.ass aval.doc | ex.ops.01 ex.ops.04 ex.ass.01 ex.ass.02 | VIDEO-OPS-002 VIDEO-ASS-001 VIDEO-DOC-002 | 4 |
| `operacao.profissionais` | Profissionais | Assistência | `/cuidadoras` | Validada | — | TRAIN-ONB TRAIN-OPS TRAIN-RH | 7 | aval.onb aval.ops aval.rh | ex.rh.01 | VIDEO-RH-001 | 2 |
| `operacao.escala` | Escala: visões e geração | Assistência | `/escala` | Com ressalva | GL002-OPS-002 GL002-OPS-003 OPS-005 OPS-006 ACAD-CONT-007 | TRAIN-ONB TRAIN-OPS TRAIN-FIN | 13 | aval.onb aval.ops aval.fin | ex.ops.02 ex.fin.02 | VIDEO-ONB-003 VIDEO-OPS-001 VIDEO-OPS-003 VIDEO-OPS-004 VIDEO-OPS-005 VIDEO-FIN-002 | 7 |
| `operacao.cobertura` | Substituição de profissional (na Escala) | Assistência | `/escala` | Parcial | ACAD-CONT-001 | TRAIN-OPS | 4 | aval.ops | ex.ops.03 | VIDEO-OPS-003 VIDEO-OPS-005 | 4 |
| `operacao.eventos_vida` | Inativar paciente (Workspace → Mais ações) | Assistência | `/pacientes/:id` | Parcial | ACAD-CONT-006 GL002-OPS-003 | TRAIN-OPS | 2 | aval.ops | ex.ops.04 | — | 0 |
| `operacao.pendencias` | Pendências operacionais | Administração | `/pendencias` | Validada | — | TRAIN-ONB TRAIN-OPS | 3 | aval.onb aval.ops | — | VIDEO-OPS-006 | 1 |
| `operacao.alertas` | Central de Alertas | Gerencial | `/alertas` | Com ressalva | GL002-ALT-001 GL002-ALT-002 GL002-ALT-003 GL002-ALT-004 | TRAIN-OPS | 1 | aval.ops | ex.ops.05 | VIDEO-OPS-006 | 1 |
| `assistencial.pad` | Plano Assistencial (PAD) | Assistência | `/plano-assistencial` | Validada | — | TRAIN-ASS | 3 | aval.ass | ex.ass.01 | VIDEO-ASS-001 | 2 |
| `assistencial.reabilitacao` | Reabilitação (prescrições e agenda) | Assistência | `/eventos-assistenciais` | Parcial | — | TRAIN-ASS | 3 | aval.ass | ex.ass.02 | — | 2 |
| `financeiro.configuracao` | Configuração financeira | Financeiro | `/financeiro-config` | Com ressalva | GL002-FIN-002 | TRAIN-COM TRAIN-FIN | 6 | aval.com aval.fin | ex.com.04 ex.fin.01 ex.fin.02 | VIDEO-COM-006 VIDEO-FIN-001 VIDEO-FIN-002 | 3 |
| `financeiro.competencias` | Competências: apurar, fechar, gerar | Financeiro | `/competencias` | Com ressalva | GL002-FIN-001 GL002-FIN-003 | TRAIN-ONB TRAIN-FIN | 14 | aval.onb aval.fin | ex.fin.01 ex.fin.02 | VIDEO-ONB-003 VIDEO-FIN-002 VIDEO-FIN-003 VIDEO-FIN-004 | 7 |
| `financeiro.conferencia` | Conferência da Competência | Financeiro | `/conferencia-competencia` | Validada | — | TRAIN-FIN | 1 | aval.fin | ex.fin.02 | VIDEO-FIN-003 | 1 |
| `financeiro.recebimentos` | Recebimentos | Financeiro | `/recebimentos` | Validada | — | TRAIN-FIN | 3 | aval.fin | ex.fin.02 ex.fin.03 | VIDEO-FIN-004 VIDEO-FIN-005 | 2 |
| `financeiro.pagamentos` | Pagamentos | Financeiro | `/pagamentos` | Validada | — | TRAIN-FIN | 3 | aval.fin | ex.fin.02 ex.fin.03 ex.fin.04 | VIDEO-FIN-004 VIDEO-FIN-005 | 3 |
| `financeiro.adiantamentos` | Adiantamentos | Financeiro | `/adiantamentos` | Validada | — | TRAIN-FIN | 2 | aval.fin | ex.fin.03 ex.fin.04 | VIDEO-FIN-005 | 2 |
| `financeiro.despesas` | Despesas | Financeiro | `/despesas` | Com ressalva | ACAD-CONT-008 | TRAIN-FIN | 1 | aval.fin | ex.fin.04 | VIDEO-FIN-006 | 1 |
| `financeiro.fluxo_caixa` | Fluxo de Caixa | Financeiro | `/fluxo-caixa` | Validada | — | TRAIN-FIN | 2 | aval.fin | ex.fin.04 | VIDEO-FIN-006 | 2 |
| `documentos.gerar` | Gerar documento (wizard) | Documentos | `/documentos-central /documentos-central?gerar=1` | Com ressalva | GL002-UX-003 | TRAIN-ONB TRAIN-COM TRAIN-ASS TRAIN-RH TRAIN-DOC | 7 | aval.onb aval.com aval.ass aval.rh aval.doc | ex.com.04 ex.ass.02 ex.doc.01 | VIDEO-DOC-001 | 5 |
| `documentos.gerados` | Documentos gerados | Documentos | `/documentos-central/todos` | Validada | — | TRAIN-DOC | 2 | aval.doc | ex.doc.01 | VIDEO-DOC-002 | 2 |
| `documentos.anexos` | Anexos por entidade | Documentos | `/documentos-central/anexos` | Validada | — | TRAIN-ONB TRAIN-RH TRAIN-DOC | 7 | aval.onb aval.rh aval.doc | ex.rh.02 | VIDEO-DOC-002 | 2 |
| `documentos.modelos` | Modelos (Document Studio) | Documentos | `/document-studio /biblioteca-componentes` | Com ressalva | DOC-001 DOC-002 DOC-004 | TRAIN-DOC | 4 | aval.doc | ex.doc.02 | VIDEO-DOC-003 | 3 |
| `gestao.dashboard` | Dashboard (3 visões) | Gerencial | `/dashboard` | Validada | — | TRAIN-ONB TRAIN-GES TRAIN-FIN | 6 | aval.onb aval.ges aval.fin | ex.ges.01 | VIDEO-ONB-003 VIDEO-GES-001 VIDEO-FIN-006 | 3 |
| `gestao.relatorios` | Relatórios | Gerencial | `/relatorios` | Validada | — | TRAIN-GES | 1 | aval.ges | ex.ges.02 | VIDEO-GES-002 | 2 |
| `gestao.historico` | Histórico | Gerencial | `/historico` | Com ressalva | GL002-UX-002 | TRAIN-GES TRAIN-FIN | 2 | aval.ges aval.fin | — | VIDEO-GES-002 VIDEO-FIN-006 | 1 |
| `admin.usuarios` | Usuários e perfis | Administração | `/configuracoes` | Validada | — | TRAIN-ONB TRAIN-ADM | 6 | aval.onb aval.adm | ex.adm.01 | VIDEO-ADM-001 VIDEO-ADM-002 | 2 |
| `admin.configuracoes` | Configurações do sistema | Administração | `/configuracoes` | Com ressalva | OPS-005 | TRAIN-ADM | 5 | aval.adm | ex.adm.02 | VIDEO-ADM-002 | 3 |
| `admin.backup_auditoria` | Backup, auditoria e governança | Administração | `/configuracoes` | Com ressalva | ACAD-CONT-009 | TRAIN-ONB TRAIN-ADM | 4 | aval.onb aval.adm | ex.adm.03 | VIDEO-ADM-003 | 2 |
| `admin.saude_sistema` | Saúde do Sistema | Administração | `/saude-sistema` | Com ressalva | GL002-SAU-001 GL002-SAU-003 GL002-SAU-004 | TRAIN-ADM | 2 | aval.adm | — | VIDEO-ADM-003 | 1 |

## Ressalvas ativas do produto e onde o treinamento as ensina

Cada achado aberto da certificação GL-002 (e os TRAINING_BUG-* levantados na
produção do treinamento) é ensinado com o contorno oficial, marcado como bloco
`alerta` na aula. Quando o defeito for corrigido, esta tabela diz exatamente
qual conteúdo revisar — e a fila de revisão da área administrativa é alimentada
pelo mesmo vínculo (Feature ID → conteúdo).

| Achado | Funcionalidade afetada | Conteúdo a revisar quando corrigido |
|---|---|---|
| `A-02` | Estudo Comercial e Cenários | `aula.com.cenario_escolhido`, `aula.com.cenarios`, `aula.com.criar_ec`, `aula.com.gerar_proposta` |
| `ACAD-CONT-001` | Substituição de profissional (na Escala) | `aula.ops.escala_visoes`, `aula.ops.nao_fazer_consolidado`, `aula.ops.rotina_cobertura`, `aula.ops.solicitar_cobertura` |
| `ACAD-CONT-002` | Workspace do Paciente | `aula.ass.evento_vs_ocorrencia`, `aula.ass.pad_versao`, `aula.doc.dossie_lgpd`, `aula.ops.eventos_vida_paciente`, `aula.ops.ocorrencias_timeline`, `aula.ops.workspace_abas` … |
| `ACAD-CONT-006` | Inativar paciente (Workspace → Mais ações) | `aula.ops.cancelar_encerrar`, `aula.ops.eventos_vida_paciente` |
| `ACAD-CONT-007` | Escala: visões e geração | `aula.fin.iniciar_apuracao`, `aula.onb.esteira`, `aula.onb.plantao`, `aula.ops.agenda_profissional`, `aula.ops.atendimento_manual`, `aula.ops.cancelar_encerrar` … |
| `ACAD-CONT-008` | Despesas | `aula.fin.despesas` |
| `ACAD-CONT-009` | Backup, auditoria e governança | `aula.adm.auditoria`, `aula.adm.backup`, `aula.adm.nao_fazer_consolidado`, `aula.onb.rastreabilidade` |
| `CRM-002` | Contratos | `aula.ass.pad_aditivo`, `aula.com.aceite_conversao`, `aula.com.aditivos`, `aula.com.ativar`, `aula.com.ciclo_contrato`, `aula.fin.excecoes` … |
| `CRM-003` | Leads e funil comercial | `aula.com.criar_ec`, `aula.com.criar_lead`, `aula.com.followups`, `aula.com.funil_visao`, `aula.com.visita_tecnica` |
| `CRM-004` | Contratos | `aula.ass.pad_aditivo`, `aula.com.aceite_conversao`, `aula.com.aditivos`, `aula.com.ativar`, `aula.com.ciclo_contrato`, `aula.fin.excecoes` … |
| `CRM-006` | Pacientes | `aula.onb.lgpd`, `aula.onb.pessoas`, `aula.ops.cadastro_paciente`, `aula.ops.dados_criticos_paciente`, `aula.ops.entrada_paciente` |
| `DOC-001` | Modelos (Document Studio) | `aula.doc.biblioteca`, `aula.doc.capacidades`, `aula.doc.central`, `aula.doc.manter_modelos` |
| `DOC-002` | Modelos (Document Studio) | `aula.doc.biblioteca`, `aula.doc.capacidades`, `aula.doc.central`, `aula.doc.manter_modelos` |
| `DOC-004` | Modelos (Document Studio) | `aula.doc.biblioteca`, `aula.doc.capacidades`, `aula.doc.central`, `aula.doc.manter_modelos` |
| `GL002-ALT-001` | Central de Alertas | `aula.ops.alertas` |
| `GL002-ALT-002` | Central de Alertas | `aula.ops.alertas` |
| `GL002-ALT-003` | Central de Alertas | `aula.ops.alertas` |
| `GL002-ALT-004` | Central de Alertas | `aula.ops.alertas` |
| `GL002-FIN-001` | Competências: apurar, fechar, gerar | `aula.fin.competencia_conceito`, `aula.fin.conferencia`, `aula.fin.config_pagamento_vigencia`, `aula.fin.criar_competencia`, `aula.fin.excecoes`, `aula.fin.fechar` … |
| `GL002-FIN-002` | Configuração financeira | `aula.com.conferencia_pos_ativacao`, `aula.fin.checklist_config`, `aula.fin.config_pagamento_vigencia`, `aula.fin.config_visao`, `aula.fin.criar_competencia`, `aula.fin.nao_fazer_consolidado` |
| `GL002-FIN-003` | Competências: apurar, fechar, gerar | `aula.fin.competencia_conceito`, `aula.fin.conferencia`, `aula.fin.config_pagamento_vigencia`, `aula.fin.criar_competencia`, `aula.fin.excecoes`, `aula.fin.fechar` … |
| `GL002-OPS-002` | Escala: visões e geração | `aula.fin.iniciar_apuracao`, `aula.onb.esteira`, `aula.onb.plantao`, `aula.ops.agenda_profissional`, `aula.ops.atendimento_manual`, `aula.ops.cancelar_encerrar` … |
| `GL002-OPS-003` | Escala: visões e geração, Inativar paciente (Workspace → Mais ações) | `aula.fin.iniciar_apuracao`, `aula.onb.esteira`, `aula.onb.plantao`, `aula.ops.agenda_profissional`, `aula.ops.atendimento_manual`, `aula.ops.cancelar_encerrar` … |
| `GL002-SAU-001` | Saúde do Sistema | `aula.adm.nao_fazer_consolidado`, `aula.adm.saude_sistema` |
| `GL002-SAU-003` | Saúde do Sistema | `aula.adm.nao_fazer_consolidado`, `aula.adm.saude_sistema` |
| `GL002-SAU-004` | Saúde do Sistema | `aula.adm.nao_fazer_consolidado`, `aula.adm.saude_sistema` |
| `GL002-SEC-002` | Login e sessão | `aula.onb.login` |
| `GL002-SH-001` | Smart Header | `aula.ges.confiabilidade`, `aula.onb.navegacao` |
| `GL002-SH-002` | Smart Header | `aula.ges.confiabilidade`, `aula.onb.navegacao` |
| `GL002-UX-002` | Histórico | `aula.fin.visoes_complementares`, `aula.ges.historico` |
| `GL002-UX-003` | Gerar documento (wizard) | `aula.ass.evento_vs_ocorrencia`, `aula.com.ciclo_contrato`, `aula.doc.central`, `aula.doc.processos`, `aula.doc.wizard`, `aula.onb.ciclo_documentos` … |
| `OPS-005` | Escala: visões e geração, Configurações do sistema | `aula.adm.aba_sistema`, `aula.adm.configuracoes_visao_geral`, `aula.adm.motor_escalas`, `aula.adm.nao_fazer_consolidado`, `aula.adm.perfis_modulos`, `aula.fin.iniciar_apuracao` … |
| `OPS-006` | Escala: visões e geração | `aula.fin.iniciar_apuracao`, `aula.onb.esteira`, `aula.onb.plantao`, `aula.ops.agenda_profissional`, `aula.ops.atendimento_manual`, `aula.ops.cancelar_encerrar` … |
