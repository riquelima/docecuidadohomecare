/**
 * documentContextBuilder.js — Construtor genérico e extensível de contexto de documentos
 * Sprint 8.1 — Consolidação do Motor Documental
 *
 * PRINCÍPIO:
 *   Nenhuma regra específica por tipo de documento.
 *   O engine não sabe se está gerando um Contrato, Plano Assistencial ou Relatório.
 *   O contexto é construído a partir de namespaces configurados externamente.
 *
 * EXTENSIBILIDADE:
 *   Para suportar um novo tipo de entidade (ex: "plano_assistencial"):
 *   1. Adicionar entrada em NAMESPACE_CONFIG
 *   2. Adicionar o namespace no catálogo dinâmico (placeholderCatalogService.js —
 *      schemaInspector.js foi removido por consumo zero na DDS-1/B14, nunca
 *      foi o catálogo real usado em produção).
 *   Zero alterações no documentEngine.js.
 *
 * FLUXO:
 *   buildContexto({ pacienteId, profissionalId, contratoId, ... })
 *   → carrega cada namespace configurado
 *   → deriva namespaces calculados (responsavel, cliente)
 *   → formata campos de data
 *   → retorna contexto estruturado pronto para resolverPlaceholders()
 */

import pb from '@/lib/pocketbaseClient';
import { COMPANY_NAME } from '@/lib/branding';

// ── Formatadores ──────────────────────────────────────────────────────────────

