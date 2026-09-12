/**
 * AlertEngine.js
 *
 * Motor de Consolidação de Alertas — DECISÃO ARQUITETURAL SMART HEADER FASE 2
 * (registrada pelo usuário do projeto): o Smart Header não deve ler estado
 * operacional de coleções de workflow (`pendencias_operacionais`). Cada
 * motor de negócio é dono do seu próprio estado; o AlertEngine apenas
 * CONSOLIDA e PRIORIZA o que cada motor já decidiu ser um alerta — nunca
 * recalcula nem reinterpreta a regra de negócio de origem.
 *
 * Módulo PURO — zero IO, zero PocketBase, zero React. Recebe listas de
 * alertas JÁ PRODUZIDAS por cada motor de origem (buscadas/calculadas por
 * um service da Fase 2 — ainda não implementado) e devolve uma lista única,
 * normalizada, ordenada por severidade.
 *
 * Fontes suportadas hoje (nomes de engine confirmados no repositório):
 *   coverage    → lib/coverageEngine    (classificarAtendimento/calcularCobertura)
 *   escala      → lib/escalaEngine      (ver nota abaixo)
 *   financeiro  → lib/financialEngine
 *   documento   → lib/documentEngine
 *
 * Fontes RESERVADAS, ainda sem engine dedicado no repositório — não existe
 * `contratoEngine` nem `padEngine` hoje (contratos usam `contratosService`/
 * `contratosShared.js`; PAD usa `planoAssistencialShared.js`, sem camada de
 * motor). As chaves abaixo já são aceitas (para não quebrar quando esses
 * motores existirem), mas nenhum service da Fase 2 vai populá-las ainda:
 *   contrato, pad
 *
 * NOTA sobre "escala": escalaEngine (generator/simulator/resolver) é hoje um
 * motor de GERAÇÃO de grade, não de consulta de estado atual. A leitura de
 * "escala incompleta hoje" tende a se sobrepor ao que `coverageEngine.
 * classificarAtendimento`/`calcularCobertura` já calcula (plantão sem
 * cuidadora aparece nos dois ângulos — por paciente e por plantão). Ver
 * PROPOSTA_SMART_HEADER_CENTER.md — ponto técnico a fechar antes de ligar o
 * dado real; o AlertEngine já aceita a fonte 'escala' independente para não
 * bloquear essa decisão.
 */

export const SEVERIDADE_ORDEM = Object.freeze({
  critica: 0,
  alta: 1,
  media: 2,
  baixa: 3,
});

// GATE FINAL GL-002-R1 (21/08/2026): 'alertas' adicionada — representa os
// alertas JÁ MATERIALIZADOS na coleção PocketBase `alertas` (escrita pelos
// hooks `pb_hooks/alerta-*.pb.js`), consumidos via `alertasService.
// listarAtivos()` e classificados por `lib/alertEngine/tiposAlerta.js`. É a
// única fonte populada hoje — as demais (coverage/escala/financeiro/
// documento) seguem reservadas para quando cada motor de origem tiver
// decisão de negócio própria sobre severidade "crítica" (ver AlertProvider.js).
// Aditivo: nenhuma fonte existente foi removida/renomeada.
export const FONTES_SUPORTADAS = Object.freeze([
  'alertas', 'coverage', 'escala', 'financeiro', 'documento', 'contrato', 'pad',
]);

/**
 * Normaliza um alerta bruto de qualquer motor de origem para o formato
 * padronizado consumido pelo Smart Header e por uma futura Central de
 * Alertas. Nunca lança — entradas inválidas são descartadas (RB-008:
 * motor de origem instável não pode derrubar o consolidado).
 *
 * Formato esperado de entrada (por motor, campos livres — apenas `titulo`
 * é obrigatório):
 *   { id?, severidade?, titulo, descricao?, rota?, rotaLabel? }
 *
 * @param {object} bruto
 * @param {string} origem — uma das FONTES_SUPORTADAS
 * @returns {{id:string, origem:string, severidade:string, titulo:string,
 *            descricao:string|null, rota:string|null, rotaLabel:string|null} | null}
 */
export function normalizarAlerta(bruto, origem) {
  if (!bruto || typeof bruto !== 'object') return null;
  if (!bruto.titulo || typeof bruto.titulo !== 'string') return null;

  const severidade = SEVERIDADE_ORDEM[bruto.severidade] !== undefined ? bruto.severidade : 'media';

  return {
    id: bruto.id ? `${origem}:${bruto.id}` : `${origem}:${bruto.titulo}`,
    origem,
    severidade,
    titulo: bruto.titulo,
    descricao: bruto.descricao ?? null,
    rota: bruto.rota ?? null,
    rotaLabel: bruto.rotaLabel ?? null,
  };
}

/**
 * Consolida os alertas de todas as fontes informadas numa única lista
 * normalizada, ordenada por severidade (crítica primeiro) e, dentro da
 * mesma severidade, pela ordem de FONTES_SUPORTADAS. Deduplica por `id`.
 *
 * @param {Partial<Record<'coverage'|'escala'|'financeiro'|'documento'|'contrato'|'pad', object[]>>} porFonte
 *        — cada chave é opcional; fontes ausentes são tratadas como [] (RB-008)
 * @returns {Array} lista consolidada, já ordenada
 */
export function consolidarAlertas(porFonte = {}) {
  const vistos = new Set();
  const consolidado = [];

  for (const origem of FONTES_SUPORTADAS) {
    const bruta = Array.isArray(porFonte?.[origem]) ? porFonte[origem] : [];
    for (const item of bruta) {
      const normalizado = normalizarAlerta(item, origem);
      if (!normalizado) continue; // entrada inválida — ignorada, não derruba o resto
      if (vistos.has(normalizado.id)) continue; // dedup
      vistos.add(normalizado.id);
      consolidado.push(normalizado);
    }
  }

  const ordemFonte = Object.fromEntries(FONTES_SUPORTADAS.map((f, i) => [f, i]));

  return consolidado.sort((a, b) => {
    const diffSeveridade = SEVERIDADE_ORDEM[a.severidade] - SEVERIDADE_ORDEM[b.severidade];
    if (diffSeveridade !== 0) return diffSeveridade;
    return ordemFonte[a.origem] - ordemFonte[b.origem];
  });
}

/** Filtra apenas os alertas de severidade "critica" — é isso que o Smart
 * Header (AlertWidget) consome; a lista completa fica disponível para uma
 * futura Central de Alertas. */
export function filtrarCriticos(alertasConsolidados = []) {
  return (alertasConsolidados || []).filter(a => a.severidade === 'critica');
}

/** Agrupa a lista consolidada por origem — utilitário para telas futuras
 * de diagnóstico (ex.: "quantos alertas cada motor está gerando agora?"). */
export function agruparPorOrigem(alertasConsolidados = []) {
  const grupos = Object.fromEntries(FONTES_SUPORTADAS.map(f => [f, []]));
  for (const alerta of alertasConsolidados || []) {
    if (!grupos[alerta.origem]) grupos[alerta.origem] = [];
    grupos[alerta.origem].push(alerta);
  }
  return grupos;
}
