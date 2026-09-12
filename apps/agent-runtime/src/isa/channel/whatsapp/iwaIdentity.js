// iwaIdentity.js — Missao 014 (WhatsApp Production Readiness + Identity),
// secao 1: IDENTITY.
//
// Resolve `wa_id` (o numero de telefone do remetente no WhatsApp) para uma
// identidade Salutis conhecida — de forma EXPLICITA e AUDITAVEL, nunca por
// inferencia de conteudo de mensagem (enunciado: "NUNCA inferir identidade
// apenas por conteudo da mensagem"). Este modulo e uma camada ANTERIOR a
// `isa/isaIdentity.js` (Missao 011, inalterado) — quando este modulo
// resolve CONHECIDO, ele preenche o campo `identity` do envelope de canal
// exatamente na forma que `isaIdentity.resolverIdentidade` ja aceitava
// desde a Missao 011 (`{tipo, id, organizacaoId}` -> status CONFIRMADO),
// sem precisar alterar nem duplicar aquele modulo.
//
// Por que a resolucao NAO fazia parte da Missao 011/012/013 (contexto): o
// cabecalho de `isaIdentity.js` (Missao 011) e explicito — casar um
// `sender` bruto com um cadastro real "e o tipo de acao que so um agente
// de dominio, sob Policy Layer, deveria fazer" — e ficou PENDENTE ate esta
// missao, que agora implementa essa busca, mas SEMPRE via uma funcao de
// consulta INJETADA (`buscarPorTelefone`), nunca com acesso direto de
// escrita, nunca inferindo, nunca concedendo autorizacao por si so (ver
// `iwaAuthorization.js` — a resolucao de identidade e SEPARADA da decisao
// de autorizar acesso).

export const STATUS_IDENTIDADE_IWA = Object.freeze({
  CONHECIDO: 'CONHECIDO',
  DESCONHECIDO: 'DESCONHECIDO',
  AMBIGUO: 'AMBIGUO',
  DESABILITADO: 'DESABILITADO',
  NAO_AUTORIZADO: 'NAO_AUTORIZADO',
});

/**
 * Normaliza um numero de telefone bruto (com ou sem `+`, espacos,
 * parenteses, traco) para uma string somente-digitos, para comparacao —
 * NUNCA reformata para exibicao, NUNCA assume um DDI implicito (um `wa_id`
 * do WhatsApp ja vem sempre com codigo de pais).
 */
export function normalizarTelefone(bruto) {
  if (!bruto) return '';
  return String(bruto).replace(/\D/g, '');
}

/**
 * Resolve a identidade de um `waId` (numero de telefone bruto do
 * remetente). NUNCA lanca — toda saida e um dos 5 status abaixo, um
 * resultado valido, nao um erro de pipeline (mesmo principio de
 * `isaIdentity.resolverIdentidade`, Missao 011).
 *
 * `config`:
 *   - `listaBloqueada` — array opcional de telefones (normalizados ou nao)
 *     explicitamente proibidos de usar o canal (ex.: numero de teste
 *     interno, numero banido por abuso). Verificado ANTES de qualquer
 *     busca — um numero bloqueado nunca chega a ser procurado no
 *     cadastro. Produz `NAO_AUTORIZADO`.
 *   - `buscarPorTelefone(telefoneNormalizado)` — funcao INJETADA,
 *     assincrona, que devolve um array de correspondencias
 *     `{tipo, id, status, organizacaoId}` (contrato, nunca o registro
 *     completo — ver `iwaIdentity.buscarIdentidadePorTelefonePocketBase`
 *     para a implementacao real de referencia). Se nao configurada, a
 *     resolucao e sempre `DESCONHECIDO` (nunca inventa um match) — este e
 *     o comportamento padrao ate que uma conta tecnica de leitura seja
 *     provisionada (PENDENTE — ver `IWA-IDENTITY.md` §5, decisao
 *     operacional fora do escopo desta missao).
 */
