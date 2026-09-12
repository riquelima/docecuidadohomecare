/**
 * documentos-sdp/context-builder · index.js
 *
 * B13 - Fase 4A - Etapa 3: Context Builder OFICIAL da SDP. Fecha o Bloqueio B
 * (parte 2) do B13_CUTOVER.md - "nenhum Context Builder de dados reais
 * existe para a SDP; documentContextBuilder.js legado e hoje o unico codigo
 * que faz isso, sem equivalente na SDP".
 *
 * Vive fora de `lib/sdp/` (SC-ARQ-02 . CT-04, mesmo padrao de fronteira de
 * `registry-persistencia/`) - importa exclusivamente a fachada publica
 * `@/lib/sdp` (nao importa `engine|dds|platform` diretamente). Recebe um
 * cliente PocketBase ja conectado via injecao de dependencia (`{ pb }`),
 * nunca importa `@/lib/pocketbaseClient` fixo - permite testar com um fake
 * (mesmo espirito de `registry-persistencia.test.js`) sem tocar pb_data.
 *
 * DIFERENCA ARQUITETURAL DELIBERADA em relacao ao `documentContextBuilder.js`
 * legado (achado documentado no B13_IMPLANTACAO_SDP.md):
 *
 * 1. NUNCA monta o namespace `empresa`. Na SDP, `empresa` vem
 *    EXCLUSIVAMENTE do CompanyTheme via `montarContexto(contexto, marca)`
 *    (SC-FUND-02, `engine/document-api/index.js`) - o proprio `SDP.generate`
 *    ja mescla esse namespace automaticamente a partir de `opcoes.marca`.
 *    Um Context Builder que buscasse `organization_settings` e escrevesse
 *    `contexto.empresa` diretamente duplicaria uma fonte que a arquitetura
 *    da SDP declara unica - por isso este modulo nao expoe nenhuma funcao
 *    `montarContextoEmpresa`.
 * 2. NUNCA pre-formata valores monetarios/datas para string de exibicao
 *    (o legado faz `formatarBRL(contrato.valor_mensal)` -> "R$ 4.200,00").
 *    Os 56 templates da SDP (Batches 0-4) esperam valores CRUS no contexto
 *    (numero puro para `tipoDado: 'moeda'`, string DD/MM/AAAA ou ISO para
 *    `tipoDado: 'data'`) - a formatacao de exibicao e responsabilidade do
 *    Formatting Engine (`engine/formatting/`), aplicada em tempo de
 *    resolucao de placeholder, nunca antes. Pre-formatar aqui causaria
 *    `ERR_PLACEHOLDER_TIPO` (mesmo erro documentado em todos os relatorios
 *    de batch quando um `contexto.js` de teste continha string pre-formatada
 *    num campo `tipoDado: 'moeda'`).
 * 3. NUNCA falha silenciosamente (`console.warn` + fallback, como o
 *    legado). Cada `montarContexto<Dominio>` propaga o erro do PocketBase
 *    para o chamador - decidir se a falha de um dominio deve ser fatal ou
 *    tolerada e responsabilidade explicita do CONSUMIDOR (ex.: um mapper de
 *    template pode decidir omitir um campo opcional), nunca uma decisao
 *    silenciosa dentro do builder.
 *
 * Campos e nomes de collection espelham fielmente os ja usados pelo
 * `documentContextBuilder.js` legado (fonte de verdade do dominio de
 * negocio hoje) - nenhuma regra de negocio nova foi inventada aqui.
 */

/** Namespace PACIENTE + derivado RESPONSAVEL (Fonte Oficial: `clientes` via `paciente.cliente_id`, DEC-009). */
export async function montarContextoPaciente(pb, pacienteId) {
  if (!pacienteId) return {};
  const paciente = await pb.collection('pacientes').getOne(pacienteId, { $autoCancel: false });

  let responsavel = {
    nome: paciente.responsavel_financeiro || '',
    cpf: paciente.cpf_responsavel || '',
    telefone: paciente.telefone_responsavel || '',
    whatsapp: paciente.whatsapp_responsavel || '',
    email: paciente.email_responsavel || '',
    parentesco: paciente.parentesco_cliente || paciente.parentesco_responsavel || '',
  };

  if (paciente.cliente_id) {
    const cliente = await pb.collection('clientes').getOne(paciente.cliente_id, { $autoCancel: false });
    responsavel = {
      nome: cliente.nome || responsavel.nome,
      cpf: cliente.cpf_cnpj || responsavel.cpf,
      telefone: cliente.telefone || responsavel.telefone,
      whatsapp: cliente.whatsapp || responsavel.whatsapp,
      email: cliente.email || responsavel.email,
      parentesco: responsavel.parentesco,
    };
  }

  return { paciente, responsavel };
}