const formatarData = (dataStr) => {
  if (!dataStr) return '';
  try {
    const d = new Date(dataStr);
    if (isNaN(d.getTime())) return dataStr;
    return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch {
    return String(dataStr);
  }
};

const gerarNamespaceData = () => {
  const d = new Date();
  return {
    hoje:         d.toLocaleDateString('pt-BR'),
    hoje_extenso: d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    mes_atual:    d.toLocaleDateString('pt-BR', { month: 'long' }),
    mes_ano:      d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
    ano:          String(d.getFullYear()),
    iso:          d.toISOString().slice(0, 10),
  };
};

// ── Namespace derivado: responsavel ───────────────────────────────────────────
// Placeholder `{{responsavel.*}}` — categoria "Dados Cadastrais" da DEC-009
// (nome/cpf/telefone/whatsapp/email do responsável financeiro). Confirmado por
// auditoria de todos os templates seed (Fase C1, Grupo 3, 2026-07-14): é o
// namespace usado por ~100% dos templates ativos (236 ocorrências em 11
// arquivos de seed) — `{{responsavel_financeiro.*}}` (abaixo, Snapshot
// Jurídico) aparece só no template original da Sprint 9, já substituído pelo
// "conteúdo v2" (migration 088), sem nenhum consumidor vivo hoje.
//
// Fonte Oficial (DEC-009): `clientes` (cadastro/contato), via `paciente.cliente_id`.
// `pacientes.responsavel_financeiro/cpf_responsavel/telefone_responsavel/
// whatsapp_responsavel/email_responsavel` viram fallback legado — usado só
// quando o paciente não tem `cliente_id` (fora da Jornada Oficial, ex.:
// cadastro antigo) ou quando a busca do Cliente falhar (fail-open, nunca
// bloqueia a geração do documento).
// BUG CORRIGIDO (2026-07-11): lia 'nome_responsavel', campo que nunca existiu
// em `pacientes` (sempre resolvia vazio) — o campo real é 'responsavel_financeiro'.
//
// `parentesco` continua vindo de `pacientes.parentesco_cliente` — o próprio
// DOMAIN_MODEL_CRM.md §4 documenta que o parentesco vive na RELAÇÃO (no
// Paciente), não no Cliente; não faz parte deste grupo de consolidação.
const derivarResponsavelLegado = (paciente) => ({
  nome:       paciente?.responsavel_financeiro || '',
  cpf:        paciente?.cpf_responsavel        || '',
  telefone:   paciente?.telefone_responsavel   || '',
  whatsapp:   paciente?.whatsapp_responsavel   || '',
  email:      paciente?.email_responsavel      || '',
  parentesco: paciente?.parentesco_cliente || paciente?.parentesco_responsavel || '',
});

const derivarResponsavel = async (paciente) => {
  const legado = derivarResponsavelLegado(paciente);
  if (!paciente?.cliente_id) return legado; // sem Cliente vinculado — fallback legado

  try {
    const cliente = await pb.collection('clientes').getOne(paciente.cliente_id, { $autoCancel: false });
    return {
      nome:       cliente.nome     || legado.nome,
      cpf:        cliente.cpf_cnpj || legado.cpf,
      telefone:   cliente.telefone || legado.telefone,
      whatsapp:   cliente.whatsapp || legado.whatsapp,
      email:      cliente.email    || legado.email,
      parentesco: legado.parentesco, // sempre de pacientes.parentesco_cliente (ver comentário acima)
    };
  } catch (err) {
    console.warn('[documentContextBuilder] Falha ao buscar cliente vinculado (Fase C1, Grupo 3), usando fallback legado:', err.message);
    return legado; // fail-open — nunca bloqueia a geração do documento
  }
};

// ── Formatadores de valor monetário ──────────────────────────────────────────
const formatarBRL = (valor) => {
  if (valor === null || valor === undefined || valor === '') return '—';
  const num = Number(valor);
  if (isNaN(num)) return String(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
};

const FORMA_COBRANCA_LABELS = {
  mensal:    'Mensal',
  quinzenal: 'Quinzenal',
  semanal:   'Semanal',
  diario:    'Diário',
  avulso:    'Avulso (por plantão)',
};

// ── Namespace derivado: valores (do contrato) ─────────────────────────────────
// Expõe valores formatados em BRL, rótulo da forma de cobrança e dia de vencimento.
const derivarValores = (contrato) => ({
  mensal_formatado:     formatarBRL(contrato?.valor_mensal),
  diario_formatado:     formatarBRL(contrato?.valor_diario),
  forma_cobranca_label: FORMA_COBRANCA_LABELS[contrato?.forma_cobranca] || contrato?.forma_cobranca || '—',
  dia_vencimento:       String(contrato?.dia_vencimento || ''),
});

// ── Namespace derivado: responsavel_financeiro (do contrato) ──────────────────
// O responsável financeiro é o cliente_pagador no cadastro do contrato.
// Future: adicionar cpf_responsavel_financeiro ao collection contratos.
const derivarResponsavelFinanceiro = (contrato) => ({
  nome: contrato?.cliente_pagador              || '',
  cpf:  contrato?.cpf_responsavel_financeiro   || '',
});

// ── Processadores por namespace ───────────────────────────────────────────────
// Cada entrada define como carregar e transformar os dados do namespace.

const NAMESPACE_CONFIG = {
  paciente: {
    collection: 'pacientes',
    idParam: 'pacienteId',
    // Após carregar, deriva namespaces adicionais
    // Fase C1 (Grupo 3): assíncrono porque derivarResponsavel agora busca o
    // Cliente vinculado (paciente.cliente_id) como Fonte Oficial.
    aposCarregar: async (registro, contexto) => {
      contexto.cliente     = registro;       // alias
      contexto.responsavel = await derivarResponsavel(registro);
    },
  },
  profissional: {
    collection: 'cuidadoras',
    idParam: 'profissionalId',
  },
  contrato: {
    collection: 'contratos',
    idParam: 'contratoId',
    // Formata campos de data e numéricos antes de adicionar ao contexto.
    // 'data_inicio'/'data_fim' são ALIASES de vigencia_inicio/vigencia_fim —
    // corrigido (2026-07-11): templates reais usam {{CONTRATO.DATA_INICIO}}/
    // {{CONTRATO.DATA_FIM}}, mas o campo real na collection é vigencia_*;
    // sempre resolviam vazio. Mantém vigencia_inicio/vigencia_fim intactos
    // (não quebra nada que já lê esses nomes) e soma os aliases + valores
    // monetários já formatados em BRL direto no namespace CONTRATO (evita
    // depender de VALORES.* em todo template).
    transformar: (registro) => ({
      ...registro,
      vigencia_inicio:        formatarData(registro.vigencia_inicio),
      vigencia_fim:           formatarData(registro.vigencia_fim),
      data_inicio:            formatarData(registro.vigencia_inicio),
      data_fim:                formatarData(registro.vigencia_fim),
      valor_mensal_formatado: formatarBRL(registro.valor_mensal),
      valor_diario_formatado: formatarBRL(registro.valor_diario),
      valor_fixo_formatado:   formatarBRL(registro.valor_fixo),
    }),
    // Após carregar, deriva os namespaces calculados a partir dos dados do contrato
    aposCarregar: (dados, contexto) => {
      // Namespace 'valores' — versões formatadas dos campos financeiros
      contexto.valores = derivarValores(dados);

      // Namespace 'responsavel_financeiro' — pessoa que responde financeiramente
      // Mapeado a partir de 'cliente_pagador' (texto) e 'cpf_responsavel_financeiro'
      contexto.responsavel_financeiro = derivarResponsavelFinanceiro(dados);
    },
  },
  // ── Grupos adicionados na Sprint 11 — Fase 3 (Template Registry, TAREFA 1) ──
  pad: {
    collection: 'planos_assistenciais',
    idParam: 'padId',
  },
  // 'financeiro' não tem ID próprio no template — é resolvido a partir do
  // contrato (contratoId), buscando a config_faturamento vinculada. Usa
  // `single` (getList com filtro, pega o 1º item) em vez de `getOne`, pois
  // config_faturamento não é indexada pelo id do contrato.
  financeiro: {
    collection: 'config_faturamento',
    idParam: 'contratoId',
    single: true,
    filtroFn: (id) => `contrato_id = "${id}"`,
  },
  // 'escala' é uma lista (os atendimentos/plantões de um paciente), não um
  // registro único — mesmo padrão já previsto no comentário de
  // 'equipamento_lista' que existia aqui antes desta sprint.
  escala: {
    collection: 'atendimentos',
    idParam: 'pacienteId',
    fetchLista: true,
    filtroFn: (id) => `paciente_id = "${id}"`,
  },
  // ── Namespace LEAD — Sprint Fluxo 001 (CRM → Proposta → Contrato) ──────────
  // Permite construir contexto de documento a partir de um Lead, antes de
  // existir Paciente/Contrato (ex.: gerar automaticamente o documento da
  // Proposta Comercial no momento em que o rascunho é criado).
  lead: {
    collection: 'leads',
    idParam: 'leadId',
  },
  // ── Namespace PROPOSTA — TASK-CRM-008 ──────────────────────────────────────
  // Não existia namespace nenhum para Proposta — {{PROPOSTA.*}} sempre
  // resolvia vazio em todo documento (inclusive no template oficial "Proposta
  // Comercial"). Passthrough cru + campos formatados (datas pt-BR, valor BRL)
  // + 'numero' como alias de 'numero_proposta' (nome mais curto/natural pra
  // usar em template).
  proposta: {
    collection: 'propostas',
    idParam: 'propostaId',
    transformar: (registro) => ({
      ...registro,
      numero:                registro.numero_proposta || '',
      data_emissao:           formatarData(registro.data_emissao),
      validade:                formatarData(registro.validade),
      inicio_previsto_atendimento: formatarData(registro.inicio_previsto_atendimento),
      valor_total_formatado:  formatarBRL(registro.valor_total),
      valor_mensal_formatado: formatarBRL(registro.valor_mensal),
      valor_por_periodo_formatado: formatarBRL(registro.valor_por_periodo),
      valor_por_ciclo_formatado:   formatarBRL(registro.valor_por_ciclo),
    }),
  },
  // Futuros namespaces (adicionar aqui sem alterar o engine):
  // evolucao: { collection: 'evolucoes', idParam: 'evolucaoId' },
};

// ── Namespace EMPRESA — carregado de `organization_settings` ──────────────────
// BUG CORRIGIDO (2026-07-11): antes hardcodava tudo exceto nome/razao_social
// como string vazia fixa e nunca consultava o PocketBase, mesmo já existindo
// a collection `organization_settings` (migration 065) com os dados reais
// (name/trade_name/phone/email/address(json)/document). CNPJ/endereço/
// telefone/e-mail sempre resolviam vazio em todo documento gerado.
const carregarNamespaceEmpresa = async () => {
  const base = {
    nome:                 COMPANY_NAME,
    nome_fantasia:        COMPANY_NAME, // alias — cabeçalho premium (migration 077) usa {{EMPRESA.NOME_FANTASIA}}
    razao_social:         COMPANY_NAME,
    cnpj:                 '',
    endereco:              '',
    telefone:              '',
    email:                 '',
    site:                  '',
    responsavel:           '',
    cpf_responsavel:       '',
  };
  try {
    // ONDA 2 (2026-08-25): requestKey:null, não $autoCancel:false —
    // getFirstListItem pré-define seu próprio requestKey no SDK do
    // PocketBase, tornando $autoCancel:false inoperante nesse método (ver
    // causa raiz completa em escalasService.js e docs/hardening/pocketbase/).
    const org = await pb.collection('organization_settings').getFirstListItem('slug = "main"', { requestKey: null });
    const end = org.address && typeof org.address === 'object' ? org.address : {};
    const enderecoFormatado = [end.logradouro, end.numero, end.complemento, end.bairro]
      .filter(Boolean).join(', ') || '';
    const cidadeUf = [end.cidade, end.uf].filter(Boolean).join('/');
    return {
      nome:            org.trade_name || org.name || COMPANY_NAME,
      nome_fantasia:   org.trade_name || org.name || COMPANY_NAME,
      razao_social:    org.name || COMPANY_NAME,
      cnpj:            org.document || '',
      endereco:        [enderecoFormatado, end.cep ? `CEP ${end.cep}` : '', cidadeUf].filter(Boolean).join(' — '),
      telefone:        org.phone || '',
      email:           org.email || '',
      site:            org.site || '',
      responsavel:     org.responsavel_legal || '',
      cpf_responsavel: org.cpf_responsavel_legal || '',
    };
  } catch (err) {
    console.warn('[documentContextBuilder] Falha ao carregar organization_settings, usando fallback:', err.message);
    return base;
  }
};

// ── Construtor principal ──────────────────────────────────────────────────────

/**
 * Constrói o objeto de contexto para resolução de placeholders.
 * Todos os parâmetros são opcionais — apenas os IDs fornecidos geram
 * chamadas ao PocketBase.
 *
 * @param {Object} params - Mapa de paramId → valor
 *   Parâmetros suportados: pacienteId, profissionalId, contratoId, padId, leadId, propostaId
 *   Parâmetros futuros: evolucaoId, etc.
 * @param {Object} [opcoesExtras] - Namespaces extras para injetar diretamente no contexto
 *   Útil para testes ou para injetar dados calculados externamente.
 * @returns {Promise<Object>} Contexto estruturado por namespace
 */
export const buildContexto = async (params = {}, opcoesExtras = {}) => {
  const contexto = {};

  // ── Namespaces sempre presentes ────────────────────────────────────────────
  contexto.data    = gerarNamespaceData();
  contexto.empresa = await carregarNamespaceEmpresa();
  // Sprint 11 — Fase 3 (TAREFA 1): grupo 'sistema' — sempre presente, computado
  // (não tem collection própria, mesmo padrão de 'data'/'empresa').
  contexto.sistema = {
    nome:          'Salutis Care OS',
    usuario_atual: pb.authStore.model?.name || pb.authStore.model?.email || 'sistema',
    data_geracao:  new Date().toLocaleString('pt-BR'),
  };

  // ── Namespaces dinâmicos (baseados nos parâmetros fornecidos) ──────────────
  const promessas = Object.entries(NAMESPACE_CONFIG).map(async ([namespace, config]) => {
    const idValue = params[config.idParam];
    if (!idValue) return; // namespace não solicitado

    try {
      let registro;

      if (config.fetchLista) {
        // Namespace de lista (ex: atendimentos/escala de um paciente)
        const filtro = config.filtroFn ? config.filtroFn(idValue) : '';
        const itens = await pb.collection(config.collection).getFullList({
          filter: filtro,
          $autoCancel: false,
        });
        registro = itens; // array
      } else if (config.single) {
        // Namespace de registro único, mas localizado por filtro (não pelo
        // próprio id) — ex: 'financeiro' localizado por contrato_id.
        // Sprint 11 — Fase 3.
        const filtro = config.filtroFn ? config.filtroFn(idValue) : '';
        const { items } = await pb.collection(config.collection).getList(1, 1, {
          filter: filtro,
          $autoCancel: false,
        });
        registro = items[0] || {};
      } else {
        // Namespace de registro único, localizado pelo próprio id
        registro = await pb.collection(config.collection).getOne(idValue, {
          $autoCancel: false,
        });
      }

      // Transformar dados se necessário
      const dados = config.transformar ? config.transformar(registro) : registro;

      contexto[namespace] = dados;

      // Pós-processamento (alias e namespaces derivados)
      if (config.aposCarregar) {
        await config.aposCarregar(dados, contexto);
      }
    } catch (err) {
      // Falha silenciosa por namespace — não bloquear geração por dado ausente
      console.warn(`[documentContextBuilder] Falha ao carregar namespace '${namespace}' (id=${params[config.idParam]}):`, err.message);
    }
  });

  await Promise.all(promessas);

  // ── Injetar opções extras (para testes / dados externos) ──────────────────
  Object.assign(contexto, opcoesExtras);

  return contexto;
};
