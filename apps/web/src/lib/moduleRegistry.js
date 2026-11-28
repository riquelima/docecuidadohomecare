/**
 * moduleRegistry.js — Catálogo ÚNICO de módulos administrativos do Salutis
 * Care OS: fonte de verdade compartilhada por "Zerar Sistema" (Reset) e
 * "Fazer Backup / Restaurar Backup" (Backup), e reservada para rotinas
 * futuras que também dependam de "qual coleção pertence a qual módulo"
 * (ex.: exportação seletiva, auditoria, migração de ambiente).
 *
 * HISTÓRICO (por que este arquivo existe):
 *
 * 2026-07-21 (fase 1 — `resetRegistry.js`): a lista de módulos elegíveis
 * para "Zerar Sistema" existia DUPLICADA — uma cópia em
 * `ConfiguracoesPage.jsx`, outra (mais antiga, sem `SAFE_DELETE_ORDER`/
 * `AUTO_BLOCKERS`) em `UsuariosPage.jsx`. Quando o módulo de Competências
 * foi criado, nenhuma das duas cópias foi atualizada — `competencias`/
 * `competencia_snapshots` nunca entravam no reset. Corrigido unificando as
 * duas em `resetRegistry.js` + `resetService.js`.
 *
 * 2026-07-21 (fase 2 — este arquivo): auditoria da mesma classe de bug
 * revelou uma TERCEIRA lista independente e ainda mais desatualizada:
 * `COLLECTIONS_BACKUP`, em `ConfiguracoesPage.jsx`, usada por "Fazer
 * Backup"/"Restaurar Backup" — apenas 11 coleções legadas, sem
 * Competências, Snapshots, Contratos, Leads, Propostas, Templates,
 * Documentos e outros módulos recentes. `resetRegistry.js` foi generalizado
 * PARA `moduleRegistry.js`: cada módulo agora declara em quais rotinas
 * participa (`reset`, `backup`, `export`), e cada rotina filtra este único
 * catálogo pela sua própria flag — nenhuma tela ou serviço mantém lista
 * própria de coleções nunca mais.
 *
 * 2026-08-02 (fase 3 — auditoria completa, mesma classe de bug pela
 * TERCEIRA vez): usuário reportou que "Zerar Sistema" não limpava a Central
 * de Pendências Operacionais. Causa raiz: `pendencias_operacionais` nunca
 * tinha sido registrada aqui. Em vez de corrigir só essa coleção, foi feita
 * uma auditoria completa de TODAS as constantes de coleção referenciadas no
 * código-fonte (`pb.collection('...')` literal + toda variável no padrão
 * `const COL* = '...'`), comparando contra este catálogo. Resultado: mais
 * 22 coleções transacionais também estavam faltando (23 no total, contando
 * `pendencias_operacionais`) — a maioria de módulos criados depois da
 * última auditoria (Comercial estendido, Document Studio/SDP, Reabilitação,
 * Financeiro). Todas as 23 foram adicionadas abaixo, na posição alfabética
 * correta, com `SAFE_DELETE_ORDER`/`AUTO_BLOCKERS` atualizados quando havia
 * relação obrigatória identificada. Coleções estruturais/de configuração
 * encontradas na mesma varredura (catálogos, tipos, motor de estado,
 * preferências, auditoria, autenticação) foram deliberadamente EXCLUÍDAS —
 * ver bloco de comentário "EXCLUSÕES DELIBERADAS" abaixo do array, para que
 * uma futura auditoria não as sinalize de novo sem contexto.
 *
 * Também descoberto na mesma auditoria: `BackupPage.jsx` (rota `/backup`,
 * ver `App.jsx`) mantinha uma QUARTA lista de coleções própria (`GRUPOS` +
 * `RESTORE_ORDER`), nunca ligada a este arquivo — mesma classe de bug, uma
 * quarta vez. Corrigido: `BackupPage.jsx` passou a derivar `GRUPOS` deste
 * catálogo (via o novo campo opcional `grupo`, abaixo) e `RESTORE_ORDER` de
 * `SAFE_RESTORE_ORDER`, em vez de manter uma cópia própria.
 *
 * 2026-08-02 (fase 4 — Wave Backup UX + Reset UX + Governança, EXCLUSIVAMENTE
 * visual/organizacional, nenhuma regra de negócio alterada): a apresentação
 * de "o que está incluído no backup" (`BackupPage.jsx`) tinha virado uma
 * nuvem plana de chips — perdeu organização à medida que o catálogo cresceu
 * (23 coleções novas na fase 3 acima). Duas mudanças aditivas, ambas só de
 * apresentação:
 *   1. `GRUPOS_ORDEM` e a função `agruparPorModulo()` (abaixo) foram
 *      extraídas de dentro de `BackupPage.jsx` para cá — o MESMO algoritmo
 *      de agrupamento, só compartilhado, para que a tela de "Zerar Sistema"
 *      (`ConfiguracoesPage.jsx`) pudesse reaproveitá-lo byte a byte em vez de
 *      reimplementar (ETAPA 4 da Wave: "Agrupar exatamente igual ao Backup").
 *      Nenhuma tela deve reimplementar este agrupamento — mesma regra de
 *      "uma lista, um lugar" que motivou este arquivo inteiro.
 *   2. Campo opcional novo `patrimonio` (boolean) — marca as coleções que
 *      compõem o "patrimônio documental" do sistema (Modelos de Documentos,
 *      Modelos de Documentos (legado), Documentos Lógicos, Documentos
 *      Gerados, Documentos Vivos de Contratos, e as respectivas Versões/
 *      Histórico). Não afeta Reset nem Backup em nada — é só um destaque
 *      visual adicional dentro da tela de Backup, comunicando que aquela
 *      coleção é acervo documental, sem impedir backup/restore/reset dela.
 *      Ver `PATRIMONIO_DOCUMENTAL` abaixo.
 *
 *      SDP-CLEANUP-001 (2026-08-02) — ETAPA 5/7: os rótulos/descrições das
 *      quatro entradas de modelos/versões (`templates`, `sdp_templates`,
 *      `template_versoes`, `sdp_template_versoes`) foram atualizados para
 *      eliminar a nomenclatura duplicada "Templates SDP"/"Templates de
 *      Documentos"/"Versões de Templates" que o usuário via na tela de
 *      Backup/Restauração/Formatar Sistema — vocabulário externo agora
 *      restrito a Modelos/Versões/(legado). `key` (nome da coleção) e todo o
 *      restante do comportamento (reset/backup/export/grupo/patrimonio)
 *      permanecem exatamente os mesmos; nenhuma coleção foi removida ou
 *      renomeada fisicamente.
 *
 * Um módulo novo só precisa ser registrado AQUI, uma única vez. Nenhum
 * outro arquivo deve declarar sua própria lista de coleções — `resetService.js`
 * e `backupService.js` consomem exclusivamente este registro, e
 * `ConfiguracoesPage.jsx`/`UsuariosPage.jsx`/`BackupPage.jsx` consomem
 * exclusivamente esses dois serviços (ou este catálogo, no caso do `grupo`
 * de exibição do `BackupPage.jsx`).
 *
 * Este arquivo é dado + regra pura (sem PocketBase, sem IO, sem React) —
 * mesmo padrão de `lib/tableDefaults.js`. A execução real (chamadas
 * `pb.collection(...)`) fica nos serviços.
 *
 * GRANULARIDADE: cada entrada corresponde a UMA coleção física do
 * PocketBase (não a um agrupamento lógico de várias coleções) — mesma
 * granularidade que a UI de checkboxes de "Zerar Sistema" já usa e que o
 * usuário já homologou. Um módulo lógico com mais de uma coleção (ex.:
 * Competências) aparece como duas entradas irmãs (`competencias` +
 * `competencia_snapshots`), cada uma com suas próprias flags.
 */