/** Namespace PROFISSIONAL (`cuidadoras`). */
export async function montarContextoProfissional(pb, profissionalId) {
  if (!profissionalId) return {};
  const profissional = await pb.collection('cuidadoras').getOne(profissionalId, { $autoCancel: false });
  return { profissional };
}

/** Namespace CONTRATO + derivado RESPONSAVEL_FINANCEIRO (valores CRUS, nunca formatados aqui). */
export async function montarContextoContrato(pb, contratoId) {
  if (!contratoId) return {};
  const contrato = await pb.collection('contratos').getOne(contratoId, { $autoCancel: false });

  const responsavelFinanceiro = {
    nome: contrato.cliente_pagador || '',
    cpf: contrato.cpf_responsavel_financeiro || '',
  };

  return { contrato, responsavel_financeiro: responsavelFinanceiro };
}

/** Namespace LEAD (`leads`). */
export async function montarContextoLead(pb, leadId) {
  if (!leadId) return {};
  const lead = await pb.collection('leads').getOne(leadId, { $autoCancel: false });
  return { lead };
}

/** Namespace PROPOSTA (`propostas`) — passthrough cru, sem formatação de exibição. */
export async function montarContextoProposta(pb, propostaId) {
  if (!propostaId) return {};
  const proposta = await pb.collection('propostas').getOne(propostaId, { $autoCancel: false });
  return { proposta };
}

/** Namespace FINANCEIRO (`config_faturamento`, localizado por `contrato_id` — não tem ID próprio). */
export async function montarContextoFinanceiro(pb, contratoId) {
  if (!contratoId) return {};
  const { items } = await pb.collection('config_faturamento').getList(1, 1, {
    filter: `contrato_id = "${contratoId}"`,
    $autoCancel: false,
  });
  return { financeiro: items[0] || {} };
}

/**
 * Namespace USUARIO — não busca collection nenhuma (equivalente ao `sistema`
 * do legado, mas sem o nome fixo "Salutis Care OS" hardcoded — quem gera o
 * documento informa o usuário autenticado, mesmo padrão de `pb.authStore`
 * já usado nas telas reais).
 */
export function montarContextoUsuario(usuarioAutenticado) {
  if (!usuarioAutenticado) return {};
  return {
    usuario: {
      nome: usuarioAutenticado.name || usuarioAutenticado.email || '',
      email: usuarioAutenticado.email || '',
    },
  };
}

/**
 * Orquestrador — monta o contexto RAW multi-domínio a partir dos IDs de
 * negócio informados (só busca o que for pedido, mesmo espírito do
 * `buildContexto` legado). NÃO inclui `empresa` (ver nota de arquitetura no
 * topo do arquivo) e NÃO é, por si só, o `contexto` final que
 * `SDP.generate(templateRef, contexto, opcoes)` espera — cada template tem
 * seu próprio namespace de negócio (`{{cobranca.*}}`, `{{contratoPrestador.*}}`
 * etc., ver Batches 0-4); este contexto RAW é a matéria-prima que um MAPPER
 * por template (ver `mappers/`) projeta para o formato específico daquele
 * template. Erros de domínios individuais propagam — não há fallback
 * silencioso (ver nota de arquitetura, ponto 3).
 */
export async function montarContextoDocumental(pb, { pacienteId, profissionalId, contratoId, leadId, propostaId, financeiroDeContratoId, usuarioAutenticado } = {}) {
  const [paciente, profissional, contrato, lead, proposta, financeiro] = await Promise.all([
    montarContextoPaciente(pb, pacienteId),
    montarContextoProfissional(pb, profissionalId),
    montarContextoContrato(pb, contratoId),
    montarContextoLead(pb, leadId),
    montarContextoProposta(pb, propostaId),
    montarContextoFinanceiro(pb, financeiroDeContratoId ?? contratoId),
  ]);
  const usuario = montarContextoUsuario(usuarioAutenticado);

  return { ...paciente, ...profissional, ...contrato, ...lead, ...proposta, ...financeiro, ...usuario };
}
