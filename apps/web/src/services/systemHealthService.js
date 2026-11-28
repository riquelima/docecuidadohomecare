/**
 * systemHealthService.js — Serviço central de auditoria de integridade operacional.
 *
 * Fonte única de todas as verificações de saúde do sistema.
 * Nenhuma lógica de auditoria deve existir nas páginas — tudo centralizado aqui.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * CADEIA AUDITADA:
 *   Proposta → Contrato → Config Faturamento → Plano Assistencial →
 *   → Itens do Plano → Atendimentos → Config Pagamento → Profissionais
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * USO:
 *   import { runHealthCheck, countBySeverity, groupByCategory } from '@/services/systemHealthService';
 *
 *   const findings = await runHealthCheck();
 *   const counts   = countBySeverity(findings);
 *   const grouped  = groupByCategory(findings);
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ESTRUTURA DE UM FINDING:
 * {
 *   id:          string,   — identificador único do check
 *   severity:    'critico' | 'alto' | 'medio' | 'baixo',
 *   category:    'comercial' | 'operacional' | 'financeiro' | 'geral',
 *   title:       string,   — título curto para exibição
 *   description: string,   — descrição completa do problema
 *   route:       string,   — rota de correção (ex: '/pacientes')
 *   count:       number,   — quantidade de registros afetados
 *   items:       [{ label: string, detail: string }]  — lista de registros afetados
 * }
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * PARA ADICIONAR UM NOVO CHECK:
 *   1. Crie uma função async checkXxx() que retorna Finding | null
 *   2. Adicione-a no array ALL_CHECKS no grupo correto
 *   3. Documente a categoria e a severidade
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * GRUPOS FUTUROS (não implementados):
 *   - 'rh':          férias, escalas de folga, competências
 *   - 'documentos':  vencimentos, ausências por tipo
 *   - 'ia':          qualidade dos dados para IA operacional
 *   - 'compliance':  LGPD, retenção de dados
 */

import pb from '@/lib/pocketbaseClient';

// ── Metadados de severidade e categoria ──────────────────────────────────────