export async function resolverIdentidadeWhatsapp(waId, config = {}) {
  const telefone = normalizarTelefone(waId);

  if (!telefone) {
    return Object.freeze({
      status: STATUS_IDENTIDADE_IWA.DESCONHECIDO,
      tipo: null, id: null, organizacaoId: null,
      motivo: 'wa_id ausente ou vazio',
    });
  }

  const listaBloqueada = Array.isArray(config.listaBloqueada)
    ? config.listaBloqueada.map(normalizarTelefone)
    : [];
  if (listaBloqueada.includes(telefone)) {
    return Object.freeze({
      status: STATUS_IDENTIDADE_IWA.NAO_AUTORIZADO,
      tipo: null, id: null, organizacaoId: null,
      motivo: 'numero explicitamente bloqueado para este canal',
    });
  }

  if (typeof config.buscarPorTelefone !== 'function') {
    return Object.freeze({
      status: STATUS_IDENTIDADE_IWA.DESCONHECIDO,
      tipo: null, id: null, organizacaoId: null,
      motivo: 'busca de identidade nao configurada (buscarPorTelefone ausente) — nunca infere um match',
    });
  }

  let correspondencias;
  try {
    correspondencias = await config.buscarPorTelefone(telefone);
  } catch (erro) {
    // Falha na busca (ex.: PocketBase indisponivel) NUNCA e tratada como
    // "conhecido" nem "nao autorizado" por padrao seguro — cai para
    // DESCONHECIDO, auditavel, nunca mascarada como sucesso.
    return Object.freeze({
      status: STATUS_IDENTIDADE_IWA.DESCONHECIDO,
      tipo: null, id: null, organizacaoId: null,
      motivo: `falha na busca de identidade: ${erro.message}`,
    });
  }

  const lista = Array.isArray(correspondencias) ? correspondencias : [];
  if (lista.length === 0) {
    return Object.freeze({
      status: STATUS_IDENTIDADE_IWA.DESCONHECIDO,
      tipo: null, id: null, organizacaoId: null,
      motivo: 'nenhum cadastro encontrado para este telefone',
    });
  }

  // Mais de UMA entidade distinta (tipo+id) casando o mesmo telefone —
  // nunca escolhe uma "mais provavel", sempre AMBIGUO (enunciado: "NUNCA
  // inferir identidade").
  const chavesUnicas = new Set(lista.map((m) => `${m.tipo}:${m.id}`));
  if (chavesUnicas.size > 1) {
    return Object.freeze({
      status: STATUS_IDENTIDADE_IWA.AMBIGUO,
      tipo: null, id: null, organizacaoId: null,
      motivo: `telefone corresponde a ${chavesUnicas.size} cadastros distintos`,
      candidatos: Object.freeze(lista.map((m) => ({ tipo: m.tipo, id: m.id }))),
    });
  }

  const match = lista[0];
  const desabilitado = match.status != null && match.status !== 'ativo';
  if (desabilitado) {
    return Object.freeze({
      status: STATUS_IDENTIDADE_IWA.DESABILITADO,
      tipo: match.tipo, id: match.id, organizacaoId: match.organizacaoId ?? null,
      motivo: `cadastro encontrado porem com status '${match.status}' (nao ativo)`,
    });
  }

  return Object.freeze({
    status: STATUS_IDENTIDADE_IWA.CONHECIDO,
    tipo: match.tipo, id: match.id, organizacaoId: match.organizacaoId ?? null,
    motivo: null,
  });
}

/**
 * Implementacao REAL de referencia de `buscarPorTelefone`, sobre o mesmo
 * padrao de cliente PocketBase ja usado por IOPS/IESC
 * (`pocketbaseClientOverride.js::criarClienteAgente`) — NUNCA importada
 * nem chamada automaticamente por nenhum bootstrap desta missao (nenhuma
 * conta tecnica de IWA foi provisionada — PENDENTE, decisao operacional,
 * ver `IWA-IDENTITY.md` §5). Busca READ-ONLY, campos minimos
 * (`id,status`) em `clientes` (campos `whatsapp`/`telefone`, CONFIRMADO
 * por leitura de `pb_migrations/1782700000_040_created_clientes.js`),
 * `cuidadoras` e `pacientes` (campo `telefone`, CONFIRMADO por leitura de
 * `pb_migrations/1781330018_011_add_contato_cuidadoras_pacientes.js`) —
 * nunca outros campos (least privilege, mesmo principio de
 * `IESC-SPECIFICATION.md`/Client Guard).
 */
export function buscarIdentidadePorTelefonePocketBase(pb) {
  return async function buscarPorTelefone(telefoneNormalizado) {
    const filtro = `telefone ~ "${telefoneNormalizado}" || whatsapp ~ "${telefoneNormalizado}"`;
    const [clientes, cuidadoras, pacientes] = await Promise.all([
      pb.collection('clientes').getFullList({ filter: filtro, fields: 'id,status' }).catch(() => []),
      pb.collection('cuidadoras').getFullList({ filter: `telefone ~ "${telefoneNormalizado}"`, fields: 'id,status' }).catch(() => []),
      pb.collection('pacientes').getFullList({ filter: `telefone ~ "${telefoneNormalizado}"`, fields: 'id,status' }).catch(() => []),
    ]);
    return [
      ...clientes.map((r) => ({ tipo: 'cliente', id: r.id, status: r.status })),
      ...cuidadoras.map((r) => ({ tipo: 'cuidadora', id: r.id, status: r.status })),
      ...pacientes.map((r) => ({ tipo: 'paciente', id: r.id, status: r.status })),
    ];
  };
}
