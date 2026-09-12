// isaIdentity.js — Missao 011 (ISA Foundation), etapa 2/8: IDENTITY
// RESOLUTION.
//
// Determina QUEM esta solicitando, a partir SOMENTE do que o envelope de
// ingress ja trouxe como evidencia — nunca por inferencia (enunciado,
// secao 3: "Nao inferir identidade sem evidencia"). Este modulo NAO
// concede nenhuma permissao — `nivelAutorizacaoSugerido` e um metadado
// descritivo para roteamento/observabilidade; a decisao real de acesso
// continua exclusivamente do Policy/Permission Layer (agent-os-core),
// aplicada quando um agente de dominio de fato tenta ler/escrever algo.
//
// Classificacao de confianca (mesma convencao usada em toda a
// documentacao desta missao — CONFIRMADO/INFERIDO/PENDENTE):
//   CONFIRMADO — o chamador ja entregou `identity` explicita e estruturada
//     (ex.: apos autenticacao ja feita por um canal — API/Portal com
//     sessao). A ISA aceita como esta, sem reprocessar.
//   PENDENTE — so ha um `sender` bruto (endereco de canal: telefone,
//     e-mail, ...), sem identidade resolvida. A ISA NAO tenta casar isso
//     com um cadastro real nesta fundacao (exigiria consultar
//     Cliente/Cuidadora/Paciente — fora do escopo desta missao, e o tipo
//     de acao que so um agente de dominio, sob Policy Layer, deveria
//     fazer). Fica PENDENTE, explicitamente.
//   PENDENTE (anonimo) — nem `identity` nem `sender`. Evento de sistema ou
//     canal que nao carrega remetente identificavel.
export const STATUS_IDENTIDADE = Object.freeze({
  CONFIRMADO: 'CONFIRMADO',
  PENDENTE: 'PENDENTE',
});

export const TIPOS_ENTIDADE_CONHECIDOS = Object.freeze([
  'cliente', 'cuidadora', 'paciente', 'profissional', 'colaborador', 'sistema',
]);

/**
 * Resolve a identidade de um envelope de ingress ja normalizado
 * (isaIngress.js). Retorna um objeto imutavel — nunca lanca (identidade
 * desconhecida e um resultado valido, PENDENTE, nao um erro de pipeline).
 */
export function resolverIdentidade(envelope) {
  const identity = envelope && envelope.identity;
  const sender = envelope && envelope.sender;

  if (identity && typeof identity === 'object' && identity.tipo && identity.id) {
    const tipoReconhecido = TIPOS_ENTIDADE_CONHECIDOS.includes(identity.tipo);
    return Object.freeze({
      status: STATUS_IDENTIDADE.CONFIRMADO,
      tipo: identity.tipo,
      tipoReconhecido,
      id: identity.id,
      organizacaoId: identity.organizacaoId ?? null,
      anonimo: false,
      // Sugestao apenas — nunca usada como concessao de acesso real (ver
      // cabecalho deste arquivo). Tipo nao reconhecido nunca sugere nivel
      // elevado, mesmo que o chamador tenha informado um `id`.
      nivelAutorizacaoSugerido: tipoReconhecido ? 'PADRAO' : 'MINIMO',
    });
  }

  if (sender) {
    return Object.freeze({
      status: STATUS_IDENTIDADE.PENDENTE,
      tipo: 'DESCONHECIDO',
      tipoReconhecido: false,
      id: null,
      organizacaoId: null,
      anonimo: false,
      senderBruto: typeof sender === 'string' ? sender : JSON.stringify(sender),
      nivelAutorizacaoSugerido: 'MINIMO',
      motivo: 'sender presente mas sem identity resolvida — ISA nao infere identidade sem evidencia',
    });
  }

  return Object.freeze({
    status: STATUS_IDENTIDADE.PENDENTE,
    tipo: 'DESCONHECIDO',
    tipoReconhecido: false,
    id: null,
    organizacaoId: null,
    anonimo: true,
    nivelAutorizacaoSugerido: 'MINIMO',
    motivo: 'nenhum sender/identity no envelope (evento de sistema ou canal sem remetente identificavel)',
  });
}