export const SEVERITY = {
  critico: { label: 'Crítico', order: 0, color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', badgeCls: 'bg-red-100 text-red-800' },
  alto:    { label: 'Alto',    order: 1, color: '#D97706', bg: '#FFFBEB', border: '#FCD34D', badgeCls: 'bg-amber-100 text-amber-800' },
  medio:   { label: 'Médio',   order: 2, color: '#2563EB', bg: '#EFF6FF', border: '#93C5FD', badgeCls: 'bg-blue-100 text-blue-800' },
  baixo:   { label: 'Baixo',   order: 3, color: '#6B7280', bg: '#F9FAFB', border: '#D1D5DB', badgeCls: 'bg-gray-100 text-gray-700' },
};

export const CATEGORY_META = {
  comercial:   { label: 'Comercial',   icon: 'ClipboardList', description: 'Propostas, contratos e pipeline comercial' },
  operacional: { label: 'Operacional', icon: 'Activity',      description: 'Pacientes, planos, escalas e atendimentos' },
  financeiro:  { label: 'Financeiro',  icon: 'DollarSign',    description: 'Faturamento, pagamentos e configurações' },
  geral:       { label: 'Geral',       icon: 'ShieldCheck',   description: 'Consistência geral e relacionamentos' },
};

// Ordem de exibição das categorias na página
export const CATEGORY_ORDER = ['comercial', 'operacional', 'financeiro', 'geral'];

// ── Helpers internos ─────────────────────────────────────────────────────────

/** Executa um check; em caso de falha de consulta/banco, reporta um achado explícito em vez de falhar em silêncio. */
const safeCheck = async (checkFn) => {
  try {
    return await checkFn();
  } catch (e) {
    console.warn('[systemHealth] check falhou:', checkFn.name, e?.message);
    return {
      id: `erro_check_${checkFn.name}`,
      severity: 'medio',
      category: 'geral',
      title: `Verificação indisponível (${checkFn.name})`,
      description: `Não foi possível concluir a verificação automática: ${e?.message || 'falha de consulta'}.`,
      route: '/saude-sistema',
      routeLabel: 'Recarregar',
      count: 1,
      items: [{ label: checkFn.name, detail: e?.message || 'Erro de consulta' }],
    };
  }
};

/** Executa uma query PocketBase e retorna [] somente se não houver registros (propaga erro técnico ao safeCheck). */
const safeFetch = async (fn) => await fn();

// GL-002-R1 (GL002-SAU-003/004) — pagina TODAS as páginas de uma coleção.
// Vários checks COMPARAM conjuntos (contratos vigentes × configs ativas,
// cuidadoras × configs) e CONTAM registros; truncar em 500/1000 produzia
// FALSO POSITIVO (um contrato cujo config estava além da 1ª página aparecia
// "sem config") e SUBCONTAGEM silenciosa (388 reportados × 3.286 reais).
// §12 da missão: nunca truncar silenciosamente — aqui pagina de verdade.
// Trava de segurança: até 400 páginas de 500 (= 200k registros).
const _fetchAllPages = async (collection, opts = {}) => {
  const todos = [];
  for (let page = 1; page <= 400; page++) {
    const r = await pb.collection(collection).getList(page, 500, { $autoCancel: false, ...opts });
    todos.push(...r.items);
    if (!r.totalPages || page >= r.totalPages) break;
  }
  return todos;
};

// ══════════════════════════════════════════════════════════════════════════════
// CHECKS — COMERCIAL
// ══════════════════════════════════════════════════════════════════════════════

/** Propostas com status "aprovada" que ainda não foram convertidas em contrato. */
const checkPropostasAprovadas = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('propostas', {
      filter: 'status = "aprovada"',
      fields: 'id,numero_proposta,paciente,data_emissao',
      sort: '-data_emissao',
      $autoCancel: false,
    })
  );
  if (items.length === 0) return null;
  return {
    id: 'propostas_aprovadas_nao_convertidas',
    severity: 'alto',
    category: 'comercial',
    title: 'Propostas aprovadas não convertidas',
    description: `${items.length} proposta(s) com status "Aprovada" aguardando conversão em contrato e paciente.`,
    route: '/propostas',
    routeLabel: 'Ver Propostas',
    count: items.length,
    items: items.slice(0, 30).map(p => ({
      label: p.numero_proposta || `Proposta ${p.id.slice(0, 8)}`,
      detail: p.paciente || 'Sem nome do cliente',
    })),
  };
};

/** Propostas convertidas que não têm paciente_id preenchido — falha na conversão. */
const checkPropostasConvertidasSemPaciente = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('propostas', {
      filter: 'status = "convertida" && paciente_id = ""',
      fields: 'id,numero_proposta,paciente',
      $autoCancel: false,
    })
  );
  if (items.length === 0) return null;
  return {
    id: 'propostas_convertidas_sem_paciente',
    severity: 'critico',
    category: 'comercial',
    title: 'Propostas convertidas sem paciente vinculado',
    description: `${items.length} proposta(s) marcada(s) como "convertida" mas sem paciente_id preenchido. Indica falha no processo de conversão — o paciente não foi criado.`,
    route: '/propostas',
    routeLabel: 'Verificar Propostas',
    count: items.length,
    items: items.map(p => ({
      label: p.numero_proposta || `Proposta ${p.id.slice(0, 8)}`,
      detail: p.paciente || 'Sem nome',
    })),
  };
};

/** Propostas convertidas sem contrato_id — dados financeiros não foram criados. */
const checkPropostasConvertidasSemContrato = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('propostas', {
      filter: 'status = "convertida" && contrato_id = ""',
      fields: 'id,numero_proposta,paciente',
      $autoCancel: false,
    })
  );
  if (items.length === 0) return null;
  return {
    id: 'propostas_convertidas_sem_contrato',
    severity: 'critico',
    category: 'comercial',
    title: 'Propostas convertidas sem contrato vinculado',
    description: `${items.length} proposta(s) convertida(s) sem contrato_id. O paciente existe mas não há base financeira — nenhum recebimento será gerado.`,
    route: '/propostas',
    routeLabel: 'Verificar Propostas',
    count: items.length,
    items: items.map(p => ({
      label: p.numero_proposta || `Proposta ${p.id.slice(0, 8)}`,
      detail: p.paciente || 'Sem nome',
    })),
  };
};

