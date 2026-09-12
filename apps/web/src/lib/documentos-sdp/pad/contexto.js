/**
 * PAD — Plano de Atendimento Domiciliar v1.0 — módulo de contexto (namespace `pad`).
 *
 * Função PURA: recebe os dados de um plano assistencial já coletados por
 * quem chama (formulário, integração, fixture de homologação) e devolve o
 * namespace `pad.*` no formato exigido pelos placeholders de `template.js`.
 * Nenhum acesso a banco, nenhum conhecimento de empresa — mesmo desenho de
 * `montarContextoAta`/`montarContextoContrato`/`montarContextoProposta`.
 */
export function montarContextoPad(dadosPad = {}) {
  const d = dadosPad;
  return {
    pad: {
      pacienteNome: d.pacienteNome ?? null,
      pacienteDataNascimento: d.pacienteDataNascimento ?? null,

      versao: d.versao ?? null,
      origem: d.origem ?? null,
      vigenciaInicio: d.vigenciaInicio ?? null,
      vigenciaFim: d.vigenciaFim ?? null,
      grauComplexidade: d.grauComplexidade ?? null,
      criticidade: d.criticidade ?? null,
      prioridade: d.prioridade ?? null,
      status: d.status ?? 'Rascunho',

      requisitosAssistenciais: d.requisitosAssistenciais ?? [],
      modalidades: d.modalidades ?? [],
      servicosComplementares: d.servicosComplementares ?? [],
      recursosMateriais: d.recursosMateriais ?? [],

      alertaClinico: d.alertaClinico ?? 'Nenhum alerta clínico crítico registrado.',
      cuidadosEspeciais: d.cuidadosEspeciais ?? 'Nenhum cuidado especial adicional registrado.',

      orientacoesGerais: d.orientacoesGerais ?? null,

      enfermeiroResponsavel: d.enfermeiroResponsavel ?? null,
      coordenadorAssistencial: d.coordenadorAssistencial ?? null,

      historicoRevisoes: d.historicoRevisoes ?? [],
      signatarios: d.signatarios ?? [],
    },
  };
}

/** Manifesto do namespace `pad` para o catálogo de placeholders (10 §2) — validado no registro do template (09 §3.3). */
export const CATALOGO_PAD = Object.freeze([
  { namespace: 'pad', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'pacienteDataNascimento', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'versao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'origem', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'vigenciaInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'vigenciaFim', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'grauComplexidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'criticidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'prioridade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'status', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'requisitosAssistenciais', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'pad', campo: 'modalidades', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'pad', campo: 'servicosComplementares', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'pad', campo: 'recursosMateriais', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'pad', campo: 'alertaClinico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'cuidadosEspeciais', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'orientacoesGerais', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'enfermeiroResponsavel', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'coordenadorAssistencial', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'pad', campo: 'historicoRevisoes', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'pad', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
