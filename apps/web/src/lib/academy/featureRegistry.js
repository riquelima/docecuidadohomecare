/**
 * featureRegistry.js — Registro de Feature IDs estáveis do Salutis Care OS.
 * ============================================================================
 * ACADEMIA-001 (2026-08-21) · ADR-ACAD-002.
 *
 * PROBLEMA QUE ESTE ARQUIVO RESOLVE
 * ---------------------------------
 * A Academia precisa responder duas perguntas que uma URL não responde bem:
 *
 *   1. "estou na tela X — que aula me ensina isto?"  (ajuda contextual)
 *   2. "a funcionalidade Y mudou — que conteúdo revisar?" (conteúdo desatualizado)
 *
 * Usar `location.pathname` como chave primária seria frágil: rota é detalhe de
 * navegação (já mudou várias vezes no projeto — `/gestao-documentos`,
 * `/usuarios`, `/backup` e `/documentos-central/publicacoes` viraram redirects;
 * `/documentos` foi removida). Um conteúdo de treinamento não pode se perder
 * porque alguém renomeou uma rota.
 *
 * Por isso a chave é um **Feature ID estável** (`dominio.funcionalidade`), que
 * nunca muda depois de publicado. A rota é apenas um ATRIBUTO da feature —
 * pode mudar livremente; o vínculo com o conteúdo sobrevive.
 *
 * REGRAS
 * ------
 * • ID nunca é renomeado nem reaproveitado. Feature que sai do produto vira
 *   `situacao: 'descontinuada'` (o conteúdo relacionado é marcado para revisão),
 *   nunca é apagada silenciosamente.
 * • `rotas` aceita mais de uma (a mesma funcionalidade pode ter mais de um
 *   ponto de entrada — ex.: Documentos → Novo abre a mesma tela do Painel com
 *   querystring).
 * • Só entram features que EXISTEM no sistema (auditoria TRAIN-AUD-001/002).
 *   Nada planejado, nada mockado.
 *
 * FONTE DAS ROTAS: `App.jsx` (<Routes> autenticado) + `lib/menuConfig.js`,
 * verificados em 21/08/2026.
 */

/** Situação da funcionalidade no produto — espelha a Matriz Mestra (TRAIN-AUD-002). */
export const SITUACAO_FEATURE = Object.freeze({
  VALIDADA:        'validada',        // implementada e certificada
  COM_RESSALVA:    'com_ressalva',    // implementada, com defeito conhecido documentado
  // PARCIAL cobre dois casos, e ambos já estão em uso aqui: (1) funcional, com
  // cobertura de certificação menor; (2) o motor existe e certificado no back-end,
  // mas só PARTE do fluxo tem tela — é a leitura de disponibilidade AO USUÁRIO que
  // a Matriz Mestra (TRAIN-AUD-002, convenção de status, regra 2) manda registrar.
  // Ver `operacao.cobertura` (ACAD-CONT-001) e `operacao.eventos_vida`
  // (ACAD-CONT-006): nos dois, o conteúdo só pode ensinar o que tem ponto de entrada.
  PARCIAL:         'parcial',
  DESCONTINUADA:   'descontinuada',   // saiu do produto — conteúdo relacionado deve ser revisado
});

/**
 * FEATURES — o registro. Chave = Feature ID estável.
 *
 * @typedef {Object} Feature
 * @property {string}   titulo     — nome da funcionalidade na UI real
 * @property {string}   modulo     — grupo do menu real (Comercial, Assistência…)
 * @property {string[]} rotas      — caminhos que apresentam esta funcionalidade
 * @property {string}   situacao   — SITUACAO_FEATURE
 * @property {string[]} [ressalvas]— IDs de achados abertos (GL002-*, A-02…)
 */