/** Propostas convertidas sem plano_assistencial_id — escala automática bloqueada. */
const checkPropostasConvertidasSemPlano = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('propostas', {
      filter: 'status = "convertida" && plano_assistencial_id = ""',
      fields: 'id,numero_proposta,paciente',
      $autoCancel: false,
    })
  );
  if (items.length === 0) return null;
  return {
    id: 'propostas_convertidas_sem_plano',
    severity: 'critico',
    category: 'comercial',
    title: 'Propostas convertidas sem plano assistencial',
    description: `${items.length} proposta(s) convertida(s) sem plano_assistencial_id. A geração automática de escala está bloqueada para esses pacientes.`,
    route: '/plano-assistencial',
    routeLabel: 'Ver Planos Assistenciais',
    count: items.length,
    items: items.map(p => ({
      label: p.numero_proposta || `Proposta ${p.id.slice(0, 8)}`,
      detail: p.paciente || 'Sem nome',
    })),
  };
};

// ══════════════════════════════════════════════════════════════════════════════
// CHECKS — OPERACIONAL
// ══════════════════════════════════════════════════════════════════════════════

/** Pacientes com status "ativo" que não têm nenhum contrato ativo. */
const checkPacientesSemContrato = async () => {
  const [pacientes, contratos] = await Promise.all([
    safeFetch(() => pb.collection('pacientes').getList(1, 1500, {
      filter: 'status = "ativo"',
      fields: 'id,nome',
      $autoCancel: false,
    }).then(p => p.items)),
    safeFetch(() => _fetchAllPages('contratos', {
      filter: 'status = "vigente"',
      fields: 'paciente_id',
      $autoCancel: false,
    })),
  ]);

  const pacientesComContrato = new Set(contratos.map(c => c.paciente_id).filter(Boolean));
  const semContrato = pacientes.filter(p => !pacientesComContrato.has(p.id));
  if (semContrato.length === 0) return null;
  return {
    id: 'pacientes_sem_contrato',
    severity: 'alto',
    category: 'operacional',
    title: 'Pacientes ativos sem contrato',
    description: `${semContrato.length} paciente(s) ativo(s) sem nenhum contrato ativo. Não serão faturados e a geração de escala está bloqueada.`,
    route: '/pacientes',
    routeLabel: 'Ver Pacientes',
    count: semContrato.length,
    items: semContrato.map(p => ({ label: p.nome || 'Sem nome', detail: 'Sem contrato ativo' })),
  };
};

/** Contratos ativos sem nenhum plano assistencial com status "vigente". */
const checkContratosSemPlanoVigente = async () => {
  const [contratos, planos] = await Promise.all([
    safeFetch(() => _fetchAllPages('contratos', {
      filter: 'status = "vigente"',
      fields: 'id,numero,paciente_id',
      expand: 'paciente_id',
      $autoCancel: false,
    })),
    safeFetch(() => _fetchAllPages('planos_assistenciais', {
      filter: 'status = "vigente"',
      fields: 'contrato_id',
      $autoCancel: false,
    })),
  ]);

  const contratosComPlano = new Set(planos.map(p => p.contrato_id).filter(Boolean));
  const semPlano = contratos.filter(c => !contratosComPlano.has(c.id));
  if (semPlano.length === 0) return null;
  return {
    id: 'contratos_sem_plano_vigente',
    severity: 'alto',
    category: 'operacional',
    title: 'Contratos ativos sem plano assistencial vigente',
    description: `${semPlano.length} contrato(s) ativo(s) sem nenhum plano vigente. A geração automática de escala está bloqueada.`,
    route: '/plano-assistencial',
    routeLabel: 'Ver Planos Assistenciais',
    count: semPlano.length,
    items: semPlano.map(c => ({
      label: c.numero || `Contrato ${c.id.slice(0, 8)}`,
      detail: c.expand?.paciente_id?.nome || 'Paciente não identificado',
    })),
  };
};