// Itens em ORDEM ALFABÉTICA (por label, pt-BR) — facilita localizar um item
// num modal com muitos módulos. Ao adicionar um novo módulo:
//   1. Inserir aqui na posição alfabética correta.
//   2. Marcar `reset`/`backup`/`export` conforme as rotinas em que deve
//      participar (hoje, todo módulo participa das três — ver nota abaixo).
//   3. Se a nova coleção tiver uma relação `required: true,
//      cascadeDelete: false` apontando para outra coleção do registro,
//      adicionar também em `SAFE_DELETE_ORDER` (filho antes do pai) e em
//      `AUTO_BLOCKERS` (ver exemplo `competencias` abaixo). `SAFE_RESTORE_ORDER`
//      é derivada automaticamente — não precisa ser mantida à mão.
//   4. `grupo` (opcional) — rótulo de agrupamento visual usado pela tela de
//      Backup (`/backup`, `BackupPage.jsx`) para organizar o catálogo em
//      seções (Cadastros, Operacional, Financeiro, Contratos e Propostas,
//      Documentos, Comercial, Motores e Catálogos). Não afeta Reset —
//      `Configurações > Zerar Sistema` sempre lista tudo junto, ordem
//      alfabética. Uma entrada sem `grupo` cai automaticamente em "Outros"
//      no Backup. LIMITE: o `Tag` do Design System só tem 8 degraus de cor
//      categórica (DS-006) — mantenha o total de valores distintos de
//      `grupo` em 8 ou menos; acima disso as cores começam a se repetir
//      entre grupos (aviso automático no console em dev, ver
//      `mapaDeCategorias`). Por isso "Reabilitação" foi absorvido por
//      "Operacional", e "Motor de Escalas"/"Estado Operacional"/"Regras de
//      Negócio" foram unificados em "Motores e Catálogos" nesta auditoria —
//      são todos catálogos de configuração dos mesmos motores, cabem juntos
//      sem perder clareza.
//   5. `patrimonio` (opcional, boolean) — marca uma coleção como parte do
//      "patrimônio documental" do sistema (Templates, Documentos Lógicos/
//      Gerados, Documentos Vivos de Contratos, Versões/Histórico). Usado
//      exclusivamente por `BackupPage.jsx` para destacar visualmente essas
//      coleções numa seção própria — não afeta Reset, Backup ou Restore
//      (elas continuam participando normalmente das três rotinas via
//      `reset`/`backup`/`export`). Omitir o campo equivale a `false`.
//
// Flags: `reset` = participa de "Zerar Sistema"; `backup` = participa de
// "Fazer Backup"/"Restaurar Backup"; `export` = reservada para uma futura
// exportação seletiva (ainda não consumida por nenhum código — mantida
// para não repetir, quando essa rotina existir, o mesmo erro de criar mais
// uma lista solta). A maioria dos módulos participa das três — não há
// nenhum motivo de negócio para uma coleção ser resetável mas não
// "backupável" (ou vice-versa); a EXCEÇÃO real e deliberada, encontrada na
// auditoria 2026-08-02, é `users` (ver entrada abaixo): entra no Backup
// (para não perder contas ao restaurar um ambiente), mas `reset: false` —
// apagar contas de autenticação num "Zerar Sistema" trancaria todo mundo
// para fora do sistema, então essa coleção NUNCA pode ficar resetável, e
// isso agora é impedido pelo próprio dado do catálogo, não por um `if (col
// === 'users')` solto numa tela.
export const MODULE_REGISTRY = [
  { key: 'adiantamentos',              label: 'Adiantamentos',                              desc: 'Todos os adiantamentos pagos aos profissionais.',                                          reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'contrato_aditivos',          label: 'Aditivos Contratuais',                        desc: 'Todos os aditivos (alterações formais) registrados sobre os contratos.',                    reset: true, backup: true, export: true, grupo: 'Contratos e Propostas' },
  // Reabilitação (2026-08-02) — agenda_eventos_assistenciais.evento_id →
  // eventos_assistenciais é cascadeDelete:true (confirmado em comentário do
  // próprio serviço), mas mantido em SAFE_DELETE_ORDER antes do pai por
  // precaução, mesmo padrão de template_versoes/doc_historico.
  { key: 'agenda_eventos_assistenciais', label: 'Agenda de Eventos Assistenciais',           desc: 'Sessões agendadas de cada evento assistencial (reabilitação).',                             reset: true, backup: true, export: true, grupo: 'Operacional' },
  { key: 'alertas',                    label: 'Alertas',                                     desc: 'Todos os alertas gerados pelo sistema.',                                                    reset: true, backup: true, export: true, grupo: 'Operacional' },
  { key: 'documentos_arquivos',        label: 'Arquivos / Anexos (DMS)',                     desc: 'Arquivos anexados a pacientes, contratos e documentos.',                                    reset: true, backup: true, export: true, grupo: 'Documentos' },
  { key: 'atendimentos',               label: 'Atendimentos / Escala',                       desc: 'Todos os plantões gerados ou lançados manualmente.',                                        reset: true, backup: true, export: true, grupo: 'Operacional' },
  { key: 'atividades_comerciais',      label: 'Atividades Comerciais',                       desc: 'Registro de atividades do funil comercial (CRM) de cada lead.',                             reset: true, backup: true, export: true, grupo: 'Comercial' },
  { key: 'pacientes',                  label: 'Cadastro de Pacientes',                       desc: 'Remove todos os pacientes cadastrados.',                                                    reset: true, backup: true, export: true, grupo: 'Cadastros' },
  { key: 'cuidadoras',                 label: 'Cadastro de Profissionais',                   desc: 'Remove todos os profissionais cadastrados.',                                                reset: true, backup: true, export: true, grupo: 'Cadastros' },
  { key: 'centros_custo',              label: 'Centros de Custo',                            desc: 'Centros de custo cadastrados no módulo financeiro.',                                        reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'clientes',                   label: 'Clientes / Responsáveis',                     desc: 'Registros de clientes e responsáveis financeiros vinculados a pacientes e contratos.',      reset: true, backup: true, export: true, grupo: 'Cadastros' },
  // Competências (2026-07-21 — bug original: nem "Zerar Sistema" nem
  // "Backup" incluíam este módulo). Ver SAFE_DELETE_ORDER/AUTO_BLOCKERS:
  // `competencia_snapshots.competencia_id` é required:true/cascadeDelete:false
  // — precisa ser apagado ANTES de `competencias` (e, na restauração,
  // criado DEPOIS — ver SAFE_RESTORE_ORDER).
  { key: 'competencias',               label: 'Competências',                                desc: 'Todas as Competências (Faturamento/Pagamento) e seu histórico de estados.',                 reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'config_faturamento',         label: 'Configuração de Faturamento',                 desc: 'Configuração de faturamento vinculada a cada contrato.',                                    reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'config_pagamento',           label: 'Configuração de Pagamento',                   desc: 'Configuração de pagamento vinculada a cada profissional.',                                  reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'contratos',                  label: 'Contratos',                                   desc: 'Todos os contratos firmados com pacientes.',                                                reset: true, backup: true, export: true, grupo: 'Contratos e Propostas' },
  { key: 'despesas',                   label: 'Despesas Operacionais',                       desc: 'Todas as despesas fixas e variáveis lançadas.',                                              reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'documentos_cuidadoras',      label: 'Documentos de Profissionais',                 desc: 'ASO, contratos e documentos com vencimento.',                                                reset: true, backup: true, export: true, grupo: 'Documentos' },
  { key: 'documentos_gerados',         label: 'Documentos Gerados',                          desc: 'Documentos gerados a partir de templates (contratos, propostas etc.).',                     reset: true, backup: true, export: true, grupo: 'Documentos', patrimonio: true },
  { key: 'documentos_logicos',         label: 'Documentos Lógicos',                          desc: 'Identidade lógica de cada documento gerado (ponteiro de versão e tags).',                   reset: true, backup: true, export: true, grupo: 'Documentos', patrimonio: true },
  { key: 'contratos_documento',        label: 'Documentos Vivos de Contratos',               desc: 'Documentos contratuais gerados e mantidos vivos ao longo da negociação.',                   reset: true, backup: true, export: true, grupo: 'Contratos e Propostas', patrimonio: true },
  { key: 'escalas_padrao',             label: 'Escalas Padrão',                              desc: 'Configurações de escala padrão de cada paciente.',                                          reset: true, backup: true, export: true, grupo: 'Operacional' },
  // Motor de Estado Operacional (2026-08-02): catálogo de estados do OSE,
  // com fallback estático em código se a coleção estiver vazia (ver
  // lib/operationalStateEngine/resolver.js) — apagar num "Zerar Sistema"
  // quebraria a resolução de estado em todo o sistema, por isso `reset:
  // false` (mesma exceção documentada para `users`, mas por outro motivo:
  // não é dado sensível, é configuração estrutural). `backup: true` porque
  // `BackupPage.jsx` já incluía este grupo ("Estado Operacional") antes
  // desta consolidação — preservado, não é funcionalidade nova.
  { key: 'estados_atendimento',        label: 'Estados de Atendimento (OSE)',                desc: 'Catálogo de estados do Motor de Estado Operacional para Atendimentos.',                     reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'estados_contrato',           label: 'Estados de Contrato (OSE)',                   desc: 'Catálogo de estados do Motor de Estado Operacional para Contratos.',                        reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'estados_escala',             label: 'Estados de Escala (OSE)',                     desc: 'Catálogo de estados do Motor de Estado Operacional para Escalas.',                          reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'estados_plano_assistencial', label: 'Estados de Plano (OSE)',                      desc: 'Catálogo de estados do Motor de Estado Operacional para Planos Assistenciais.',              reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'estados_paciente',           label: 'Estados do Paciente (OSE)',                   desc: 'Catálogo de estados do Motor de Estado Operacional para Pacientes.',                         reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'estudos_comerciais',         label: 'Estudos Comerciais',                          desc: 'Estudos de precificação comercial gerados a partir de leads.',                              reset: true, backup: true, export: true, grupo: 'Comercial' },
  { key: 'eventos_assistenciais',      label: 'Eventos Assistenciais',                       desc: 'Prescrições/eventos do módulo de reabilitação assistencial.',                               reset: true, backup: true, export: true, grupo: 'Operacional' },
  { key: 'documento_favoritos',        label: 'Favoritos de Documentos',                     desc: 'Marcações de documentos favoritos de cada usuário.',                                        reset: true, backup: true, export: true, grupo: 'Documentos' },
  // lead_followups.lead_id → leads é cascadeDelete:true/required (confirmado
  // em comentário de leadService.js) — a coleção já estava ANALISADA no
  // comentário de SAFE_DELETE_ORDER abaixo desde o Módulo Comercial
  // original (2026-07-13), mas nunca tinha virado uma entrada real aqui.
  { key: 'lead_followups',             label: 'Follow-ups de Leads',                         desc: 'Registros de follow-up (contatos de acompanhamento) feitos com os leads.',                  reset: true, backup: true, export: true, grupo: 'Comercial' },
  { key: 'doc_historico',              label: 'Histórico de Documentos Gerados',             desc: 'Versões anteriores de documentos gerados.',                                                 reset: true, backup: true, export: true, grupo: 'Documentos', patrimonio: true },
  { key: 'historico_pagamentos',       label: 'Histórico de Pagamentos',                     desc: 'Registros individuais de pagamentos efetuados.',                                            reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'plano_itens',                label: 'Itens de PAD',                                desc: 'Itens vinculados a cada Plano de Assistência Domiciliar.',                                  reset: true, backup: true, export: true, grupo: 'Operacional' },
  { key: 'proposta_itens',             label: 'Itens de Proposta',                           desc: 'Itens vinculados a cada proposta comercial.',                                                reset: true, backup: true, export: true, grupo: 'Contratos e Propostas' },
  // Módulo Comercial (2026-07-13) — funil Lead → Proposta.
  { key: 'leads',                      label: 'Leads',                                       desc: 'Todos os leads do funil comercial.',                                                        reset: true, backup: true, export: true, grupo: 'Comercial' },
  { key: 'timeline_events',            label: 'Linha do Tempo Comercial',                    desc: 'Eventos de linha do tempo do funil comercial (leads, estudos, propostas).',                 reset: true, backup: true, export: true, grupo: 'Comercial' },
  { key: 'planos_assistenciais',       label: 'PADs',                                        desc: 'Planos de Assistência Domiciliar cadastrados.',                                             reset: true, backup: true, export: true, grupo: 'Operacional' },
  { key: 'pagamentos_cuidadoras',      label: 'Pagamentos de Profissionais',                 desc: 'Consolidações mensais e histórico de pagamentos.',                                          reset: true, backup: true, export: true, grupo: 'Financeiro' },
  { key: 'pendencias_operacionais',    label: 'Pendências Operacionais',                     desc: 'Pendências geradas pela auditoria de Saúde do Sistema ou inseridas manualmente.',           reset: true, backup: true, export: true, grupo: 'Operacional' },
  { key: 'propostas',                  label: 'Propostas',                                   desc: 'Todas as propostas comerciais.',                                                            reset: true, backup: true, export: true, grupo: 'Contratos e Propostas' },
  { key: 'reajustes_contratos',        label: 'Reajustes de Contratos',                      desc: 'Histórico de reajustes aplicados aos contratos.',                                           reset: true, backup: true, export: true, grupo: 'Contratos e Propostas' },
  { key: 'recebimentos_clientes',      label: 'Recebimentos de Clientes',                    desc: 'Consolidações mensais e recebimentos dos pacientes.',                                       reset: true, backup: true, export: true, grupo: 'Financeiro' },
  // Motor de Escalas / Motor de Regras de Negócio (2026-08-02): mesmo
  // raciocínio de reset:false do bloco "Estado Operacional" acima —
  // catálogo de configuração do motor (ver lib/escalaEngine/resolver.js e
  // lib/businessRulesEngine/resolver.js), não dado transacional. `backup:
  // true` preserva o comportamento que `BackupPage.jsx` já tinha para os
  // grupos "Motor de Escalas" e "Regras de Negócio".
  { key: 'regras_escala',              label: 'Regras de Escala (Motor)',                    desc: 'Catálogo de regras do Motor de Escalas.',                                                   reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'regras_negocio',             label: 'Regras de Negócio (BRE)',                     desc: 'Catálogo de regras do Motor de Regras de Negócio.',                                         reset: false, backup: false, export: false, grupo: 'Motores e Catálogos' },
  { key: 'estudos_comerciais_simulacoes', label: 'Simulações de Estudos Comerciais',         desc: 'Cenários de simulação vinculados a cada Estudo Comercial.',                                 reset: true, backup: true, export: true, grupo: 'Comercial' },
  { key: 'competencia_snapshots',      label: 'Snapshots de Competências',                   desc: 'Versões congeladas geradas durante a apuração de cada Competência.',                        reset: true, backup: true, export: true, grupo: 'Financeiro' },
  // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5/7: rótulo renomeado de "Templates
  // de Documentos" para "Modelos de Documentos (legado)". Nenhuma mudança de
  // `key`/coleção física — só o texto exposto nas telas de Backup/"Zerar
  // Sistema", para não parecer um conceito paralelo ao `sdp_templates`
  // abaixo (mesma família: modelo atual vs. legado). Posição no array
  // mantida (fora da ordem alfabética estrita por enquanto — reordenação
  // física é puramente cosmética e fica para uma Wave futura só de
  // arrumação, para não mexer no array inteiro sob o mesmo diff).
  { key: 'templates',                  label: 'Modelos de Documentos (legado)',              desc: 'Modelos de documentos cadastrados (registro legado, antecessor do Document Studio).',       reset: true, backup: true, export: true, grupo: 'Documentos', patrimonio: true },
  // sdp_templates/sdp_template_versoes (2026-08-02): registro ATUAL de
  // templates do Document Studio (ver contratoDocumentoService.js — "SDP
  // CUTOVER FINAL 2026-07-22"), que substituiu `templates`/`template_versoes`
  // como fonte de verdade para documentos vivos novos. `templates`/
  // `template_versoes` continuam registrados acima (dados legados ainda
  // podem existir) — as duas famílias coexistem hoje, por isso as duas
  // permanecem resetáveis/exportáveis.
  // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5/7: rótulo renomeado de "Templates
  // SDP (Document Studio)" para "Modelos de Documentos" — o SDP passou a ser
  // o único motor documental oficial, então deixa de precisar de um sufixo
  // próprio para se diferenciar; quem precisa do sufixo agora é o legado,
  // acima. `key`/coleção física inalterados.
  { key: 'sdp_templates',              label: 'Modelos de Documentos',                       desc: 'Modelos de documentos cadastrados (registro atual, Document Studio/SDP).',                 reset: true, backup: true, export: true, grupo: 'Documentos', patrimonio: true },
  // Motor de Escalas — catálogos de tipo/turno (2026-08-02): mesmo
  // raciocínio de reset:false/backup:true do bloco acima.
  { key: 'tipos_atendimento',          label: 'Tipos de Atendimento (Motor)',                desc: 'Catálogo de tipos de atendimento do Motor de Escalas.',                                     reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'tipos_escala',               label: 'Tipos de Escala (Motor)',                     desc: 'Catálogo de tipos de escala do Motor de Escalas.',                                          reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  { key: 'turnos',                     label: 'Turnos (Motor)',                              desc: 'Catálogo de turnos do Motor de Escalas.',                                                   reset: false, backup: true, export: false, grupo: 'Motores e Catálogos' },
  // users (2026-08-02): EXCEÇÃO deliberada do catálogo — ver nota no topo
  // deste arquivo. `reset: false` de propósito: apagar contas de
  // autenticação num "Zerar Sistema" trancaria todo mundo (inclusive quem
  // está executando o reset) para fora do sistema — nunca deve virar
  // `true`. `backup: true` porque o Backup PRECISA incluir usuários para um
  // ambiente restaurado continuar tendo quem fazer login; `BackupPage.jsx`
  // já removia campos sensíveis (senha/hash/tokenKey) do JSON exportado e
  // ao restaurar — esse comportamento foi preservado, só passou a ler a
  // lista de coleções daqui em vez de manter a própria.
  { key: 'users',                      label: 'Usuários do Sistema',                         desc: 'Contas de usuário do sistema (sem senha/hash — nunca incluídos no arquivo).',              reset: false, backup: true, export: false, grupo: 'Cadastros' },
  { key: 'contratos_documento_versoes', label: 'Versões de Documentos Vivos de Contratos',   desc: 'Histórico de versões de cada documento vivo de contrato.',                                  reset: true, backup: true, export: true, grupo: 'Contratos e Propostas', patrimonio: true },
  // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5/7: rótulos das duas linhas abaixo
  // renomeados de "Versões de Templates"/"Versões de Templates SDP" para
  // "Versões de Modelos (legado)"/"Versões de Modelos" — mesma justificativa
  // do par `templates`/`sdp_templates` acima. `key`/coleção física inalterados.
  { key: 'template_versoes',           label: 'Versões de Modelos (legado)',                 desc: 'Histórico de versões de cada modelo do registro legado.',                                   reset: true, backup: true, export: true, grupo: 'Documentos', patrimonio: true },
  { key: 'sdp_template_versoes',       label: 'Versões de Modelos',                          desc: 'Histórico de versões de cada modelo (Document Studio/SDP).',                                reset: true, backup: true, export: true, grupo: 'Documentos', patrimonio: true },
  { key: 'documento_vinculos',         label: 'Vínculos de Documentos',                      desc: 'Vínculos entre documentos gerados/anexados e as entidades relacionadas (leads, contratos, pacientes etc.).', reset: true, backup: true, export: true, grupo: 'Documentos' },
  { key: 'profissional_clientes',      label: 'Vínculos Profissional-Paciente',              desc: 'Vínculos entre profissionais e pacientes atendidos.',                                       reset: true, backup: true, export: true, grupo: 'Cadastros' },
  { key: 'visitas_tecnicas',           label: 'Visitas Técnicas',                            desc: 'Visitas técnicas/avaliações realizadas durante a jornada comercial de cada lead.',          reset: true, backup: true, export: true, grupo: 'Comercial' },
];

/**
 * EXCLUSÕES DELIBERADAS (auditoria 2026-08-02) — coleções físicas do
 * PocketBase encontradas na mesma varredura que NÃO entram neste catálogo,
 * de propósito. Registradas aqui para que uma futura auditoria (grep por
 * `pb.collection('...')`/`const COL* = '...'`) não as sinalize de novo como
 * "esquecidas" sem esse contexto — mesmo raciocínio de documentar uma
 * decisão consciente, não deixar uma lacuna muda.
 *
 * Categoria — Catálogos do Document Studio (biblioteca corporativa
 * compartilhada por toda a plataforma documental — Propostas, Contratos,
 * Aditivos, PAD etc., ver ADR-008; não é conteúdo de um documento
 * específico, é a fonte reutilizável que os documentos referenciam):
 *   categorias_documento, layouts_documento, placeholder_catalog,
 *   componentes_documentais, componentes_documentais_versoes
 *
 * Categoria — Catálogo comercial (dropdown configurável de Origem/
 * Temperatura/Status do funil, com fallback estático — mesmo raciocínio dos
 * catálogos de motor abaixo):
 *   leads_catalogos
 *
 * Categoria — Configuração/organização (config de sistema ou da empresa,
 * não dado operacional do dia a dia):
 *   organization_settings, system_settings
 *
 * Categoria — Auditoria (trilha de auditoria imutável — nunca deve ser
 * apagada por um reset nem incluída em backup/restore, para preservar um
 * histórico técnico confiável mesmo depois de um "Zerar Sistema"):
 *   settings_audit
 *
 * `users` e os catálogos de motor (estados_, tipos_, turnos, regras_escala,
 * regras_negocio) NÃO estão nesta lista de exclusão — desde a auditoria
 * 2026-08-02 passaram a ter entrada própria em `MODULE_REGISTRY` (ver
 * acima), todos com `reset: false` (apagar quebraria autenticação ou os
 * motores de estado/escala/regras — nunca resetável) e `backup: true`
 * (`BackupPage.jsx` já incluía `users` e os três grupos "Motor de Escalas"/
 * "Estado Operacional"/"Regras de Negócio" antes desta consolidação — a
 * flag preserva esse comportamento, não é cobertura nova). Registrados
 * aqui só para quem procurar esses nomes nesta lista de exclusões não
 * pense que foram esquecidos — foram incluídos, deliberadamente, com uma
 * combinação de flags diferente da maioria (reset:false + backup:true).
 *
 * Categoria — Telemetria (dado de uso do produto, não dado de negócio —
 * ver telemetryService.js: "nunca substitui auditService"):
 *   telemetry_events
 *
 * Categoria — Preferências por usuário/papel (tema, sidebar, dashboard —
 * dado de UI, não dado do negócio de Home Care):
 *   profile_preferences, user_preferences
 */

// Ordem segura de deleção — ordem topológica: filhos antes dos pais.
// Baseada no mapeamento completo das relações cascadeDelete: false + required: true.
//
// Cadeia de bloqueio identificada nas migrations:
//   historico_pagamentos.pagamento_id  → pagamentos_cuidadoras (no cascade)
//   historico_pagamentos.cuidadora_id  → cuidadoras            (no cascade)
//   pagamentos_cuidadoras.cuidadora_id → cuidadoras            (no cascade)
//   config_pagamento.cuidadora_id      → cuidadoras            (no cascade — 1 registro por
//                                                                cuidadora, ver cuidadorasService.js)
//   atendimentos.paciente_id           → pacientes             (no cascade)
//   profissional_clientes.paciente_id  → pacientes             (no cascade)
//   profissional_clientes.profissional → cuidadoras            (no cascade)
//   contratos.paciente_id             → pacientes             (no cascade)
//   planos_assistenciais.contrato_id  → contratos             (no cascade)
//   template_versoes.template_id      → templates             (cascadeDelete: false, required: false — migration 133 /
//                                                                BUG-001, 2026-07-16 — não bloqueia mais; mantido na
//                                                                ordem/AUTO_BLOCKERS por precaução e para preservar
//                                                                histórico limpo, não porque ainda bloqueie)
//   doc_historico.documento_id        → documentos_gerados    (cascadeDelete: TRUE → auto-cascade)
//   documento_favoritos/documentos_gerados → documentos_logicos (documentos_gerados.documento_logico_id
//                                                                aponta para o pai lógico — limpar os dois filhos antes)
//   competencia_snapshots.competencia_id → competencias       (required: TRUE, cascadeDelete: false → BLOQUEIA)
//
// Módulo Comercial (2026-07-13) — leads/propostas verificados nas migrations:
//   proposta_itens.proposta_id  → propostas (cascadeDelete: TRUE, required → auto-cascade, não bloqueia)
//   lead_followups.lead_id      → leads     (cascadeDelete: TRUE, required → auto-cascade, não bloqueia)
//   contratos.proposta_id       → propostas (cascadeDelete: false, required: FALSE → não bloqueia)
//   estudos_comerciais.lead_id  → leads     (cascadeDelete: false, required: FALSE → não bloqueia)
//   contratos.lead_id é campo texto (cópia), não é relation → não bloqueia
// Nenhum bloqueador real; leads/propostas entram na ordem só para seguir a
// sequência lógica do funil comercial (Lead → Proposta → Contrato).
//
// Auditoria 2026-08-02 — relações adicionais mapeadas, sem acesso ao schema
// vivo do PocketBase (checkout sem pb_migrations) para confirmar
// required/cascadeDelete com certeza total; tratadas por precaução (ordem
// child-antes-do-pai sempre aplicada; só viram AUTO_BLOCKERS quando havia
// evidência forte — ver comentário de AUTO_BLOCKERS abaixo):
//   estudos_comerciais_simulacoes.estudo_comercial_id → estudos_comerciais (1 EC → N cenários, código
//                                                                            trata como obrigatório — BLOQUEIA)
//   sdp_template_versoes.template → sdp_templates (adapter faz limpeza manual de versões órfãs antes de
//                                                    apagar o template — mesmo sinal de bloqueio real de
//                                                    template_versoes/templates — BLOQUEIA)
//   config_faturamento.contrato_id → contratos (cascadeDelete: TRUE, confirmado em comentário do
//                                                 context-builder — não bloqueia, mas mantido na ordem)
//   agenda_eventos_assistenciais.evento_id → eventos_assistenciais (cascadeDelete: TRUE, confirmado em
//                                                                     comentário do serviço — não bloqueia)
//   reajustes_contratos.contrato_id, contrato_aditivos.contrato_id,
//   contratos_documento.contrato_id → contratos (relação real, cascade não confirmado — mantidos na
//                                                  ordem antes de contratos por precaução; se o Reset
//                                                  falhar apagando "contratos" com um destes selecionado,
//                                                  promover para AUTO_BLOCKERS.contratos)
//   visitas_tecnicas.lead_id → leads (relação real, cascade não confirmado — mesma precaução acima)
//   documento_vinculos, atividades_comerciais, timeline_events: FKs polimórficas em campo TEXTO
//     (entity_id/entidade_id), não são PocketBase relation — nunca bloqueiam, ordem é só cosmética
//   clientes: referenciado como texto (cliente_id) por pacientes/contratos/leads/propostas/
//     estudos_comerciais — não é relation, não bloqueia
export const SAFE_DELETE_ORDER = [
  'atendimentos',          // referencia pacientes (sem cascade) → limpar antes de pacientes
  'adiantamentos',
  'historico_pagamentos',  // DEVE vir antes de pagamentos_cuidadoras E cuidadoras
  'pagamentos_cuidadoras', // DEVE vir antes de cuidadoras
  'config_pagamento',      // DEVE vir antes de cuidadoras (relação required, sem cascade — cuidadora_id)
  'recebimentos_clientes',
  // ── Módulo Financeiro — Competências ──────────────────────────────────────
  'competencia_snapshots', // DEVE vir antes de competencias (relação required, sem cascade)
  'competencias',
  'centros_custo',
  'despesas',
  'alertas',
  'pendencias_operacionais', // gerada pela mesma auditoria de Saúde do Sistema que os alertas; independente
  'escalas_padrao',
  'agenda_eventos_assistenciais', // cascadeDelete: true de eventos_assistenciais, mas limpa explicitamente
  'eventos_assistenciais',
  'documentos_cuidadoras',
  // ── Módulo Modelos — doc_historico e documentos_gerados antes de templates ─
  'doc_historico',         // cascadeDelete: true de documentos_gerados (mas limpa explicitamente)
  'documento_favoritos',   // antes de documentos_logicos (aponta para o documento lógico)
  'documentos_gerados',    // antes de templates E de documentos_logicos (documento_logico_id)
  'documentos_logicos',    // pai lógico de documentos_gerados/documento_favoritos
  'documento_vinculos',    // independente (FK polimórfica em texto); antes por cautela
  'documentos_arquivos',   // independente; antes de pacientes/cuidadoras por cautela
  'template_versoes',      // não bloqueia mais (migration 133), mas mantido antes de templates por precaução
  'templates',             // pai das versoes e dos documentos gerados (registro legado)
  'sdp_template_versoes',  // DEVE vir antes de sdp_templates (relação required, sem cascade)
  'sdp_templates',         // registro atual de templates do Document Studio
  // ── Módulo Operacional ────────────────────────────────────────────────────
  'plano_itens',           // antes de planos_assistenciais (cascade: true, mas seguro)
  'planos_assistenciais',  // antes de contratos
  // ── Módulo Comercial — segue o funil Lead → Estudo → Proposta → Contrato ──
  'atividades_comerciais', // log de CRM; entity_id é campo texto, sem bloqueador real
  'timeline_events',       // linha do tempo do funil; entity_id é campo texto, sem bloqueador real
  'visitas_tecnicas',      // relacionada a leads; mantida na ordem antes de leads por precaução
  'estudos_comerciais_simulacoes', // DEVE vir antes de estudos_comerciais (relação required, sem cascade)
  'estudos_comerciais',
  'proposta_itens',        // antes de propostas (cascade: true, mas seguro)
  'propostas',             // antes de contratos (contratos.proposta_id não é required, mas mantém a ordem lógica)
  'reajustes_contratos',   // relação com contratos não confirmada — mantido antes por precaução
  'contrato_aditivos',     // idem — relação com contratos não confirmada
  'contratos_documento_versoes', // DEVE vir antes de contratos_documento (mesmo padrão de template_versoes)
  'contratos_documento',   // relação com contratos não confirmada — mantido antes por precaução
  'config_faturamento',    // cascadeDelete: true de contratos, mas limpa explicitamente
  'contratos',             // antes de pacientes
  'lead_followups',        // cascadeDelete: true de leads, mas limpa explicitamente
  'leads',                 // antes de pacientes/profissional_clientes (sem bloqueador real)
  'clientes',               // referenciado como texto (cliente_id) por pacientes/contratos/leads/propostas/estudos — sem bloqueador real
  'profissional_clientes', // antes de pacientes E cuidadoras
  'pacientes',
  'cuidadoras',
  // ── reset:false — nunca selecionáveis em "Zerar Sistema", presentes aqui
  // só para dar a `SAFE_RESTORE_ORDER` (o inverso desta lista) uma posição
  // sensata na RESTAURAÇÃO de backup: contas de usuário e catálogos de
  // configuração devem ser recriados ANTES dos dados que os referenciam,
  // não depois — por isso entram no FIM de SAFE_DELETE_ORDER (equivale ao
  // COMEÇO de SAFE_RESTORE_ORDER). Nenhuma relação real força esta ordem
  // entre si (não há bloqueador conhecido de um contra o outro) — mirror
  // aproximado do agrupamento que `BackupPage.jsx` já usava manualmente
  // antes desta consolidação (Configurações → Usuários → Motor de Escalas
  // → Estado Operacional → Regras de Negócio).
  'regras_negocio',
  'estados_paciente',
  'estados_contrato',
  'estados_plano_assistencial',
  'estados_escala',
  'estados_atendimento',
  'regras_escala',
  'tipos_atendimento',
  'tipos_escala',
  'turnos',
  'users',
];

// Ordem segura de RESTAURAÇÃO (import de backup) — pais ANTES de filhos,
// exatamente o inverso de SAFE_DELETE_ORDER. Não é mantida à mão: um pai
// que precisa existir antes de um filho na exclusão (SAFE_DELETE_ORDER
// apaga o filho primeiro) é exatamente o mesmo pai que precisa ser criado
// antes desse filho na restauração — é o mesmo grafo de dependência, só
// percorrido na direção oposta. Derivar evita uma quarta lista mantida à
// mão que poderia, de novo, ficar fora de sincronia.
export const SAFE_RESTORE_ORDER = [...SAFE_DELETE_ORDER].reverse();

// Bloqueadores automáticos: ao selecionar uma coleção pai, estas coleções filho
// são limpas primeiro mesmo que não estejam na seleção do usuário.
// Só inclui relações com cascadeDelete: false + required: true (as demais não bloqueiam).
// Usado exclusivamente pelo Reset (a restauração não precisa de bloqueadores —
// só de ordem, ver SAFE_RESTORE_ORDER acima).
//
// Auditoria 2026-08-02: só promovidas a bloqueador as relações com evidência
// forte de required:true/cascadeDelete:false (comentário explícito na
// migration, ou limpeza manual defensiva no código-fonte, mesmo padrão já
// usado para template_versoes/competencia_snapshots). As demais relações
// novas mapeadas (reajustes_contratos, contrato_aditivos, contratos_documento,
// visitas_tecnicas) ficam só em SAFE_DELETE_ORDER por precaução — se o Reset
// falhar apagando o pai com uma dessas selecionada, o erro é visível na tela
// (resetService.js propaga a mensagem) e a promoção para AUTO_BLOCKERS deve
// ser feita então, com a certeza que a própria falha traz.
export const AUTO_BLOCKERS = {
  pagamentos_cuidadoras: ['historico_pagamentos'],
  cuidadoras: ['historico_pagamentos', 'pagamentos_cuidadoras', 'profissional_clientes', 'config_pagamento'],
  pacientes:  ['atendimentos', 'plano_itens', 'planos_assistenciais', 'contratos', 'profissional_clientes'],
  contratos:  ['plano_itens', 'planos_assistenciais'],
  // Módulo Modelos: template_versoes não bloqueia mais deleção de templates
  // desde a migration 133 (required: false), mas mantido aqui por precaução.
  templates:  ['template_versoes', 'doc_historico', 'documentos_gerados'],
  // Document Studio / SDP (2026-08-02): sdp_template_versoes tem o mesmo
  // sinal de bloqueio real que template_versoes tinha antes da migration 133
  // (limpeza manual de órfãs no adapter antes de apagar o template).
  sdp_templates: ['sdp_template_versoes'],
  // Competências (2026-07-21): competencia_snapshots É bloqueador real —
  // required:true/cascadeDelete:false — apagar `competencias` sem limpar
  // `competencia_snapshots` antes falha no PocketBase.
  competencias: ['competencia_snapshots'],
  // Comercial (2026-08-02): estudos_comerciais_simulacoes é filho obrigatório
  // de estudos_comerciais (1 Estudo Comercial → N cenários de simulação).
  estudos_comerciais: ['estudos_comerciais_simulacoes'],
  // Documentos (2026-08-02): documentos_logicos é o pai lógico de
  // documentos_gerados/documento_favoritos — limpar os dois filhos antes.
  documentos_logicos: ['documentos_gerados', 'documento_favoritos'],
};

// Palavra que o usuário precisa digitar para confirmar qualquer reset —
// centralizada aqui pelo mesmo motivo do resto deste arquivo (existia
// hardcoded em duas telas).
export const RESET_KEYWORD = 'ZERAR';

// ─────────────────────────────────────────────────────────────────────────
// AGRUPAMENTO VISUAL (Wave Backup UX + Reset UX + Governança, 2026-08-02)
// ─────────────────────────────────────────────────────────────────────────
//
// `GRUPOS_ORDEM` e `agruparPorModulo()` eram definidos só dentro de
// `BackupPage.jsx`. Extraídos para cá porque a tela de "Zerar Sistema"
// (`ConfiguracoesPage.jsx`) passou a precisar do MESMO agrupamento visual —
// duas cópias do mesmo algoritmo seriam exatamente a classe de bug que este
// arquivo inteiro existe para evitar (ver histórico no topo). Puro dado +
// função pura, sem React/PocketBase — mesmo espírito do resto do arquivo.

/**
 * Ordem de exibição dos grupos nas telas de Backup/Reset — só afeta a UI;
 * não afeta a ordem real de backup/restauração/reset (que é sempre
 * `SAFE_RESTORE_ORDER`/`SAFE_DELETE_ORDER`). Um `grupo` que apareça em
 * `MODULE_REGISTRY` mas não estiver nesta lista cai no final, em ordem
 * alfabética do próprio nome do grupo (fallback seguro — nunca some da
 * tela, só perde a posição "curada"). LIMITE: `Tag` só tem 8 degraus de cor
 * categórica (DS-006) — manter em 8 ou menos valores distintos aqui.
 */
export const GRUPOS_ORDEM = [
  'Cadastros', 'Operacional', 'Contratos e Propostas', 'Financeiro',
  'Documentos', 'Comercial', 'Motores e Catálogos',
];

/**
 * Agrupa uma lista de módulos (um subconjunto de `MODULE_REGISTRY`, já
 * filtrado pela flag da rotina que está chamando — `backup === true` ou
 * `reset === true`) pelo campo `grupo` de cada entrada, na ordem de
 * `GRUPOS_ORDEM` (extras em ordem alfabética do nome do grupo).
 *
 * @param {Array<{key:string,label:string,grupo?:string}>} modulos
 * @returns {Array<{ label: string, colecoes: string[], modulos: object[] }>}
 */
export function agruparPorModulo(modulos) {
  const porGrupo = new Map();
  modulos.forEach(m => {
    const grupo = m.grupo || 'Outros';
    if (!porGrupo.has(grupo)) porGrupo.set(grupo, []);
    porGrupo.get(grupo).push(m);
  });
  const nomesNaOrdem = [
    ...GRUPOS_ORDEM.filter(g => porGrupo.has(g)),
    ...[...porGrupo.keys()].filter(g => !GRUPOS_ORDEM.includes(g)).sort(),
  ];
  return nomesNaOrdem.map(label => {
    const modulosDoGrupo = porGrupo.get(label);
    return { label, colecoes: modulosDoGrupo.map(m => m.key), modulos: modulosDoGrupo };
  });
}

/**
 * Chaves das coleções marcadas `patrimonio: true` — acervo documental do
 * sistema (Templates, Documentos Lógicos/Gerados, Documentos Vivos de
 * Contratos, Versões/Histórico). Usado exclusivamente por `BackupPage.jsx`
 * para uma seção de destaque visual; não remove nem esconde nenhuma
 * coleção de Backup/Restore/Reset — todas continuam regidas só por
 * `reset`/`backup`/`export`, como qualquer outra entrada do catálogo.
 */
export const PATRIMONIO_DOCUMENTAL = MODULE_REGISTRY.filter(m => m.patrimonio === true).map(m => m.key);
