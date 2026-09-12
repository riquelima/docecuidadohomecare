// isaRouting.js — Missao 011 (ISA Foundation), etapa 5/8: ROUTING.
//
// Routing DETERMINISTICO (enunciado secao 6: "routing deterministico
// inicial") — casamento lexical de palavras-chave de dominio contra a
// mensagem, SEM nenhuma regra de negocio (o que fazer dentro do dominio e
// sempre responsabilidade do agente de dominio, nunca da ISA). Mesmo
// racional/desenho de `isaIntent.js` — dado, nao logica; extensivel por
// tabela.
//
// Os 7 dominios de agente (mapa oficial, docs/ai/AGENT-HIERARCHY.md,
// docs/ai/AGENT-REGISTRY.md Parte 2) sao os UNICOS que resolvem para um
// `agentId` real. Marketing/RH/Juridico/Administrativo sao reconhecidos
// como PALAVRAS de dominio (o enunciado pede "e futuramente: MARKETING,
// RH, JURIDICO, ADMINISTRATIVO, etc") mas NUNCA resolvem para um agentId
// — essas sao frentes corporativas de IRMA, nunca agentes de dominio sob
// ISA (AGENT-HIERARCHY.md §3; PD-27/GOVERNANCE-FREEZE.md §14: apenas
// registry logico, nunca agente real). Reconhecer a palavra sem resolver
// agente e o que produz o estado UNSUPPORTED abaixo — nao e um bug, e a
// fronteira arquitetural sendo respeitada em codigo.
import { obterAgente } from 'agent-os-core';

export const ESTADOS_ROTEAMENTO = Object.freeze({
  ROUTED: 'ROUTED',
  MULTI_DOMAIN: 'MULTI_DOMAIN',
  NEEDS_CLARIFICATION: 'NEEDS_CLARIFICATION',
  UNSUPPORTED: 'UNSUPPORTED',
});

/** dominio -> agentId real (7 agentes de dominio sob ISA). */
export const MAPA_DOMINIO_AGENTE = Object.freeze({
  CRM: 'ICRM',
  PATIENTS: 'IPAD',
  CONTRACTS: 'ICON',
  DOCUMENTS: 'IDOC',
  SCALE: 'IESC',
  OPERATIONS: 'IOPS',
  FINANCE: 'IFIN',
});

/** dominio (incl. os 4 nao suportados) -> palavras-chave de deteccao. */
export const MAPA_PALAVRAS_DOMINIO = Object.freeze([
  { dominio: 'PATIENTS', palavras: ['paciente', 'plano assistencial', 'evento assistencial'] },
  { dominio: 'CONTRACTS', palavras: ['contrato', 'aditivo', 'reajuste'] },
  { dominio: 'DOCUMENTS', palavras: ['documento', 'declaracao', 'atestado', 'relatorio'] },
  { dominio: 'SCALE', palavras: ['escala', 'grade', 'plantao futuro'] },
  { dominio: 'OPERATIONS', palavras: ['cobertura', 'substituicao', 'plantao', 'falta', 'ausencia'] },
  { dominio: 'FINANCE', palavras: ['financeiro', 'pagamento', 'competencia', 'fatura', 'cobranca', 'pendencia financeira'] },
  { dominio: 'CRM', palavras: ['lead', 'proposta', 'estudo comercial', 'simulacao comercial', 'cliente novo'] },
  // Frentes corporativas de IRMA — reconhecidas, nunca resolvem agentId
  // (ver cabecalho). Mantidas aqui, nao num mapa separado, para que o
  // MESMO scanner de palavras-chave produza UNSUPPORTED de forma
  // uniforme, sem um segundo caminho de codigo.
  { dominio: 'MARKETING', palavras: ['marketing', 'campanha', 'growth'] },
  { dominio: 'RH', palavras: ['recursos humanos', 'contratacao de funcionario', 'folha de pagamento de funcionario'] },
  { dominio: 'JURIDICO', palavras: ['juridico', 'compliance', 'lgpd'] },
  { dominio: 'ADMINISTRATIVO', palavras: ['administrativo', 'suprimentos', 'patrimonio'] },
]);

function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function detectarDominios(mensagem) {
  const texto = normalizarTexto(mensagem);
  const encontrados = [];
  for (const { dominio, palavras } of MAPA_PALAVRAS_DOMINIO) {
    for (const palavra of palavras) {
      if (texto.includes(normalizarTexto(palavra))) {
        encontrados.push(dominio);
        break;
      }
    }
  }
  return encontrados;
}

/**
 * Roteia um envelope ja normalizado (isaIngress.js) para o(s) dominio(s)
 * aplicavel(is). Nunca lanca — um roteamento nao confiavel e um ESTADO
 * (NEEDS_CLARIFICATION), nunca uma excecao (enunciado secao 6: "Nao
 * executar acao quando o routing nao for confiavel" — a NAO-EXECUCAO e
 * modelada como estado explicito, para que o chamador saiba exatamente
 * por que nada foi feito).
 *
 * `destinos` traz, para cada dominio detectado: `dominio`, `agentId`
 * (`null` se for uma frente corporativa/dominio nao suportado por ISA) e
 * `registrado` (true somente se ha um agente REAL no Agent Registry hoje
 * — IOPS/IESC; false para ICRM/IPAD/ICON/IDOC/IFIN, que sao apenas
 * SPECIFICATION ONLY nesta missao, docs/ai/AGENT-REGISTRY.md).
 */
export function rotear(envelope) {
  const dominiosDetectados = detectarDominios(envelope && envelope.message);

  if (dominiosDetectados.length === 0) {
    return Object.freeze({
      estado: ESTADOS_ROTEAMENTO.NEEDS_CLARIFICATION,
      destinos: Object.freeze([]),
      motivo: 'nenhuma palavra-chave de dominio reconhecida na mensagem',
    });
  }

  const destinos = dominiosDetectados.map((dominio) => {
    const agentId = MAPA_DOMINIO_AGENTE[dominio] || null;
    const registrado = agentId ? Boolean(obterAgente(agentId)) : false;
    return Object.freeze({ dominio, agentId, registrado });
  });

  const algumSuportado = destinos.some((d) => d.agentId !== null);
  if (!algumSuportado) {
    return Object.freeze({
      estado: ESTADOS_ROTEAMENTO.UNSUPPORTED,
      destinos: Object.freeze(destinos),
      motivo: 'dominio(s) reconhecido(s) sao frente(s) corporativa(s) de IRMA, nao agente(s) de dominio sob ISA (AGENT-HIERARCHY.md §3)',
    });
  }

  const suportados = destinos.filter((d) => d.agentId !== null);
  return Object.freeze({
    estado: suportados.length > 1 ? ESTADOS_ROTEAMENTO.MULTI_DOMAIN : ESTADOS_ROTEAMENTO.ROUTED,
    destinos: Object.freeze(suportados),
  });
}