/** Planos com status "vigente" que não possuem nenhum item cadastrado. */
const checkPlanosVigentesSemItens = async () => {
  const [planos, itens] = await Promise.all([
    safeFetch(() => _fetchAllPages('planos_assistenciais', {
      filter: 'status = "vigente"',
      fields: 'id,paciente_id',
      expand: 'paciente_id',
      $autoCancel: false,
    })),
    safeFetch(() => _fetchAllPages('plano_itens', {
      fields: 'plano_assistencial_id',
      $autoCancel: false,
    })),
  ]);

  const planosComItens = new Set(itens.map(i => i.plano_assistencial_id).filter(Boolean));
  const semItens = planos.filter(p => !planosComItens.has(p.id));
  if (semItens.length === 0) return null;
  return {
    id: 'planos_vigentes_sem_itens',
    severity: 'alto',
    category: 'operacional',
    title: 'Planos vigentes sem itens',
    description: `${semItens.length} plano(s) vigente(s) sem nenhum item. Nenhuma escala automática será gerada a partir desses planos.`,
    route: '/plano-assistencial',
    routeLabel: 'Ver Planos',
    count: semItens.length,
    items: semItens.map(p => ({
      label: p.expand?.paciente_id?.nome || 'Paciente',
      detail: 'Plano vigente mas vazio',
    })),
  };
};

/** Itens de plano com modalidade "personalizado" mas sem dias da semana definidos. */
const checkItensPersonalizadoSemDias = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('plano_itens', {
      filter: 'modalidade = "personalizado"',
      fields: 'id,plano_assistencial_id,dias_semana',
      $autoCancel: false,
    })
  );
  const semDias = items.filter(i => !Array.isArray(i.dias_semana) || i.dias_semana.length === 0);
  if (semDias.length === 0) return null;
  return {
    id: 'itens_personalizado_sem_dias',
    severity: 'medio',
    category: 'operacional',
    title: 'Itens "personalizado" sem dias da semana',
    description: `${semDias.length} item(ns) com modalidade "personalizado" sem dias_semana configurados. A escala automática ignorará esses itens — revise o Plano Assistencial.`,
    route: '/plano-assistencial',
    routeLabel: 'Ver Planos',
    count: semDias.length,
    items: semDias.slice(0, 20).map(i => ({
      label: `Item ${i.id.slice(0, 8)}`,
      detail: 'Dias da semana não configurados',
    })),
  };
};

/** Atendimentos sem o campo "origem" preenchido (pré-A-5 ou inseridos manualmente sem rastreio). */
const checkAtendimentosSemOrigem = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('atendimentos', {
      filter: 'origem = ""',
      fields: 'id,data,paciente_id',
      sort: '-data',
      $autoCancel: false,
    }) // PERF-SHS-1
  );
  if (items.length === 0) return null;
  return {
    id: 'atendimentos_sem_origem',
    severity: 'medio',
    category: 'operacional',
    title: 'Atendimentos sem origem identificada',
    description: `${items.length} atendimento(s) com campo "origem" vazio. Dificulta rastreabilidade e auditoria do fluxo operacional.`,
    route: '/escala',
    routeLabel: 'Ver Escala',
    count: items.length,
    items: items.slice(0, 20).map(a => ({
      label: a.data ? `Atendimento ${a.data.slice(0, 10)}` : `ID ${a.id.slice(0, 8)}`,
      detail: 'Origem não rastreada',
    })),
  };
};

/** Atendimentos sem paciente_id — registros órfãos que distorcem financeiro e estatísticas. */
const checkAtendimentosSemPaciente = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('atendimentos', {
      filter: 'paciente_id = ""',
      fields: 'id,data',
      sort: '-data',
      $autoCancel: false,
    }) // PERF-SHS-2
  );
  if (items.length === 0) return null;
  return {
    id: 'atendimentos_sem_paciente',
    severity: 'critico',
    category: 'operacional',
    title: 'Atendimentos sem paciente vinculado',
    description: `${items.length} atendimento(s) sem paciente_id. Registros órfãos que distorcem financeiro, escalas e estatísticas operacionais.`,
    route: '/escala',
    routeLabel: 'Ver Escala',
    count: items.length,
    items: items.slice(0, 20).map(a => ({
      label: a.data ? `Atendimento ${a.data.slice(0, 10)}` : `ID ${a.id.slice(0, 8)}`,
      detail: 'Paciente não vinculado — registro órfão',
    })),
  };
};