export const FEATURES = Object.freeze({
  // ── Acesso e shell ────────────────────────────────────────────────────────
  'acesso.login': {
    titulo: 'Login e sessão', modulo: 'Acesso', rotas: ['/login'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-SEC-002'],
  },
  'shell.navegacao': {
    titulo: 'Navegação e menu', modulo: 'Plataforma', rotas: [],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'shell.busca_global': {
    titulo: 'Busca Global (Ctrl+K)', modulo: 'Plataforma', rotas: [],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'shell.smart_header': {
    titulo: 'Smart Header', modulo: 'Plataforma', rotas: [],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-SH-001', 'GL002-SH-002'],
  },

  // ── Comercial ─────────────────────────────────────────────────────────────
  'crm.leads': {
    titulo: 'Leads e funil comercial', modulo: 'Comercial', rotas: ['/leads'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['CRM-003'],
  },
  'crm.estudo_comercial': {
    titulo: 'Estudo Comercial e Cenários', modulo: 'Comercial', rotas: ['/leads'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['A-02'],
  },
  'crm.propostas': {
    titulo: 'Propostas', modulo: 'Comercial', rotas: ['/propostas'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'crm.contratos': {
    titulo: 'Contratos', modulo: 'Comercial', rotas: ['/contratos'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['CRM-002', 'CRM-004'],
  },
  'crm.ativacao': {
    titulo: 'Ativação do Contrato', modulo: 'Comercial', rotas: ['/contratos'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },

  // ── Assistência / Operação ────────────────────────────────────────────────
  'operacao.pacientes': {
    titulo: 'Pacientes', modulo: 'Assistência', rotas: ['/pacientes'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['CRM-006'],
  },
  // ACAD-CONT-002 (28/08/2026): a aba Timeline existe e nunca tem conteúdo —
  // `timeline_events` com entity_type='paciente' não é escrito por nenhum ponto do
  // sistema (declarado em pages/pacienteWorkspace/timelineNav.js). O botão
  // "Nova Ocorrência" apenas navega para /eventos-assistenciais: não há formulário
  // nem collection de ocorrência. O aluno precisa saber disso antes de procurar.
  // `PRE-002` (28/08/2026, RETIRADA): registrou-se aqui que a aba `Resumo` não
  // carregava ("Erro ao carregar dados"), reproduzido em 4 de 4 pacientes. Era
  // FALSO POSITIVO de réplica desatualizada — o defeito existiu e já havia sido
  // corrigido no repositório real em 25/08/2026 (ONDA_2_HARDENING_AUTOCANCEL_
  // WORKSPACE_CACHE). Reverificado após o sync: 0 de 3 pacientes com erro. A
  // ressalva foi removida do registro em vez de reescrita, porque não há ressalva.
  // NOTA DE CÓDIGO: esse achado chegou a ser citado como `ACAD-CONT-005` durante a
  // fase de hardening. `ACAD-CONT-005` já pertencia a outro achado (`financeiro.
  // despesas` sem nenhuma questão, POST_IMPLEMENTATION_AUDIT). O código volta a ter
  // um único dono; este achado é referido apenas como `PRE-002`.
  'operacao.workspace_paciente': {
    titulo: 'Workspace do Paciente', modulo: 'Assistência', rotas: ['/pacientes/:id'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['ACAD-CONT-002'],
  },
  'operacao.profissionais': {
    titulo: 'Profissionais', modulo: 'Assistência', rotas: ['/cuidadoras'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  // ACAD-CONT-007 (28/08/2026): não existem botões Cancelar nem Encerrar em tela
  // alguma — CANCELAMENTO_ATENDIMENTO e ENCERRAMENTO_ATENDIMENTO estão no registry
  // sem acionador. As ações de linha da visão Lista são ⟳ (substituir/atribuir),
  // ✏️ (editar) e 🗑️ (Excluir atendimento, irreversível). Ver TRAIN-AUD-002 §7.
  'operacao.escala': {
    titulo: 'Escala: visões e geração', modulo: 'Assistência', rotas: ['/escala'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA,
    ressalvas: ['GL002-OPS-002', 'GL002-OPS-003', 'OPS-005', 'OPS-006', 'ACAD-CONT-007'],
  },
  // ACAD-CONT-001 (28/08/2026): era VALIDADA por causa da certificação de back-end
  // (BUGFIX-003), mas o motor de cobertura e o WF SOLICITACAO_COBERTURA não têm tela
  // que os acione — `confirmarSubstituicao()` está sem consumidor. Em tela só existe a
  // substituição manual (UPDATE direto, sem timeline nem auditoria); o título deixa de
  // prometer "Cobertura", que não tem ponto de entrada na UI. Ver TRAIN-AUD-002 §3/§7.
  'operacao.cobertura': {
    titulo: 'Substituição de profissional (na Escala)', modulo: 'Assistência', rotas: ['/escala'],
    situacao: SITUACAO_FEATURE.PARCIAL, ressalvas: ['ACAD-CONT-001'],
  },
  // ACAD-CONT-006 (28/08/2026): era COM_RESSALVA e prometia "eventos de vida"
  // (Alta, Óbito, Suspensão, Internação, Reativação). Nenhum dos cinco tem ponto
  // de entrada na UI: o Select `Status` do paciente só oferece Ativo/Inativo
  // (PacienteFormModal.jsx:269), o que torna o WFE_STATUS_MAP (:873) código
  // inalcançável, e INTERNACAO/REATIVACAO nem mapeamento têm. O que existe em
  // tela é `Inativar paciente` (Workspace → "Mais ações"), um update direto de
  // status — sem workflow, sem timeline e sem cancelar atendimentos futuros. O
  // título passa a nomear o que o usuário realmente aciona. Ver TRAIN-AUD-002 §7.
  'operacao.eventos_vida': {
    titulo: 'Inativar paciente (Workspace → Mais ações)', modulo: 'Assistência', rotas: ['/pacientes/:id'],
    situacao: SITUACAO_FEATURE.PARCIAL, ressalvas: ['ACAD-CONT-006', 'GL002-OPS-003'],
  },
  'operacao.pendencias': {
    titulo: 'Pendências operacionais', modulo: 'Administração', rotas: ['/pendencias'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'operacao.alertas': {
    titulo: 'Central de Alertas', modulo: 'Gerencial', rotas: ['/alertas'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-ALT-001', 'GL002-ALT-002', 'GL002-ALT-003', 'GL002-ALT-004'],
  },

  // ── Assistencial ──────────────────────────────────────────────────────────
  'assistencial.pad': {
    titulo: 'Plano Assistencial (PAD)', modulo: 'Assistência', rotas: ['/plano-assistencial'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  // ACAD-CONT-003 (28/08/2026): título alinhado ao que o usuário lê — o menu diz
  // "Reabilitação" e as abas reais são `Prescrições` e `Agenda`. "Evento assistencial"
  // é nome de rota/modal, não de aba, e não pode nomear a feature.
  'assistencial.reabilitacao': {
    titulo: 'Reabilitação (prescrições e agenda)', modulo: 'Assistência', rotas: ['/eventos-assistenciais'],
    situacao: SITUACAO_FEATURE.PARCIAL,
  },

  // ── Financeiro ────────────────────────────────────────────────────────────
  'financeiro.configuracao': {
    titulo: 'Configuração financeira', modulo: 'Financeiro', rotas: ['/financeiro-config'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-FIN-002'],
  },
  'financeiro.competencias': {
    titulo: 'Competências: apurar, fechar, gerar', modulo: 'Financeiro', rotas: ['/competencias'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-FIN-001', 'GL002-FIN-003'],
  },
  'financeiro.conferencia': {
    titulo: 'Conferência da Competência', modulo: 'Financeiro', rotas: ['/conferencia-competencia'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'financeiro.recebimentos': {
    titulo: 'Recebimentos', modulo: 'Financeiro', rotas: ['/recebimentos'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'financeiro.pagamentos': {
    titulo: 'Pagamentos', modulo: 'Financeiro', rotas: ['/pagamentos'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'financeiro.adiantamentos': {
    titulo: 'Adiantamentos', modulo: 'Financeiro', rotas: ['/adiantamentos'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  // ACAD-CONT-008 (28/08/2026): `DespesaFormModal` não expõe `recorrente`, embora
  // o campo exista na collection (migration 010) e o hook de alerta dependa dele.
  // Não há como marcar recorrência nem produzir o alerta pela UI.
  'financeiro.despesas': {
    titulo: 'Despesas', modulo: 'Financeiro', rotas: ['/despesas'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['ACAD-CONT-008'],
  },
  'financeiro.fluxo_caixa': {
    titulo: 'Fluxo de Caixa', modulo: 'Financeiro', rotas: ['/fluxo-caixa'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },

  // ── Documentos ────────────────────────────────────────────────────────────
  'documentos.gerar': {
    titulo: 'Gerar documento (wizard)', modulo: 'Documentos',
    rotas: ['/documentos-central', '/documentos-central?gerar=1'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-UX-003'],
  },
  'documentos.gerados': {
    titulo: 'Documentos gerados', modulo: 'Documentos', rotas: ['/documentos-central/todos'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'documentos.anexos': {
    titulo: 'Anexos por entidade', modulo: 'Documentos', rotas: ['/documentos-central/anexos'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'documentos.modelos': {
    titulo: 'Modelos (Document Studio)', modulo: 'Documentos',
    rotas: ['/document-studio', '/biblioteca-componentes'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['DOC-001', 'DOC-002', 'DOC-004'],
  },

  // ── Gestão ────────────────────────────────────────────────────────────────
  'gestao.dashboard': {
    titulo: 'Dashboard (3 visões)', modulo: 'Gerencial', rotas: ['/dashboard'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'gestao.relatorios': {
    titulo: 'Relatórios', modulo: 'Gerencial', rotas: ['/relatorios'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'gestao.historico': {
    titulo: 'Histórico', modulo: 'Gerencial', rotas: ['/historico'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-UX-002'],
  },

  // ── Administração ─────────────────────────────────────────────────────────
  'admin.usuarios': {
    titulo: 'Usuários e perfis', modulo: 'Administração', rotas: ['/configuracoes'],
    situacao: SITUACAO_FEATURE.VALIDADA,
  },
  'admin.configuracoes': {
    titulo: 'Configurações do sistema', modulo: 'Administração', rotas: ['/configuracoes'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['OPS-005'],
  },
  // ACAD-CONT-009 (28/08/2026): a aba Auditoria é trilha de ALTERAÇÕES DE
  // CONFIGURAÇÃO, não de todas as ações administrativas. `logAudit` só é chamado
  // por ConfiguracoesPage.jsx; `usuariosService.criar/atualizar/deletar` nunca o
  // chamam, e a origem "Usuário" do filtro nunca é escrita. Ver TRAIN-AUD-002 §7.
  'admin.backup_auditoria': {
    titulo: 'Backup, auditoria e governança', modulo: 'Administração', rotas: ['/configuracoes'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['ACAD-CONT-009'],
  },
  'admin.saude_sistema': {
    titulo: 'Saúde do Sistema', modulo: 'Administração', rotas: ['/saude-sistema'],
    situacao: SITUACAO_FEATURE.COM_RESSALVA, ressalvas: ['GL002-SAU-001', 'GL002-SAU-003', 'GL002-SAU-004'],
  },
});

/** Lista de todos os Feature IDs conhecidos. */
export const FEATURE_IDS = Object.freeze(Object.keys(FEATURES));

/** True se o ID existe no registro. */
export const featureExiste = (featureId) => Object.hasOwn(FEATURES, featureId);

/** Metadados de uma feature (ou null). */
export const getFeature = (featureId) => FEATURES[featureId] ?? null;

/**
 * Resolve um pathname da aplicação para os Feature IDs correspondentes.
 *
 * Suporta rotas com parâmetro (`/pacientes/:id`): o segmento `:algo` casa com
 * qualquer valor. A resolução é do MAIS ESPECÍFICO para o mais genérico —
 * `/pacientes/abc123` resolve `operacao.workspace_paciente` (2 segmentos)
 * antes de `operacao.pacientes` (1 segmento), para a ajuda contextual não
 * oferecer a aula errada.
 *
 * @param {string} pathname
 * @returns {string[]} Feature IDs, do mais específico ao mais genérico
 */
export const featuresDaRota = (pathname) => {
  if (!pathname || typeof pathname !== 'string') return [];
  const alvo = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  const segsAlvo = alvo.split('/').filter(Boolean);

  const casa = (rota) => {
    const base = rota.split('?')[0].replace(/\/+$/, '') || '/';
    const segs = base.split('/').filter(Boolean);
    if (segs.length !== segsAlvo.length) return false;
    return segs.every((s, i) => s.startsWith(':') || s === segsAlvo[i]);
  };

  return Object.entries(FEATURES)
    .filter(([, f]) => (f.rotas || []).some(casa))
    .map(([id, f]) => ({
      id,
      // especificidade = nº de segmentos literais da rota que casou
      peso: Math.max(...(f.rotas || []).filter(casa).map(r => r.split('/').filter(Boolean).length), 0),
    }))
    .sort((a, b) => b.peso - a.peso)
    .map(x => x.id);
};

/** Features com defeito conhecido — usadas para sinalizar ressalvas no conteúdo. */
export const featuresComRessalva = () =>
  Object.entries(FEATURES)
    .filter(([, f]) => f.situacao === SITUACAO_FEATURE.COM_RESSALVA)
    .map(([id]) => id);

export default FEATURES;
