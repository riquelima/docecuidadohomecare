// isaEntity.js — Missao 020 (Intent -> Tool Routing + ISA Orchestration).
// Atualizado na Missao 022 (Workflow Decision Engine, PD-50): adicao
// ADITIVA de ESCALA/COBERTURA (necessarias para o Caso B do enunciado
// secao 10 — "Verifique o paciente e diga se a escala esta coberta" —
// que so pode ser reconhecido como multi-entidade se ISA souber
// classificar 'escala'/'cobertura' como entidades de negocio, do mesmo
// jeito que ja classifica 'paciente'). Nenhuma entidade pre-existente foi
// removida ou renomeada.
//
// Classificacao de ENTIDADE DE NEGOCIO puramente lexical (mesmo desenho de
// `isaIntent.js`: nenhum LLM, nenhuma regra de negocio dentro do
// classificador — ele so reconhece QUE PALAVRA de entidade apareceu na
// mensagem, nunca decide o que fazer com ela). Generico por desenho:
// `CATALOGO_ENTIDADES` e um array de dado (`{ entity, palavrasChave }`),
// nao logica — adicionar uma entidade nova (para um agente de dominio
// futuro) e uma alteracao de dado.
//
// DIFERENCA DELIBERADA em relacao a `isaIntent.js::classificarIntencao`
// (que para na PRIMEIRA correspondencia): `classificarEntidades` retorna
// TODAS as entidades encontradas na mensagem (nunca so a primeira) —
// mesmo racional de `isaRouting.js::detectarDominios`. Isso e necessario
// porque uma mensagem multi-dominio real (enunciado, secao 6 — "Mostre a
// proposta e o contrato.") menciona MAIS de uma entidade ao mesmo tempo,
// uma por dominio invocado; `isaToolSelection.js` intersecta esse array
// com as entidades que cada agente de dominio realmente conhece (nunca o
// oposto).
//
// As entidades aqui SO existem porque ha, hoje, uma tool real que as
// declara (`iconTools.js`/`ipadTools.js`/`icrmTools.js`/
// `patientFlowTools.js`, Tool Capability Model — `agent-os-core::registrarTool`,
// Missao 020) OU porque um workflow IMPLEMENTED (Missao 022,
// `isaWorkflowExamples.js`) as declara em seu capability. Nao ha nenhuma
// entidade "reservada para o futuro" sem tool/workflow correspondente
// (enunciado, modo de atuacao: "nao invente capacidades").
export const ENTIDADES = Object.freeze({
  LEAD: 'LEAD',
  ESTUDO_COMERCIAL: 'ESTUDO_COMERCIAL',
  PROPOSTA: 'PROPOSTA',
  HISTORICO_COMERCIAL: 'HISTORICO_COMERCIAL',
  CONTRATO: 'CONTRATO',
  PACIENTE: 'PACIENTE',
  ESCALA: 'ESCALA',
  COBERTURA: 'COBERTURA',
});

export const CATALOGO_ENTIDADES = Object.freeze([
  { entity: ENTIDADES.ESTUDO_COMERCIAL, palavrasChave: ['estudo comercial'] },
  { entity: ENTIDADES.HISTORICO_COMERCIAL, palavrasChave: ['historico comercial', 'historico de negociacao'] },
  { entity: ENTIDADES.PROPOSTA, palavrasChave: ['proposta'] },
  { entity: ENTIDADES.LEAD, palavrasChave: ['lead'] },
  { entity: ENTIDADES.CONTRATO, palavrasChave: ['contrato'] },
  { entity: ENTIDADES.PACIENTE, palavrasChave: ['paciente'] },
  // Missao 022 (PD-50) — aditivo, mesma especificidade de 'contrato'/
  // 'paciente' (palavra unica, nenhuma frase composta a desambiguar).
  { entity: ENTIDADES.ESCALA, palavrasChave: ['escala'] },
  { entity: ENTIDADES.COBERTURA, palavrasChave: ['cobertura'] },
]);

function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // remove acentos (diacriticos combinantes)
}

/**
 * Classifica TODAS as entidades de negocio mencionadas na mensagem.
 * Retorna sempre um array (vazio se nenhuma casar) — nunca lanca, nunca
 * `null`. Ordem do array segue a ordem de `CATALOGO_ENTIDADES` (mais
 * especifico/composto primeiro — ex.: 'estudo comercial' antes de
 * 'proposta' — para que uma frase que cite ambos preserve determinismo,
 * embora ambos possam co-existir no resultado quando de fato mencionados).
 */
export function classificarEntidades(envelope) {
  const texto = normalizarTexto(envelope && envelope.message);
  if (!texto) return Object.freeze([]);

  const encontradas = [];
  for (const { entity, palavrasChave } of CATALOGO_ENTIDADES) {
    for (const palavra of palavrasChave) {
      if (texto.includes(normalizarTexto(palavra))) {
        encontradas.push(entity);
        break;
      }
    }
  }
  return Object.freeze(encontradas);
}