/** Contratos encerrados/suspensos que ainda possuem plano assistencial vigente. */
const checkContratosEncerradosComPlanoVigente = async () => {
  // BUGFIX-015: a migration 056 (`contrato_ciclo_vida_completo`) removeu
  // "ativo" do enum de `contratos.status` — substituído por "vigente" (com
  // backfill automático de todo registro existente). Este filtro nunca foi
  // atualizado: como nenhum contrato jamais tem `status = "ativo"` (o valor
  // não existe mais), `status != "ativo"` era sempre VERDADEIRO para
  // QUALQUER contrato — inclusive um contrato genuinamente "vigente" com
  // plano vigente, que é o estado SAUDÁVEL normal. Resultado: este check
  // (exibido em `/saude-sistema`, no widget de status do Header — visível
  // em toda página do sistema — e em `/pendencias`) sinalizava falso-
  // positivo para todo contrato vigente ativo com plano vigente, mascarando
  // o sinal real (contratos genuinamente encerrados/suspensos com plano
  // ainda vigente) em meio a alarmes indevidos.
  const [contratos, planos] = await Promise.all([
    safeFetch(() => _fetchAllPages('contratos', {
      filter: 'status != "vigente"',
      fields: 'id,numero,status,paciente_id',
      expand: 'paciente_id',
      $autoCancel: false,
    })),
    safeFetch(() => _fetchAllPages('planos_assistenciais', {
      filter: 'status = "vigente"',
      fields: 'contrato_id',
      $autoCancel: false,
    })),
  ]);

  const contratosComPlanoVigente = new Set(planos.map(p => p.contrato_id).filter(Boolean));
  const inconsistentes = contratos.filter(c => contratosComPlanoVigente.has(c.id));
  if (inconsistentes.length === 0) return null;
  return {
    id: 'contratos_encerrados_com_plano_vigente',
    severity: 'alto',
    category: 'operacional',
    title: 'Contratos inativos com plano ainda vigente',
    description: `${inconsistentes.length} contrato(s) encerrado(s)/suspenso(s) com plano assistencial ainda marcado como "vigente". Pode gerar escalas e cobranças indevidas.`,
    route: '/plano-assistencial',
    routeLabel: 'Corrigir Planos',
    count: inconsistentes.length,
    items: inconsistentes.map(c => ({
      label: c.numero || `Contrato ${c.id.slice(0, 8)}`,
      detail: `Status: ${c.status} | ${c.expand?.paciente_id?.nome || 'Paciente não identificado'}`,
    })),
  };
};

/** Atendimentos futuros com profissional inativo alocado. */
const checkCuidadorasInativasEmAtendimentosFuturos = async () => {
  const hoje = new Date().toISOString().slice(0, 10);
  const [atendimentos, cuidadorasInativas] = await Promise.all([
    safeFetch(() => _fetchAllPages('atendimentos', {
      filter: `data >= "${hoje} 00:00:00"`,
      fields: 'id,data,cuidadora_diurno_id,cuidadora_noturno_id',
      $autoCancel: false,
    })), // PERF-SHS-3 (GL-002-R1 GL002-SAU-003: pagina tudo — antes truncava em 5000)
    safeFetch(() => _fetchAllPages('cuidadoras', {
      filter: 'status != "ativo"',
      fields: 'id,nome',
      $autoCancel: false,
    })), // PERF-SHS-4
  ]);

  const inativasMap = Object.fromEntries(cuidadorasInativas.map(c => [c.id, c.nome]));
  const inativasSet = new Set(Object.keys(inativasMap));

  const problemas = [];
  for (const a of atendimentos) {
    if (a.cuidadora_diurno_id && inativasSet.has(a.cuidadora_diurno_id)) {
      problemas.push({ data: a.data?.slice(0, 10), nome: inativasMap[a.cuidadora_diurno_id], turno: 'Diurno' });
    }
    if (a.cuidadora_noturno_id && inativasSet.has(a.cuidadora_noturno_id)) {
      problemas.push({ data: a.data?.slice(0, 10), nome: inativasMap[a.cuidadora_noturno_id], turno: 'Noturno' });
    }
  }

  if (problemas.length === 0) return null;
  return {
    id: 'cuidadoras_inativas_em_atendimentos_futuros',
    severity: 'alto',
    category: 'operacional',
    title: 'Profissionais inativos em atendimentos futuros',
    description: `${problemas.length} slot(s) de atendimento futuro com profissional inativo alocado. Requer substituição urgente para garantir cobertura.`,
    route: '/escala',
    routeLabel: 'Ver Escala',
    count: problemas.length,
    items: problemas.slice(0, 20).map(p => ({
      label: p.nome || 'Profissional inativo',
      detail: `${p.data || 'Data?'} — Turno ${p.turno}`,
    })),
  };
};

// ══════════════════════════════════════════════════════════════════════════════
// CHECKS — FINANCEIRO
// ══════════════════════════════════════════════════════════════════════════════

/** Contratos ativos sem config_faturamento ativa — nenhum recebimento será gerado. */
const checkContratosSemConfigFaturamento = async () => {
  const [contratos, configs] = await Promise.all([
    safeFetch(() => _fetchAllPages('contratos', {
      filter: 'status = "vigente"',
      fields: 'id,numero,paciente_id',
      expand: 'paciente_id',
      $autoCancel: false,
    })),
    safeFetch(() => _fetchAllPages('config_faturamento', {
      filter: 'ativo = true',
      fields: 'contrato_id',
      $autoCancel: false,
    })),
  ]);

  const contratosComConfig = new Set(configs.map(c => c.contrato_id).filter(Boolean));
  const semConfig = contratos.filter(c => !contratosComConfig.has(c.id));
  if (semConfig.length === 0) return null;
  return {
    id: 'contratos_sem_config_faturamento',
    severity: 'alto',
    category: 'financeiro',
    title: 'Contratos sem configuração de faturamento',
    description: `${semConfig.length} contrato(s) ativo(s) sem config_faturamento ativa. Nenhum recebimento será gerado automaticamente para esses pacientes.`,
    route: '/financeiro-config',
    routeLabel: 'Configuração',
    count: semConfig.length,
    items: semConfig.map(c => ({
      label: c.numero || `Contrato ${c.id.slice(0, 8)}`,
      detail: c.expand?.paciente_id?.nome || 'Paciente não identificado',
    })),
  };
};

/** Profissionais ativos sem config_pagamento — cálculo de pagamento retorna zero. */
const checkCuidadorasSemConfigPagamento = async () => {
  const [cuidadoras, configs] = await Promise.all([
    safeFetch(() => _fetchAllPages('cuidadoras', {
      filter: 'status = "ativo"',
      fields: 'id,nome',
      $autoCancel: false,
    })), // PERF-SHS-5
    safeFetch(() => _fetchAllPages('config_pagamento', {
      filter: 'ativo = true',
      // GL-002 (21/08/2026) — o campo de relação em `config_pagamento` é
      // `profissional_id` (migration de criação da coleção), NUNCA
      // `cuidadora_id`. Pedir um campo inexistente devolvia registros sem
      // nenhuma chave utilizável, deixando o Set abaixo SEMPRE vazio: o check
      // "sem config" acusava 100% dos profissionais ativos (falso positivo) e
      // o check "inativos com config ativa" nunca acusava ninguém (falso
      // negativo). Comprovado em homologação com 50 config_pagamento ativas.
      fields: 'profissional_id',
      $autoCancel: false,
    })),
  ]);

  const cuidadorasComConfig = new Set(configs.map(c => c.profissional_id).filter(Boolean));
  const semConfig = cuidadoras.filter(c => !cuidadorasComConfig.has(c.id));
  if (semConfig.length === 0) return null;
  return {
    id: 'cuidadoras_sem_config_pagamento',
    severity: 'alto',
    category: 'financeiro',
    title: 'Profissionais sem configuração de pagamento',
    description: `${semConfig.length} profissional(is) ativo(s) sem config_pagamento ativa. Os cálculos de pagamento retornarão zero.`,
    route: '/cuidadoras',
    routeLabel: 'Ver Profissionais',
    count: semConfig.length,
    items: semConfig.map(c => ({ label: c.nome || 'Sem nome', detail: 'Sem config. de pagamento ativa' })),
  };
};

/** Recebimentos com valor_receber = 0 — indica config de faturamento incorreta. */
const checkRecebimentosValorZero = async () => {
  const items = await safeFetch(() =>
    _fetchAllPages('recebimentos_clientes', {
      filter: 'valor_receber = 0',
      fields: 'id,mes,paciente_id',
      expand: 'paciente_id',
      sort: '-mes',
      $autoCancel: false,
    }) // PERF-SHS-6
  );
  if (items.length === 0) return null;
  return {
    id: 'recebimentos_valor_zero',
    severity: 'medio',
    category: 'financeiro',
    title: 'Recebimentos com valor zero',
    description: `${items.length} recebimento(s) com valor_receber = 0. Possível config. de faturamento incorreta ou atendimentos sem faturamento lançado.`,
    route: '/recebimentos',
    routeLabel: 'Ver Recebimentos',
    count: items.length,
    items: items.slice(0, 20).map(r => ({
      label: r.expand?.paciente_id?.nome || r.paciente_id?.slice(0, 8) || 'Paciente',
      detail: `Mês: ${r.mes || 'não definido'}`,
    })),
  };
};

// ══════════════════════════════════════════════════════════════════════════════
// CHECKS — GERAL
// ══════════════════════════════════════════════════════════════════════════════

/** Planos assistenciais em rascunho há mais de 7 dias — possivelmente esquecidos. */
const checkPlanosRascunhoAntigos = async () => {
  const limite = new Date();
  limite.setDate(limite.getDate() - 7);
  const dataLimite = limite.toISOString();

  const items = await safeFetch(() =>
    _fetchAllPages('planos_assistenciais', {
      filter: `status = "rascunho" && created <= "${dataLimite}"`,
      fields: 'id,created,paciente_id',
      expand: 'paciente_id',
      sort: 'created',
      $autoCancel: false,
    })
  );
  if (items.length === 0) return null;
  return {
    id: 'planos_rascunho_antigos',
    severity: 'baixo',
    category: 'geral',
    title: 'Planos em rascunho há mais de 7 dias',
    description: `${items.length} plano(s) assistencial(is) em rascunho há mais de uma semana. Verifique se estão esquecidos ou devem ser ativados.`,
    route: '/plano-assistencial',
    routeLabel: 'Ver Planos',
    count: items.length,
    items: items.slice(0, 20).map(p => ({
      label: p.expand?.paciente_id?.nome || 'Paciente',
      detail: `Criado em ${new Date(p.created).toLocaleDateString('pt-BR')}`,
    })),
  };
};

/** Cuidadoras com status diferente de "ativo" que ainda têm config_pagamento ativa. */
const checkCuidadorasInativasComConfigAtiva = async () => {
  const [cuidadoras, configs] = await Promise.all([
    safeFetch(() => _fetchAllPages('cuidadoras', {
      filter: 'status != "ativo"',
      fields: 'id,nome,status',
      $autoCancel: false,
    })), // PERF-SHS-7
    safeFetch(() => _fetchAllPages('config_pagamento', {
      filter: 'ativo = true',
      // GL-002 (21/08/2026) — o campo de relação em `config_pagamento` é
      // `profissional_id` (migration de criação da coleção), NUNCA
      // `cuidadora_id`. Pedir um campo inexistente devolvia registros sem
      // nenhuma chave utilizável, deixando o Set abaixo SEMPRE vazio: o check
      // "sem config" acusava 100% dos profissionais ativos (falso positivo) e
      // o check "inativos com config ativa" nunca acusava ninguém (falso
      // negativo). Comprovado em homologação com 50 config_pagamento ativas.
      fields: 'profissional_id',
      $autoCancel: false,
    })),
  ]);

  const inativasComConfig = new Set(configs.map(c => c.profissional_id).filter(Boolean));
  const inconsistentes = cuidadoras.filter(c => inativasComConfig.has(c.id));
  if (inconsistentes.length === 0) return null;
  return {
    id: 'cuidadoras_inativas_com_config_ativa',
    severity: 'baixo',
    category: 'geral',
    title: 'Profissionais inativos com config. de pagamento ativa',
    description: `${inconsistentes.length} profissional(is) inativo(s) com config_pagamento ainda marcada como ativa. Não causa impacto direto mas pode gerar confusão nos relatórios.`,
    route: '/cuidadoras',
    routeLabel: 'Ver Profissionais',
    count: inconsistentes.length,
    items: inconsistentes.map(c => ({
      label: c.nome || 'Sem nome',
      detail: `Status: ${c.status}`,
    })),
  };
};

// ══════════════════════════════════════════════════════════════════════════════
// RUNNER PRINCIPAL
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Lista de todos os checks disponíveis.
 * Para adicionar um novo check: inclua a função neste array no grupo correto.
 *
 * Grupos futuros planejados (não implementar ainda):
 *   'rh'          → férias, horas extras, competências dos profissionais
 *   'documentos'  → CNH, registros, certidões vencidas por profissional/paciente
 *   'ia'          → qualidade dos dados para alimentar agentes de IA
 *   'compliance'  → LGPD, retenção de dados, logs de acesso
 */
const ALL_CHECKS = [
  // ── Comercial ──
  checkPropostasAprovadas,
  checkPropostasConvertidasSemPaciente,
  checkPropostasConvertidasSemContrato,
  checkPropostasConvertidasSemPlano,
  // ── Operacional ──
  checkPacientesSemContrato,
  checkContratosSemPlanoVigente,
  checkPlanosVigentesSemItens,
  checkItensPersonalizadoSemDias,
  checkAtendimentosSemOrigem,
  checkAtendimentosSemPaciente,
  checkContratosEncerradosComPlanoVigente,
  checkCuidadorasInativasEmAtendimentosFuturos,
  // ── Financeiro ──
  checkContratosSemConfigFaturamento,
  checkCuidadorasSemConfigPagamento,
  checkRecebimentosValorZero,
  // ── Geral ──
  checkPlanosRascunhoAntigos,
  checkCuidadorasInativasComConfigAtiva,
];

// ══════════════════════════════════════════════════════════════════════════════
// SUBCONJUNTO CRÍTICO (HDR-STATUS, 2026-08-01)
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Subconjunto de `ALL_CHECKS` com `severity: 'critico'` — reaproveita as
 * MESMAS funções de check (nenhuma lógica duplicada), apenas restringe quais
 * rodam. Motivo: o Smart Header precisa exibir uma contagem de alarmes
 * críticos sem pagar o custo das 16 verificações completas (que já são
 * documentadas como caras demais para rodar a cada navegação — ver
 * `runHealthCheck` abaixo). Se um novo check crítico for adicionado a
 * `ALL_CHECKS`, adicione-o aqui também.
 */
const CRITICAL_CHECKS = [
  checkPropostasConvertidasSemPaciente,
  checkPropostasConvertidasSemContrato,
  checkPropostasConvertidasSemPlano,
  checkAtendimentosSemPaciente,
];

/**
 * Executa APENAS os checks críticos (4 de 16) em paralelo. Usado pelo
 * contador do Smart Header (`useHeaderStatusCounts`) — não substitui
 * `runHealthCheck`, que continua sendo a auditoria completa da página
 * Saúde do Sistema.
 */
export const runCriticalChecksOnly = async () => {
  const results = await Promise.all(CRITICAL_CHECKS.map(safeCheck));
  return results.filter(Boolean);
};

/**
 * Executa TODAS as verificações em paralelo e retorna os findings encontrados,
 * ordenados por severidade (crítico → alto → médio → baixo).
 *
 * Checks que falham são ignorados silenciosamente (não crash).
 * Checks sem problemas retornam null (filtrado).
 */
export const runHealthCheck = async () => {
  const results = await Promise.all(ALL_CHECKS.map(safeCheck));
  return results
    .filter(Boolean)
    .sort((a, b) => (SEVERITY[a.severity]?.order ?? 99) - (SEVERITY[b.severity]?.order ?? 99));
};

/**
 * Agrupa findings por categoria.
 * @returns {{ comercial?: Finding[], operacional?: Finding[], financeiro?: Finding[], geral?: Finding[] }}
 */
export const groupByCategory = (findings) =>
  findings.reduce((acc, f) => {
    if (!acc[f.category]) acc[f.category] = [];
    acc[f.category].push(f);
    return acc;
  }, {});

/**
 * Conta findings por severidade.
 * @returns {{ critico: number, alto: number, medio: number, baixo: number }}
 */
export const countBySeverity = (findings) =>
  findings.reduce(
    (acc, f) => ({ ...acc, [f.severity]: (acc[f.severity] || 0) + 1 }),
    { critico: 0, alto: 0, medio: 0, baixo: 0 }
  );

/**
 * Retorna o total de itens afetados em todos os findings.
 */
export const totalAffected = (findings) =>
  findings.reduce((s, f) => s + (f.count || 0), 0);
